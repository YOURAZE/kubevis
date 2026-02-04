package server

import (
	"context"
	"fmt"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	"k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/helm"
)

func (s *Server) enrichReleaseStatus(ctx context.Context, rel *helm.ReleaseSummary) {
	if rel == nil {
		return
	}
	kube := s.kube()
	if kube == nil {
		return
	}
	namespace := rel.Namespace
	if namespace == "" {
		namespace = "default"
	}

	selector := fmt.Sprintf("app.kubernetes.io/instance=%s", rel.Name)
	deployments := []appsv1.Deployment{}
	if list, err := kube.AppsV1().Deployments(namespace).List(ctx, v1.ListOptions{LabelSelector: selector}); err == nil && list != nil {
		deployments = list.Items
	}
	statefulsets := []appsv1.StatefulSet{}
	if list, err := kube.AppsV1().StatefulSets(namespace).List(ctx, v1.ListOptions{LabelSelector: selector}); err == nil && list != nil {
		statefulsets = list.Items
	}
	daemonsets := []appsv1.DaemonSet{}
	if list, err := kube.AppsV1().DaemonSets(namespace).List(ctx, v1.ListOptions{LabelSelector: selector}); err == nil && list != nil {
		daemonsets = list.Items
	}
	pods := []corev1.Pod{}
	if list, err := kube.CoreV1().Pods(namespace).List(ctx, v1.ListOptions{LabelSelector: selector}); err == nil && list != nil {
		pods = list.Items
	}

	desired, ready := aggregateReplicas(deployments, statefulsets, daemonsets)
	if desired == 0 && len(pods) > 0 {
		desired = int32(len(pods))
		ready = countReadyPods(pods)
	}

	rel.Replicas = fmt.Sprintf("%d/%d", ready, desired)
	status, reason := summarizePodStatus(pods, desired, ready)
	rel.HealthStatus = status
	rel.HealthReason = reason

	if s.helmStore != nil && rel.ChartVersion != "" {
		rel.Local = s.helmStore.HasVersion(rel.Chart, rel.ChartVersion)
	}
}

func aggregateReplicas(deployments []appsv1.Deployment, statefulsets []appsv1.StatefulSet, daemonsets []appsv1.DaemonSet) (int32, int32) {
	var desired int32
	var ready int32
	for _, dep := range deployments {
		if dep.Spec.Replicas != nil {
			desired += *dep.Spec.Replicas
		}
		ready += dep.Status.ReadyReplicas
	}
	for _, sts := range statefulsets {
		if sts.Spec.Replicas != nil {
			desired += *sts.Spec.Replicas
		}
		ready += sts.Status.ReadyReplicas
	}
	for _, ds := range daemonsets {
		desired += ds.Status.DesiredNumberScheduled
		ready += ds.Status.NumberReady
	}
	return desired, ready
}

func countReadyPods(pods []corev1.Pod) int32 {
	var ready int32
	for _, pod := range pods {
		if isPodReady(pod) {
			ready++
		}
	}
	return ready
}

func summarizePodStatus(pods []corev1.Pod, desired, ready int32) (string, string) {
	var hasError bool
	var hasPending bool
	var hasTerminating bool
	var errorReason string
	var pendingReason string

	for _, pod := range pods {
		if pod.DeletionTimestamp != nil {
			hasTerminating = true
		}
		switch pod.Status.Phase {
		case corev1.PodPending, corev1.PodUnknown:
			hasPending = true
		case corev1.PodFailed:
			hasError = true
		}

		for _, cs := range pod.Status.ContainerStatuses {
			if cs.State.Waiting != nil {
				reason := cs.State.Waiting.Reason
				switch reason {
				case "CrashLoopBackOff", "ImagePullBackOff", "ErrImagePull":
					hasError = true
					if errorReason == "" {
						errorReason = reason
					}
				case "ContainerCreating", "PodInitializing":
					hasPending = true
					if pendingReason == "" {
						pendingReason = reason
					}
				}
			}
		}

		if pod.Status.Phase == corev1.PodRunning && !isPodReady(pod) {
			hasPending = true
			if pendingReason == "" {
				pendingReason = "NotReady"
			}
		}
	}

	if hasError {
		return "Error", errorReason
	}
	if hasTerminating {
		return "Terminating", "Terminating"
	}
	if hasPending {
		return "Pending", pendingReason
	}
	if desired > 0 && ready == desired {
		return "Running", "Running"
	}
	if desired == 0 {
		return "Idle", "Idle"
	}
	return "Progressing", "Progressing"
}

func isPodReady(pod corev1.Pod) bool {
	for _, cond := range pod.Status.Conditions {
		if cond.Type == corev1.PodReady {
			return cond.Status == corev1.ConditionTrue
		}
	}
	return false
}
