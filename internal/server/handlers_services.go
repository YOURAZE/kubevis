package server

import (
	"fmt"
	corev1 "k8s.io/api/core/v1"
	netv1 "k8s.io/api/networking/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/util/intstr"
	"net/http"
	"strings"

	"kubevis/internal/httpx"
)

type ServiceItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	ClusterIP string `json:"cluster_ip"`
	Ports     string `json:"ports"`
	Age       string `json:"age"`
}

type IngressItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Hosts     string `json:"hosts"`
	Age       string `json:"age"`
}

type ConfigMapItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Age       string `json:"age"`
}

type SecretItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Type      string `json:"type"`
	Age       string `json:"age"`
}

func (s *Server) handleServices(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	query := strings.ToLower(r.URL.Query().Get("q"))
	if namespace == "" || namespace == "all" {
		namespace = ""
	}

	services, err := s.kube().CoreV1().Services(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]ServiceItem, 0, len(services.Items))
	for _, svc := range services.Items {
		if query != "" && !strings.Contains(strings.ToLower(svc.Name), query) {
			continue
		}
		items = append(items, ServiceItem{
			Namespace: svc.Namespace,
			Name:      svc.Name,
			Type:      string(svc.Spec.Type),
			ClusterIP: svc.Spec.ClusterIP,
			Ports:     joinServicePorts(svc.Spec.Ports),
			Age:       durationSince(svc.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

type ServiceRequest struct {
	Namespace string            `json:"namespace"`
	Name      string            `json:"name"`
	Type      string            `json:"type"`
	Selector  map[string]string `json:"selector"`
	Ports     []ServicePortSpec `json:"ports"`
}

type ServicePortSpec struct {
	Port       int32  `json:"port"`
	TargetPort int32  `json:"target_port"`
	Protocol   string `json:"protocol"`
}

func (s *Server) handleServiceCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req ServiceRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	svc := &corev1.Service{
		ObjectMeta: metav1.ObjectMeta{
			Name:      req.Name,
			Namespace: req.Namespace,
		},
		Spec: corev1.ServiceSpec{
			Selector: req.Selector,
			Type:     normalizeServiceType(req.Type),
			Ports:    toServicePorts(req.Ports),
		},
	}
	if _, err := s.kube().CoreV1().Services(req.Namespace).Create(ctx, svc, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_service", "service/"+req.Namespace+"/"+req.Name, map[string]interface{}{"type": req.Type})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleServiceUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	var req ServiceRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	svc, err := s.kube().CoreV1().Services(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if req.Type != "" {
		svc.Spec.Type = normalizeServiceType(req.Type)
	}
	if req.Selector != nil {
		svc.Spec.Selector = req.Selector
	}
	if len(req.Ports) > 0 {
		svc.Spec.Ports = toServicePorts(req.Ports)
	}
	_, err = s.kube().CoreV1().Services(ns).Update(ctx, svc, metav1.UpdateOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "update_service", "service/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleServiceDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().Services(ns).Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_service", "service/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleServiceDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	svc, err := s.kube().CoreV1().Services(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	pods := []string{}
	if len(svc.Spec.Selector) > 0 {
		podList, _ := s.kube().CoreV1().Pods(ns).List(ctx, metav1.ListOptions{})
		for _, pod := range podList.Items {
			if selectorMatch(svc.Spec.Selector, pod.Labels) {
				pods = append(pods, pod.Name)
			}
		}
	}
	resp := map[string]interface{}{
		"name":       svc.Name,
		"namespace":  svc.Namespace,
		"type":       string(svc.Spec.Type),
		"cluster_ip": svc.Spec.ClusterIP,
		"ports":      joinServicePorts(svc.Spec.Ports),
		"pods":       pods,
	}
	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handleIngresses(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	if namespace == "" {
		namespace = "default"
	}

	ingresses, err := s.kube().NetworkingV1().Ingresses(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]IngressItem, 0, len(ingresses.Items))
	for _, ing := range ingresses.Items {
		items = append(items, IngressItem{
			Namespace: ing.Namespace,
			Name:      ing.Name,
			Hosts:     joinIngressHosts(ing.Spec.Rules),
			Age:       durationSince(ing.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleConfigMaps(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	query := strings.ToLower(r.URL.Query().Get("q"))
	if namespace == "" || namespace == "all" {
		namespace = ""
	}

	cms, err := s.kube().CoreV1().ConfigMaps(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]ConfigMapItem, 0, len(cms.Items))
	for _, cm := range cms.Items {
		if query != "" && !strings.Contains(strings.ToLower(cm.Name), query) {
			continue
		}
		items = append(items, ConfigMapItem{
			Namespace: cm.Namespace,
			Name:      cm.Name,
			Age:       durationSince(cm.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleSecrets(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	query := strings.ToLower(r.URL.Query().Get("q"))
	if namespace == "" || namespace == "all" {
		namespace = ""
	}

	secrets, err := s.kube().CoreV1().Secrets(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]SecretItem, 0, len(secrets.Items))
	for _, sec := range secrets.Items {
		if query != "" && !strings.Contains(strings.ToLower(sec.Name), query) {
			continue
		}
		items = append(items, SecretItem{
			Namespace: sec.Namespace,
			Name:      sec.Name,
			Type:      string(sec.Type),
			Age:       durationSince(sec.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func joinServicePorts(ports []corev1.ServicePort) string {
	parts := make([]string, 0, len(ports))
	for _, p := range ports {
		parts = append(parts, fmt.Sprintf("%d/%s", p.Port, strings.ToLower(string(p.Protocol))))
	}
	return strings.Join(parts, ",")
}

type ConfigMapRequest struct {
	Namespace string            `json:"namespace"`
	Name      string            `json:"name"`
	Data      map[string]string `json:"data"`
}

func (s *Server) handleConfigMapCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req ConfigMapRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	cm := &corev1.ConfigMap{
		ObjectMeta: metav1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
		Data:       req.Data,
	}
	if _, err := s.kube().CoreV1().ConfigMaps(req.Namespace).Create(ctx, cm, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_configmap", "configmap/"+req.Namespace+"/"+req.Name, nil)
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleConfigMapUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	var req ConfigMapRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	cm, err := s.kube().CoreV1().ConfigMaps(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if req.Data != nil {
		cm.Data = req.Data
	}
	if _, err := s.kube().CoreV1().ConfigMaps(ns).Update(ctx, cm, metav1.UpdateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "update_configmap", "configmap/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleConfigMapDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().ConfigMaps(ns).Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_configmap", "configmap/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleConfigMapDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	cm, err := s.kube().CoreV1().ConfigMaps(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"name":      cm.Name,
		"namespace": cm.Namespace,
		"data":      cm.Data,
	})
}

type SecretRequest struct {
	Namespace string            `json:"namespace"`
	Name      string            `json:"name"`
	Type      string            `json:"type"`
	Data      map[string]string `json:"data"`
}

func (s *Server) handleSecretCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req SecretRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	secret := &corev1.Secret{
		ObjectMeta: metav1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
		Type:       corev1.SecretType(req.Type),
		StringData: req.Data,
	}
	if _, err := s.kube().CoreV1().Secrets(req.Namespace).Create(ctx, secret, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_secret", "secret/"+req.Namespace+"/"+req.Name, nil)
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleSecretUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	var req SecretRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	secret, err := s.kube().CoreV1().Secrets(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if req.Type != "" {
		secret.Type = corev1.SecretType(req.Type)
	}
	if req.Data != nil {
		secret.StringData = req.Data
	}
	if _, err := s.kube().CoreV1().Secrets(ns).Update(ctx, secret, metav1.UpdateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "update_secret", "secret/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleSecretDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().Secrets(ns).Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_secret", "secret/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleSecretDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	secret, err := s.kube().CoreV1().Secrets(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"name":      secret.Name,
		"namespace": secret.Namespace,
		"type":      string(secret.Type),
	})
}

func toServicePorts(ports []ServicePortSpec) []corev1.ServicePort {
	out := make([]corev1.ServicePort, 0, len(ports))
	for _, p := range ports {
		proto := corev1.ProtocolTCP
		if strings.ToUpper(p.Protocol) == "UDP" {
			proto = corev1.ProtocolUDP
		}
		target := intstr.FromInt(int(p.Port))
		if p.TargetPort > 0 {
			target = intstr.FromInt(int(p.TargetPort))
		}
		out = append(out, corev1.ServicePort{
			Port:       p.Port,
			TargetPort: target,
			Protocol:   proto,
		})
	}
	return out
}

func joinIngressHosts(rules []netv1.IngressRule) string {
	parts := make([]string, 0, len(rules))
	for _, rule := range rules {
		parts = append(parts, rule.Host)
	}
	return strings.Join(parts, ",")
}
