package server

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"golang.org/x/crypto/bcrypt"

	"kubevis/internal/auth"
	"kubevis/internal/httpx"
)

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func (s *Server) handleAuthLogin(w http.ResponseWriter, r *http.Request) {
	if s.store == nil {
		httpx.RespondError(w, http.StatusServiceUnavailable, "auth store not configured")
		return
	}
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	username := strings.TrimSpace(req.Username)
	if username == "" || req.Password == "" {
		httpx.RespondError(w, http.StatusBadRequest, "username and password required")
		return
	}
	user, err := s.store.GetUser(r.Context(), username)
	if err != nil {
		httpx.RespondError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}
	if user.Disabled {
		httpx.RespondError(w, http.StatusForbidden, "user disabled")
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		httpx.RespondError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}
	token, err := auth.IssueToken(r.Context(), auth.User{Name: user.Username, Role: user.Role})
	if err != nil {
		if errors.Is(err, auth.ErrSessionsNotConfigured) {
			httpx.RespondError(w, http.StatusServiceUnavailable, "session store not configured")
			return
		}
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"token": token,
		"user":  user.Username,
		"role":  user.Role,
	})
}

func (s *Server) handleAuthLogout(w http.ResponseWriter, r *http.Request) {
	token := ""
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		token = strings.TrimSpace(authHeader[7:])
	}
	if token == "" {
		token = r.URL.Query().Get("token")
	}
	_ = auth.RevokeToken(r.Context(), token)
	httpx.RespondJSON(w, http.StatusOK, map[string]string{"status": "logged out"})
}

func (s *Server) handleAuthMe(w http.ResponseWriter, r *http.Request) {
	user := auth.CurrentUser(r.Context())
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"user": user.Name,
		"role": user.Role,
	})
}
