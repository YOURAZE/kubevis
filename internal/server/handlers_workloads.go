package server

import (
	"net/http"
	"strings"

	appsv1 "k8s.io/api/apps/v1"
	batchv1 "k8s.io/api/batch/v1"
	corev1 "k8s.io/api/core/v1"
	"k8s.io/apimachinery/pkg/api/resource"
	"k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/util/intstr"
	"sigs.k8s.io/yaml"

	"kubevis/internal/httpx"
)

type DeploymentItem struct {
	Namespace string   `json:"namespace"`
	Name      string   `json:"name"`
	Replicas  int32    `json:"replicas"`
	Ready     int32    `json:"ready"`
	Images    []string `json:"images"`
	Age       string   `json:"age"`
}

type DeploymentCreateRequest struct {
	Namespace     string            `json:"namespace"`
	Name          string            `json:"name"`
	Replicas      *int32            `json:"replicas"`
	Image         string            `json:"image"`
	ContainerName string            `json:"container_name"`
	Port          *int32            `json:"port"`
	ServiceType   string            `json:"service_type"`
	Env           map[string]string `json:"env"`
	Requests      map[string]string `json:"requests"`
	Limits        map[string]string `json:"limits"`
}

type WorkloadCreateRequest struct {
	Type        string            `json:"type"`
	Namespace   string            `json:"namespace"`
	Name        string            `json:"name"`
	Image       string            `json:"image"`
	Replicas    *int32            `json:"replicas"`
	Schedule    string            `json:"schedule"`
	Port        *int32            `json:"port"`
	ServiceType string            `json:"service_type"`
	Env         map[string]string `json:"env"`
	Requests    map[string]string `json:"requests"`
	Limits      map[string]string `json:"limits"`
	ConfigMaps  []string          `json:"configmaps"`
	Secrets     []string          `json:"secrets"`
	PVCs        []VolumeMountSpec `json:"pvcs"`
}

type VolumeMountSpec struct {
	ClaimName string `json:"claim_name"`
	MountPath string `json:"mount_path"`
}

type ScaleRequest struct {
	Replicas int32 `json:"replicas"`
}

type ImageUpdateRequest struct {
	Container string `json:"container"`
	Image     string `json:"image"`
}

func (s *Server) handleDeployments(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	if namespace == "" {
		namespace = "default"
	}

	deployments, err := s.kube().AppsV1().Deployments(namespace).List(ctx, v1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]DeploymentItem, 0, len(deployments.Items))
	for _, dep := range deployments.Items {
		images := make([]string, 0)
		for _, c := range dep.Spec.Template.Spec.Containers {
			images = append(images, c.Image)
		}
		items = append(items, DeploymentItem{
			Namespace: dep.Namespace,
			Name:      dep.Name,
			Replicas:  *dep.Spec.Replicas,
			Ready:     dep.Status.ReadyReplicas,
			Images:    images,
			Age:       durationSince(dep.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleDeploymentCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()

	preview := r.URL.Query().Get("preview") == "true"

	var req DeploymentCreateRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	if req.Name == "" || req.Image == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and image are required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	if req.ContainerName == "" {
		req.ContainerName = req.Name
	}

	replicas := int32(1)
	if req.Replicas != nil {
		replicas = *req.Replicas
	}

	container := corev1.Container{
		Name:  req.ContainerName,
		Image: req.Image,
	}

	if req.Port != nil && *req.Port > 0 {
		container.Ports = []corev1.ContainerPort{{ContainerPort: *req.Port}}
	}

	if len(req.Env) > 0 {
		for k, v := range req.Env {
			container.Env = append(container.Env, corev1.EnvVar{Name: k, Value: v})
		}
	}

	container.Resources = corev1.ResourceRequirements{
		Requests: toResourceList(req.Requests),
		Limits:   toResourceList(req.Limits),
	}

	deployment := &appsv1.Deployment{
		ObjectMeta: v1.ObjectMeta{
			Name:      req.Name,
			Namespace: req.Namespace,
		},
		Spec: appsv1.DeploymentSpec{
			Replicas: &replicas,
			Selector: &v1.LabelSelector{MatchLabels: map[string]string{"app": req.Name}},
			Template: corev1.PodTemplateSpec{
				ObjectMeta: v1.ObjectMeta{Labels: map[string]string{"app": req.Name}},
				Spec:       corev1.PodSpec{Containers: []corev1.Container{container}},
			},
		},
	}

	var service *corev1.Service
	if req.Port != nil && *req.Port > 0 {
		svcType := corev1.ServiceTypeClusterIP
		if req.ServiceType != "" {
			svcType = normalizeServiceType(req.ServiceType)
		}
		service = &corev1.Service{
			ObjectMeta: v1.ObjectMeta{
				Name:      req.Name,
				Namespace: req.Namespace,
				Labels:    map[string]string{"app": req.Name},
			},
			Spec: corev1.ServiceSpec{
				Selector: map[string]string{"app": req.Name},
				Type:     svcType,
				Ports: []corev1.ServicePort{{
					Port:       *req.Port,
					TargetPort: intstr.FromInt(int(*req.Port)),
				}},
			},
		}
	}

	if preview {
		payload, _ := yaml.Marshal(deployment)
		if service != nil {
			servicePayload, _ := yaml.Marshal(service)
			payload = append(payload, []byte("\n---\n")...)
			payload = append(payload, servicePayload...)
		}
		httpx.RespondJSON(w, http.StatusOK, map[string]string{"yaml": string(payload)})
		return
	}

	created, err := s.kube().AppsV1().Deployments(req.Namespace).Create(ctx, deployment, v1.CreateOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	if service != nil {
		if _, err := s.kube().CoreV1().Services(req.Namespace).Create(ctx, service, v1.CreateOptions{}); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	}

	s.writeAudit(r, "create_deployment", "deployment/"+created.Namespace+"/"+created.Name, map[string]interface{}{"image": req.Image, "replicas": replicas})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleDeploymentScale(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()

	ns := chiParam(r, "ns")
	name := chiParam(r, "name")

	var req ScaleRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	scale, err := s.kube().AppsV1().Deployments(ns).GetScale(ctx, name, v1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	scale.Spec.Replicas = req.Replicas

	_, err = s.kube().AppsV1().Deployments(ns).UpdateScale(ctx, name, scale, v1.UpdateOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "scale_deployment", "deployment/"+ns+"/"+name, map[string]interface{}{"replicas": req.Replicas})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "scaled"})
}

func (s *Server) handleDeploymentImage(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()

	ns := chiParam(r, "ns")
	name := chiParam(r, "name")

	var req ImageUpdateRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	deployment, err := s.kube().AppsV1().Deployments(ns).Get(ctx, name, v1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	updated := false
	for i, c := range deployment.Spec.Template.Spec.Containers {
		if req.Container == "" || c.Name == req.Container {
			deployment.Spec.Template.Spec.Containers[i].Image = req.Image
			updated = true
			break
		}
	}
	if !updated {
		httpx.RespondError(w, http.StatusBadRequest, "container not found")
		return
	}

	_, err = s.kube().AppsV1().Deployments(ns).Update(ctx, deployment, v1.UpdateOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "update_image", "deployment/"+ns+"/"+name, map[string]interface{}{"image": req.Image})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleDeploymentRollback(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	httpx.RespondError(w, http.StatusNotImplemented, "rollback requires access to revision history; use kubectl rollout undo or integrate a rollout controller")
}

func (s *Server) handleWorkloadCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req WorkloadCreateRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" || req.Image == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and image are required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	if req.Type == "" {
		req.Type = "deployment"
	}
	replicas := int32(1)
	if req.Replicas != nil {
		replicas = *req.Replicas
	}

	container := corev1.Container{
		Name:  req.Name,
		Image: req.Image,
	}
	if req.Port != nil && *req.Port > 0 {
		container.Ports = []corev1.ContainerPort{{ContainerPort: *req.Port}}
	}
	if len(req.Env) > 0 {
		for k, v := range req.Env {
			container.Env = append(container.Env, corev1.EnvVar{Name: k, Value: v})
		}
	}
	if len(req.ConfigMaps) > 0 || len(req.Secrets) > 0 {
		container.EnvFrom = append(container.EnvFrom, toEnvFrom(req.ConfigMaps, req.Secrets)...)
	}
	container.Resources = corev1.ResourceRequirements{
		Requests: toResourceList(req.Requests),
		Limits:   toResourceList(req.Limits),
	}

	volumes := []corev1.Volume{}
	for _, pvc := range req.PVCs {
		if pvc.ClaimName == "" || pvc.MountPath == "" {
			continue
		}
		volName := "pvc-" + strings.ReplaceAll(pvc.ClaimName, ".", "-")
		volumes = append(volumes, corev1.Volume{
			Name: volName,
			VolumeSource: corev1.VolumeSource{
				PersistentVolumeClaim: &corev1.PersistentVolumeClaimVolumeSource{ClaimName: pvc.ClaimName},
			},
		})
		container.VolumeMounts = append(container.VolumeMounts, corev1.VolumeMount{
			Name:      volName,
			MountPath: pvc.MountPath,
		})
	}

	podSpec := corev1.PodSpec{
		Containers: []corev1.Container{container},
		Volumes:    volumes,
	}

	switch strings.ToLower(req.Type) {
	case "statefulset":
		sts := &appsv1.StatefulSet{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
			Spec: appsv1.StatefulSetSpec{
				Replicas:    &replicas,
				Selector:    &v1.LabelSelector{MatchLabels: map[string]string{"app": req.Name}},
				ServiceName: req.Name,
				Template: corev1.PodTemplateSpec{
					ObjectMeta: v1.ObjectMeta{Labels: map[string]string{"app": req.Name}},
					Spec:       podSpec,
				},
			},
		}
		if _, err := s.kube().AppsV1().StatefulSets(req.Namespace).Create(ctx, sts, v1.CreateOptions{}); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	case "cronjob", "crontab":
		if req.Schedule == "" {
			httpx.RespondError(w, http.StatusBadRequest, "schedule is required for cronjob")
			return
		}
		cj := &batchv1.CronJob{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
			Spec: batchv1.CronJobSpec{
				Schedule: req.Schedule,
				JobTemplate: batchv1.JobTemplateSpec{
					Spec: batchv1.JobSpec{
						Template: corev1.PodTemplateSpec{
							ObjectMeta: v1.ObjectMeta{Labels: map[string]string{"app": req.Name}},
							Spec:       podSpec,
						},
					},
				},
			},
		}
		if _, err := s.kube().BatchV1().CronJobs(req.Namespace).Create(ctx, cj, v1.CreateOptions{}); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	default:
		deployment := &appsv1.Deployment{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
			Spec: appsv1.DeploymentSpec{
				Replicas: &replicas,
				Selector: &v1.LabelSelector{MatchLabels: map[string]string{"app": req.Name}},
				Template: corev1.PodTemplateSpec{
					ObjectMeta: v1.ObjectMeta{Labels: map[string]string{"app": req.Name}},
					Spec:       podSpec,
				},
			},
		}
		if _, err := s.kube().AppsV1().Deployments(req.Namespace).Create(ctx, deployment, v1.CreateOptions{}); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	}

	if req.Port != nil && *req.Port > 0 {
		svcType := normalizeServiceType(req.ServiceType)
		service := &corev1.Service{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace, Labels: map[string]string{"app": req.Name}},
			Spec: corev1.ServiceSpec{
				Selector: map[string]string{"app": req.Name},
				Type:     svcType,
				Ports: []corev1.ServicePort{{
					Port:       *req.Port,
					TargetPort: intstr.FromInt(int(*req.Port)),
				}},
			},
		}
		_, _ = s.kube().CoreV1().Services(req.Namespace).Create(ctx, service, v1.CreateOptions{})
	}

	s.writeAudit(r, "create_workload", "workload/"+req.Namespace+"/"+req.Name, map[string]interface{}{"type": req.Type})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func toEnvFrom(configmaps, secrets []string) []corev1.EnvFromSource {
	out := make([]corev1.EnvFromSource, 0)
	for _, cm := range configmaps {
		if cm == "" {
			continue
		}
		out = append(out, corev1.EnvFromSource{ConfigMapRef: &corev1.ConfigMapEnvSource{LocalObjectReference: corev1.LocalObjectReference{Name: cm}}})
	}
	for _, sec := range secrets {
		if sec == "" {
			continue
		}
		out = append(out, corev1.EnvFromSource{SecretRef: &corev1.SecretEnvSource{LocalObjectReference: corev1.LocalObjectReference{Name: sec}}})
	}
	return out
}

func toResourceList(values map[string]string) corev1.ResourceList {
	list := corev1.ResourceList{}
	for k, v := range values {
		if v == "" {
			continue
		}
		qty, err := resource.ParseQuantity(v)
		if err != nil {
			continue
		}
		list[corev1.ResourceName(k)] = qty
	}
	return list
}

func normalizeServiceType(value string) corev1.ServiceType {
	switch strings.ToLower(value) {
	case "clusterip":
		return corev1.ServiceTypeClusterIP
	case "nodeport":
		return corev1.ServiceTypeNodePort
	case "loadbalancer":
		return corev1.ServiceTypeLoadBalancer
	case "externalname":
		return corev1.ServiceTypeExternalName
	default:
		return corev1.ServiceTypeClusterIP
	}
}
