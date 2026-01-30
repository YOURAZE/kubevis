package auth

import (
	"context"
	"net/http"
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

func Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		user := r.Header.Get("X-User")
		role := r.Header.Get("X-Role")
		if user == "" {
			user = r.URL.Query().Get("user")
		}
		if role == "" {
			role = r.URL.Query().Get("role")
		}
		if user == "" {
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
