package server

import (
	"io"
	"net/http"
	"os"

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
	s.writeAudit(r, "helm_chart_delete", "helm/chart", map[string]interface{}{"name": name, "version": version})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}
