package server

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
)

type clusterStore struct {
	path string
	mu   sync.Mutex
}

func newClusterStore(path string) *clusterStore {
	if path == "" {
		path = "./clusters.json"
	}
	return &clusterStore{path: path}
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
