package helmstore

import (
	"archive/tar"
	"compress/gzip"
	"errors"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"

	"helm.sh/helm/v3/pkg/chart/loader"
	"sigs.k8s.io/yaml"
)

const (
	maxFileSize = 2 << 20 // 2MB
)

type Store struct {
	root string
}

type ChartItem struct {
	Name     string   `json:"name"`
	Versions []string `json:"versions"`
}

func New(root string) (*Store, error) {
	if root == "" {
		return nil, errors.New("charts dir required")
	}
	if err := os.MkdirAll(root, 0o700); err != nil {
		return nil, err
	}
	return &Store{root: root}, nil
}

func (s *Store) ChartsDir() string {
	return s.root
}

func (s *Store) ImportChart(filePath string) (string, string, error) {
	file, err := os.Open(filePath)
	if err != nil {
		return "", "", err
	}
	defer file.Close()

	chart, err := loader.LoadArchive(file)
	if err != nil {
		return "", "", err
	}
	name := chart.Metadata.Name
	version := chart.Metadata.Version
	if name == "" || version == "" {
		return "", "", errors.New("chart name/version required")
	}

	target := filepath.Join(s.root, name, version)
	if _, err := os.Stat(target); err == nil {
		return "", "", fmt.Errorf("chart %s version %s already exists", name, version)
	}
	if err := os.MkdirAll(target, 0o700); err != nil {
		return "", "", err
	}

	if err := extractArchive(filePath, target); err != nil {
		return "", "", err
	}
	return name, version, nil
}

func (s *Store) ListCharts() ([]ChartItem, error) {
	entries, err := os.ReadDir(s.root)
	if err != nil {
		return nil, err
	}
	items := make([]ChartItem, 0)
	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		name := entry.Name()
		versions, _ := s.listVersions(name)
		if len(versions) == 0 {
			continue
		}
		items = append(items, ChartItem{Name: name, Versions: versions})
	}
	sort.Slice(items, func(i, j int) bool {
		return items[i].Name < items[j].Name
	})
	return items, nil
}

func (s *Store) ListFiles(name, version string) ([]string, error) {
	root := s.chartPath(name, version)
	var files []string
	err := filepath.WalkDir(root, func(p string, d os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(root, p)
		if err != nil {
			return err
		}
		files = append(files, filepath.ToSlash(rel))
		return nil
	})
	if err != nil {
		return nil, err
	}
	sort.Strings(files)
	return files, nil
}

func (s *Store) ReadFile(name, version, filePath string) (string, error) {
	full, err := s.resolvePath(name, version, filePath)
	if err != nil {
		return "", err
	}
	info, err := os.Stat(full)
	if err != nil {
		return "", err
	}
	if info.Size() > maxFileSize {
		return "", fmt.Errorf("file too large: %d", info.Size())
	}
	payload, err := os.ReadFile(full)
	if err != nil {
		return "", err
	}
	return string(payload), nil
}

func (s *Store) WriteFile(name, version, filePath, content string) error {
	full, err := s.resolvePath(name, version, filePath)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o700); err != nil {
		return err
	}
	return os.WriteFile(full, []byte(content), 0o600)
}

func (s *Store) SaveNewVersion(name, version, newVersion string) (string, error) {
	if newVersion == "" {
		newVersion = bumpVersion(version)
	}
	if newVersion == "" {
		return "", errors.New("unable to determine new version")
	}
	if newVersion == version {
		return "", errors.New("new version must differ")
	}

	src := s.chartPath(name, version)
	dst := s.chartPath(name, newVersion)
	if _, err := os.Stat(dst); err == nil {
		return "", fmt.Errorf("version %s already exists", newVersion)
	}
	if err := copyDir(src, dst); err != nil {
		return "", err
	}
	if err := updateChartVersion(filepath.Join(dst, "Chart.yaml"), newVersion); err != nil {
		return "", err
	}
	return newVersion, nil
}

func (s *Store) ResolveLocalChart(name, version string) (string, error) {
	full := s.chartPath(name, version)
	if _, err := os.Stat(full); err != nil {
		return "", err
	}
	return full, nil
}

func (s *Store) HasVersion(name, version string) bool {
	if name == "" || version == "" {
		return false
	}
	_, err := os.Stat(s.chartPath(name, version))
	return err == nil
}

func (s *Store) DeleteVersion(name, version string) error {
	if name == "" || version == "" {
		return errors.New("name and version required")
	}
	return os.RemoveAll(s.chartPath(name, version))
}

func (s *Store) DeleteChart(name string) error {
	if name == "" {
		return errors.New("name required")
	}
	return os.RemoveAll(filepath.Join(s.root, name))
}

func (s *Store) listVersions(name string) ([]string, error) {
	path := filepath.Join(s.root, name)
	entries, err := os.ReadDir(path)
	if err != nil {
		return nil, err
	}
	versions := make([]string, 0)
	for _, entry := range entries {
		if entry.IsDir() {
			versions = append(versions, entry.Name())
		}
	}
	sort.Strings(versions)
	return versions, nil
}

func (s *Store) chartPath(name, version string) string {
	return filepath.Join(s.root, name, version)
}

func (s *Store) resolvePath(name, version, filePath string) (string, error) {
	clean := path.Clean("/" + filePath)
	clean = strings.TrimPrefix(clean, "/")
	if clean == "" || strings.Contains(clean, "..") {
		return "", errors.New("invalid path")
	}
	full := filepath.Join(s.chartPath(name, version), filepath.FromSlash(clean))
	root := s.chartPath(name, version)
	if !strings.HasPrefix(full, root+string(os.PathSeparator)) && full != root {
		return "", errors.New("path traversal blocked")
	}
	return full, nil
}

func extractArchive(src, dest string) error {
	file, err := os.Open(src)
	if err != nil {
		return err
	}
	defer file.Close()

	gz, err := gzip.NewReader(file)
	if err != nil {
		return err
	}
	defer gz.Close()

	tr := tar.NewReader(gz)
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			return err
		}
		if hdr == nil {
			continue
		}
		if hdr.FileInfo().Mode()&os.ModeSymlink != 0 {
			continue
		}

		clean := path.Clean(hdr.Name)
		clean = strings.TrimPrefix(clean, "./")
		parts := strings.SplitN(clean, "/", 2)
		if len(parts) < 2 {
			continue
		}
		rel := parts[1]
		rel = path.Clean(rel)
		if rel == "." || strings.HasPrefix(rel, "..") {
			continue
		}

		full := filepath.Join(dest, filepath.FromSlash(rel))
		if hdr.FileInfo().IsDir() {
			if err := os.MkdirAll(full, 0o700); err != nil {
				return err
			}
			continue
		}

		if err := os.MkdirAll(filepath.Dir(full), 0o700); err != nil {
			return err
		}
		out, err := os.OpenFile(full, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o600)
		if err != nil {
			return err
		}
		if _, err := io.Copy(out, tr); err != nil {
			out.Close()
			return err
		}
		out.Close()
	}
	return nil
}

func copyDir(src, dest string) error {
	return filepath.WalkDir(src, func(p string, d os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, p)
		if err != nil {
			return err
		}
		target := filepath.Join(dest, rel)
		if d.IsDir() {
			return os.MkdirAll(target, 0o700)
		}
		if d.Type()&os.ModeSymlink != 0 {
			return nil
		}
		payload, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		return os.WriteFile(target, payload, 0o600)
	})
}

func updateChartVersion(chartPath, version string) error {
	payload, err := os.ReadFile(chartPath)
	if err != nil {
		return err
	}
	var data map[string]interface{}
	if err := yaml.Unmarshal(payload, &data); err != nil {
		return err
	}
	data["version"] = version
	updated, err := yaml.Marshal(data)
	if err != nil {
		return err
	}
	return os.WriteFile(chartPath, updated, 0o600)
}

func bumpVersion(current string) string {
	trimmed := strings.TrimSpace(current)
	if trimmed == "" {
		return "v2"
	}
	if m := regexp.MustCompile(`^v?(\d+)$`).FindStringSubmatch(trimmed); len(m) == 2 {
		return fmt.Sprintf("v%d", atoi(m[1])+1)
	}
	if m := regexp.MustCompile(`^(\d+)\.(\d+)\.(\d+)$`).FindStringSubmatch(trimmed); len(m) == 4 {
		return fmt.Sprintf("%s.%s.%d", m[1], m[2], atoi(m[3])+1)
	}
	return trimmed + "-v2"
}

func atoi(value string) int {
	var out int
	for _, r := range value {
		out = out*10 + int(r-'0')
	}
	return out
}
