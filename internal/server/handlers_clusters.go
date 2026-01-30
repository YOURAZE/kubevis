package server

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"

	"kubevis/internal/httpx"
)

type ClusterEntry struct {
	Name        string `json:"name"`
	Kubeconfig  string `json:"kubeconfig"`
	Context     string `json:"context"`
	Description string `json:"description"`
	AddedAt     string `json:"added_at"`
}

type ClusterRequest struct {
	Name        string `json:"name"`
	Kubeconfig  string `json:"kubeconfig"`
	Context     string `json:"context"`
	Description string `json:"description"`
}

func (s *Server) handleClusters(w http.ResponseWriter, r *http.Request) {
	items, err := s.clusterStore.List()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	current := s.currentClusterName()
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"items":   items,
		"current": current,
		"default": "default",
	})
}

func (s *Server) handleClusterCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req ClusterRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	entry := ClusterEntry{
		Name:        req.Name,
		Kubeconfig:  req.Kubeconfig,
		Context:     req.Context,
		Description: req.Description,
		AddedAt:     nowRFC3339(),
	}
	if err := s.clusterStore.Add(entry); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	s.writeAudit(r, "create_cluster", "cluster/"+req.Name, map[string]interface{}{"context": req.Context})
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleClusterDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	name := chi.URLParam(r, "name")
	if name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	if err := s.clusterStore.Delete(name); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if s.currentClusterName() == name {
		_ = s.switchCluster("default")
	}
	s.writeAudit(r, "delete_cluster", "cluster/"+name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleClusterCurrent(w http.ResponseWriter, r *http.Request) {
	httpx.RespondJSON(w, http.StatusOK, map[string]string{
		"current": s.currentClusterName(),
		"default": "default",
	})
}

func (s *Server) handleClusterSwitch(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req ClusterRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Name == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name is required")
		return
	}
	if err := s.switchCluster(req.Name); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	s.writeAudit(r, "switch_cluster", "cluster/"+req.Name, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "switched"})
}

func nowRFC3339() string {
	return time.Now().Format(time.RFC3339)
}
