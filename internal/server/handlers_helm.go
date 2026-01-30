package server

import (
	"net/http"

	"kubevis/internal/helm"
	"kubevis/internal/httpx"
)

func (s *Server) handleHelmRepos(w http.ResponseWriter, r *http.Request) {
	if s.helmManager() == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []helm.RepoEntry{}})
		return
	}
	repos, err := s.helmManager().ListRepos()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": repos})
}

func (s *Server) handleHelmReposAdd(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req helm.RepoEntry
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" || req.URL == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and url are required")
		return
	}
	if err := s.helmManager().AddRepo(helm.RepoEntry{Name: req.Name, URL: req.URL}); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	s.writeAudit(r, "helm_repo_add", "helm/repo", map[string]interface{}{"name": req.Name, "url": req.URL})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "added"})
}

func (s *Server) handleHelmCharts(w http.ResponseWriter, r *http.Request) {
	if s.helmManager() == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []helm.ChartSummary{}})
		return
	}
	query := r.URL.Query().Get("q")
	items, err := s.helmManager().SearchCharts(query)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleHelmReleases(w http.ResponseWriter, r *http.Request) {
	if s.helmManager() == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []helm.ReleaseSummary{}})
		return
	}
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))
	items, err := s.helmManager().ListReleases(namespace)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	for i := range items {
		s.enrichReleaseStatus(r.Context(), &items[i])
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleHelmInstall(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req helm.InstallRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmManager().Install(req); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "helm_install", "helm/release", map[string]interface{}{"release": req.ReleaseName, "chart": req.Chart})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "installed"})
}

func (s *Server) handleHelmUpgrade(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req helm.UpgradeRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmManager().Upgrade(req); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "helm_upgrade", "helm/release", map[string]interface{}{"release": req.Release, "chart": req.Chart})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "upgraded"})
}

func (s *Server) handleHelmRollback(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req helm.RollbackRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmManager().Rollback(req); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "helm_rollback", "helm/release", map[string]interface{}{"release": req.Release, "revision": req.Revision})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "rolled_back"})
}

func (s *Server) handleHelmUninstall(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.helmManager() == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "helm not initialized")
		return
	}
	var req helm.UninstallRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := s.helmManager().Uninstall(req); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "helm_uninstall", "helm/release", map[string]interface{}{"release": req.Release})
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "uninstalled"})
}
