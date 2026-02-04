package server

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"github.com/google/uuid"

	"kubevis/internal/store"
)

type AlertRule struct {
	ID          string            `json:"id"`
	Name        string            `json:"name"`
	Scope       string            `json:"scope"`
	Namespace   string            `json:"namespace"`
	Expr        string            `json:"expr"`
	ForDuration string            `json:"for"`
	Severity    string            `json:"severity"`
	Labels      map[string]string `json:"labels"`
	Annotations map[string]string `json:"annotations"`
	ChannelIDs  []string          `json:"channel_ids,omitempty"`
	Enabled     bool              `json:"enabled"`
	CreatedAt   time.Time         `json:"created_at"`
	UpdatedAt   time.Time         `json:"updated_at"`
}

type alertRuleStore struct {
	path string
	mu   sync.Mutex
	db   *store.Store
}

func newAlertRuleStore(path string, db *store.Store) *alertRuleStore {
	if path == "" {
		path = "./monitoring-rules.json"
	}
	return &alertRuleStore{path: path, db: db}
}

func (s *alertRuleStore) List() ([]AlertRule, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return nil, err
	}
	sort.Slice(items, func(i, j int) bool {
		return items[i].UpdatedAt.After(items[j].UpdatedAt)
	})
	return items, nil
}

func (s *alertRuleStore) Get(id string) (*AlertRule, error) {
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
	return nil, fmt.Errorf("rule not found")
}

func (s *alertRuleStore) Add(entry AlertRule) (AlertRule, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return AlertRule{}, err
	}
	now := time.Now().UTC()
	entry.ID = uuid.NewString()
	entry.CreatedAt = now
	entry.UpdatedAt = now
	items = append(items, entry)
	if err := s.saveLocked(items); err != nil {
		return AlertRule{}, err
	}
	return entry, nil
}

func (s *alertRuleStore) Update(id string, update AlertRule) (AlertRule, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return AlertRule{}, err
	}
	for i, item := range items {
		if item.ID != id {
			continue
		}
		if update.Name != "" {
			item.Name = update.Name
		}
		if update.Scope != "" {
			item.Scope = update.Scope
		}
		if update.Namespace != "" {
			item.Namespace = update.Namespace
		}
		if update.Expr != "" {
			item.Expr = update.Expr
		}
		if update.ForDuration != "" {
			item.ForDuration = update.ForDuration
		}
		if update.Severity != "" {
			item.Severity = update.Severity
		}
		if update.Labels != nil {
			item.Labels = update.Labels
		}
		if update.Annotations != nil {
			item.Annotations = update.Annotations
		}
		if update.ChannelIDs != nil {
			item.ChannelIDs = update.ChannelIDs
		}
		item.Enabled = update.Enabled
		item.UpdatedAt = time.Now().UTC()
		items[i] = item
		if err := s.saveLocked(items); err != nil {
			return AlertRule{}, err
		}
		return item, nil
	}
	return AlertRule{}, fmt.Errorf("rule not found")
}

func (s *alertRuleStore) Replace(id string, rule AlertRule) (AlertRule, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return AlertRule{}, err
	}
	for i, item := range items {
		if item.ID != id {
			continue
		}
		rule.ID = id
		if rule.CreatedAt.IsZero() {
			rule.CreatedAt = item.CreatedAt
		}
		rule.UpdatedAt = time.Now().UTC()
		items[i] = rule
		if err := s.saveLocked(items); err != nil {
			return AlertRule{}, err
		}
		return rule, nil
	}
	return AlertRule{}, fmt.Errorf("rule not found")
}

func (s *alertRuleStore) Delete(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	out := make([]AlertRule, 0, len(items))
	found := false
	for _, item := range items {
		if item.ID == id {
			found = true
			continue
		}
		out = append(out, item)
	}
	if !found {
		return fmt.Errorf("rule not found")
	}
	return s.saveLocked(out)
}

func (s *alertRuleStore) loadLocked() ([]AlertRule, error) {
	if s.db != nil {
		items := []AlertRule{}
		if err := s.db.LoadConfig(context.Background(), "monitoring_rules", &items); err != nil {
			return nil, err
		}
		if items == nil {
			items = []AlertRule{}
		}
		return items, nil
	}
	data, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return []AlertRule{}, nil
		}
		return nil, err
	}
	if len(data) == 0 {
		return []AlertRule{}, nil
	}
	var items []AlertRule
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

func (s *alertRuleStore) saveLocked(items []AlertRule) error {
	if s.db != nil {
		return s.db.SaveConfig(context.Background(), "monitoring_rules", items)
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
