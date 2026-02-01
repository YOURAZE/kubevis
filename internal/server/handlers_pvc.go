package server

import (
	"fmt"
	"net/http"
	"strings"

	corev1 "k8s.io/api/core/v1"
	apierrors "k8s.io/apimachinery/pkg/api/errors"
	"k8s.io/apimachinery/pkg/api/resource"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/httpx"
)

type PVCItem struct {
	Namespace string `json:"namespace"`
	Name      string `json:"name"`
	Status    string `json:"status"`
	Storage   string `json:"storage"`
	Class     string `json:"storage_class"`
	Access    string `json:"access_modes"`
	Age       string `json:"age"`
}

type PVCRequest struct {
	Namespace    string   `json:"namespace"`
	Name         string   `json:"name"`
	StorageClass string   `json:"storage_class"`
	Size         string   `json:"size"`
	AccessModes  []string `json:"access_modes"`
}

type PVItem struct {
	Name     string `json:"name"`
	Status   string `json:"status"`
	Storage  string `json:"storage"`
	Class    string `json:"storage_class"`
	Access   string `json:"access_modes"`
	Reclaim  string `json:"reclaim_policy"`
	Claim    string `json:"claim"`
	Age      string `json:"age"`
	Path     string `json:"path"`
	VolumeMode string `json:"volume_mode"`
}

type PVRequest struct {
	Name         string   `json:"name"`
	Size         string   `json:"size"`
	StorageClass string   `json:"storage_class"`
	AccessModes  []string `json:"access_modes"`
	ReclaimPolicy string  `json:"reclaim_policy"`
	Path         string   `json:"path"`
}

func (s *Server) handlePVCs(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	query := strings.ToLower(r.URL.Query().Get("q"))
	items := make([]PVCItem, 0)
	if namespace == "" || namespace == "all" {
		nsList, err := s.kube().CoreV1().Namespaces().List(ctx, metav1.ListOptions{})
		if err != nil {
			if apierrors.IsForbidden(err) {
				namespace = "default"
			} else {
				httpx.RespondError(w, http.StatusInternalServerError, err.Error())
				return
			}
		} else {
			for _, ns := range nsList.Items {
				pvcs, err := s.kube().CoreV1().PersistentVolumeClaims(ns.Name).List(ctx, metav1.ListOptions{})
				if err != nil {
					if apierrors.IsForbidden(err) {
						continue
					}
					httpx.RespondError(w, http.StatusInternalServerError, err.Error())
					return
				}
				for _, pvc := range pvcs.Items {
					if query != "" && !strings.Contains(strings.ToLower(pvc.Name), query) {
						continue
					}
					storage := ""
					if qty, ok := pvc.Status.Capacity[corev1.ResourceStorage]; ok {
						storage = qty.String()
					}
					class := ""
					if pvc.Spec.StorageClassName != nil {
						class = *pvc.Spec.StorageClassName
					}
					items = append(items, PVCItem{
						Namespace: pvc.Namespace,
						Name:      pvc.Name,
						Status:    string(pvc.Status.Phase),
						Storage:   storage,
						Class:     class,
						Access:    joinAccessModes(pvc.Spec.AccessModes),
						Age:       durationSince(pvc.CreationTimestamp.Time),
					})
				}
			}
			httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
			return
		}
	}

	pvcs, err := s.kube().CoreV1().PersistentVolumeClaims(namespace).List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items = make([]PVCItem, 0, len(pvcs.Items))
	for _, pvc := range pvcs.Items {
		if query != "" && !strings.Contains(strings.ToLower(pvc.Name), query) {
			continue
		}
		storage := ""
		if qty, ok := pvc.Status.Capacity[corev1.ResourceStorage]; ok {
			storage = qty.String()
		}
		class := ""
		if pvc.Spec.StorageClassName != nil {
			class = *pvc.Spec.StorageClassName
		}
		items = append(items, PVCItem{
			Namespace: pvc.Namespace,
			Name:      pvc.Name,
			Status:    string(pvc.Status.Phase),
			Storage:   storage,
			Class:     class,
			Access:    joinAccessModes(pvc.Spec.AccessModes),
			Age:       durationSince(pvc.CreationTimestamp.Time),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handlePVCCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req PVCRequest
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
	qty, err := resource.ParseQuantity(req.Size)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid size")
		return
	}
	modes := parseAccessModes(req.AccessModes)
	pvc := &corev1.PersistentVolumeClaim{
		ObjectMeta: metav1.ObjectMeta{Name: req.Name, Namespace: req.Namespace},
		Spec: corev1.PersistentVolumeClaimSpec{
			AccessModes: modes,
			Resources: corev1.VolumeResourceRequirements{
				Requests: corev1.ResourceList{corev1.ResourceStorage: qty},
			},
		},
	}
	if req.StorageClass != "" {
		pvc.Spec.StorageClassName = &req.StorageClass
	}
	if _, err := s.kube().CoreV1().PersistentVolumeClaims(req.Namespace).Create(ctx, pvc, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	msg := map[string]interface{}{"size": req.Size, "class": req.StorageClass}
	s.writeAudit(r, "create_pvc", "pvc/"+req.Namespace+"/"+req.Name, msg)
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handlePVCUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	var req PVCRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	pvc, err := s.kube().CoreV1().PersistentVolumeClaims(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if req.Size != "" {
		qty, err := resource.ParseQuantity(req.Size)
		if err != nil {
			httpx.RespondError(w, http.StatusBadRequest, "invalid size")
			return
		}
		pvc.Spec.Resources.Requests[corev1.ResourceStorage] = qty
	}
	if req.AccessModes != nil {
		pvc.Spec.AccessModes = parseAccessModes(req.AccessModes)
	}
	if _, err := s.kube().CoreV1().PersistentVolumeClaims(ns).Update(ctx, pvc, metav1.UpdateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "update_pvc", "pvc/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handlePVCDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().PersistentVolumeClaims(ns).Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_pvc", "pvc/"+ns+"/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handlePVCDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	ns := chiParam(r, "ns")
	name := chiParam(r, "name")
	pvc, err := s.kube().CoreV1().PersistentVolumeClaims(ns).Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	storage := ""
	if qty, ok := pvc.Status.Capacity[corev1.ResourceStorage]; ok {
		storage = qty.String()
	}
	class := ""
	if pvc.Spec.StorageClassName != nil {
		class = *pvc.Spec.StorageClassName
	}
	resp := map[string]interface{}{
		"name":          pvc.Name,
		"namespace":     pvc.Namespace,
		"status":        string(pvc.Status.Phase),
		"storage":       storage,
		"storage_class": class,
		"access_modes":  joinAccessModes(pvc.Spec.AccessModes),
		"volume":        pvc.Spec.VolumeName,
	}
	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handlePVs(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	query := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	pvs, err := s.kube().CoreV1().PersistentVolumes().List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	items := make([]PVItem, 0, len(pvs.Items))
	for _, pv := range pvs.Items {
		if query != "" && !strings.Contains(strings.ToLower(pv.Name), query) {
			continue
		}
		storage := ""
		if qty, ok := pv.Spec.Capacity[corev1.ResourceStorage]; ok {
			storage = qty.String()
		}
		class := pv.Spec.StorageClassName
		claim := ""
		if pv.Spec.ClaimRef != nil {
			claim = fmt.Sprintf("%s/%s", pv.Spec.ClaimRef.Namespace, pv.Spec.ClaimRef.Name)
		}
		path := ""
		if pv.Spec.HostPath != nil {
			path = pv.Spec.HostPath.Path
		}
		mode := ""
		if pv.Spec.VolumeMode != nil {
			mode = string(*pv.Spec.VolumeMode)
		}
		items = append(items, PVItem{
			Name:      pv.Name,
			Status:    string(pv.Status.Phase),
			Storage:   storage,
			Class:     class,
			Access:    joinAccessModes(pv.Spec.AccessModes),
			Reclaim:   string(pv.Spec.PersistentVolumeReclaimPolicy),
			Claim:     claim,
			Age:       durationSince(pv.CreationTimestamp.Time),
			Path:      path,
			VolumeMode: mode,
		})
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handlePVCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	var req PVRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	qty, err := resource.ParseQuantity(req.Size)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "invalid size")
		return
	}
	path := strings.TrimSpace(req.Path)
	if path == "" {
		path = fmt.Sprintf("/data/kubevis/pv/%s", req.Name)
	}
	modes := parseAccessModes(req.AccessModes)
	reclaim := parseReclaimPolicy(req.ReclaimPolicy)
	volumeMode := corev1.PersistentVolumeFilesystem
	pv := &corev1.PersistentVolume{
		ObjectMeta: metav1.ObjectMeta{Name: req.Name},
		Spec: corev1.PersistentVolumeSpec{
			Capacity: corev1.ResourceList{
				corev1.ResourceStorage: qty,
			},
			AccessModes:                   modes,
			PersistentVolumeReclaimPolicy: reclaim,
			StorageClassName:              req.StorageClass,
			VolumeMode:                    &volumeMode,
			PersistentVolumeSource: corev1.PersistentVolumeSource{
				HostPath: &corev1.HostPathVolumeSource{
					Path: path,
				},
			},
		},
	}
	if _, err := s.kube().CoreV1().PersistentVolumes().Create(ctx, pv, metav1.CreateOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_pv", "pv/"+req.Name, map[string]interface{}{"size": req.Size, "class": req.StorageClass, "path": path})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handlePVDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	ctx := r.Context()
	name := chiParam(r, "name")
	if err := s.kube().CoreV1().PersistentVolumes().Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "delete_pv", "pv/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handlePVDetail(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	name := chiParam(r, "name")
	pv, err := s.kube().CoreV1().PersistentVolumes().Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	storage := ""
	if qty, ok := pv.Spec.Capacity[corev1.ResourceStorage]; ok {
		storage = qty.String()
	}
	class := pv.Spec.StorageClassName
	claim := ""
	if pv.Spec.ClaimRef != nil {
		claim = fmt.Sprintf("%s/%s", pv.Spec.ClaimRef.Namespace, pv.Spec.ClaimRef.Name)
	}
	path := ""
	if pv.Spec.HostPath != nil {
		path = pv.Spec.HostPath.Path
	}
	mode := ""
	if pv.Spec.VolumeMode != nil {
		mode = string(*pv.Spec.VolumeMode)
	}
	resp := map[string]interface{}{
		"name":           pv.Name,
		"status":         string(pv.Status.Phase),
		"storage":        storage,
		"storage_class":  class,
		"access_modes":   joinAccessModes(pv.Spec.AccessModes),
		"reclaim_policy": string(pv.Spec.PersistentVolumeReclaimPolicy),
		"claim":          claim,
		"path":           path,
		"volume_mode":    mode,
	}
	httpx.RespondJSON(w, http.StatusOK, resp)
}

func parseReclaimPolicy(value string) corev1.PersistentVolumeReclaimPolicy {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "delete":
		return corev1.PersistentVolumeReclaimDelete
	case "recycle":
		return corev1.PersistentVolumeReclaimRecycle
	default:
		return corev1.PersistentVolumeReclaimRetain
	}
}

func parseAccessModes(values []string) []corev1.PersistentVolumeAccessMode {
	out := make([]corev1.PersistentVolumeAccessMode, 0, len(values))
	for _, v := range values {
		switch strings.ToUpper(v) {
		case "RWO", "READWRITEONCE":
			out = append(out, corev1.ReadWriteOnce)
		case "ROX", "READONLYMANY":
			out = append(out, corev1.ReadOnlyMany)
		case "RWX", "READWRITEMANY":
			out = append(out, corev1.ReadWriteMany)
		case "RWOP", "READWRITEONCEPOD":
			out = append(out, corev1.ReadWriteOncePod)
		}
	}
	if len(out) == 0 {
		out = append(out, corev1.ReadWriteOnce)
	}
	return out
}

func joinAccessModes(modes []corev1.PersistentVolumeAccessMode) string {
	parts := make([]string, 0, len(modes))
	for _, mode := range modes {
		parts = append(parts, string(mode))
	}
	return strings.Join(parts, ",")
}
