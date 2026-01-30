package k8s

import (
	"fmt"
	"os"

	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/rest"
	"k8s.io/client-go/tools/clientcmd"
	metrics "k8s.io/metrics/pkg/client/clientset/versioned"
)

func NewClients(kubeconfig string, inCluster bool) (*kubernetes.Clientset, *metrics.Clientset, *rest.Config, error) {
	cfg, err := buildConfig(kubeconfig, inCluster)
	if err != nil {
		return nil, nil, nil, err
	}

	clientset, err := kubernetes.NewForConfig(cfg)
	if err != nil {
		return nil, nil, nil, err
	}

	metricsClient, err := metrics.NewForConfig(cfg)
	if err != nil {
		return clientset, nil, cfg, err
	}

	return clientset, metricsClient, cfg, nil
}

func NewClientsWithContext(kubeconfig, context string) (*kubernetes.Clientset, *metrics.Clientset, *rest.Config, error) {
	cfg, err := buildConfigWithContext(kubeconfig, context)
	if err != nil {
		return nil, nil, nil, err
	}

	clientset, err := kubernetes.NewForConfig(cfg)
	if err != nil {
		return nil, nil, nil, err
	}

	metricsClient, err := metrics.NewForConfig(cfg)
	if err != nil {
		return clientset, nil, cfg, err
	}

	return clientset, metricsClient, cfg, nil
}

func buildConfig(kubeconfig string, inCluster bool) (*rest.Config, error) {
	if inCluster {
		return rest.InClusterConfig()
	}

	if kubeconfig == "" {
		if home := os.Getenv("HOME"); home != "" {
			kubeconfig = fmt.Sprintf("%s/.kube/config", home)
		}
	}

	return clientcmd.BuildConfigFromFlags("", kubeconfig)
}

func buildConfigWithContext(kubeconfig, context string) (*rest.Config, error) {
	if kubeconfig == "" {
		if home := os.Getenv("HOME"); home != "" {
			kubeconfig = fmt.Sprintf("%s/.kube/config", home)
		}
	}
	rules := clientcmd.NewDefaultClientConfigLoadingRules()
	if kubeconfig != "" {
		rules.ExplicitPath = kubeconfig
	}
	overrides := &clientcmd.ConfigOverrides{}
	if context != "" {
		overrides.CurrentContext = context
	}
	return clientcmd.NewNonInteractiveDeferredLoadingClientConfig(rules, overrides).ClientConfig()
}
