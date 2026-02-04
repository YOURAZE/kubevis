package server

import (
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"k8s.io/apimachinery/pkg/api/resource"

	"kubevis/internal/audit"
	"kubevis/internal/auth"
	"kubevis/internal/httpx"
)

func (s *Server) requireAdmin(w http.ResponseWriter, r *http.Request) bool {
	if !auth.IsAdmin(r.Context()) {
		httpx.RespondError(w, http.StatusForbidden, "admin role required")
		return false
	}
	return true
}

func (s *Server) writeAudit(r *http.Request, action, resource string, detail map[string]interface{}) {
	user := auth.CurrentUser(r.Context())
	entry := audit.Entry{
		Timestamp: time.Now().UTC(),
		Actor:     user.Name,
		Role:      user.Role,
		Action:    action,
		Resource:  resource,
		IP:        r.RemoteAddr,
		Detail:    detail,
	}
	if s.store != nil {
		_ = s.store.InsertAudit(r.Context(), entry)
	}
	if s.audit != nil {
		_ = s.audit.Write(entry)
	}
}

func paramOrDefault(r *http.Request, key, fallback string) string {
	value := r.URL.Query().Get(key)
	if value == "" {
		return fallback
	}
	return value
}

func chiParam(r *http.Request, key string) string {
	return chi.URLParam(r, key)
}

func sanitizeNamespace(ns string) string {
	return strings.TrimSpace(ns)
}

func toMilliCPU(q *resource.Quantity) int64 {
	if q == nil {
		return 0
	}
	return q.MilliValue()
}

func toMiMemory(q *resource.Quantity) int64 {
	if q == nil {
		return 0
	}
	return q.ScaledValue(resource.Mega)
}

func toMiStorage(q *resource.Quantity) int64 {
	if q == nil {
		return 0
	}
	return q.ScaledValue(resource.Mega)
}
