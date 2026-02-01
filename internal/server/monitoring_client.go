package server

import (
	"crypto/tls"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)

func (s *Server) monitoringSource(sourceType string) (*MonitoringSource, error) {
	if s.monitoringStore == nil {
		return nil, fmt.Errorf("monitoring store not configured")
	}
	return s.monitoringStore.DefaultByType(sourceType)
}

func buildMonitoringClient(src *MonitoringSource) *http.Client {
	timeout := time.Duration(src.TimeoutSeconds) * time.Second
	if timeout <= 0 {
		timeout = 10 * time.Second
	}
	tr := &http.Transport{
		TLSClientConfig: &tls.Config{InsecureSkipVerify: src.TLSInsecure},
	}
	return &http.Client{Timeout: timeout, Transport: tr}
}

func applyMonitoringAuth(req *http.Request, src *MonitoringSource) {
	switch src.Auth.Type {
	case "basic":
		req.SetBasicAuth(src.Auth.Username, src.Auth.Password)
	case "bearer":
		if src.Auth.Token != "" {
			req.Header.Set("Authorization", "Bearer "+src.Auth.Token)
		}
	case "api_key":
		if src.Auth.APIKey != "" {
			req.Header.Set("Authorization", "Bearer "+src.Auth.APIKey)
		}
	}
}

func joinMonitoringURL(base, path string) (string, error) {
	if base == "" {
		return "", fmt.Errorf("empty base url")
	}
	u, err := url.Parse(strings.TrimRight(base, "/"))
	if err != nil {
		return "", err
	}
	p := strings.TrimLeft(path, "/")
	u.Path = strings.TrimRight(u.Path, "/") + "/" + p
	return u.String(), nil
}
