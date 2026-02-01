package server

import (
	"fmt"
	"io"
	"net/http"
	"strings"

	appsv1 "k8s.io/api/apps/v1"
	batchv1 "k8s.io/api/batch/v1"
	corev1 "k8s.io/api/core/v1"
	"k8s.io/apimachinery/pkg/api/resource"
	"k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/util/intstr"
	yamlutil "k8s.io/apimachinery/pkg/util/yaml"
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
	Status    string   `json:"status"`
	Reason    string   `json:"reason"`
}

type DeploymentCreateRequest struct {
	Namespace       string              `json:"namespace"`
	Name            string              `json:"name"`
	Replicas        *int32              `json:"replicas"`
	Image           string              `json:"image"`
	ContainerName   string              `json:"container_name"`
	Port            *int32              `json:"port"`
	Ports           []ContainerPortSpec `json:"ports"`
	ServiceType     string              `json:"service_type"`
	ImagePullPolicy string              `json:"image_pull_policy"`
	Env             map[string]string   `json:"env"`
	Requests        map[string]string   `json:"requests"`
	Limits          map[string]string   `json:"limits"`
	Labels          map[string]string   `json:"labels"`
	Annotations     map[string]string   `json:"annotations"`
	Description     string              `json:"description"`
}

type WorkloadCreateRequest struct {
	Type            string              `json:"type"`
	Namespace       string              `json:"namespace"`
	Name            string              `json:"name"`
	Image           string              `json:"image"`
	ContainerName   string              `json:"container_name"`
	Replicas        *int32              `json:"replicas"`
	Schedule        string              `json:"schedule"`
	Port            *int32              `json:"port"`
	Ports           []ContainerPortSpec `json:"ports"`
	ServiceType     string              `json:"service_type"`
	ImagePullPolicy string              `json:"image_pull_policy"`
	Env             map[string]string   `json:"env"`
	Requests        map[string]string   `json:"requests"`
	Limits          map[string]string   `json:"limits"`
	ConfigMaps      []string            `json:"configmaps"`
	Secrets         []string            `json:"secrets"`
	PVCs            []VolumeMountSpec   `json:"pvcs"`
	Labels          map[string]string   `json:"labels"`
	Annotations     map[string]string   `json:"annotations"`
	Description     string              `json:"description"`
}

type WorkloadParseRequest struct {
	YAML string `json:"yaml"`
}

type ContainerPortSpec struct {
	Name          string `json:"name"`
	ContainerPort int32  `json:"container_port"`
	Protocol      string `json:"protocol"`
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
	if namespace == "all" {
		namespace = v1.NamespaceAll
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
		status := "progressing"
		reason := ""
		if dep.DeletionTimestamp != nil {
			status = "terminating"
		} else {
			for _, cond := range dep.Status.Conditions {
				if cond.Type == appsv1.DeploymentProgressing && cond.Status == corev1.ConditionFalse && cond.Reason == "ProgressDeadlineExceeded" {
					status = "failed"
					reason = cond.Reason
					break
				}
			}
			if status != "failed" {
				if dep.Status.ReadyReplicas == *dep.Spec.Replicas && *dep.Spec.Replicas > 0 {
					status = "running"
				} else if *dep.Spec.Replicas == 0 {
					status = "scaled"
				} else {
					status = "progressing"
				}
			}
		}
		items = append(items, DeploymentItem{
			Namespace: dep.Namespace,
			Name:      dep.Name,
			Replicas:  *dep.Spec.Replicas,
			Ready:     dep.Status.ReadyReplicas,
			Images:    images,
			Age:       durationSince(dep.CreationTimestamp.Time),
			Status:    status,
			Reason:    reason,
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

	if policy := normalizeImagePullPolicy(req.ImagePullPolicy); policy != "" {
		container.ImagePullPolicy = policy
	}

	ports := toContainerPorts(req.Ports, req.Port)
	if len(ports) > 0 {
		container.Ports = ports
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

	labels := mergeLabels(req.Name, req.Labels)
	annotations := mergeAnnotations(req.Annotations, req.Description)

	deployment := &appsv1.Deployment{
		ObjectMeta: v1.ObjectMeta{
			Name:        req.Name,
			Namespace:   req.Namespace,
			Labels:      labels,
			Annotations: annotations,
		},
		Spec: appsv1.DeploymentSpec{
			Replicas: &replicas,
			Selector: &v1.LabelSelector{MatchLabels: labels},
			Template: corev1.PodTemplateSpec{
				ObjectMeta: v1.ObjectMeta{Labels: labels, Annotations: annotations},
				Spec:       corev1.PodSpec{Containers: []corev1.Container{container}},
			},
		},
	}

	var service *corev1.Service
	if len(ports) > 0 {
		svcType := corev1.ServiceTypeClusterIP
		if req.ServiceType != "" {
			svcType = normalizeServiceType(req.ServiceType)
		}
		service = &corev1.Service{
			ObjectMeta: v1.ObjectMeta{
				Name:        req.Name,
				Namespace:   req.Namespace,
				Labels:      labels,
				Annotations: annotations,
			},
			Spec: corev1.ServiceSpec{
				Selector: labels,
				Type:     svcType,
				Ports:    toServicePortsFromContainer(ports),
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

func (s *Server) handleDeploymentDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	if ns == "" || name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "namespace and name are required")
		return
	}
	if err := s.kube().AppsV1().Deployments(ns).Delete(ctx, name, v1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_deployment", "deployment/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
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
	preview := r.URL.Query().Get("preview") == "true"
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

	if req.ContainerName == "" {
		req.ContainerName = req.Name
	}

	container := corev1.Container{
		Name:  req.ContainerName,
		Image: req.Image,
	}
	if policy := normalizeImagePullPolicy(req.ImagePullPolicy); policy != "" {
		container.ImagePullPolicy = policy
	}
	ports := toContainerPorts(req.Ports, req.Port)
	if len(ports) > 0 {
		container.Ports = ports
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

	labels := mergeLabels(req.Name, req.Labels)
	annotations := mergeAnnotations(req.Annotations, req.Description)

	podSpec := corev1.PodSpec{
		Containers: []corev1.Container{container},
		Volumes:    volumes,
	}

	var workloadObj interface{}
	switch strings.ToLower(req.Type) {
	case "statefulset":
		sts := &appsv1.StatefulSet{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace, Labels: labels, Annotations: annotations},
			Spec: appsv1.StatefulSetSpec{
				Replicas:    &replicas,
				Selector:    &v1.LabelSelector{MatchLabels: labels},
				ServiceName: req.Name,
				Template: corev1.PodTemplateSpec{
					ObjectMeta: v1.ObjectMeta{Labels: labels, Annotations: annotations},
					Spec:       podSpec,
				},
			},
		}
		workloadObj = sts
		if !preview {
			if _, err := s.kube().AppsV1().StatefulSets(req.Namespace).Create(ctx, sts, v1.CreateOptions{}); err != nil {
				httpx.RespondError(w, http.StatusInternalServerError, err.Error())
				return
			}
		}
	case "cronjob", "crontab":
		if req.Schedule == "" {
			httpx.RespondError(w, http.StatusBadRequest, "schedule is required for cronjob")
			return
		}
		cj := &batchv1.CronJob{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace, Labels: labels, Annotations: annotations},
			Spec: batchv1.CronJobSpec{
				Schedule: req.Schedule,
				JobTemplate: batchv1.JobTemplateSpec{
					Spec: batchv1.JobSpec{
						Template: corev1.PodTemplateSpec{
							ObjectMeta: v1.ObjectMeta{Labels: labels, Annotations: annotations},
							Spec:       podSpec,
						},
					},
				},
			},
		}
		workloadObj = cj
		if !preview {
			if _, err := s.kube().BatchV1().CronJobs(req.Namespace).Create(ctx, cj, v1.CreateOptions{}); err != nil {
				httpx.RespondError(w, http.StatusInternalServerError, err.Error())
				return
			}
		}
	default:
		deployment := &appsv1.Deployment{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace, Labels: labels, Annotations: annotations},
			Spec: appsv1.DeploymentSpec{
				Replicas: &replicas,
				Selector: &v1.LabelSelector{MatchLabels: labels},
				Template: corev1.PodTemplateSpec{
					ObjectMeta: v1.ObjectMeta{Labels: labels, Annotations: annotations},
					Spec:       podSpec,
				},
			},
		}
		workloadObj = deployment
		if !preview {
			if _, err := s.kube().AppsV1().Deployments(req.Namespace).Create(ctx, deployment, v1.CreateOptions{}); err != nil {
				httpx.RespondError(w, http.StatusInternalServerError, err.Error())
				return
			}
		}
	}

	var service *corev1.Service
	if len(ports) > 0 {
		svcType := normalizeServiceType(req.ServiceType)
		service = &corev1.Service{
			ObjectMeta: v1.ObjectMeta{Name: req.Name, Namespace: req.Namespace, Labels: labels, Annotations: annotations},
			Spec: corev1.ServiceSpec{
				Selector: labels,
				Type:     svcType,
				Ports:    toServicePortsFromContainer(ports),
			},
		}
		if !preview {
			_, _ = s.kube().CoreV1().Services(req.Namespace).Create(ctx, service, v1.CreateOptions{})
		}
	}

	if preview {
		payload, _ := yaml.Marshal(workloadObj)
		if service != nil {
			servicePayload, _ := yaml.Marshal(service)
			payload = append(payload, []byte("\n---\n")...)
			payload = append(payload, servicePayload...)
		}
		httpx.RespondJSON(w, http.StatusOK, map[string]string{"yaml": string(payload)})
		return
	}

	s.writeAudit(r, "create_workload", "workload/"+req.Namespace+"/"+req.Name, map[string]interface{}{"type": req.Type})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleWorkloadParse(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req WorkloadParseRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	payload, err := parseWorkloadYAML(req.YAML)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, payload)
}

func mergeLabels(name string, extra map[string]string) map[string]string {
	labels := map[string]string{"app": name}
	for k, v := range extra {
		if k == "" {
			continue
		}
		labels[k] = v
	}
	return labels
}

func mergeAnnotations(extra map[string]string, description string) map[string]string {
	annotations := map[string]string{}
	if description != "" {
		annotations["kubesphere.io/description"] = description
	}
	for k, v := range extra {
		if k == "" {
			continue
		}
		annotations[k] = v
	}
	if len(annotations) == 0 {
		return nil
	}
	return annotations
}

func normalizeImagePullPolicy(value string) corev1.PullPolicy {
	switch strings.ToLower(value) {
	case "always":
		return corev1.PullAlways
	case "never":
		return corev1.PullNever
	case "ifnotpresent":
		return corev1.PullIfNotPresent
	default:
		return ""
	}
}

func toContainerPorts(ports []ContainerPortSpec, single *int32) []corev1.ContainerPort {
	out := make([]corev1.ContainerPort, 0)
	for _, p := range ports {
		if p.ContainerPort <= 0 {
			continue
		}
		proto := corev1.ProtocolTCP
		if strings.ToUpper(p.Protocol) == "UDP" {
			proto = corev1.ProtocolUDP
		}
		out = append(out, corev1.ContainerPort{
			Name:          p.Name,
			ContainerPort: p.ContainerPort,
			Protocol:      proto,
		})
	}
	if len(out) == 0 && single != nil && *single > 0 {
		out = append(out, corev1.ContainerPort{ContainerPort: *single})
	}
	return out
}

func toServicePortsFromContainer(ports []corev1.ContainerPort) []corev1.ServicePort {
	out := make([]corev1.ServicePort, 0, len(ports))
	for _, p := range ports {
		target := intstr.FromInt(int(p.ContainerPort))
		out = append(out, corev1.ServicePort{
			Name:       p.Name,
			Port:       p.ContainerPort,
			TargetPort: target,
			Protocol:   p.Protocol,
		})
	}
	return out
}

func parseWorkloadYAML(raw string) (map[string]interface{}, error) {
	decoder := yamlutil.NewYAMLOrJSONDecoder(strings.NewReader(raw), 4096)
	var workload map[string]interface{}
	var service map[string]interface{}
	for {
		doc := map[string]interface{}{}
		err := decoder.Decode(&doc)
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, err
		}
		if len(doc) == 0 {
			continue
		}
		kind := strings.ToLower(getString(doc, "kind"))
		switch kind {
		case "deployment", "statefulset", "cronjob":
			workload = doc
		case "service":
			service = doc
		}
	}
	if workload == nil {
		return nil, fmt.Errorf("未找到工作负载 YAML")
	}

	kind := strings.ToLower(getString(workload, "kind"))
	payload := map[string]interface{}{}
	switch kind {
	case "statefulset":
		payload["type"] = "statefulset"
	case "cronjob":
		payload["type"] = "cronjob"
	default:
		payload["type"] = "deployment"
	}

	metadata := getMap(workload, "metadata")
	name := getString(metadata, "name")
	namespace := getString(metadata, "namespace")
	if namespace == "" {
		namespace = "default"
	}
	payload["name"] = name
	payload["namespace"] = namespace

	labels := toStringMap(firstNonNilMap(
		getMap(workload, "metadata", "labels"),
		getMap(workload, "spec", "template", "metadata", "labels"),
		getMap(workload, "spec", "jobTemplate", "spec", "template", "metadata", "labels"),
	))
	if len(labels) > 0 {
		payload["labels"] = labels
	}

	annotations := toStringMap(firstNonNilMap(
		getMap(workload, "metadata", "annotations"),
		getMap(workload, "spec", "template", "metadata", "annotations"),
		getMap(workload, "spec", "jobTemplate", "spec", "template", "metadata", "annotations"),
	))
	if desc, ok := annotations["kubesphere.io/description"]; ok {
		payload["description"] = desc
		delete(annotations, "kubesphere.io/description")
	}
	if len(annotations) > 0 {
		payload["annotations"] = annotations
	}

	if kind == "cronjob" {
		payload["schedule"] = getString(workload, "spec", "schedule")
	} else {
		if replicas := getInt32(workload, "spec", "replicas"); replicas > 0 {
			payload["replicas"] = replicas
		}
	}

	podSpec := getMap(workload, "spec", "template", "spec")
	if kind == "cronjob" {
		podSpec = getMap(workload, "spec", "jobTemplate", "spec", "template", "spec")
	}
	containers := getSlice(podSpec, "containers")
	if len(containers) == 0 {
		return payload, nil
	}
	container := asStringMap(containers[0])
	payload["container_name"] = getString(container, "name")
	payload["image"] = getString(container, "image")
	pullPolicy := getString(container, "imagePullPolicy")
	if pullPolicy != "" {
		payload["image_pull_policy"] = pullPolicy
	}

	ports := []ContainerPortSpec{}
	for _, item := range getSlice(container, "ports") {
		entry := asStringMap(item)
		port := getInt32(entry, "containerPort")
		if port <= 0 {
			continue
		}
		ports = append(ports, ContainerPortSpec{
			Name:          getString(entry, "name"),
			ContainerPort: port,
			Protocol:      getString(entry, "protocol"),
		})
	}
	if len(ports) > 0 {
		payload["ports"] = ports
	}

	envMap := map[string]string{}
	for _, item := range getSlice(container, "env") {
		entry := asStringMap(item)
		key := getString(entry, "name")
		if key == "" {
			continue
		}
		envMap[key] = getString(entry, "value")
	}
	if len(envMap) > 0 {
		payload["env"] = envMap
	}

	envFrom := getSlice(container, "envFrom")
	configmaps := []string{}
	secrets := []string{}
	for _, item := range envFrom {
		entry := asStringMap(item)
		if cm := getString(entry, "configMapRef", "name"); cm != "" {
			configmaps = append(configmaps, cm)
		}
		if sec := getString(entry, "secretRef", "name"); sec != "" {
			secrets = append(secrets, sec)
		}
	}
	if len(configmaps) > 0 {
		payload["configmaps"] = uniqueStrings(configmaps)
	}
	if len(secrets) > 0 {
		payload["secrets"] = uniqueStrings(secrets)
	}

	requests := toStringMap(getMap(container, "resources", "requests"))
	if len(requests) > 0 {
		payload["requests"] = requests
	}
	limits := toStringMap(getMap(container, "resources", "limits"))
	if len(limits) > 0 {
		payload["limits"] = limits
	}

	volumes := getSlice(podSpec, "volumes")
	volumeClaims := map[string]string{}
	for _, item := range volumes {
		entry := asStringMap(item)
		name := getString(entry, "name")
		claim := getString(entry, "persistentVolumeClaim", "claimName")
		if name != "" && claim != "" {
			volumeClaims[name] = claim
		}
	}
	mounts := []VolumeMountSpec{}
	for _, item := range getSlice(container, "volumeMounts") {
		entry := asStringMap(item)
		volName := getString(entry, "name")
		mountPath := getString(entry, "mountPath")
		claimName := volumeClaims[volName]
		if claimName != "" && mountPath != "" {
			mounts = append(mounts, VolumeMountSpec{ClaimName: claimName, MountPath: mountPath})
		}
	}
	if len(mounts) > 0 {
		payload["pvcs"] = mounts
	}

	if service != nil {
		if svcType := getString(service, "spec", "type"); svcType != "" {
			payload["service_type"] = strings.ToLower(svcType)
		}
	}

	return payload, nil
}

func firstNonNilMap(values ...map[string]interface{}) map[string]interface{} {
	for _, value := range values {
		if value != nil && len(value) > 0 {
			return value
		}
	}
	return nil
}

func asStringMap(value interface{}) map[string]interface{} {
	switch typed := value.(type) {
	case map[string]interface{}:
		return typed
	case map[interface{}]interface{}:
		out := map[string]interface{}{}
		for k, v := range typed {
			if key, ok := k.(string); ok {
				out[key] = v
			}
		}
		return out
	default:
		return nil
	}
}

func getMap(value interface{}, keys ...string) map[string]interface{} {
	current := value
	for _, key := range keys {
		node := asStringMap(current)
		if node == nil {
			return nil
		}
		current = node[key]
	}
	return asStringMap(current)
}

func getSlice(value interface{}, keys ...string) []interface{} {
	current := value
	for _, key := range keys {
		node := asStringMap(current)
		if node == nil {
			return nil
		}
		current = node[key]
	}
	if list, ok := current.([]interface{}); ok {
		return list
	}
	return nil
}

func getString(value interface{}, keys ...string) string {
	current := value
	for _, key := range keys {
		node := asStringMap(current)
		if node == nil {
			return ""
		}
		current = node[key]
	}
	if current == nil {
		return ""
	}
	switch typed := current.(type) {
	case string:
		return typed
	case fmt.Stringer:
		return typed.String()
	default:
		return fmt.Sprint(typed)
	}
}

func getInt32(value interface{}, keys ...string) int32 {
	current := value
	for _, key := range keys {
		node := asStringMap(current)
		if node == nil {
			return 0
		}
		current = node[key]
	}
	switch typed := current.(type) {
	case int:
		return int32(typed)
	case int32:
		return typed
	case int64:
		return int32(typed)
	case float64:
		return int32(typed)
	case float32:
		return int32(typed)
	case string:
		var v int32
		_, _ = fmt.Sscanf(typed, "%d", &v)
		return v
	default:
		return 0
	}
}

func toStringMap(value map[string]interface{}) map[string]string {
	out := map[string]string{}
	for k, v := range value {
		out[k] = fmt.Sprint(v)
	}
	return out
}

func uniqueStrings(values []string) []string {
	seen := map[string]struct{}{}
	out := make([]string, 0, len(values))
	for _, v := range values {
		if v == "" {
			continue
		}
		if _, ok := seen[v]; ok {
			continue
		}
		seen[v] = struct{}{}
		out = append(out, v)
	}
	return out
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
