package server

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"

	"kubevis/internal/store"
)

type AlertChannel struct {
	ID         string            `json:"id"`
	Name       string            `json:"name"`
	Type       string            `json:"type"`
	Config     map[string]string `json:"config"`
	Enabled    bool              `json:"enabled"`
	LastTestAt *time.Time        `json:"last_test_at,omitempty"`
	UpdatedAt  *time.Time        `json:"updated_at,omitempty"`
}

type AlertChannelPublic struct {
	ID         string            `json:"id"`
	Name       string            `json:"name"`
	Type       string            `json:"type"`
	Config     map[string]string `json:"config"`
	Enabled    bool              `json:"enabled"`
	LastTestAt *time.Time        `json:"last_test_at,omitempty"`
	UpdatedAt  *time.Time        `json:"updated_at,omitempty"`
	SecretKeys []string          `json:"secret_keys,omitempty"`
}

type alertChannelStore struct {
	path string
	mu   sync.Mutex
	db   *store.Store
}

func newAlertChannelStore(path string, db *store.Store) *alertChannelStore {
	if path == "" {
		path = "./monitoring-channels.json"
	}
	return &alertChannelStore{path: path, db: db}
}

func (s *alertChannelStore) List() ([]AlertChannel, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.loadLocked()
}

func (s *alertChannelStore) Get(id string) (*AlertChannel, error) {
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
	return nil, fmt.Errorf("channel not found")
}

func (s *alertChannelStore) Add(entry AlertChannel) (AlertChannel, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return AlertChannel{}, err
	}
	now := time.Now().UTC()
	entry.ID = uuid.NewString()
	entry.UpdatedAt = &now
	items = append(items, entry)
	if err := s.saveLocked(items); err != nil {
		return AlertChannel{}, err
	}
	return entry, nil
}

func (s *alertChannelStore) Update(id string, update AlertChannel) (AlertChannel, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return AlertChannel{}, err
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
		if update.Config != nil {
			item.Config = mergeAlertChannelConfig(item.Config, update.Config)
		}
		item.Enabled = update.Enabled
		if update.LastTestAt != nil {
			item.LastTestAt = update.LastTestAt
		}
		if update.UpdatedAt != nil {
			item.UpdatedAt = update.UpdatedAt
		}
		items[i] = item
		if err := s.saveLocked(items); err != nil {
			return AlertChannel{}, err
		}
		return item, nil
	}
	return AlertChannel{}, fmt.Errorf("channel not found")
}

func (s *alertChannelStore) Delete(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	out := make([]AlertChannel, 0, len(items))
	found := false
	for _, item := range items {
		if item.ID == id {
			found = true
			continue
		}
		out = append(out, item)
	}
	if !found {
		return fmt.Errorf("channel not found")
	}
	return s.saveLocked(out)
}

func (s *alertChannelStore) loadLocked() ([]AlertChannel, error) {
	if s.db != nil {
		items := []AlertChannel{}
		if err := s.db.LoadConfig(context.Background(), "monitoring_channels", &items); err != nil {
			return nil, err
		}
		if items == nil {
			items = []AlertChannel{}
		}
		return items, nil
	}
	data, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return []AlertChannel{}, nil
		}
		return nil, err
	}
	if len(data) == 0 {
		return []AlertChannel{}, nil
	}
	var items []AlertChannel
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

func (s *alertChannelStore) saveLocked(items []AlertChannel) error {
	if s.db != nil {
		return s.db.SaveConfig(context.Background(), "monitoring_channels", items)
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

func mergeAlertChannelConfig(current, update map[string]string) map[string]string {
	if current == nil {
		current = map[string]string{}
	}
	out := map[string]string{}
	for k, v := range current {
		out[k] = v
	}
	for k, v := range update {
		if v == "" && isSecretKey(k) && current[k] != "" {
			continue
		}
		out[k] = v
	}
	return out
}

func sanitizeAlertChannel(item AlertChannel) AlertChannelPublic {
	config := map[string]string{}
	secretKeys := []string{}
	for k, v := range item.Config {
		if isSecretKey(k) && strings.TrimSpace(v) != "" {
			secretKeys = append(secretKeys, k)
			config[k] = ""
			continue
		}
		config[k] = v
	}
	return AlertChannelPublic{
		ID:         item.ID,
		Name:       item.Name,
		Type:       item.Type,
		Config:     config,
		Enabled:    item.Enabled,
		LastTestAt: item.LastTestAt,
		UpdatedAt:  item.UpdatedAt,
		SecretKeys: secretKeys,
	}
}

func isSecretKey(key string) bool {
	lower := strings.ToLower(key)
	return strings.Contains(lower, "password") ||
		strings.Contains(lower, "token") ||
		strings.Contains(lower, "secret") ||
		strings.Contains(lower, "key")
}
