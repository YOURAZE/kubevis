package helm

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"helm.sh/helm/v3/pkg/action"
	"helm.sh/helm/v3/pkg/chart/loader"
	"helm.sh/helm/v3/pkg/cli"
	"helm.sh/helm/v3/pkg/getter"
	"helm.sh/helm/v3/pkg/repo"
	"k8s.io/apimachinery/pkg/api/meta"
	"k8s.io/cli-runtime/pkg/genericclioptions"
	"k8s.io/client-go/discovery"
	"k8s.io/client-go/discovery/cached/memory"
	"k8s.io/client-go/rest"
	"k8s.io/client-go/restmapper"
	"k8s.io/client-go/tools/clientcmd"
	"sigs.k8s.io/yaml"
)

type Manager struct {
	mu         sync.Mutex
	settings   *cli.EnvSettings
	repoFile   string
	cacheDir   string
	chartsDir  string
	restConfig *rest.Config
}

type RepoEntry struct {
	Name string `json:"name"`
	URL  string `json:"url"`
}

type ChartSummary struct {
	Name        string `json:"name"`
	Version     string `json:"version"`
	AppVersion  string `json:"app_version"`
	Description string `json:"description"`
	Repo        string `json:"repo"`
}

type ReleaseSummary struct {
	Name         string `json:"name"`
	Namespace    string `json:"namespace"`
	Revision     int    `json:"revision"`
	Status       string `json:"status"`
	Chart        string `json:"chart"`
	ChartVersion string `json:"chart_version"`
	Updated      string `json:"updated"`
	Replicas     string `json:"replicas,omitempty"`
	HealthStatus string `json:"health_status,omitempty"`
	HealthReason string `json:"health_reason,omitempty"`
	Local        bool   `json:"local,omitempty"`
}

type InstallRequest struct {
	Namespace   string                 `json:"namespace"`
	ReleaseName string                 `json:"release_name"`
	Chart       string                 `json:"chart"`
	Version     string                 `json:"version"`
	Values      map[string]interface{} `json:"values"`
	ValuesYAML  string                 `json:"values_yaml"`
	Wait        bool                   `json:"wait"`
}

type UpgradeRequest struct {
	Namespace  string                 `json:"namespace"`
	Release    string                 `json:"release"`
	Chart      string                 `json:"chart"`
	Version    string                 `json:"version"`
	Values     map[string]interface{} `json:"values"`
	ValuesYAML string                 `json:"values_yaml"`
	Wait       bool                   `json:"wait"`
}

type RollbackRequest struct {
	Namespace string `json:"namespace"`
	Release   string `json:"release"`
	Revision  int    `json:"revision"`
	Wait      bool   `json:"wait"`
}

type UninstallRequest struct {
	Namespace string `json:"namespace"`
	Release   string `json:"release"`
}

func NewManager(restConfig *rest.Config, repoFile, cacheDir, chartsDir string) (*Manager, error) {
	if restConfig == nil {
		return nil, errors.New("rest config required for helm")
	}
	settings := cli.New()
	if repoFile == "" {
		repoFile = "./helm/repositories.yaml"
	}
	if cacheDir == "" {
		cacheDir = "./helm/cache"
	}
	if chartsDir == "" {
		chartsDir = "./helm/charts"
	}
	settings.RepositoryConfig = repoFile
	settings.RepositoryCache = cacheDir

	if err := os.MkdirAll(filepath.Dir(repoFile), 0o700); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(cacheDir, 0o700); err != nil {
		return nil, err
	}
	if err := os.MkdirAll(chartsDir, 0o700); err != nil {
		return nil, err
	}
	if _, err := os.Stat(repoFile); err != nil {
		if os.IsNotExist(err) {
			repoCfg := repo.NewFile()
			if err := repoCfg.WriteFile(repoFile, 0o600); err != nil {
				return nil, err
			}
		} else {
			return nil, err
		}
	}

	cfg := new(action.Configuration)
	getter := &staticRESTClientGetter{config: restConfig, namespace: "default"}
	if err := cfg.Init(getter, "default", os.Getenv("HELM_DRIVER"), func(format string, v ...interface{}) {}); err != nil {
		return nil, err
	}

	return &Manager{
		settings:   settings,
		repoFile:   repoFile,
		cacheDir:   cacheDir,
		chartsDir:  chartsDir,
		restConfig: restConfig,
	}, nil
}

func (m *Manager) ListRepos() ([]RepoEntry, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	file, err := repo.LoadFile(m.repoFile)
	if err != nil {
		if os.IsNotExist(err) {
			return []RepoEntry{}, nil
		}
		return nil, err
	}
	entries := make([]RepoEntry, 0, len(file.Repositories))
	for _, r := range file.Repositories {
		entries = append(entries, RepoEntry{Name: r.Name, URL: r.URL})
	}
	return entries, nil
}

func (m *Manager) AddRepo(entry RepoEntry) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	file, _ := repo.LoadFile(m.repoFile)
	if file == nil {
		file = repo.NewFile()
	}

	if file.Has(entry.Name) {
		return fmt.Errorf("repo %s already exists", entry.Name)
	}

	repoEntry := &repo.Entry{Name: entry.Name, URL: entry.URL}
	chartRepo, err := repo.NewChartRepository(repoEntry, getter.All(m.settings))
	if err != nil {
		return err
	}
	chartRepo.CachePath = m.cacheDir
	if _, err := chartRepo.DownloadIndexFile(); err != nil {
		return err
	}
	file.Update(repoEntry)
	return file.WriteFile(m.repoFile, 0o600)
}

func (m *Manager) SearchCharts(query string) ([]ChartSummary, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	file, err := repo.LoadFile(m.repoFile)
	if err != nil {
		if os.IsNotExist(err) {
			return []ChartSummary{}, nil
		}
		return nil, err
	}

	query = strings.ToLower(query)
	results := make([]ChartSummary, 0)
	for _, r := range file.Repositories {
		idxPath := filepath.Join(m.cacheDir, fmt.Sprintf("%s-index.yaml", r.Name))
		idx, err := repo.LoadIndexFile(idxPath)
		if err != nil {
			continue
		}
		for name, entries := range idx.Entries {
			for _, entry := range entries {
				if query != "" {
					if !strings.Contains(strings.ToLower(name), query) && !strings.Contains(strings.ToLower(entry.Description), query) {
						continue
					}
				}
				results = append(results, ChartSummary{
					Name:        name,
					Version:     entry.Version,
					AppVersion:  entry.AppVersion,
					Description: entry.Description,
					Repo:        r.Name,
				})
			}
		}
	}
	return results, nil
}

func (m *Manager) ListReleases(namespace string) ([]ReleaseSummary, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	cfg, err := m.configForNamespace(namespace)
	if err != nil {
		return nil, err
	}
	list := action.NewList(cfg)
	list.AllNamespaces = namespace == ""
	rels, err := list.Run()
	if err != nil {
		return nil, err
	}
	out := make([]ReleaseSummary, 0, len(rels))
	for _, rel := range rels {
		if rel == nil {
			continue
		}
		summary := ReleaseSummary{
			Name:      rel.Name,
			Namespace: rel.Namespace,
			Revision:  rel.Version,
		}
		if rel.Info != nil {
			summary.Status = rel.Info.Status.String()
			summary.Updated = rel.Info.LastDeployed.String()
		}
		if rel.Chart != nil && rel.Chart.Metadata != nil {
			summary.Chart = rel.Chart.Metadata.Name
			summary.ChartVersion = rel.Chart.Metadata.Version
		}
		out = append(out, summary)
	}
	return out, nil
}

func (m *Manager) Install(req InstallRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if req.ReleaseName == "" || req.Chart == "" {
		return errors.New("release_name and chart are required")
	}

	cfg, err := m.configForNamespace(req.Namespace)
	if err != nil {
		return err
	}
	install := action.NewInstall(cfg)
	install.ReleaseName = req.ReleaseName
	if req.Namespace != "" {
		install.Namespace = req.Namespace
	}
	install.Version = req.Version
	install.Wait = req.Wait

	chartPath, err := m.resolveChart(req.Chart, install.ChartPathOptions)
	if err != nil {
		return err
	}
	chart, err := loader.Load(chartPath)
	if err != nil {
		return err
	}
	values, err := mergeValues(req.Values, req.ValuesYAML)
	if err != nil {
		return err
	}
	_, err = install.Run(chart, values)
	return err
}

func (m *Manager) Upgrade(req UpgradeRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	if req.Release == "" || req.Chart == "" {
		return errors.New("release and chart are required")
	}

	cfg, err := m.configForNamespace(req.Namespace)
	if err != nil {
		return err
	}
	upgrade := action.NewUpgrade(cfg)
	if req.Namespace != "" {
		upgrade.Namespace = req.Namespace
	}
	upgrade.Version = req.Version
	upgrade.Wait = req.Wait

	chartPath, err := m.resolveChart(req.Chart, upgrade.ChartPathOptions)
	if err != nil {
		return err
	}
	chart, err := loader.Load(chartPath)
	if err != nil {
		return err
	}
	values, err := mergeValues(req.Values, req.ValuesYAML)
	if err != nil {
		return err
	}
	_, err = upgrade.Run(req.Release, chart, values)
	return err
}

func (m *Manager) Rollback(req RollbackRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if req.Release == "" {
		return errors.New("release is required")
	}
	cfg, err := m.configForNamespace(req.Namespace)
	if err != nil {
		return err
	}
	rollback := action.NewRollback(cfg)
	rollback.Wait = req.Wait
	rollback.Version = req.Revision
	return rollback.Run(req.Release)
}

func (m *Manager) Uninstall(req UninstallRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if req.Release == "" {
		return errors.New("release is required")
	}
	cfg, err := m.configForNamespace(req.Namespace)
	if err != nil {
		return err
	}
	uninstall := action.NewUninstall(cfg)
	_, err = uninstall.Run(req.Release)
	return err
}

func (m *Manager) resolveChart(ref string, options action.ChartPathOptions) (string, error) {
	if strings.HasPrefix(ref, "local:") || strings.HasPrefix(ref, "local://") {
		name, version, err := parseLocalRef(ref)
		if err != nil {
			return "", err
		}
		path := filepath.Join(m.chartsDir, name, version)
		if _, err := os.Stat(path); err != nil {
			return "", err
		}
		return path, nil
	}
	return options.LocateChart(ref, m.settings)
}

func parseLocalRef(ref string) (string, string, error) {
	ref = strings.TrimPrefix(ref, "local://")
	ref = strings.TrimPrefix(ref, "local:")
	ref = strings.TrimPrefix(ref, "/")
	if ref == "" {
		return "", "", errors.New("local chart ref required")
	}
	parts := strings.SplitN(ref, "@", 2)
	if len(parts) == 2 {
		return parts[0], parts[1], nil
	}
	parts = strings.SplitN(ref, "/", 2)
	if len(parts) == 2 {
		return parts[0], parts[1], nil
	}
	return parts[0], "", errors.New("local chart version required")
}

func mergeValues(values map[string]interface{}, valuesYAML string) (map[string]interface{}, error) {
	merged := map[string]interface{}{}
	for k, v := range values {
		merged[k] = v
	}
	if valuesYAML != "" {
		parsed := map[string]interface{}{}
		if err := yaml.Unmarshal([]byte(valuesYAML), &parsed); err != nil {
			return nil, err
		}
		for k, v := range parsed {
			merged[k] = v
		}
	}
	return merged, nil
}

func (m *Manager) configForNamespace(namespace string) (*action.Configuration, error) {
	if namespace == "" {
		namespace = "default"
	}
	cfg := new(action.Configuration)
	getter := &staticRESTClientGetter{config: m.restConfig, namespace: namespace}
	if err := cfg.Init(getter, namespace, os.Getenv("HELM_DRIVER"), func(format string, v ...interface{}) {}); err != nil {
		return nil, err
	}
	return cfg, nil
}

type staticRESTClientGetter struct {
	config    *rest.Config
	namespace string
}

func (s *staticRESTClientGetter) ToRESTConfig() (*rest.Config, error) {
	return rest.CopyConfig(s.config), nil
}

func (s *staticRESTClientGetter) ToDiscoveryClient() (discovery.CachedDiscoveryInterface, error) {
	cfg, err := s.ToRESTConfig()
	if err != nil {
		return nil, err
	}
	dc, err := discovery.NewDiscoveryClientForConfig(cfg)
	if err != nil {
		return nil, err
	}
	return memory.NewMemCacheClient(dc), nil
}

func (s *staticRESTClientGetter) ToRESTMapper() (meta.RESTMapper, error) {
	dc, err := s.ToDiscoveryClient()
	if err != nil {
		return nil, err
	}
	return restmapper.NewDeferredDiscoveryRESTMapper(dc), nil
}

func (s *staticRESTClientGetter) ToRawKubeConfigLoader() clientcmd.ClientConfig {
	overrides := &clientcmd.ConfigOverrides{}
	overrides.Context.Namespace = s.namespace
	return clientcmd.NewNonInteractiveDeferredLoadingClientConfig(&clientcmd.ClientConfigLoadingRules{}, overrides)
}

var _ genericclioptions.RESTClientGetter = (*staticRESTClientGetter)(nil)
