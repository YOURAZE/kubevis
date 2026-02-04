package server

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/google/uuid"

	"kubevis/internal/store"
)

type MonitoringAuth struct {
	Type     string `json:"type"`
	Username string `json:"username,omitempty"`
	Password string `json:"password,omitempty"`
	Token    string `json:"token,omitempty"`
	APIKey   string `json:"api_key,omitempty"`
}

type MonitoringSource struct {
	ID             string         `json:"id"`
	Name           string         `json:"name"`
	Type           string         `json:"type"`
	URL            string         `json:"url"`
	Auth           MonitoringAuth `json:"auth"`
	TLSInsecure    bool           `json:"tls_insecure"`
	TimeoutSeconds int            `json:"timeout_seconds"`
	IsDefault      bool           `json:"is_default"`
	Status         string         `json:"status"`
	LastCheckedAt  *time.Time     `json:"last_checked_at,omitempty"`
}

type MonitoringAuthPublic struct {
	Type      string `json:"type"`
	Username  string `json:"username,omitempty"`
	SecretSet bool   `json:"secret_set"`
}

type MonitoringSourcePublic struct {
	ID             string               `json:"id"`
	Name           string               `json:"name"`
	Type           string               `json:"type"`
	URL            string               `json:"url"`
	Auth           MonitoringAuthPublic `json:"auth"`
	TLSInsecure    bool                 `json:"tls_insecure"`
	TimeoutSeconds int                  `json:"timeout_seconds"`
	IsDefault      bool                 `json:"is_default"`
	Status         string               `json:"status"`
	LastCheckedAt  *time.Time           `json:"last_checked_at,omitempty"`
}

type monitoringStore struct {
	path string
	mu   sync.Mutex
	db   *store.Store
}

func newMonitoringStore(path string, db *store.Store) *monitoringStore {
	if path == "" {
		path = "./monitoring-sources.json"
	}
	return &monitoringStore{path: path, db: db}
}

func (s *monitoringStore) List() ([]MonitoringSource, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.loadLocked()
}

func (s *monitoringStore) Get(id string) (*MonitoringSource, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return nil, err
	}
	for _, item := range items {
		if item.ID == id {
			copy := item
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("source not found")
}

func (s *monitoringStore) DefaultByType(sourceType string) (*MonitoringSource, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return nil, err
	}
	for _, item := range items {
		if item.Type == sourceType && item.IsDefault {
			copy := item
			return &copy, nil
		}
	}
	for _, item := range items {
		if item.Type == sourceType {
			copy := item
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("source not found")
}

func (s *monitoringStore) Add(entry MonitoringSource) (MonitoringSource, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return MonitoringSource{}, err
	}
	entry.ID = uuid.NewString()
	if entry.TimeoutSeconds <= 0 {
		entry.TimeoutSeconds = 10
	}
	if entry.IsDefault {
		items = clearDefault(items, entry.Type)
	}
	items = append(items, entry)
	if err := s.saveLocked(items); err != nil {
		return MonitoringSource{}, err
	}
	return entry, nil
}

func (s *monitoringStore) Update(id string, update MonitoringSource) (MonitoringSource, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return MonitoringSource{}, err
	}
	for i, item := range items {
		if item.ID != id {
			continue
		}
		if update.Name != "" {
			item.Name = update.Name
		}
		if update.Type != "" {
			item.Type = update.Type
		}
		if update.URL != "" {
			item.URL = update.URL
		}
		item.TLSInsecure = update.TLSInsecure
		if update.TimeoutSeconds > 0 {
			item.TimeoutSeconds = update.TimeoutSeconds
		}
		item.IsDefault = update.IsDefault
		if update.Status != "" {
			item.Status = update.Status
		}
		if update.LastCheckedAt != nil {
			item.LastCheckedAt = update.LastCheckedAt
		}
		item.Auth = mergeMonitoringAuth(item.Auth, update.Auth)
		if item.IsDefault {
			items = clearDefault(items, item.Type)
			items[i].IsDefault = true
		}
		items[i] = item
		if err := s.saveLocked(items); err != nil {
			return MonitoringSource{}, err
		}
		return item, nil
	}
	return MonitoringSource{}, fmt.Errorf("source not found")
}

func (s *monitoringStore) Delete(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	out := make([]MonitoringSource, 0, len(items))
	found := false
	for _, item := range items {
		if item.ID == id {
			found = true
			continue
		}
		out = append(out, item)
	}
	if !found {
		return fmt.Errorf("source not found")
	}
	return s.saveLocked(out)
}

func (s *monitoringStore) loadLocked() ([]MonitoringSource, error) {
	if s.db != nil {
		items := []MonitoringSource{}
		if err := s.db.LoadConfig(context.Background(), "monitoring_sources", &items); err != nil {
			return nil, err
		}
		if items == nil {
			items = []MonitoringSource{}
		}
		return items, nil
	}
	data, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return []MonitoringSource{}, nil
		}
		return nil, err
	}
	if len(data) == 0 {
		return []MonitoringSource{}, nil
	}
	var items []MonitoringSource
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

func (s *monitoringStore) saveLocked(items []MonitoringSource) error {
	if s.db != nil {
		return s.db.SaveConfig(context.Background(), "monitoring_sources", items)
	}
	dir := filepath.Dir(s.path)
	if dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return err
		}
	}
	payload, err := json.MarshalIndent(items, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.path, payload, 0o644)
}

func clearDefault(items []MonitoringSource, sourceType string) []MonitoringSource {
	for i, item := range items {
		if item.Type == sourceType {
			items[i].IsDefault = false
		}
	}
	return items
}

func mergeMonitoringAuth(current MonitoringAuth, update MonitoringAuth) MonitoringAuth {
	if update.Type == "" {
		return current
	}
	next := MonitoringAuth{Type: update.Type}
	if update.Type == "none" {
		return next
	}
	if update.Username != "" {
		next.Username = update.Username
	} else {
		next.Username = current.Username
	}
	switch update.Type {
	case "basic":
		if update.Password != "" {
			next.Password = update.Password
		} else {
			next.Password = current.Password
		}
	case "bearer":
		if update.Token != "" {
			next.Token = update.Token
		} else {
			next.Token = current.Token
		}
	case "api_key":
		if update.APIKey != "" {
			next.APIKey = update.APIKey
		} else {
			next.APIKey = current.APIKey
		}
	}
	return next
}

func sanitizeMonitoringSource(item MonitoringSource) MonitoringSourcePublic {
	secretSet := false
	switch item.Auth.Type {
	case "basic":
		secretSet = item.Auth.Password != ""
	case "bearer":
		secretSet = item.Auth.Token != ""
	case "api_key":
		secretSet = item.Auth.APIKey != ""
	}
	return MonitoringSourcePublic{
		ID:             item.ID,
		Name:           item.Name,
		Type:           item.Type,
		URL:            item.URL,
		Auth:           MonitoringAuthPublic{Type: item.Auth.Type, Username: item.Auth.Username, SecretSet: secretSet},
		TLSInsecure:    item.TLSInsecure,
		TimeoutSeconds: item.TimeoutSeconds,
		IsDefault:      item.IsDefault,
		Status:         item.Status,
		LastCheckedAt:  item.LastCheckedAt,
	}
}
