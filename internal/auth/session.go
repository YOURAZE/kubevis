package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
)

type SessionStore interface {
	Create(ctx context.Context, user User) (string, error)
	Get(ctx context.Context, token string) (User, error)
	Delete(ctx context.Context, token string) error
}

type RedisSessionStore struct {
	client *redis.Client
	ttl    time.Duration
}

func NewRedisSessionStore(addr, password string, db int, ttl time.Duration) (*RedisSessionStore, error) {
	if addr == "" {
		return nil, errors.New("redis addr required")
	}
	client := redis.NewClient(&redis.Options{
		Addr:     addr,
		Password: password,
		DB:       db,
	})
	if err := client.Ping(context.Background()).Err(); err != nil {
		return nil, err
	}
	if ttl <= 0 {
		ttl = 12 * time.Hour
	}
	return &RedisSessionStore{client: client, ttl: ttl}, nil
}

func (s *RedisSessionStore) Create(ctx context.Context, user User) (string, error) {
	if s == nil || s.client == nil {
		return "", errors.New("session store not initialized")
	}
	token, err := generateToken(32)
	if err != nil {
		return "", err
	}
	value := user.Name + "|" + user.Role
	if err := s.client.Set(ctx, sessionKey(token), value, s.ttl).Err(); err != nil {
		return "", err
	}
	return token, nil
}

func (s *RedisSessionStore) Get(ctx context.Context, token string) (User, error) {
	if token == "" {
		return User{}, errors.New("token required")
	}
	val, err := s.client.Get(ctx, sessionKey(token)).Result()
	if err != nil {
		return User{}, err
	}
	parts := strings.SplitN(val, "|", 2)
	user := User{Name: parts[0]}
	if len(parts) > 1 {
		user.Role = parts[1]
	}
	if user.Role == "" {
		user.Role = "readonly"
	}
	return user, nil
}

func (s *RedisSessionStore) Delete(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}
	return s.client.Del(ctx, sessionKey(token)).Err()
}

func generateToken(size int) (string, error) {
	buf := make([]byte, size)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func sessionKey(token string) string {
	return "kubevis:sess:" + token
}
