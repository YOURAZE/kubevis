package helmstore

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"helm.sh/helm/v3/pkg/chart/loader"
)

type S3Store struct {
	client *minio.Client
	bucket string
	prefix string
}

func NewS3Store(endpoint, accessKey, secretKey, bucket, region, prefix string, useSSL bool) (*S3Store, error) {
	if endpoint == "" || accessKey == "" || secretKey == "" || bucket == "" {
		return nil, errors.New("s3 endpoint/accessKey/secretKey/bucket required")
	}
	if prefix == "" {
		prefix = "charts"
	}
	prefix = strings.Trim(prefix, "/")
	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		return nil, err
	}
	ctx := context.Background()
	exists, err := client.BucketExists(ctx, bucket)
	if err != nil {
		return nil, err
	}
	if !exists {
		if err := client.MakeBucket(ctx, bucket, minio.MakeBucketOptions{Region: region}); err != nil {
			return nil, err
		}
	}
	return &S3Store{client: client, bucket: bucket, prefix: prefix}, nil
}

func (s *S3Store) ImportChart(filePath string) (string, string, error) {
	if filePath == "" {
		return "", "", errors.New("chart file required")
	}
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
	if s.HasVersion(name, version) {
		return "", "", fmt.Errorf("chart %s version %s already exists", name, version)
	}

	tempDir, err := os.MkdirTemp("", "kubevis-chart-import-*")
	if err != nil {
		return "", "", err
	}
	defer os.RemoveAll(tempDir)

	if err := extractArchive(filePath, tempDir); err != nil {
		return "", "", err
	}
	if err := s.uploadDir(name, version, tempDir); err != nil {
		return "", "", err
	}
	return name, version, nil
}

func (s *S3Store) ListCharts() ([]ChartItem, error) {
	ctx := context.Background()
	prefix := s.prefix + "/"
	seen := map[string]map[string]struct{}{}
	for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: true}) {
		if obj.Err != nil {
			return nil, obj.Err
		}
		key := strings.TrimPrefix(obj.Key, prefix)
		parts := strings.SplitN(key, "/", 3)
		if len(parts) < 2 {
			continue
		}
		name := parts[0]
		version := parts[1]
		if name == "" || version == "" {
			continue
		}
		if _, ok := seen[name]; !ok {
			seen[name] = map[string]struct{}{}
		}
		seen[name][version] = struct{}{}
	}
	items := make([]ChartItem, 0, len(seen))
	for name, versions := range seen {
		list := make([]string, 0, len(versions))
		for v := range versions {
			list = append(list, v)
		}
		sort.Strings(list)
		items = append(items, ChartItem{Name: name, Versions: list})
	}
	sort.Slice(items, func(i, j int) bool { return items[i].Name < items[j].Name })
	return items, nil
}

func (s *S3Store) ListFiles(name, version string) ([]string, error) {
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return nil, err
	}
	ctx := context.Background()
	files := []string{}
	for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: true}) {
		if obj.Err != nil {
			return nil, obj.Err
		}
		rel := strings.TrimPrefix(obj.Key, prefix)
		if rel == "" || strings.HasSuffix(rel, "/") {
			continue
		}
		files = append(files, rel)
	}
	sort.Strings(files)
	return files, nil
}

func (s *S3Store) ReadFile(name, version, filePath string) (string, error) {
	key, err := s.objectKey(name, version, filePath)
	if err != nil {
		return "", err
	}
	ctx := context.Background()
	obj, err := s.client.GetObject(ctx, s.bucket, key, minio.GetObjectOptions{})
	if err != nil {
		return "", err
	}
	defer obj.Close()
	info, err := obj.Stat()
	if err != nil {
		return "", err
	}
	if info.Size > maxFileSize {
		return "", fmt.Errorf("file too large: %d", info.Size)
	}
	payload, err := io.ReadAll(obj)
	if err != nil {
		return "", err
	}
	return string(payload), nil
}

func (s *S3Store) WriteFile(name, version, filePath, content string) error {
	key, err := s.objectKey(name, version, filePath)
	if err != nil {
		return err
	}
	ctx := context.Background()
	reader := bytes.NewReader([]byte(content))
	_, err = s.client.PutObject(ctx, s.bucket, key, reader, int64(reader.Len()), minio.PutObjectOptions{})
	return err
}

func (s *S3Store) SaveNewVersion(name, version, newVersion string) (string, error) {
	if newVersion == "" {
		newVersion = bumpVersion(version)
	}
	if newVersion == "" {
		return "", errors.New("unable to determine new version")
	}
	if newVersion == version {
		return "", errors.New("new version must differ")
	}
	if s.HasVersion(name, newVersion) {
		return "", fmt.Errorf("version %s already exists", newVersion)
	}
	srcPrefix, err := s.chartPrefix(name, version)
	if err != nil {
		return "", err
	}
	dstPrefix, err := s.chartPrefix(name, newVersion)
	if err != nil {
		return "", err
	}
	ctx := context.Background()
	for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: srcPrefix, Recursive: true}) {
		if obj.Err != nil {
			return "", obj.Err
		}
		rel := strings.TrimPrefix(obj.Key, srcPrefix)
		if rel == "" || strings.HasSuffix(rel, "/") {
			continue
		}
		dstKey := dstPrefix + rel
		src := minio.CopySrcOptions{Bucket: s.bucket, Object: obj.Key}
		dst := minio.CopyDestOptions{Bucket: s.bucket, Object: dstKey}
		if _, err := s.client.CopyObject(ctx, dst, src); err != nil {
			return "", err
		}
	}
	chartContent, err := s.ReadFile(name, version, "Chart.yaml")
	if err != nil {
		return "", err
	}
	updated, err := updateChartVersionContent([]byte(chartContent), newVersion)
	if err != nil {
		return "", err
	}
	if err := s.WriteFile(name, newVersion, "Chart.yaml", string(updated)); err != nil {
		return "", err
	}
	return newVersion, nil
}

func (s *S3Store) ResolveLocalChart(name, version string) (string, error) {
	if name == "" || version == "" {
		return "", errors.New("name and version required")
	}
	base := filepath.Join(os.TempDir(), "kubevis-helm-charts", name, version)
	if err := os.RemoveAll(base); err != nil {
		return "", err
	}
	if err := os.MkdirAll(base, 0o700); err != nil {
		return "", err
	}
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return "", err
	}
	ctx := context.Background()
	for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: true}) {
		if obj.Err != nil {
			return "", obj.Err
		}
		rel := strings.TrimPrefix(obj.Key, prefix)
		if rel == "" || strings.HasSuffix(rel, "/") {
			continue
		}
		target := filepath.Join(base, filepath.FromSlash(rel))
		if !strings.HasPrefix(target, base+string(os.PathSeparator)) && target != base {
			return "", errors.New("invalid chart file path")
		}
		if err := os.MkdirAll(filepath.Dir(target), 0o700); err != nil {
			return "", err
		}
		reader, err := s.client.GetObject(ctx, s.bucket, obj.Key, minio.GetObjectOptions{})
		if err != nil {
			return "", err
		}
		payload, err := io.ReadAll(reader)
		reader.Close()
		if err != nil {
			return "", err
		}
		if err := os.WriteFile(target, payload, 0o600); err != nil {
			return "", err
		}
	}
	return base, nil
}

func (s *S3Store) HasVersion(name, version string) bool {
	if name == "" || version == "" {
		return false
	}
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return false
	}
	ctx := context.Background()
	for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: true}) {
		if obj.Err != nil {
			return false
		}
		if obj.Key != "" {
			return true
		}
	}
	return false
}

func (s *S3Store) DeleteVersion(name, version string) error {
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return err
	}
	return s.deletePrefix(prefix)
}

func (s *S3Store) DeleteChart(name string) error {
	if name == "" {
		return errors.New("name required")
	}
	prefix := s.prefix + "/" + name + "/"
	return s.deletePrefix(prefix)
}

func (s *S3Store) chartPrefix(name, version string) (string, error) {
	if name == "" || version == "" {
		return "", errors.New("name and version required")
	}
	return s.prefix + "/" + name + "/" + version + "/", nil
}

func (s *S3Store) objectKey(name, version, filePath string) (string, error) {
	clean := path.Clean("/" + filePath)
	clean = strings.TrimPrefix(clean, "/")
	if clean == "" || strings.Contains(clean, "..") {
		return "", errors.New("invalid path")
	}
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return "", err
	}
	return prefix + clean, nil
}

func (s *S3Store) deletePrefix(prefix string) error {
	ctx := context.Background()
	objects := make(chan minio.ObjectInfo)
	go func() {
		defer close(objects)
		for obj := range s.client.ListObjects(ctx, s.bucket, minio.ListObjectsOptions{Prefix: prefix, Recursive: true}) {
			if obj.Err != nil {
				continue
			}
			objects <- obj
		}
	}()
	for res := range s.client.RemoveObjects(ctx, s.bucket, objects, minio.RemoveObjectsOptions{}) {
		if res.Err != nil {
			return res.Err
		}
	}
	return nil
}

func (s *S3Store) uploadDir(name, version, root string) error {
	prefix, err := s.chartPrefix(name, version)
	if err != nil {
		return err
	}
	ctx := context.Background()
	return filepath.WalkDir(root, func(p string, d os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			return nil
		}
		if d.Type()&os.ModeSymlink != 0 {
			return nil
		}
		rel, err := filepath.Rel(root, p)
		if err != nil {
			return err
		}
		key := prefix + path.Clean(path.Join("/", filepath.ToSlash(rel)))[1:]
		payload, err := os.ReadFile(p)
		if err != nil {
			return err
		}
		reader := bytes.NewReader(payload)
		_, err = s.client.PutObject(ctx, s.bucket, key, reader, int64(len(payload)), minio.PutObjectOptions{})
		return err
	})
}
