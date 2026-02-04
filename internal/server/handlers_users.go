package server

import (
	"encoding/json"
	"net/http"
	"strings"

	"golang.org/x/crypto/bcrypt"

	"kubevis/internal/auth"
	"kubevis/internal/httpx"
)

type userCreateRequest struct {
	Name     string `json:"name"`
	Password string `json:"password"`
	Role     string `json:"role"`
}

type userUpdateRequest struct {
	Role     string `json:"role"`
	Password string `json:"password,omitempty"`
}

type passwordChangeRequest struct {
	Current string `json:"current_password"`
	Next    string `json:"new_password"`
}

func (s *Server) handleUsers(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	if !s.requireAdmin(w, r) {
		return
	}
	items, err := s.store.ListUsers(r.Context())
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	resp := make([]map[string]interface{}, 0, len(items))
	for _, item := range items {
		resp = append(resp, map[string]interface{}{
			"name":       item.Username,
			"role":       item.Role,
			"disabled":   item.Disabled,
			"created_at": item.CreatedAt,
			"updated_at": item.UpdatedAt,
		})
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": resp})
}

func (s *Server) handleUserCreate(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	if !s.requireAdmin(w, r) {
		return
	}
	var req userCreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" || req.Password == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and password required")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if err := s.store.CreateUser(r.Context(), name, string(hash), req.Role); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusCreated, map[string]string{"status": "created"})
}

func (s *Server) handleUserUpdate(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	if !s.requireAdmin(w, r) {
		return
	}
	name := chiParam(r, "name")
	var req userUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Role != "" {
		if err := s.store.UpdateUserRole(r.Context(), name, req.Role); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	}
	if strings.TrimSpace(req.Password) != "" {
		hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if err := s.store.UpdateUserPassword(r.Context(), name, string(hash)); err != nil {
			httpx.RespondError(w, http.StatusInternalServerError, err.Error())
			return
		}
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}

func (s *Server) handleUserDelete(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	if !s.requireAdmin(w, r) {
		return
	}
	name := chiParam(r, "name")
	if name == "admin" {
		httpx.RespondError(w, http.StatusBadRequest, "admin user cannot be deleted")
		return
	}
	if err := s.store.DeleteUser(r.Context(), name); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func (s *Server) handleUserPassword(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	name := chiParam(r, "name")
	currentUser := auth.CurrentUser(r.Context())
	if currentUser.Name != name && !auth.IsAdmin(r.Context()) {
		httpx.RespondError(w, http.StatusForbidden, "admin role required")
		return
	}
	var req passwordChangeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Next == "" {
		httpx.RespondError(w, http.StatusBadRequest, "new password required")
		return
	}
	record, err := s.store.GetUser(r.Context(), name)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if currentUser.Name == name && !auth.IsAdmin(r.Context()) {
		if err := bcrypt.CompareHashAndPassword([]byte(record.PasswordHash), []byte(req.Current)); err != nil {
			httpx.RespondError(w, http.StatusBadRequest, "current password incorrect")
			return
		}
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Next), bcrypt.DefaultCost)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if err := s.store.UpdateUserPassword(r.Context(), name, string(hash)); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "updated"})
}
