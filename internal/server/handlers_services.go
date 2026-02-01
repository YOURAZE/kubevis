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
	Selector  map[string]string `json:"selector,omitempty"`
}

type IngressItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Hosts     string `json:"hosts"`
	Age       string `json:"age"`
}

type IngressClassItem struct {
	Name string `json:"name"`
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
			Selector:  svc.Spec.Selector,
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
	Name       string `json:"name"`
	Port       int32  `json:"port"`
	TargetPort int32  `json:"target_port"`
	Protocol   string `json:"protocol"`
	NodePort   int32  `json:"node_port"`
}

type IngressRequest struct {
	Namespace    string              `json:"namespace"`
	Name         string              `json:"name"`
	IngressClass string              `json:"ingress_class"`
	Rules        []IngressRuleSpec   `json:"rules"`
	TLS          []IngressTLSSpec    `json:"tls"`
}

type IngressRuleSpec struct {
	Host  string             `json:"host"`
	Paths []IngressPathSpec  `json:"paths"`
}

type IngressPathSpec struct {
	Path     string `json:"path"`
	PathType string `json:"path_type"`
	Service  string `json:"service"`
	Port     int32  `json:"port"`
	PortName string `json:"port_name,omitempty"`
}

type IngressTLSSpec struct {
	Hosts      []string `json:"hosts"`
	SecretName string   `json:"secret_name"`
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
		"name":         svc.Name,
		"namespace":    svc.Namespace,
		"type":         string(svc.Spec.Type),
		"cluster_ip":   svc.Spec.ClusterIP,
		"ports":        joinServicePorts(svc.Spec.Ports),
		"ports_detail": buildServicePortDetail(svc.Spec.Ports),
		"selector":     svc.Spec.Selector,
		"pods":         pods,
	}
	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handleIngresses(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	if namespace == "" {
		namespace = "default"
	}
	if namespace == "all" {
		namespace = metav1.NamespaceAll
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

func (s *Server) handleIngressDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := chiParam(r, "ns")
	name := chiParam(r, "name")
	if namespace == "" {
		namespace = "default"
	}
	ing, err := s.kube().NetworkingV1().Ingresses(namespace).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	rules := make([]IngressRuleSpec, 0, len(ing.Spec.Rules))
	for _, rule := range ing.Spec.Rules {
		spec := IngressRuleSpec{Host: rule.Host}
		if rule.HTTP != nil {
			paths := make([]IngressPathSpec, 0, len(rule.HTTP.Paths))
			for _, path := range rule.HTTP.Paths {
				service := ""
				port := int32(0)
				portName := ""
				if path.Backend.Service != nil {
					service = path.Backend.Service.Name
					port = path.Backend.Service.Port.Number
					portName = path.Backend.Service.Port.Name
				} else if path.Backend.Resource != nil {
					service = fmt.Sprintf("%s/%s", path.Backend.Resource.Kind, path.Backend.Resource.Name)
				}
				pathType := ""
				if path.PathType != nil {
					pathType = string(*path.PathType)
				}
				paths = append(paths, IngressPathSpec{
					Path:     path.Path,
					PathType: pathType,
					Service:  service,
					Port:     port,
					PortName: portName,
				})
			}
			spec.Paths = paths
		}
		rules = append(rules, spec)
	}
	tls := make([]IngressTLSSpec, 0, len(ing.Spec.TLS))
	for _, item := range ing.Spec.TLS {
		tls = append(tls, IngressTLSSpec{
			Hosts:      item.Hosts,
			SecretName: item.SecretName,
		})
	}
	className := ""
	if ing.Spec.IngressClassName != nil {
		className = *ing.Spec.IngressClassName
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"namespace": ing.Namespace,
		"name":      ing.Name,
		"class":     className,
		"rules":     rules,
		"tls":       tls,
		"age":       durationSince(ing.CreationTimestamp.Time),
	})
}

func (s *Server) handleIngressClasses(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	classes, err := s.kube().NetworkingV1().IngressClasses().List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	items := make([]IngressClassItem, 0, len(classes.Items))
	for _, cls := range classes.Items {
		items = append(items, IngressClassItem{Name: cls.Name})
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func normalizeIngressPathType(value string) *netv1.PathType {
	v := strings.ToLower(strings.TrimSpace(value))
	switch v {
	case "exact", "exactmatch", "精确匹配":
		pt := netv1.PathTypeExact
		return &pt
	case "prefix", "前缀匹配", "":
		fallthrough
	default:
		pt := netv1.PathTypePrefix
		return &pt
	}
}

func (s *Server) handleIngressCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req IngressRequest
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
	if len(req.Rules) == 0 {
		httpx.RespondError(w, http.StatusBadRequest, "rules are required")
		return
	}
	rules := make([]netv1.IngressRule, 0, len(req.Rules))
	for _, rule := range req.Rules {
		if rule.Host == "" {
			httpx.RespondError(w, http.StatusBadRequest, "host is required")
			return
		}
		if len(rule.Paths) == 0 {
			httpx.RespondError(w, http.StatusBadRequest, "paths are required")
			return
		}
		paths := make([]netv1.HTTPIngressPath, 0, len(rule.Paths))
		for _, p := range rule.Paths {
			if p.Path == "" || p.Service == "" || p.Port == 0 {
				httpx.RespondError(w, http.StatusBadRequest, "path, service and port are required")
				return
			}
			paths = append(paths, netv1.HTTPIngressPath{
				Path:     p.Path,
				PathType: normalizeIngressPathType(p.PathType),
				Backend: netv1.IngressBackend{
					Service: &netv1.IngressServiceBackend{
						Name: p.Service,
						Port: netv1.ServiceBackendPort{Number: p.Port},
					},
				},
			})
		}
		rules = append(rules, netv1.IngressRule{
			Host: rule.Host,
			IngressRuleValue: netv1.IngressRuleValue{
				HTTP: &netv1.HTTPIngressRuleValue{Paths: paths},
			},
		})
	}
	tls := make([]netv1.IngressTLS, 0, len(req.TLS))
	for _, t := range req.TLS {
		if t.SecretName == "" || len(t.Hosts) == 0 {
			httpx.RespondError(w, http.StatusBadRequest, "tls hosts and secret are required")
			return
		}
		tls = append(tls, netv1.IngressTLS{
			Hosts:      t.Hosts,
			SecretName: t.SecretName,
		})
	}
	ing := &netv1.Ingress{
		ObjectMeta: metav1.ObjectMeta{
			Name:      req.Name,
			Namespace: req.Namespace,
		},
		Spec: netv1.IngressSpec{
			IngressClassName: nil,
			Rules:            rules,
			TLS:              tls,
		},
	}
	if req.IngressClass != "" {
		ing.Spec.IngressClassName = &req.IngressClass
	}
	if _, err := s.kube().NetworkingV1().Ingresses(req.Namespace).Create(ctx, ing, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_ingress", "ingress/"+req.Namespace+"/"+req.Name, map[string]interface{}{"class": req.IngressClass})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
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
	typeFilter := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("type")))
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
		if typeFilter != "" {
			desired := typeFilter
			if desired == "tls" {
				desired = "kubernetes.io/tls"
			}
			if strings.ToLower(string(sec.Type)) != desired {
				continue
			}
		}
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
	data := map[string]string{}
	for k, v := range secret.Data {
		data[k] = string(v)
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"name":      secret.Name,
		"namespace": secret.Namespace,
		"type":      string(secret.Type),
		"data":      data,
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
		svcPort := corev1.ServicePort{
			Name:       p.Name,
			Port:       p.Port,
			TargetPort: target,
			Protocol:   proto,
		}
		if p.NodePort > 0 {
			svcPort.NodePort = p.NodePort
		}
		out = append(out, svcPort)
	}
	return out
}

func buildServicePortDetail(ports []corev1.ServicePort) []ServicePortSpec {
	out := make([]ServicePortSpec, 0, len(ports))
	for _, p := range ports {
		target := int32(0)
		if p.TargetPort.Type == intstr.Int {
			target = p.TargetPort.IntVal
		}
		out = append(out, ServicePortSpec{
			Name:       p.Name,
			Port:       p.Port,
			TargetPort: target,
			Protocol:   string(p.Protocol),
			NodePort:   p.NodePort,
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
