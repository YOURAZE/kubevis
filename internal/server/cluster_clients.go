package server

import (
	"errors"
	"strings"

	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/rest"
	metrics "k8s.io/metrics/pkg/client/clientset/versioned"

	"kubevis/internal/helm"
	"kubevis/internal/k8s"
)

type clusterClients struct {
	name      string
	clientset *kubernetes.Clientset
	metrics   *metrics.Clientset
	rest      *rest.Config
	helm      *helm.Manager
}

func (s *Server) activeCluster() *clusterClients {
	s.clusterMu.RLock()
	defer s.clusterMu.RUnlock()
	if s.clusters == nil {
		return nil
	}
	if current, ok := s.clusters[s.currentCluster]; ok {
		return current
	}
	return s.clusters["default"]
}

func (s *Server) currentClusterName() string {
	s.clusterMu.RLock()
	defer s.clusterMu.RUnlock()
	if s.currentCluster == "" {
		return "default"
	}
	return s.currentCluster
}

func (s *Server) kube() *kubernetes.Clientset {
	if current := s.activeCluster(); current != nil {
		return current.clientset
	}
	return nil
}

func (s *Server) metrics() *metrics.Clientset {
	if current := s.activeCluster(); current != nil {
		return current.metrics
	}
	return nil
}

func (s *Server) rest() *rest.Config {
	if current := s.activeCluster(); current != nil {
		return current.rest
	}
	return nil
}

func (s *Server) helmManager() *helm.Manager {
	if current := s.activeCluster(); current != nil {
		return current.helm
	}
	return nil
}

func (s *Server) switchCluster(name string) error {
	target := strings.TrimSpace(name)
	if target == "" || target == "default" {
		s.clusterMu.Lock()
		s.currentCluster = "default"
		s.clusterMu.Unlock()
		return nil
	}
	entry, err := s.clusterStore.Get(target)
	if err != nil {
		return err
	}
	if entry.Kubeconfig == "" {
		return errors.New("kubeconfig is required for external cluster")
	}

	s.clusterMu.Lock()
	if s.clusters == nil {
		s.clusters = map[string]*clusterClients{}
	}
	if existing, ok := s.clusters[target]; ok {
		s.currentCluster = existing.name
		s.clusterMu.Unlock()
		return nil
	}
	s.clusterMu.Unlock()

	clientset, metricsClient, restConfig, err := k8s.NewClientsWithContext(entry.Kubeconfig, entry.Context)
	if err != nil {
		return err
	}

	var helmManager *helm.Manager
	if s.helmRepoFile != "" {
		helmManager, err = helm.NewManager(restConfig, s.helmRepoFile, s.helmCache, s.helmChartsDir)
		if err != nil {
			helmManager = nil
		}
	}

	s.clusterMu.Lock()
	s.clusters[target] = &clusterClients{
		name:      target,
		clientset: clientset,
		metrics:   metricsClient,
		rest:      restConfig,
		helm:      helmManager,
	}
	s.currentCluster = target
	s.clusterMu.Unlock()
	return nil
}
