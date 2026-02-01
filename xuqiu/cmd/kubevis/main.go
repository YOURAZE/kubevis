package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"kubevis/internal/audit"
	"kubevis/internal/helm"
	"kubevis/internal/helmstore"
	"kubevis/internal/k8s"
	"kubevis/internal/server"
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

	clientset, metricsClient, restConfig, err := k8s.NewClients(kubeconfig, inCluster)
	if err != nil {
		log.Fatalf("failed to init k8s client: %v", err)
	}

	auditLogger, err := audit.NewLogger(auditPath)
	if err != nil {
		log.Fatalf("failed to init audit logger: %v", err)
	}
	defer auditLogger.Close()

	helmManager, err := helm.NewManager(restConfig, helmRepoFile, helmCache, helmChartsDir)
	if err != nil {
		log.Printf("helm disabled: %v", err)
	}

	helmStore, err := helmstore.New(helmChartsDir)
	if err != nil {
		log.Printf("helm chart store disabled: %v", err)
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
