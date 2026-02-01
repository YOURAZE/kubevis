package server

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type AlertState struct {
	Fingerprint   string        `json:"fingerprint"`
	AckedBy       string        `json:"acked_by,omitempty"`
	AckedAt       *time.Time    `json:"acked_at,omitempty"`
	SilencedBy    string        `json:"silenced_by,omitempty"`
	SilencedAt    *time.Time    `json:"silenced_at,omitempty"`
	SilencedUntil *time.Time    `json:"silenced_until,omitempty"`
	TriggerCount  int           `json:"trigger_count,omitempty"`
	LastStatus    string        `json:"last_status,omitempty"`
	LastSeenAt    *time.Time    `json:"last_seen_at,omitempty"`
	LastStartsAt  *time.Time    `json:"last_starts_at,omitempty"`
	ClosedBy      string        `json:"closed_by,omitempty"`
	ClosedAt      *time.Time    `json:"closed_at,omitempty"`
	AssignedTo    string        `json:"assigned_to,omitempty"`
	AssignedAt    *time.Time    `json:"assigned_at,omitempty"`
	Actions       []AlertAction `json:"actions,omitempty"`
}

type AlertAction struct {
	Action  string    `json:"action"`
	By      string    `json:"by,omitempty"`
	At      time.Time `json:"at"`
	Comment string    `json:"comment,omitempty"`
}

type alertStore struct {
	path string
	mu   sync.Mutex
}

func newAlertStore(path string) *alertStore {
	if path == "" {
		path = "./monitoring-alerts.json"
	}
	return &alertStore{path: path}
}

func (s *alertStore) GetAll() (map[string]AlertState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.loadLocked()
}

func (s *alertStore) Upsert(state AlertState) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	if state.Fingerprint == "" {
		return fmt.Errorf("fingerprint is required")
	}
	current := items[state.Fingerprint]
	if current.Fingerprint == "" {
		current.Fingerprint = state.Fingerprint
	}
	if state.AckedBy != "" {
		current.AckedBy = state.AckedBy
	}
	if state.AckedAt != nil {
		current.AckedAt = state.AckedAt
	}
	if state.SilencedBy != "" {
		current.SilencedBy = state.SilencedBy
	}
	if state.SilencedAt != nil {
		current.SilencedAt = state.SilencedAt
	}
	if state.SilencedUntil != nil {
		current.SilencedUntil = state.SilencedUntil
	}
	if state.TriggerCount > 0 {
		current.TriggerCount = state.TriggerCount
	}
	if state.LastStatus != "" {
		current.LastStatus = state.LastStatus
	}
	if state.LastSeenAt != nil {
		current.LastSeenAt = state.LastSeenAt
	}
	if state.LastStartsAt != nil {
		current.LastStartsAt = state.LastStartsAt
	}
	if state.ClosedBy != "" {
		current.ClosedBy = state.ClosedBy
	}
	if state.ClosedAt != nil {
		current.ClosedAt = state.ClosedAt
	}
	if state.AssignedTo != "" {
		current.AssignedTo = state.AssignedTo
	}
	if state.AssignedAt != nil {
		current.AssignedAt = state.AssignedAt
	}
	if len(state.Actions) > 0 {
		current.Actions = append(current.Actions, state.Actions...)
	}
	items[state.Fingerprint] = current
	return s.saveLocked(items)
}

func (s *alertStore) loadLocked() (map[string]AlertState, error) {
	data, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return map[string]AlertState{}, nil
		}
		return nil, err
	}
	if len(data) == 0 {
		return map[string]AlertState{}, nil
	}
	var items map[string]AlertState
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

func (s *alertStore) saveLocked(items map[string]AlertState) error {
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
	if err := os.WriteFile(s.path, payload, 0o644); err != nil {
		return fmt.Errorf("save alert state: %w", err)
	}
	return nil
}
