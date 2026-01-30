package server

import (
	"context"
	"net/http"
	"strings"
	"time"

	corev1 "k8s.io/api/core/v1"
	policyv1 "k8s.io/api/policy/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/types"
	"k8s.io/apimachinery/pkg/util/json"
	"k8s.io/apimachinery/pkg/util/sets"

	"kubevis/internal/httpx"
)

type NodeListItem struct {
	Name         string `json:"name"`
	Status       string `json:"status"`
	Roles        string `json:"roles"`
	IP           string `json:"ip"`
	OSImage      string `json:"os_image"`
	Kernel       string `json:"kernel"`
	Runtime      string `json:"runtime"`
	Age          string `json:"age"`
	Version      string `json:"version"`
	ProxyVersion string `json:"proxy_version"`
	Schedulable  bool   `json:"schedulable"`
}

type NodeDetail struct {
	Name         string            `json:"name"`
	Labels       map[string]string `json:"labels"`
	Taints       []string          `json:"taints"`
	Capacity     DashboardUsage    `json:"capacity"`
	Allocatable  DashboardUsage    `json:"allocatable"`
	Usage        DashboardUsage    `json:"usage"`
	Pods         []PodSummary      `json:"pods"`
	Conditions   map[string]string `json:"conditions"`
	Version      string            `json:"version"`
	ProxyVersion string            `json:"proxy_version"`
	Runtime      string            `json:"runtime"`
	OSImage      string            `json:"os_image"`
	Kernel       string            `json:"kernel"`
	Schedulable  bool              `json:"schedulable"`
	Status       string            `json:"status"`
}

func (s *Server) handleNodes(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	nodes, err := s.kube().CoreV1().Nodes().List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]NodeListItem, 0, len(nodes.Items))
	for _, node := range nodes.Items {
		items = append(items, NodeListItem{
			Name:         node.Name,
			Status:       nodeReadyStatus(node.Status.Conditions),
			Roles:        nodeRoles(node.Labels),
			IP:           nodeInternalIP(node.Status.Addresses),
			OSImage:      node.Status.NodeInfo.OSImage,
			Kernel:       node.Status.NodeInfo.KernelVersion,
			Runtime:      node.Status.NodeInfo.ContainerRuntimeVersion,
			Age:          durationSince(node.CreationTimestamp.Time),
			Version:      node.Status.NodeInfo.KubeletVersion,
			ProxyVersion: node.Status.NodeInfo.KubeProxyVersion,
			Schedulable:  !node.Spec.Unschedulable,
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleNodeDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	name := chiParam(r, "name")

	node, err := s.kube().CoreV1().Nodes().Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	pods, err := s.kube().CoreV1().Pods("").List(ctx, metav1.ListOptions{FieldSelector: "spec.nodeName=" + name})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	podSummaries := make([]PodSummary, 0, len(pods.Items))
	for _, pod := range pods.Items {
		reason := pod.Status.Reason
		for _, cs := range pod.Status.ContainerStatuses {
			if cs.State.Waiting != nil && cs.State.Waiting.Reason != "" {
				reason = cs.State.Waiting.Reason
				break
			}
			if cs.State.Terminated != nil && cs.State.Terminated.Reason != "" {
				reason = cs.State.Terminated.Reason
				break
			}
		}
		podSummaries = append(podSummaries, PodSummary{
			Namespace:   pod.Namespace,
			Name:        pod.Name,
			Phase:       string(pod.Status.Phase),
			Reason:      reason,
			Terminating: pod.DeletionTimestamp != nil,
		})
	}

	conditions := map[string]string{}
	for _, c := range node.Status.Conditions {
		conditions[string(c.Type)] = string(c.Status)
	}

	capacity := DashboardUsage{
		CPUCapacityMilli: toMilliCPU(node.Status.Capacity.Cpu()),
		MemCapacityMi:    toMiMemory(node.Status.Capacity.Memory()),
	}
	allocatable := DashboardUsage{
		CPUCapacityMilli: toMilliCPU(node.Status.Allocatable.Cpu()),
		MemCapacityMi:    toMiMemory(node.Status.Allocatable.Memory()),
	}
	if storage, ok := node.Status.Capacity[corev1.ResourceEphemeralStorage]; ok {
		capacity.StorageCapacityMi = toMiStorage(&storage)
	}
	if storage, ok := node.Status.Allocatable[corev1.ResourceEphemeralStorage]; ok {
		allocatable.StorageCapacityMi = toMiStorage(&storage)
	}
	usage := s.nodeUsage(ctx, name)

	resp := NodeDetail{
		Name:         node.Name,
		Labels:       node.Labels,
		Taints:       formatTaints(node.Spec.Taints),
		Capacity:     capacity,
		Allocatable:  allocatable,
		Usage:        usage,
		Pods:         podSummaries,
		Conditions:   conditions,
		Version:      node.Status.NodeInfo.KubeletVersion,
		ProxyVersion: node.Status.NodeInfo.KubeProxyVersion,
		Runtime:      node.Status.NodeInfo.ContainerRuntimeVersion,
		OSImage:      node.Status.NodeInfo.OSImage,
		Kernel:       node.Status.NodeInfo.KernelVersion,
		Schedulable:  !node.Spec.Unschedulable,
		Status:       nodeReadyStatus(node.Status.Conditions),
	}

	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handleNodeCordon(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")

	err := s.setNodeSchedulable(ctx, name, false)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "cordon", "node/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "cordoned"})
}

func (s *Server) handleNodeUncordon(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")

	err := s.setNodeSchedulable(ctx, name, true)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "uncordon", "node/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "uncordoned"})
}

func (s *Server) handleNodeDrain(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")

	if err := s.setNodeSchedulable(ctx, name, false); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	evicted, err := s.evictNodePods(ctx, name)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "drain", "node/"+name, map[string]interface{}{"evicted": evicted})
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"status": "draining", "evicted": evicted})
}

type labelsRequest struct {
	Labels map[string]string `json:"labels"`
}

type taintsRequest struct {
	Taints []string `json:"taints"`
}

func (s *Server) handleNodeLabels(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")

	var req labelsRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	payload, _ := json.Marshal(map[string]interface{}{"metadata": map[string]interface{}{"labels": req.Labels}})
	_, err := s.kube().CoreV1().Nodes().Patch(ctx, name, types.MergePatchType, payload, metav1.PatchOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "update_labels", "node/"+name, map[string]interface{}{"labels": req.Labels})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleNodeTaints(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")

	var req taintsRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	payload, _ := json.Marshal(map[string]interface{}{"spec": map[string]interface{}{"taints": parseTaints(req.Taints)}})
	_, err := s.kube().CoreV1().Nodes().Patch(ctx, name, types.MergePatchType, payload, metav1.PatchOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "update_taints", "node/"+name, map[string]interface{}{"taints": req.Taints})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

type nodeCreateRequest struct {
	Name        string            `json:"name"`
	Labels      map[string]string `json:"labels"`
	Taints      []string          `json:"taints"`
	Schedulable *bool             `json:"schedulable"`
}

func (s *Server) handleNodeCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req nodeCreateRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	schedulable := true
	if req.Schedulable != nil {
		schedulable = *req.Schedulable
	}
	node := &corev1.Node{
		ObjectMeta: metav1.ObjectMeta{
			Name:   req.Name,
			Labels: req.Labels,
		},
		Spec: corev1.NodeSpec{
			Unschedulable: !schedulable,
			Taints:        parseTaints(req.Taints),
		},
	}
	_, err := s.kube().CoreV1().Nodes().Create(ctx, node, metav1.CreateOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_node", "node/"+req.Name, map[string]interface{}{"labels": req.Labels, "taints": req.Taints})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleNodeDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().Nodes().Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_node", "node/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) setNodeSchedulable(ctx context.Context, name string, schedulable bool) error {
	node, err := s.kube().CoreV1().Nodes().Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		return err
	}
	node.Spec.Unschedulable = !schedulable
	_, err = s.kube().CoreV1().Nodes().Update(ctx, node, metav1.UpdateOptions{})
	return err
}

func (s *Server) evictNodePods(ctx context.Context, nodeName string) (int, error) {
	pods, err := s.kube().CoreV1().Pods("").List(ctx, metav1.ListOptions{FieldSelector: "spec.nodeName=" + nodeName})
	if err != nil {
		return 0, err
	}

	excluded := sets.NewString()
	evicted := 0
	for _, pod := range pods.Items {
		if pod.Namespace == "kube-system" && strings.HasPrefix(pod.Name, "kube-") {
			continue
		}
		if pod.Status.Phase == "Succeeded" || pod.Status.Phase == "Failed" {
			continue
		}
		if pod.Annotations["kubernetes.io/config.mirror"] != "" {
			continue
		}
		if isDaemonPod(pod.OwnerReferences) {
			continue
		}

		key := pod.Namespace + "/" + pod.Name
		if excluded.Has(key) {
			continue
		}

		eviction := &policyv1.Eviction{
			ObjectMeta: metav1.ObjectMeta{
				Name:      pod.Name,
				Namespace: pod.Namespace,
			},
		}
		if err := s.kube().PolicyV1().Evictions(pod.Namespace).Evict(ctx, eviction); err != nil {
			return evicted, err
		}
		evicted++
		excluded.Insert(key)
	}

	return evicted, nil
}

func nodeReadyStatus(conditions []corev1.NodeCondition) string {
	for _, c := range conditions {
		if c.Type == corev1.NodeReady {
			if c.Status == corev1.ConditionTrue {
				return "Ready"
			}
			return "NotReady"
		}
	}
	return "Unknown"
}

func nodeRoles(labels map[string]string) string {
	roles := make([]string, 0)
	for key := range labels {
		if strings.HasPrefix(key, "node-role.kubernetes.io/") {
			role := strings.TrimPrefix(key, "node-role.kubernetes.io/")
			if role == "" {
				role = "master"
			}
			roles = append(roles, role)
		}
	}
	if len(roles) == 0 {
		return "worker"
	}
	return strings.Join(roles, ",")
}

func nodeInternalIP(addresses []corev1.NodeAddress) string {
	for _, addr := range addresses {
		if addr.Type == corev1.NodeInternalIP {
			return addr.Address
		}
	}
	return ""
}

func durationSince(t time.Time) string {
	if t.IsZero() {
		return ""
	}
	d := time.Since(t)
	if d.Hours() < 24 {
		return d.Truncate(time.Minute).String()
	}
	return d.Truncate(24 * time.Hour).String()
}

func isDaemonPod(owners []metav1.OwnerReference) bool {
	for _, owner := range owners {
		if owner.Kind == "DaemonSet" {
			return true
		}
	}
	return false
}

func formatTaints(taints []corev1.Taint) []string {
	formatted := make([]string, 0, len(taints))
	for _, t := range taints {
		formatted = append(formatted, t.Key+"="+t.Value+":"+string(t.Effect))
	}
	return formatted
}

func parseTaints(values []string) []corev1.Taint {
	result := make([]corev1.Taint, 0, len(values))
	for _, value := range values {
		parts := strings.Split(value, ":")
		if len(parts) != 2 {
			continue
		}
		keyValue := strings.SplitN(parts[0], "=", 2)
		if len(keyValue) != 2 {
			continue
		}
		result = append(result, corev1.Taint{
			Key:    keyValue[0],
			Value:  keyValue[1],
			Effect: corev1.TaintEffect(parts[1]),
		})
	}
	return result
}
