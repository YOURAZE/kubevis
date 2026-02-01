package server

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"sync"

	"github.com/gorilla/websocket"
	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes/scheme"
	"k8s.io/client-go/tools/remotecommand"

	"kubevis/internal/httpx"
)

type PodItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Phase     string `json:"phase"`
	Reason    string `json:"reason"`
	Node      string `json:"node"`
	IP        string `json:"ip"`
	Ready     int32  `json:"ready"`
	Total     int32  `json:"total"`
	Restarts  int32  `json:"restarts"`
	Age       string `json:"age"`
	Labels    map[string]string `json:"labels,omitempty"`
	OwnerKind string            `json:"owner_kind,omitempty"`
	OwnerName string            `json:"owner_name,omitempty"`
}

type PodDetail struct {
	Namespace    string   `json:"namespace"`
	Name         string   `json:"name"`
	Phase        string   `json:"phase"`
	Reason       string   `json:"reason"`
	Node         string   `json:"node"`
	IP           string   `json:"ip"`
	Images       []string `json:"images"`
	Restarts     int32    `json:"restarts"`
	Ready        int32    `json:"ready"`
	Total        int32    `json:"total"`
	Services     []string `json:"services"`
	CPUUsage     int64    `json:"cpu_usage_milli"`
	MemUsage     int64    `json:"mem_usage_mi"`
	StorageUsage int64    `json:"storage_usage_mi"`
	Containers   []string `json:"containers"`
}

func (s *Server) handlePods(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	query := strings.ToLower(r.URL.Query().Get("q"))
	if namespace == "" || namespace == "all" {
		namespace = ""
	}

	pods, err := s.kube().CoreV1().Pods(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]PodItem, 0, len(pods.Items))
	for _, pod := range pods.Items {
		if query != "" && !strings.Contains(strings.ToLower(pod.Name), query) {
			continue
		}
		ready, total := readyContainers(pod.Status.ContainerStatuses)
		reason := pod.Status.Reason
		if reason == "" {
			reason = containerReason(pod.Status.ContainerStatuses)
		}
		items = append(items, PodItem{
			Namespace: pod.Namespace,
			Name:      pod.Name,
			Phase:     string(pod.Status.Phase),
			Reason:    reason,
			Node:      pod.Spec.NodeName,
			IP:        pod.Status.PodIP,
			Ready:     ready,
			Total:     total,
			Restarts:  totalRestarts(pod.Status.ContainerStatuses),
			Age:       durationSince(pod.CreationTimestamp.Time),
			Labels:    pod.Labels,
			OwnerKind: ownerKind(pod),
			OwnerName: ownerName(pod),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handlePodDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := chiParam(r, "ns")
	name := chiParam(r, "name")

	pod, err := s.kube().CoreV1().Pods(namespace).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	containers := make([]string, 0, len(pod.Spec.Containers))
	images := make([]string, 0, len(pod.Spec.Containers))
	for _, c := range pod.Spec.Containers {
		containers = append(containers, c.Name)
		images = append(images, c.Image)
	}
	ready, total := readyContainers(pod.Status.ContainerStatuses)
	reason := pod.Status.Reason
	if reason == "" {
		reason = containerReason(pod.Status.ContainerStatuses)
	}
	services := s.matchingServices(ctx, pod)
	cpu, mem, storage := s.podUsage(ctx, namespace, name)

	resp := PodDetail{
		Namespace:    pod.Namespace,
		Name:         pod.Name,
		Phase:        string(pod.Status.Phase),
		Reason:       reason,
		Node:         pod.Spec.NodeName,
		IP:           pod.Status.PodIP,
		Images:       images,
		Restarts:     totalRestarts(pod.Status.ContainerStatuses),
		Ready:        ready,
		Total:        total,
		Services:     services,
		CPUUsage:     cpu,
		MemUsage:     mem,
		StorageUsage: storage,
		Containers:   containers,
	}

	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handlePodLogs(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := chiParam(r, "ns")
	name := chiParam(r, "name")
	container := r.URL.Query().Get("container")
	tailLines := int64(200)
	if tailParam := r.URL.Query().Get("tail"); tailParam != "" {
		if v, err := strconv.ParseInt(tailParam, 10, 64); err == nil {
			tailLines = v
		}
	}
	follow := r.URL.Query().Get("follow") == "1"

	opts := &corev1.PodLogOptions{
		Container: container,
		Follow:    follow,
		TailLines: &tailLines,
	}

	stream, err := s.kube().CoreV1().Pods(namespace).GetLogs(name, opts).Stream(ctx)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer stream.Close()

	if !follow {
		payload, _ := io.ReadAll(stream)
		w.Header().Set("Content-Type", "text/plain")
		_, _ = w.Write(payload)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	flusher, ok := w.(http.Flusher)
	if !ok {
		httpx.RespondError(w, http.StatusInternalServerError, "streaming unsupported")
		return
	}

	scanner := bufio.NewScanner(stream)
	for scanner.Scan() {
		line := scanner.Text()
		_, _ = fmt.Fprintf(w, "data: %s\n\n", line)
		flusher.Flush()
	}
}

func (s *Server) handlePodExec(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	restConfig := s.rest()
	if restConfig == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "rest config not available")
		return
	}
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	container := r.URL.Query().Get("container")
	command := parseExecCommand(r)
	if len(command) == 0 {
		command = []string{"/bin/sh"}
	}

	conn, err := wsUpgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	req := s.kube().CoreV1().RESTClient().Post().
		Resource("pods").
		Name(name).
		Namespace(ns).
		SubResource("exec")

	req.VersionedParams(&corev1.PodExecOptions{
		Container: container,
		Command:   command,
		Stdin:     true,
		Stdout:    true,
		Stderr:    true,
		TTY:       true,
	}, scheme.ParameterCodec)

	exec, err := remotecommand.NewSPDYExecutor(restConfig, "POST", req.URL())
	if err != nil {
		_ = conn.WriteJSON(execMessage{Type: "error", Data: err.Error()})
		return
	}

	stdinReader, stdinWriter := io.Pipe()
	defer stdinReader.Close()

	sizeCh := make(chan remotecommand.TerminalSize, 2)
	go readExecMessages(conn, stdinWriter, sizeCh)

	stream := execStream{conn: conn}
	err = exec.Stream(remotecommand.StreamOptions{
		Stdin:             stdinReader,
		Stdout:            stream.stdout(),
		Stderr:            stream.stderr(),
		Tty:               true,
		TerminalSizeQueue: sizeQueue{ch: sizeCh},
	})
	if err != nil {
		_ = conn.WriteJSON(execMessage{Type: "error", Data: err.Error()})
	}
}

func (s *Server) handlePodRestart(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	namespace := chiParam(r, "ns")
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().Pods(namespace).Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "restart_pod", "pod/"+namespace+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func totalRestarts(statuses []corev1.ContainerStatus) int32 {
	var total int32
	for _, status := range statuses {
		total += status.RestartCount
	}
	return total
}

func readyContainers(statuses []corev1.ContainerStatus) (int32, int32) {
	var ready int32
	total := int32(len(statuses))
	for _, status := range statuses {
		if status.Ready {
			ready++
		}
	}
	return ready, total
}

func containerReason(statuses []corev1.ContainerStatus) string {
	for _, status := range statuses {
		if status.State.Waiting != nil && status.State.Waiting.Reason != "" {
			return status.State.Waiting.Reason
		}
		if status.State.Terminated != nil && status.State.Terminated.Reason != "" {
			return status.State.Terminated.Reason
		}
	}
	return ""
}

func (s *Server) matchingServices(ctx context.Context, pod *corev1.Pod) []string {
	if pod == nil {
		return nil
	}
	services, err := s.kube().CoreV1().Services(pod.Namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil
	}
	matches := make([]string, 0)
	for _, svc := range services.Items {
		if len(svc.Spec.Selector) == 0 {
			continue
		}
		if selectorMatch(svc.Spec.Selector, pod.Labels) {
			label := svc.Name
			if svc.Spec.ClusterIP != "" && svc.Spec.ClusterIP != "None" {
				label = label + " (" + svc.Spec.ClusterIP + ")"
			}
			matches = append(matches, label)
		}
	}
	return matches
}

func selectorMatch(selector, labels map[string]string) bool {
	for k, v := range selector {
		if labels[k] != v {
			return false
		}
	}
	return true
}

func (s *Server) podUsage(ctx context.Context, namespace, name string) (int64, int64, int64) {
	if s.metrics() == nil {
		return 0, 0, 0
	}
	metric, err := s.metrics().MetricsV1beta1().PodMetricses(namespace).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		return 0, 0, 0
	}
	var cpu int64
	var mem int64
	var storage int64
	for _, c := range metric.Containers {
		cpu += toMilliCPU(c.Usage.Cpu())
		mem += toMiMemory(c.Usage.Memory())
		if st, ok := c.Usage[corev1.ResourceEphemeralStorage]; ok {
			storage += toMiStorage(&st)
		}
	}
	return cpu, mem, storage
}

var wsUpgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

type execMessage struct {
	Type string `json:"type"`
	Data string `json:"data,omitempty"`
	Rows uint16 `json:"rows,omitempty"`
	Cols uint16 `json:"cols,omitempty"`
}

type execStream struct {
	conn *websocket.Conn
	mu   sync.Mutex
}

func (s *execStream) stdout() io.Writer {
	return &wsWriter{stream: s, kind: "stdout"}
}

func (s *execStream) stderr() io.Writer {
	return &wsWriter{stream: s, kind: "stderr"}
}

type wsWriter struct {
	stream *execStream
	kind   string
}

func (w *wsWriter) Write(p []byte) (int, error) {
	w.stream.mu.Lock()
	defer w.stream.mu.Unlock()
	err := w.stream.conn.WriteJSON(execMessage{Type: w.kind, Data: string(p)})
	if err != nil {
		return 0, err
	}
	return len(p), nil
}

func readExecMessages(conn *websocket.Conn, stdin *io.PipeWriter, sizeCh chan<- remotecommand.TerminalSize) {
	defer stdin.Close()
	for {
		var msg execMessage
		if err := conn.ReadJSON(&msg); err != nil {
			return
		}
		switch msg.Type {
		case "stdin":
			if msg.Data != "" {
				_, _ = stdin.Write([]byte(msg.Data))
			}
		case "resize":
			select {
			case sizeCh <- remotecommand.TerminalSize{Width: msg.Cols, Height: msg.Rows}:
			default:
			}
		}
	}
}

type sizeQueue struct {
	ch <-chan remotecommand.TerminalSize
}

func (s sizeQueue) Next() *remotecommand.TerminalSize {
	size, ok := <-s.ch
	if !ok {
		return nil
	}
	return &size
}

func parseExecCommand(r *http.Request) []string {
	if values, ok := r.URL.Query()["command"]; ok && len(values) > 0 {
		return values
	}
	if cmd := r.URL.Query().Get("cmd"); cmd != "" {
		return strings.Fields(cmd)
	}
	return nil
}

func ownerKind(pod corev1.Pod) string {
	if len(pod.OwnerReferences) == 0 {
		return "Pod"
	}
	owner := pod.OwnerReferences[0]
	if owner.Kind == "ReplicaSet" {
		if _, ok := inferDeploymentName(owner.Name); ok {
			return "Deployment"
		}
	}
	return owner.Kind
}

func ownerName(pod corev1.Pod) string {
	if len(pod.OwnerReferences) == 0 {
		return pod.Name
	}
	owner := pod.OwnerReferences[0]
	if owner.Kind == "ReplicaSet" {
		if name, ok := inferDeploymentName(owner.Name); ok {
			return name
		}
	}
	return owner.Name
}

func inferDeploymentName(replicaSet string) (string, bool) {
	idx := strings.LastIndex(replicaSet, "-")
	if idx <= 0 || idx == len(replicaSet)-1 {
		return "", false
	}
	suffix := replicaSet[idx+1:]
	if len(suffix) < 9 || len(suffix) > 10 {
		return "", false
	}
	for _, r := range suffix {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			continue
		}
		return "", false
	}
	return replicaSet[:idx], true
}
