package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"time"

	"kubevis/internal/audit"
	"kubevis/internal/auth"
	"kubevis/internal/helm"
	"kubevis/internal/helmstore"
	"kubevis/internal/k8s"
	"kubevis/internal/server"
	"kubevis/internal/store"

	"golang.org/x/crypto/bcrypt"
)

func main() {
	addr := envOrDefault("KUBEVIS_ADDR", ":8080")
	staticDir := envOrDefault("KUBEVIS_STATIC_DIR", "./web")
	kubeconfig := os.Getenv("KUBEVIS_KUBECONFIG")
	inCluster := envOrDefault("KUBEVIS_IN_CLUSTER", "false") == "true"
	auditPath := envOrDefault("KUBEVIS_AUDIT_LOG", "./logs/audit.jsonl")
	helmRepoFile := envOrDefault("KUBEVIS_HELM_REPO_FILE", "./helm/repositories.yaml")
	helmCache := envOrDefault("KUBEVIS_HELM_CACHE", "./helm/cache")
	helmChartsDir := envOrDefault("KUBEVIS_HELM_CHARTS_DIR", "./helm/charts")
	clustersFile := envOrDefault("KUBEVIS_CLUSTERS_FILE", "./clusters.json")
	monitoringSourcesFile := envOrDefault("KUBEVIS_MONITORING_SOURCES_FILE", "./monitoring-sources.json")
	monitoringAlertsFile := envOrDefault("KUBEVIS_MONITORING_ALERTS_FILE", "./monitoring-alerts.json")
	monitoringChannelsFile := envOrDefault("KUBEVIS_MONITORING_CHANNELS_FILE", "./monitoring-channels.json")
	monitoringRulesFile := envOrDefault("KUBEVIS_MONITORING_RULES_FILE", "./monitoring-rules.json")
	monitoringRulesNamespace := envOrDefault("KUBEVIS_MONITORING_RULES_NAMESPACE", "monitoring")

	dbHost := os.Getenv("KUBEVIS_DB_HOST")
	dbPort := envOrDefault("KUBEVIS_DB_PORT", "5432")
	dbName := os.Getenv("KUBEVIS_DB_NAME")
	dbUser := os.Getenv("KUBEVIS_DB_USER")
	dbPass := os.Getenv("KUBEVIS_DB_PASSWORD")
	dbSSLMode := envOrDefault("KUBEVIS_DB_SSLMODE", "disable")

	redisAddr := os.Getenv("KUBEVIS_REDIS_ADDR")
	redisPass := os.Getenv("KUBEVIS_REDIS_PASSWORD")
	redisDB := envOrDefault("KUBEVIS_REDIS_DB", "0")
	redisTTL := envOrDefault("KUBEVIS_SESSION_TTL", "12h")

	s3Endpoint := os.Getenv("KUBEVIS_S3_ENDPOINT")
	s3AccessKey := os.Getenv("KUBEVIS_S3_ACCESS_KEY")
	s3SecretKey := os.Getenv("KUBEVIS_S3_SECRET_KEY")
	s3Bucket := os.Getenv("KUBEVIS_S3_BUCKET")
	s3Region := os.Getenv("KUBEVIS_S3_REGION")
	s3Prefix := envOrDefault("KUBEVIS_S3_PREFIX", "charts")
	s3UseSSL := envOrDefault("KUBEVIS_S3_USE_SSL", "false") == "true"

	clientset, metricsClient, restConfig, err := k8s.NewClients(kubeconfig, inCluster)
	if err != nil {
		log.Fatalf("failed to init k8s client: %v", err)
	}

	auditLogger, err := audit.NewLogger(auditPath)
	if err != nil {
		log.Fatalf("failed to init audit logger: %v", err)
	}
	defer auditLogger.Close()

	var dbStore *store.Store
	if dbHost != "" || dbName != "" || dbUser != "" || dbPass != "" {
		if dbHost == "" || dbName == "" || dbUser == "" {
			log.Fatalf("KUBEVIS_DB_HOST/KUBEVIS_DB_NAME/KUBEVIS_DB_USER are required when enabling the database")
		}
		dsn := store.BuildPostgresDSN(dbHost, dbPort, dbName, dbUser, dbPass, dbSSLMode)
		dbStore, err = store.New(dsn)
		if err != nil {
			log.Fatalf("failed to init db store: %v", err)
		}
		defer dbStore.Close()
		ctx, cancel := contextWithTimeout(5 * time.Second)
		if err := dbStore.Init(ctx); err != nil {
			cancel()
			log.Fatalf("failed to init db tables: %v", err)
		}
		cancel()
		if err := ensureInitialAdmin(dbStore); err != nil {
			log.Fatalf("failed to ensure admin user: %v", err)
		}
	}

	var sessionStore auth.SessionStore
	requireAuth := false
	allowLegacy := true
	if redisAddr != "" {
		dbIndex, err := strconv.Atoi(redisDB)
		if err != nil {
			log.Fatalf("invalid KUBEVIS_REDIS_DB: %v", err)
		}
		ttl, err := time.ParseDuration(redisTTL)
		if err != nil {
			log.Fatalf("invalid KUBEVIS_SESSION_TTL: %v", err)
		}
		sessionStore, err = auth.NewRedisSessionStore(redisAddr, redisPass, dbIndex, ttl)
		if err != nil {
			log.Fatalf("failed to init redis session store: %v", err)
		}
		requireAuth = true
		allowLegacy = false
	}
	auth.Configure(auth.Options{
		Sessions:    sessionStore,
		AllowLegacy: allowLegacy,
		RequireAuth: requireAuth,
	})

	helmManager, err := helm.NewManager(restConfig, helmRepoFile, helmCache, helmChartsDir)
	if err != nil {
		log.Printf("helm disabled: %v", err)
	}

	var helmStore helmstore.Backend
	if s3Endpoint != "" && s3AccessKey != "" && s3SecretKey != "" && s3Bucket != "" {
		helmStore, err = helmstore.NewS3Store(s3Endpoint, s3AccessKey, s3SecretKey, s3Bucket, s3Region, s3Prefix, s3UseSSL)
		if err != nil {
			log.Printf("helm chart s3 store disabled: %v", err)
			helmStore = nil
		}
	} else {
		helmStore, err = helmstore.New(helmChartsDir)
		if err != nil {
			log.Printf("helm chart store disabled: %v", err)
			helmStore = nil
		}
	}

	srv := server.New(server.Options{
		Addr:                   addr,
		StaticDir:              staticDir,
		Clientset:              clientset,
		MetricsClient:          metricsClient,
		RestConfig:             restConfig,
		Audit:                  auditLogger,
		Helm:                   helmManager,
		HelmStore:              helmStore,
		Store:                  dbStore,
		ClustersFile:           clustersFile,
		MonitoringSourcesFile:  monitoringSourcesFile,
		MonitoringAlertsFile:   monitoringAlertsFile,
		MonitoringChannelsFile: monitoringChannelsFile,
		MonitoringRulesFile:    monitoringRulesFile,
		MonitoringRulesNamespace: monitoringRulesNamespace,
	})

	httpServer := &http.Server{
		Addr:              addr,
		Handler:           srv.Routes(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	log.Printf("KubeVis listening on %s", addr)
	if err := httpServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("server error: %v", err)
	}
}

func envOrDefault(key, value string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return value
}

func contextWithTimeout(timeout time.Duration) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.Background(), timeout)
}

func ensureInitialAdmin(dbStore *store.Store) error {
	if dbStore == nil {
		return nil
	}
	ctx, cancel := contextWithTimeout(5 * time.Second)
	defer cancel()
	count, err := dbStore.UserCount(ctx)
	if err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	user := envOrDefault("KUBEVIS_INIT_ADMIN_USER", "admin")
	pass := os.Getenv("KUBEVIS_INIT_ADMIN_PASSWORD")
	role := envOrDefault("KUBEVIS_INIT_ADMIN_ROLE", "admin")
	if pass == "" {
		return fmt.Errorf("KUBEVIS_INIT_ADMIN_PASSWORD required for initial admin")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(pass), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	ctxCreate, cancelCreate := contextWithTimeout(5 * time.Second)
	defer cancelCreate()
	return dbStore.CreateUser(ctxCreate, user, string(hash), role)
}
