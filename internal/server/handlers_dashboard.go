package server

import (
	"context"
	"net/http"
	"sort"
	"strings"
	"time"

	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/httpx"
)

type DashboardCounts struct {
	Nodes       int `json:"nodes"`
	Pods        int `json:"pods"`
	Deployments int `json:"deployments"`
	Services    int `json:"services"`
}

type DashboardUsage struct {
	CPUUsageMilli     int64 `json:"cpu_usage_milli"`
	CPUCapacityMilli  int64 `json:"cpu_capacity_milli"`
	MemUsageMi        int64 `json:"mem_usage_mi"`
	MemCapacityMi     int64 `json:"mem_capacity_mi"`
	StorageUsageMi    int64 `json:"storage_usage_mi"`
	StorageCapacityMi int64 `json:"storage_capacity_mi"`
}

type EventSummary struct {
	Namespace string `json:"namespace"`
	Message   string `json:"message"`
	Reason    string `json:"reason"`
	Type      string `json:"type"`
	LastSeen  string `json:"last_seen"`
}

type PodSummary struct {
	Namespace   string `json:"namespace"`
	Name        string `json:"name"`
	Phase       string `json:"phase"`
	Reason      string `json:"reason"`
	Terminating bool   `json:"terminating,omitempty"`
}

type DashboardResponse struct {
	Counts       DashboardCounts `json:"counts"`
	Usage        DashboardUsage  `json:"usage"`
	Warnings     []EventSummary  `json:"warnings"`
	AbnormalPods []PodSummary    `json:"abnormal_pods"`
}

func (s *Server) handleDashboard(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	nodes, err := s.kube().CoreV1().Nodes().List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	pods, err := s.kube().CoreV1().Pods("").List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	deployments, err := s.kube().AppsV1().Deployments("").List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	services, err := s.kube().CoreV1().Services("").List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	usage := s.clusterUsage(ctx, nodes.Items)
	warnings := s.collectWarnings(ctx)
	abnormal := collectAbnormalPods(pods.Items)

	resp := DashboardResponse{
		Counts: DashboardCounts{
			Nodes:       len(nodes.Items),
			Pods:        len(pods.Items),
			Deployments: len(deployments.Items),
			Services:    len(services.Items),
		},
		Usage:        usage,
		Warnings:     warnings,
		AbnormalPods: abnormal,
	}

	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) collectWarnings(ctx context.Context) []EventSummary {
	events, err := s.kube().CoreV1().Events("").List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil
	}

	cutoff := time.Now().Add(-24 * time.Hour)
	results := make([]EventSummary, 0)
	for _, ev := range events.Items {
		if ev.Type != corev1.EventTypeWarning && strings.ToLower(ev.Type) != "error" {
			continue
		}
		lastSeen := ev.LastTimestamp.Time
		if lastSeen.IsZero() {
			lastSeen = ev.EventTime.Time
		}
		if !lastSeen.IsZero() && lastSeen.Before(cutoff) {
			continue
		}
		results = append(results, EventSummary{
			Namespace: ev.Namespace,
			Message:   ev.Message,
			Reason:    ev.Reason,
			Type:      ev.Type,
			LastSeen:  lastSeen.Format(time.RFC3339),
		})
	}

	sort.Slice(results, func(i, j int) bool {
		return results[i].LastSeen > results[j].LastSeen
	})
	if len(results) > 20 {
		results = results[:20]
	}
	return results
}

func collectAbnormalPods(pods []corev1.Pod) []PodSummary {
	results := make([]PodSummary, 0)
	for _, pod := range pods {
		phase := string(pod.Status.Phase)
		reason := pod.Status.Reason
		if phase == "Pending" || phase == "Failed" || phase == "Unknown" {
			results = append(results, PodSummary{
				Namespace: pod.Namespace,
				Name:      pod.Name,
				Phase:     phase,
				Reason:    reason,
			})
			continue
		}
		for _, cs := range pod.Status.ContainerStatuses {
			if cs.State.Waiting != nil {
				reason = cs.State.Waiting.Reason
				if reason == "CrashLoopBackOff" || reason == "ImagePullBackOff" || reason == "ErrImagePull" {
					results = append(results, PodSummary{
						Namespace: pod.Namespace,
						Name:      pod.Name,
						Phase:     phase,
						Reason:    reason,
					})
					break
				}
			}
		}
	}
	return results
}
