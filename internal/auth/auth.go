package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"
)

type ctxKey string

const (
	ctxUser ctxKey = "user"
	ctxRole ctxKey = "role"
)

type User struct {
	Name string
	Role string
}

type Options struct {
	Sessions    SessionStore
	AllowLegacy bool
	RequireAuth bool
	AllowPaths  []string
}

var settings Options

var ErrSessionsNotConfigured = errors.New("session store not configured")

func Configure(opts Options) {
	settings = opts
}

func Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if isAllowedPath(r.URL.Path) {
			next.ServeHTTP(w, r)
			return
		}

		user, role, ok := resolveUserFromToken(r)
		if !ok && settings.AllowLegacy {
			user = r.Header.Get("X-User")
			role = r.Header.Get("X-Role")
			if user == "" {
				user = r.URL.Query().Get("user")
			}
			if role == "" {
				role = r.URL.Query().Get("role")
			}
		}

		if user == "" {
			if settings.RequireAuth && strings.HasPrefix(r.URL.Path, "/api/") {
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}
			user = "anonymous"
		}
		if role == "" {
			role = "readonly"
		}

		ctx := context.WithValue(r.Context(), ctxUser, user)
		ctx = context.WithValue(ctx, ctxRole, role)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func CurrentUser(ctx context.Context) User {
	user, _ := ctx.Value(ctxUser).(string)
	role, _ := ctx.Value(ctxRole).(string)
	if user == "" {
		user = "anonymous"
	}
	if role == "" {
		role = "readonly"
	}
	return User{Name: user, Role: role}
}

func IsAdmin(ctx context.Context) bool {
	return CurrentUser(ctx).Role == "admin"
}

func IssueToken(ctx context.Context, user User) (string, error) {
	if settings.Sessions == nil {
		return "", ErrSessionsNotConfigured
	}
	return settings.Sessions.Create(ctx, user)
}

func RevokeToken(ctx context.Context, token string) error {
	if settings.Sessions == nil {
		return nil
	}
	return settings.Sessions.Delete(ctx, token)
}

func resolveUserFromToken(r *http.Request) (string, string, bool) {
	token := ""
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		token = strings.TrimSpace(authHeader[7:])
	}
	if token == "" {
		token = r.URL.Query().Get("token")
	}
	if token == "" || settings.Sessions == nil {
		return "", "", false
	}
	user, err := settings.Sessions.Get(r.Context(), token)
	if err != nil {
		return "", "", false
	}
	return user.Name, user.Role, true
}

func isAllowedPath(path string) bool {
	if !strings.HasPrefix(path, "/api/") {
		return true
	}
	allow := map[string]bool{
		"/api/health":      true,
		"/api/auth/login":  true,
		"/api/auth/logout": true,
	}
	if allow[path] {
		return true
	}
	for _, p := range settings.AllowPaths {
		if p == path {
			return true
		}
	}
	return false
}
