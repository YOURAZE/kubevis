package server

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"

	"kubevis/internal/store"
)

type clusterStore struct {
	path string
	mu   sync.Mutex
	db   *store.Store
}

func newClusterStore(path string, db *store.Store) *clusterStore {
	if path == "" {
		path = "./clusters.json"
	}
	return &clusterStore{path: path, db: db}
}

func (s *clusterStore) List() ([]ClusterEntry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.loadLocked()
}

func (s *clusterStore) Get(name string) (*ClusterEntry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return nil, err
	}
	for _, item := range items {
		if item.Name == name {
			copy := item
			return &copy, nil
		}
	}
	return nil, fmt.Errorf("cluster not found")
}

func (s *clusterStore) Add(entry ClusterEntry) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	for _, item := range items {
		if item.Name == entry.Name {
			return fmt.Errorf("cluster already exists")
		}
	}
	items = append(items, entry)
	return s.saveLocked(items)
}

func (s *clusterStore) Delete(name string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	items, err := s.loadLocked()
	if err != nil {
		return err
	}
	out := make([]ClusterEntry, 0, len(items))
	found := false
	for _, item := range items {
		if item.Name == name {
			found = true
			continue
		}
		out = append(out, item)
	}
	if !found {
		return fmt.Errorf("cluster not found")
	}
	return s.saveLocked(out)
}

func (s *clusterStore) loadLocked() ([]ClusterEntry, error) {
	if s.db != nil {
		items := []ClusterEntry{}
		if err := s.db.LoadConfig(context.Background(), "clusters", &items); err != nil {
			return nil, err
		}
		if items == nil {
			items = []ClusterEntry{}
		}
		return items, nil
	}
	data, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return []ClusterEntry{}, nil
		}
		return nil, err
	}
	if len(data) == 0 {
		return []ClusterEntry{}, nil
	}
	var items []ClusterEntry
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

func (s *clusterStore) saveLocked(items []ClusterEntry) error {
	if s.db != nil {
		return s.db.SaveConfig(context.Background(), "clusters", items)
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
