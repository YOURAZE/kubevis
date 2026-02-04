package server

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/rest"
	metrics "k8s.io/metrics/pkg/client/clientset/versioned"

	"kubevis/internal/audit"
	"kubevis/internal/auth"
	"kubevis/internal/helm"
	"kubevis/internal/helmstore"
	"kubevis/internal/store"
)

type Options struct {
	Addr                     string
	StaticDir                string
	Clientset                *kubernetes.Clientset
	MetricsClient            *metrics.Clientset
	RestConfig               *rest.Config
	Audit                    *audit.Logger
	Helm                     *helm.Manager
	HelmStore                helmstore.Backend
	Store                    *store.Store
	ClustersFile             string
	HelmRepoFile             string
	HelmCache                string
	HelmChartsDir            string
	MonitoringSourcesFile    string
	MonitoringAlertsFile     string
	MonitoringChannelsFile   string
	MonitoringRulesFile      string
	MonitoringRulesNamespace string
}

type Server struct {
	addr                     string
	staticDir                string
	audit                    *audit.Logger
	helmStore                helmstore.Backend
	clusterStore             *clusterStore
	monitoringStore          *monitoringStore
	alertStore               *alertStore
	channelStore             *alertChannelStore
	ruleStore                *alertRuleStore
	monitoringRulesNamespace string
	clusterMu                sync.RWMutex
	clusters                 map[string]*clusterClients
	currentCluster           string
	helmRepoFile             string
	helmCache                string
	helmChartsDir            string
	store                    *store.Store
}

func New(opts Options) *Server {
	defaultCluster := &clusterClients{
		name:      "default",
		clientset: opts.Clientset,
		metrics:   opts.MetricsClient,
		rest:      opts.RestConfig,
		helm:      opts.Helm,
	}
	clusters := map[string]*clusterClients{
		"default": defaultCluster,
	}
	return &Server{
		addr:                     opts.Addr,
		staticDir:                opts.StaticDir,
		audit:                    opts.Audit,
		helmStore:                opts.HelmStore,
		clusterStore:             newClusterStore(opts.ClustersFile, opts.Store),
		monitoringStore:          newMonitoringStore(opts.MonitoringSourcesFile, opts.Store),
		alertStore:               newAlertStore(opts.MonitoringAlertsFile, opts.Store),
		channelStore:             newAlertChannelStore(opts.MonitoringChannelsFile, opts.Store),
		ruleStore:                newAlertRuleStore(opts.MonitoringRulesFile, opts.Store),
		monitoringRulesNamespace: normalizeMonitoringRulesNamespace(opts.MonitoringRulesNamespace),
		clusters:                 clusters,
		currentCluster:           "default",
		helmRepoFile:             opts.HelmRepoFile,
		helmCache:                opts.HelmCache,
		helmChartsDir:            opts.HelmChartsDir,
		store:                    opts.Store,
	}
}

func (s *Server) Routes() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.RealIP)
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)
	r.Use(auth.Middleware)

	r.Get("/api/health", s.handleHealth)
	r.Route("/api", func(r chi.Router) {
		r.Post("/auth/login", s.handleAuthLogin)
		r.Post("/auth/logout", s.handleAuthLogout)
		r.Get("/auth/me", s.handleAuthMe)

		r.Get("/users", s.handleUsers)
		r.Post("/users", s.handleUserCreate)
		r.Put("/users/{name}", s.handleUserUpdate)
		r.Delete("/users/{name}", s.handleUserDelete)
		r.Put("/users/{name}/password", s.handleUserPassword)

		r.Get("/dashboard", s.handleDashboard)
		r.Get("/events", s.handleEvents)
		r.Get("/namespaces", s.handleNamespaces)
		r.Get("/clusters", s.handleClusters)
		r.Post("/clusters", s.handleClusterCreate)
		r.Post("/clusters/current", s.handleClusterSwitch)
		r.Get("/clusters/current", s.handleClusterCurrent)
		r.Delete("/clusters/{name}", s.handleClusterDelete)

		r.Get("/nodes", s.handleNodes)
		r.Post("/nodes", s.handleNodeCreate)
		r.Get("/nodes/{name}", s.handleNodeDetail)
		r.Post("/nodes/{name}/cordon", s.handleNodeCordon)
		r.Post("/nodes/{name}/uncordon", s.handleNodeUncordon)
		r.Post("/nodes/{name}/drain", s.handleNodeDrain)
		r.Patch("/nodes/{name}/labels", s.handleNodeLabels)
		r.Patch("/nodes/{name}/taints", s.handleNodeTaints)
		r.Delete("/nodes/{name}", s.handleNodeDelete)

		r.Get("/workloads/deployments", s.handleDeployments)
		r.Post("/workloads/deployments", s.handleDeploymentCreate)
		r.Post("/workloads/deployments/{ns}/{name}/scale", s.handleDeploymentScale)
		r.Post("/workloads/deployments/{ns}/{name}/image", s.handleDeploymentImage)
		r.Delete("/workloads/deployments/{ns}/{name}", s.handleDeploymentDelete)
		r.Post("/workloads/deployments/{ns}/{name}/rollback", s.handleDeploymentRollback)
		r.Post("/workloads/create", s.handleWorkloadCreate)
		r.Post("/workloads/parse", s.handleWorkloadParse)

		r.Get("/pods", s.handlePods)
		r.Get("/pods/{ns}/{name}", s.handlePodDetail)
		r.Get("/pods/{ns}/{name}/logs", s.handlePodLogs)
		r.Method(http.MethodGet, "/pods/{ns}/{name}/exec", http.HandlerFunc(s.handlePodExec))
		r.Post("/pods/{ns}/{name}/exec", s.handlePodExec)
		r.Post("/pods/{ns}/{name}/restart", s.handlePodRestart)

		r.Get("/services", s.handleServices)
		r.Post("/services", s.handleServiceCreate)
		r.Put("/services/{ns}/{name}", s.handleServiceUpdate)
		r.Delete("/services/{ns}/{name}", s.handleServiceDelete)
		r.Get("/services/{ns}/{name}", s.handleServiceDetail)
		r.Get("/ingresses", s.handleIngresses)
		r.Get("/ingresses/{ns}/{name}", s.handleIngressDetail)
		r.Get("/ingressclasses", s.handleIngressClasses)
		r.Post("/ingresses", s.handleIngressCreate)
		r.Get("/configmaps", s.handleConfigMaps)
		r.Post("/configmaps", s.handleConfigMapCreate)
		r.Put("/configmaps/{ns}/{name}", s.handleConfigMapUpdate)
		r.Delete("/configmaps/{ns}/{name}", s.handleConfigMapDelete)
		r.Get("/configmaps/{ns}/{name}", s.handleConfigMapDetail)
		r.Get("/secrets", s.handleSecrets)
		r.Post("/secrets", s.handleSecretCreate)
		r.Put("/secrets/{ns}/{name}", s.handleSecretUpdate)
		r.Delete("/secrets/{ns}/{name}", s.handleSecretDelete)
		r.Get("/secrets/{ns}/{name}", s.handleSecretDetail)
		r.Get("/pvcs", s.handlePVCs)
		r.Post("/pvcs", s.handlePVCCreate)
		r.Put("/pvcs/{ns}/{name}", s.handlePVCUpdate)
		r.Delete("/pvcs/{ns}/{name}", s.handlePVCDelete)
		r.Get("/pvcs/{ns}/{name}", s.handlePVCDetail)
		r.Get("/pvs", s.handlePVs)
		r.Post("/pvs", s.handlePVCreate)
		r.Delete("/pvs/{name}", s.handlePVDelete)
		r.Get("/pvs/{name}", s.handlePVDetail)

		r.Get("/helm/repos", s.handleHelmRepos)
		r.Post("/helm/repos", s.handleHelmReposAdd)
		r.Get("/helm/charts", s.handleHelmCharts)
		r.Post("/helm/charts/upload", s.handleHelmChartUpload)
		r.Get("/helm/charts/local", s.handleHelmLocalCharts)
		r.Delete("/helm/charts/local/{name}", s.handleHelmLocalChartDelete)
		r.Get("/helm/charts/local/{name}/{version}/files", s.handleHelmLocalFiles)
		r.Get("/helm/charts/local/{name}/{version}/file", s.handleHelmLocalFileGet)
		r.Put("/helm/charts/local/{name}/{version}/file", s.handleHelmLocalFilePut)
		r.Post("/helm/charts/local/{name}/{version}/save", s.handleHelmLocalSave)
		r.Delete("/helm/charts/local/{name}/{version}", s.handleHelmLocalDelete)
		r.Get("/helm/releases", s.handleHelmReleases)
		r.Post("/helm/install", s.handleHelmInstall)
		r.Post("/helm/install/local", s.handleHelmLocalInstall)
		r.Post("/helm/upgrade", s.handleHelmUpgrade)
		r.Post("/helm/rollback", s.handleHelmRollback)
		r.Post("/helm/uninstall", s.handleHelmUninstall)

		r.Get("/metrics/workloads", s.handleWorkloadMetrics)
		r.Get("/metrics/pods/{ns}/{name}", s.handlePodMetrics)

		r.Get("/monitoring/sources", s.handleMonitoringSources)
		r.Post("/monitoring/sources", s.handleMonitoringSourceCreate)
		r.Put("/monitoring/sources/{id}", s.handleMonitoringSourceUpdate)
		r.Delete("/monitoring/sources/{id}", s.handleMonitoringSourceDelete)
		r.Post("/monitoring/sources/{id}/check", s.handleMonitoringSourceCheck)

		r.Get("/monitoring/metrics", s.handleMonitoringMetrics)
		r.Get("/monitoring/alerts/active", s.handleMonitoringAlerts)
		r.Post("/monitoring/alerts/{id}/ack", s.handleMonitoringAlertAck)
		r.Post("/monitoring/alerts/{id}/resolve", s.handleMonitoringAlertResolve)
		r.Post("/monitoring/alerts/{id}/silence", s.handleMonitoringAlertSilence)
		r.Post("/monitoring/alerts/{id}/assign", s.handleMonitoringAlertAssign)
		r.Post("/monitoring/alerts/{id}/note", s.handleMonitoringAlertNote)
		r.Get("/monitoring/alerts/rules", s.handleMonitoringAlertRules)
		r.Post("/monitoring/alerts/rules", s.handleMonitoringAlertRuleCreate)
		r.Put("/monitoring/alerts/rules/{id}", s.handleMonitoringAlertRuleUpdate)
		r.Delete("/monitoring/alerts/rules/{id}", s.handleMonitoringAlertRuleDelete)
		r.Get("/monitoring/alerts/channels", s.handleMonitoringAlertChannels)
		r.Post("/monitoring/alerts/channels", s.handleMonitoringAlertChannelCreate)
		r.Put("/monitoring/alerts/channels/{id}", s.handleMonitoringAlertChannelUpdate)
		r.Delete("/monitoring/alerts/channels/{id}", s.handleMonitoringAlertChannelDelete)
		r.Get("/monitoring/alerts/channels/export", s.handleMonitoringAlertChannelExport)
		r.Post("/monitoring/alerts/channels/{id}/test", s.handleMonitoringAlertChannelTest)

		r.Get("/monitoring/grafana/dashboards", s.handleMonitoringGrafanaDashboards)
		r.Get("/monitoring/grafana/dashboards/{uid}", s.handleMonitoringGrafanaDashboard)
		r.Get("/monitoring/grafana/proxy/{path:.*}", s.handleMonitoringGrafanaProxy)
	})

	if info, err := os.Stat("./picture"); err == nil && info.IsDir() {
		r.Handle("/picture/*", http.StripPrefix("/picture/", http.FileServer(http.Dir("./picture"))))
		log.Printf("serving picture files from %s", "./picture")
	}

	if s.staticDir != "" {
		if info, err := os.Stat(s.staticDir); err == nil && info.IsDir() {
			r.Handle("/*", spaFileServer(s.staticDir))
			log.Printf("serving static files from %s", s.staticDir)
		} else {
			log.Printf("static dir %s not found, skip static file server", s.staticDir)
		}
	}

	return r
}

func spaFileServer(staticDir string) http.Handler {
	fs := http.FileServer(http.Dir(staticDir))
	indexPath := filepath.Join(staticDir, "index.html")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			fs.ServeHTTP(w, r)
			return
		}
		path := filepath.Clean(r.URL.Path)
		if path == "/" {
			http.ServeFile(w, r, indexPath)
			return
		}
		fullPath := filepath.Join(staticDir, path)
		if info, err := os.Stat(fullPath); err == nil && !info.IsDir() {
			fs.ServeHTTP(w, r)
			return
		}
		http.ServeFile(w, r, indexPath)
	})
}

func normalizeMonitoringRulesNamespace(value string) string {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" {
		return "monitoring"
	}
	return trimmed
}
