package server

import (
	"net/http"

	"k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/httpx"
)

type MetricItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	CPUUsage  int64  `json:"cpu_usage_milli"`
	MemUsage  int64  `json:"mem_usage_mi"`
}

func (s *Server) handleWorkloadMetrics(w http.ResponseWriter, r *http.Request) {
	if s.metrics() == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []MetricItem{}})
		return
	}
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	if namespace == "" {
		namespace = "default"
	}

	metrics, err := s.metrics().MetricsV1beta1().PodMetricses(namespace).List(ctx, v1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]MetricItem, 0, len(metrics.Items))
	for _, m := range metrics.Items {
		cpu := int64(0)
		mem := int64(0)
		for _, c := range m.Containers {
			cpu += toMilliCPU(c.Usage.Cpu())
			mem += toMiMemory(c.Usage.Memory())
		}
		items = append(items, MetricItem{
			Namespace: m.Namespace,
			Name:      m.Name,
			CPUUsage:  cpu,
			MemUsage:  mem,
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handlePodMetrics(w http.ResponseWriter, r *http.Request) {
	if s.metrics() == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []MetricItem{}})
		return
	}
	ctx := r.Context()
	namespace := chiParam(r, "ns")
	name := chiParam(r, "name")

	metrics, err := s.metrics().MetricsV1beta1().PodMetricses(namespace).Get(ctx, name, v1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	cpu := int64(0)
	mem := int64(0)
	for _, c := range metrics.Containers {
		cpu += toMilliCPU(c.Usage.Cpu())
		mem += toMiMemory(c.Usage.Memory())
	}

	item := MetricItem{Namespace: metrics.Namespace, Name: metrics.Name, CPUUsage: cpu, MemUsage: mem}
	httpx.RespondJSON(w, http.StatusOK, item)
}
