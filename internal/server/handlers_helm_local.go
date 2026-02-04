package server

import (
	"io"
	"net/http"
	"os"

	"kubevis/internal/helm"
	"kubevis/internal/helmstore"
	"kubevis/internal/httpx"
)

type localChartResponse struct {
	Items []helmstore.ChartItem `json:"items"`
}

type fileUpdateRequest struct {
	Content string `json:"content"`
}

type saveVersionRequest struct {
	NewVersion string `json:"new_version"`
}

type localInstallRequest struct {
	Namespace   string `json:"namespace"`
	ReleaseName string `json:"release_name"`
	Name        string `json:"name"`
	Version     string `json:"version"`
	ValuesYAML  string `json:"values_yaml"`
	Wait        bool   `json:"wait"`
}

func (s *Server) handleHelmChartUpload(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}

	if err := r.ParseMultipartForm(20 << 20); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	file, _, err := r.FormFile("file")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	defer file.Close()

	tmp, err := os.CreateTemp("", "kubevis-chart-*.tgz")
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer os.Remove(tmp.Name())
	defer tmp.Close()

	if _, err := io.Copy(tmp, io.LimitReader(file, 20<<20)); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	name, version, err := s.helmStore.ImportChart(tmp.Name())
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if s.store != nil {
		_ = s.store.UpsertChartVersion(r.Context(), name, version)
	}

	s.writeAudit(r, "helm_chart_upload", "helm/chart", map[string]interface{}{"name": name, "version": version})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"name": name, "version": version})
}

func (s *Server) handleHelmLocalCharts(w http.ResponseWriter, r *http.Request) {
	if s.helmStore == nil {
		httpx.RespondJSON(w, http.StatusOK, localChartResponse{Items: []helmstore.ChartItem{}})
		return
	}
	items, err := s.helmStore.ListCharts()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, localChartResponse{Items: items})
}

func (s *Server) handleHelmLocalFiles(w http.ResponseWriter, r *http.Request) {
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	version := chiParam(r, "version")
	items, err := s.helmStore.ListFiles(name, version)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleHelmLocalFileGet(w http.ResponseWriter, r *http.Request) {
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	version := chiParam(r, "version")
	path := r.URL.Query().Get("path")
	content, err := s.helmStore.ReadFile(name, version, path)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"content": content})
}

func (s *Server) handleHelmLocalFilePut(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	version := chiParam(r, "version")
	path := r.URL.Query().Get("path")

	var req fileUpdateRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmStore.WriteFile(name, version, path, req.Content); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "helm_chart_edit", "helm/chart", map[string]interface{}{"name": name, "version": version, "path": path})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "saved"})
}

func (s *Server) handleHelmLocalSave(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	version := chiParam(r, "version")
	var req saveVersionRequest
	if err := httpx.DecodeJSON(r, &req); err != nil && err != io.EOF {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}

	newVersion, err := s.helmStore.SaveNewVersion(name, version, req.NewVersion)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if s.store != nil {
		_ = s.store.UpsertChartVersion(r.Context(), name, newVersion)
	}

	s.writeAudit(r, "helm_chart_version", "helm/chart", map[string]interface{}{"name": name, "from": version, "to": newVersion})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"version": newVersion})
}

func (s *Server) handleHelmLocalDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	version := chiParam(r, "version")
	if err := s.helmStore.DeleteVersion(name, version); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if s.store != nil {
		_ = s.store.DeleteChartVersion(r.Context(), name, version)
		if !helmChartExists(s.helmStore, name) {
			_ = s.store.DeleteChart(r.Context(), name)
		}
	}
	s.writeAudit(r, "helm_chart_delete", "helm/chart", map[string]interface{}{"name": name, "version": version})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleHelmLocalChartDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm chart store not initialized")
		return
	}
	name := chiParam(r, "name")
	if err := s.helmStore.DeleteChart(name); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if s.store != nil {
		_ = s.store.DeleteChart(r.Context(), name)
	}
	s.writeAudit(r, "helm_chart_delete_all", "helm/chart", map[string]interface{}{"name": name})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleHelmLocalInstall(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmStore == nil || s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req localInstallRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.ReleaseName == "" || req.Name == "" || req.Version == "" {
		httpx.RespondError(w, http.StatusBadRequest, "release_name, name and version are required")
		return
	}
	if req.Namespace == "" {
		req.Namespace = "default"
	}
	chartPath, err := s.helmStore.ResolveLocalChart(req.Name, req.Version)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmManager().Install(helm.InstallRequest{
		Namespace:   req.Namespace,
		ReleaseName: req.ReleaseName,
		Chart:       chartPath,
		ValuesYAML:  req.ValuesYAML,
		Wait:        req.Wait,
	}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "helm_install_local", "helm/release", map[string]interface{}{
		"release": req.ReleaseName,
		"chart":   req.Name,
		"version": req.Version,
	})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "installed"})
}

func helmChartExists(store helmstore.Backend, name string) bool {
	if store == nil || name == "" {
		return false
	}
	items, err := store.ListCharts()
	if err != nil {
		return true
	}
	for _, item := range items {
		if item.Name == name && len(item.Versions) > 0 {
			return true
		}
	}
	return false
}
