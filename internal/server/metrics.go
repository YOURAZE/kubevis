package server

import (
	"context"

	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

func (s *Server) clusterUsage(ctx context.Context, nodes []corev1.Node) DashboardUsage {
	usage := DashboardUsage{}
	for _, node := range nodes {
		usage.CPUCapacityMilli += toMilliCPU(node.Status.Allocatable.Cpu())
		usage.MemCapacityMi += toMiMemory(node.Status.Allocatable.Memory())
		if storage, ok := node.Status.Allocatable[corev1.ResourceEphemeralStorage]; ok {
			usage.StorageCapacityMi += toMiStorage(&storage)
		}
	}

	if s.metrics() == nil {
		return usage
	}

	metrics, err := s.metrics().MetricsV1beta1().NodeMetricses().List(ctx, metav1.ListOptions{})
	if err != nil {
		return usage
	}
	for _, m := range metrics.Items {
		usage.CPUUsageMilli += toMilliCPU(m.Usage.Cpu())
		usage.MemUsageMi += toMiMemory(m.Usage.Memory())
		if storage, ok := m.Usage[corev1.ResourceEphemeralStorage]; ok {
			usage.StorageUsageMi += toMiStorage(&storage)
		}
	}
	return usage
}

func (s *Server) nodeUsage(ctx context.Context, nodeName string) DashboardUsage {
	usage := DashboardUsage{}
	if s.metrics() == nil {
		return usage
	}
	metric, err := s.metrics().MetricsV1beta1().NodeMetricses().Get(ctx, nodeName, metav1.GetOptions{})
	if err != nil {
		return usage
	}
	usage.CPUUsageMilli = toMilliCPU(metric.Usage.Cpu())
	usage.MemUsageMi = toMiMemory(metric.Usage.Memory())
	if storage, ok := metric.Usage[corev1.ResourceEphemeralStorage]; ok {
		usage.StorageUsageMi = toMiStorage(&storage)
	}
	return usage
}
