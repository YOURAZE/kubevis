package server

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"kubevis/internal/auth"
	"kubevis/internal/httpx"
)

type monitoringSourceRequest struct {
	Name           string         `json:"name"`
	Type           string         `json:"type"`
	URL            string         `json:"url"`
	Auth           MonitoringAuth `json:"auth"`
	TLSInsecure    bool           `json:"tls_insecure"`
	TimeoutSeconds int            `json:"timeout_seconds"`
	IsDefault      bool           `json:"is_default"`
}

type monitoringSilenceRequest struct {
	Labels          map[string]string `json:"labels"`
	DurationMinutes int               `json:"duration_minutes"`
	Comment         string            `json:"comment"`
}

type monitoringChannelRequest struct {
	Name    string            `json:"name"`
	Type    string            `json:"type"`
	Config  map[string]string `json:"config"`
	Enabled bool              `json:"enabled"`
}

type monitoringChannelTestRequest struct {
	Target string `json:"target"`
}

type monitoringRuleRequest struct {
	Name        string            `json:"name"`
	Scope       string            `json:"scope"`
	Namespace   string            `json:"namespace"`
	Expr        string            `json:"expr"`
	ForDuration string            `json:"for"`
	Severity    string            `json:"severity"`
	Labels      map[string]string `json:"labels"`
	Annotations map[string]string `json:"annotations"`
	ChannelIDs  []string          `json:"channel_ids"`
	Enabled     bool              `json:"enabled"`
}

type monitoringAlertAssignRequest struct {
	Assignee string `json:"assignee"`
	Comment  string `json:"comment"`
}

type monitoringAlertNoteRequest struct {
	Comment string `json:"comment"`
}

type monitoringSourceCheckDetail struct {
	Status     string `json:"status"`
	Message    string `json:"message"`
	HTTPStatus int    `json:"http_status,omitempty"`
	Version    string `json:"version,omitempty"`
	User       string `json:"user,omitempty"`
	Endpoint   string `json:"endpoint,omitempty"`
}

type alertManagerAlert struct {
	Labels       map[string]string `json:"labels"`
	Annotations  map[string]string `json:"annotations"`
	StartsAt     time.Time         `json:"startsAt"`
	EndsAt       time.Time         `json:"endsAt"`
	GeneratorURL string            `json:"generatorURL"`
	Fingerprint  string            `json:"fingerprint"`
	Status       struct {
		State string `json:"state"`
	} `json:"status"`
}

type monitoringAlertItem struct {
	Fingerprint   string            `json:"fingerprint"`
	Name          string            `json:"name"`
	Severity      string            `json:"severity"`
	Status        string            `json:"status"`
	TriggerCount  int               `json:"trigger_count,omitempty"`
	Labels        map[string]string `json:"labels"`
	Annotations   map[string]string `json:"annotations"`
	StartsAt      time.Time         `json:"starts_at"`
	EndsAt        time.Time         `json:"ends_at"`
	AckedBy       string            `json:"acked_by,omitempty"`
	AckedAt       *time.Time        `json:"acked_at,omitempty"`
	SilencedBy    string            `json:"silenced_by,omitempty"`
	SilencedAt    *time.Time        `json:"silenced_at,omitempty"`
	SilencedUntil *time.Time        `json:"silenced_until,omitempty"`
	ClosedBy      string            `json:"closed_by,omitempty"`
	ClosedAt      *time.Time        `json:"closed_at,omitempty"`
	AssignedTo    string            `json:"assigned_to,omitempty"`
	AssignedAt    *time.Time        `json:"assigned_at,omitempty"`
	Actions       []AlertAction     `json:"actions,omitempty"`
}

func (s *Server) handleMonitoringSources(w http.ResponseWriter, r *http.Request) {
	if s.monitoringStore == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []MonitoringSourcePublic{}})
		return
	}
	items, err := s.monitoringStore.List()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	out := make([]MonitoringSourcePublic, 0, len(items))
	for _, item := range items {
		out = append(out, sanitizeMonitoringSource(item))
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": out})
}

func (s *Server) handleMonitoringSourceCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req monitoringSourceRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := validateMonitoringSourceRequest(req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	entry, err := s.monitoringStore.Add(MonitoringSource{
		Name:           req.Name,
		Type:           strings.ToLower(req.Type),
		URL:            strings.TrimRight(req.URL, "/"),
		Auth:           normalizeMonitoringAuth(req.Auth),
		TLSInsecure:    req.TLSInsecure,
		TimeoutSeconds: req.TimeoutSeconds,
		IsDefault:      req.IsDefault,
		Status:         "unknown",
	})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_monitoring_source", "monitoring/source", map[string]interface{}{
		"id":   entry.ID,
		"type": entry.Type,
		"name": entry.Name,
	})
	httpx.RespondJSON(w, http.StatusOK, sanitizeMonitoringSource(entry))
}

func (s *Server) handleMonitoringSourceUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	var req monitoringSourceRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Type != "" {
		if !isValidMonitoringType(req.Type) {
			httpx.RespondError(w, http.StatusBadRequest, "invalid source type")
			return
		}
	}
	if req.URL != "" {
		if err := validateMonitoringURL(req.URL); err != nil {
			httpx.RespondError(w, http.StatusBadRequest, err.Error())
			return
		}
	}
	auth := req.Auth
	if auth.Type != "" {
		auth = normalizeMonitoringAuth(auth)
	}
	entry, err := s.monitoringStore.Update(id, MonitoringSource{
		Name:           req.Name,
		Type:           strings.ToLower(req.Type),
		URL:            strings.TrimRight(req.URL, "/"),
		Auth:           auth,
		TLSInsecure:    req.TLSInsecure,
		TimeoutSeconds: req.TimeoutSeconds,
		IsDefault:      req.IsDefault,
	})
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "update_monitoring_source", "monitoring/source/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, sanitizeMonitoringSource(entry))
}

func (s *Server) handleMonitoringSourceDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	if err := s.monitoringStore.Delete(id); err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "delete_monitoring_source", "monitoring/source/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"deleted": true})
}

func (s *Server) handleMonitoringSourceCheck(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	source, err := s.monitoringStore.Get(id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	check := s.checkMonitoringSourceDetail(source)
	now := time.Now().UTC()
	updated, err := s.monitoringStore.Update(id, MonitoringSource{
		Status:        check.Status,
		LastCheckedAt: &now,
	})
	if err != nil {
		updated = *source
	}
	resp := map[string]interface{}{
		"source":  sanitizeMonitoringSource(updated),
		"check":   check,
		"checked": now,
	}
	httpx.RespondJSON(w, http.StatusOK, resp)
}

func (s *Server) handleMonitoringMetrics(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("query")
	if strings.TrimSpace(query) == "" {
		httpx.RespondError(w, http.StatusBadRequest, "query is required")
		return
	}
	source, err := s.monitoringSource("prometheus")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "prometheus source not configured")
		return
	}
	client := buildMonitoringClient(source)
	endpoint, err := monitoringQueryEndpoint(source.URL, r.URL.Query())
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	applyMonitoringAuth(req, source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	forwardJSONResponse(w, resp)
}

func (s *Server) handleMonitoringAlerts(w http.ResponseWriter, r *http.Request) {
	source, err := s.monitoringSource("alertmanager")
	if err != nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
			"items":      []monitoringAlertItem{},
			"configured": false,
		})
		return
	}
	client := buildMonitoringClient(source)
	endpoint, err := joinMonitoringURL(source.URL, "/api/v2/alerts")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	applyMonitoringAuth(req, source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		forwardJSONResponse(w, resp)
		return
	}
	var alerts []alertManagerAlert
	if err := json.NewDecoder(resp.Body).Decode(&alerts); err != nil {
		httpx.RespondError(w, http.StatusBadGateway, "invalid alertmanager response")
		return
	}
	stateMap, _ := s.alertStore.GetAll()
	items := make([]monitoringAlertItem, 0, len(alerts))
	now := time.Now().UTC()
	for _, alert := range alerts {
		name := alert.Labels["alertname"]
		severity := alert.Labels["severity"]
		status := strings.ToLower(alert.Status.State)
		switch status {
		case "active":
			status = "firing"
		case "suppressed":
			status = "silenced"
		}
		prevState := stateMap[alert.Fingerprint]
		triggerCount := prevState.TriggerCount
		lastStartsAtChanged := false
		if status == "firing" {
			if prevState.LastStartsAt == nil || !prevState.LastStartsAt.Equal(alert.StartsAt) {
				triggerCount++
				lastStartsAtChanged = true
			} else if triggerCount == 0 {
				triggerCount = 1
				lastStartsAtChanged = true
			}
		}
		item := monitoringAlertItem{
			Fingerprint:  alert.Fingerprint,
			Name:         name,
			Severity:     severity,
			Status:       status,
			TriggerCount: triggerCount,
			Labels:       alert.Labels,
			Annotations:  alert.Annotations,
			StartsAt:     alert.StartsAt,
			EndsAt:       alert.EndsAt,
		}
		if prevState.Fingerprint != "" {
			item.AckedBy = prevState.AckedBy
			item.AckedAt = prevState.AckedAt
			item.SilencedBy = prevState.SilencedBy
			item.SilencedAt = prevState.SilencedAt
			item.SilencedUntil = prevState.SilencedUntil
			item.ClosedBy = prevState.ClosedBy
			item.ClosedAt = prevState.ClosedAt
			item.AssignedTo = prevState.AssignedTo
			item.AssignedAt = prevState.AssignedAt
			item.Actions = prevState.Actions
			if status == "" || status == "firing" {
				if prevState.SilencedUntil != nil && now.Before(*prevState.SilencedUntil) {
					item.Status = "silenced"
				} else if prevState.AckedAt != nil {
					item.Status = "acked"
				}
			}
			if item.Status != "resolved" && prevState.ClosedAt != nil {
				item.Status = "resolved"
			}
		}
		needsUpdate := prevState.LastStatus != status || triggerCount != prevState.TriggerCount || lastStartsAtChanged
		if needsUpdate {
			update := AlertState{
				Fingerprint:  alert.Fingerprint,
				TriggerCount: triggerCount,
				LastStatus:   status,
				LastSeenAt:   &now,
			}
			if status == "firing" {
				update.LastStartsAt = &alert.StartsAt
			}
			_ = s.alertStore.Upsert(update)
		}
		items = append(items, item)
	}
	sort.Slice(items, func(i, j int) bool {
		return items[i].StartsAt.After(items[j].StartsAt)
	})
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"items":      items,
		"configured": true,
	})
}

func (s *Server) handleMonitoringAlertChannels(w http.ResponseWriter, r *http.Request) {
	if s.channelStore == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []AlertChannelPublic{}})
		return
	}
	items, err := s.channelStore.List()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	out := make([]AlertChannelPublic, 0, len(items))
	for _, item := range items {
		out = append(out, sanitizeAlertChannel(item))
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": out})
}

func (s *Server) handleMonitoringAlertRules(w http.ResponseWriter, r *http.Request) {
	if s.ruleStore == nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": []AlertRule{}})
		return
	}
	items, err := s.ruleStore.List()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}

func (s *Server) handleMonitoringAlertRuleCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req monitoringRuleRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if strings.TrimSpace(req.Name) == "" || strings.TrimSpace(req.Expr) == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and expr are required")
		return
	}
	entry, err := s.ruleStore.Add(AlertRule{
		Name:        req.Name,
		Scope:       normalizeRuleScope(req.Scope),
		Namespace:   req.Namespace,
		Expr:        req.Expr,
		ForDuration: normalizeRuleFor(req.ForDuration),
		Severity:    normalizeRuleSeverity(req.Severity),
		Labels:      req.Labels,
		Annotations: req.Annotations,
		ChannelIDs:  req.ChannelIDs,
		Enabled:     req.Enabled,
	})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if entry.Enabled {
		if err := s.syncPrometheusRule(r.Context(), entry); err != nil {
			_ = s.ruleStore.Delete(entry.ID)
			httpx.RespondError(w, http.StatusBadGateway, err.Error())
			return
		}
	}
	s.writeAudit(r, "create_alert_rule", "monitoring/rule", map[string]interface{}{
		"id":   entry.ID,
		"name": entry.Name,
	})
	httpx.RespondJSON(w, http.StatusOK, entry)
}

func (s *Server) handleMonitoringAlertRuleUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	current, err := s.ruleStore.Get(id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	var req monitoringRuleRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	entry, err := s.ruleStore.Update(id, AlertRule{
		Name:        req.Name,
		Scope:       normalizeRuleScope(req.Scope),
		Namespace:   req.Namespace,
		Expr:        req.Expr,
		ForDuration: normalizeRuleFor(req.ForDuration),
		Severity:    normalizeRuleSeverity(req.Severity),
		Labels:      req.Labels,
		Annotations: req.Annotations,
		ChannelIDs:  req.ChannelIDs,
		Enabled:     req.Enabled,
	})
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	if entry.Enabled {
		if current.Enabled && current.Namespace != entry.Namespace && current.Namespace != "" {
			_ = s.deletePrometheusRule(r.Context(), *current)
		}
		if err := s.syncPrometheusRule(r.Context(), entry); err != nil {
			_, _ = s.ruleStore.Replace(id, *current)
			httpx.RespondError(w, http.StatusBadGateway, err.Error())
			return
		}
	} else {
		if err := s.deletePrometheusRule(r.Context(), entry); err != nil {
			_, _ = s.ruleStore.Replace(id, *current)
			httpx.RespondError(w, http.StatusBadGateway, err.Error())
			return
		}
	}
	s.writeAudit(r, "update_alert_rule", "monitoring/rule/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, entry)
}

func (s *Server) handleMonitoringAlertRuleDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	current, err := s.ruleStore.Get(id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	if current.Enabled {
		if err := s.deletePrometheusRule(r.Context(), *current); err != nil {
			httpx.RespondError(w, http.StatusBadGateway, err.Error())
			return
		}
	}
	if err := s.ruleStore.Delete(id); err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "delete_alert_rule", "monitoring/rule/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"deleted": true})
}

func (s *Server) handleMonitoringAlertChannelCreate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	var req monitoringChannelRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if strings.TrimSpace(req.Name) == "" || strings.TrimSpace(req.Type) == "" {
		httpx.RespondError(w, http.StatusBadRequest, "name and type are required")
		return
	}
	if !isValidChannelType(req.Type) {
		httpx.RespondError(w, http.StatusBadRequest, "invalid channel type")
		return
	}
	now := time.Now().UTC()
	entry, err := s.channelStore.Add(AlertChannel{
		Name:      req.Name,
		Type:      strings.ToLower(req.Type),
		Config:    req.Config,
		Enabled:   req.Enabled,
		UpdatedAt: &now,
	})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "create_alert_channel", "monitoring/channel", map[string]interface{}{
		"id":   entry.ID,
		"type": entry.Type,
		"name": entry.Name,
	})
	httpx.RespondJSON(w, http.StatusOK, sanitizeAlertChannel(entry))
}

func (s *Server) handleMonitoringAlertChannelUpdate(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	var req monitoringChannelRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Type != "" && !isValidChannelType(req.Type) {
		httpx.RespondError(w, http.StatusBadRequest, "invalid channel type")
		return
	}
	now := time.Now().UTC()
	entry, err := s.channelStore.Update(id, AlertChannel{
		Name:      req.Name,
		Type:      strings.ToLower(req.Type),
		Config:    req.Config,
		Enabled:   req.Enabled,
		UpdatedAt: &now,
	})
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "update_alert_channel", "monitoring/channel/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, sanitizeAlertChannel(entry))
}

func (s *Server) handleMonitoringAlertChannelDelete(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	if err := s.channelStore.Delete(id); err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "delete_alert_channel", "monitoring/channel/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"deleted": true})
}

func (s *Server) handleMonitoringAlertChannelExport(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	if s.channelStore == nil {
		httpx.RespondError(w, http.StatusBadRequest, "channel store unavailable")
		return
	}
	items, err := s.channelStore.List()
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	now := time.Now().UTC()
	content := buildAlertmanagerConfig(items, resolveKubevisVersion(), now)
	w.Header().Set("Content-Type", "text/yaml; charset=utf-8")
	w.Header().Set("Content-Disposition", "attachment; filename=alertmanager-kubevis.yaml")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(content))
}

func (s *Server) handleMonitoringAlertChannelTest(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	channel, err := s.channelStore.Get(id)
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	if !channel.Enabled {
		httpx.RespondError(w, http.StatusBadRequest, "channel disabled")
		return
	}
	var testReq monitoringChannelTestRequest
	if r.ContentLength > 0 {
		decErr := httpx.DecodeJSON(r, &testReq)
		if decErr != nil && decErr != io.EOF {
			httpx.RespondError(w, http.StatusBadRequest, decErr.Error())
			return
		}
	}
	testChannel := *channel
	if strings.TrimSpace(testReq.Target) != "" {
		override := map[string]string{}
		switch strings.ToLower(testChannel.Type) {
		case "email":
			override["to"] = strings.TrimSpace(testReq.Target)
		case "webhook":
			override["url"] = strings.TrimSpace(testReq.Target)
		case "im":
			override["webhook_url"] = strings.TrimSpace(testReq.Target)
		case "sms":
			override["receivers"] = strings.TrimSpace(testReq.Target)
		}
		if len(override) > 0 {
			testChannel.Config = mergeAlertChannelConfig(testChannel.Config, override)
		}
	}
	if err := sendTestAlert(testChannel); err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	now := time.Now().UTC()
	entry, err := s.channelStore.Update(id, AlertChannel{LastTestAt: &now})
	if err != nil {
		httpx.RespondError(w, http.StatusNotFound, err.Error())
		return
	}
	s.writeAudit(r, "test_alert_channel", "monitoring/channel/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"message": "test sent",
		"channel": sanitizeAlertChannel(entry),
	})
}

func isValidChannelType(value string) bool {
	switch strings.ToLower(value) {
	case "email", "webhook", "im", "sms":
		return true
	default:
		return false
	}
}

func normalizeRuleScope(value string) string {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "cluster", "node", "service", "pod", "namespace", "workload":
		return strings.ToLower(value)
	default:
		return "cluster"
	}
}

func normalizeRuleSeverity(value string) string {
	switch strings.ToUpper(strings.TrimSpace(value)) {
	case "P1", "CRITICAL":
		return "P1"
	case "P3", "INFO":
		return "P3"
	default:
		return "P2"
	}
}

func normalizeRuleFor(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return "5m"
	}
	return value
}

func buildAlertmanagerConfig(channels []AlertChannel, version string, generatedAt time.Time) string {
	var b strings.Builder
	b.WriteString("# Generated by KubeVis - Alertmanager routing config\n")
	b.WriteString("# version: " + version + "\n")
	b.WriteString("# generated_at: " + generatedAt.Format(time.RFC3339) + "\n")
	b.WriteString("global:\n")
	b.WriteString("  resolve_timeout: 5m\n\n")
	b.WriteString("route:\n")
	b.WriteString("  group_by: ['alertname', 'namespace']\n")
	b.WriteString("  group_wait: 30s\n")
	b.WriteString("  group_interval: 5m\n")
	b.WriteString("  repeat_interval: 2h\n")
	b.WriteString("  receiver: 'default'\n")
	b.WriteString("  routes:\n")
	for _, ch := range channels {
		if !ch.Enabled {
			continue
		}
		pattern := ".*" + regexp.QuoteMeta(ch.ID) + ".*"
		receiver := alertmanagerReceiverName(ch.ID)
		b.WriteString("    - match_re:\n")
		b.WriteString("        kubevis_channels: " + yamlQuote(pattern) + "\n")
		b.WriteString("      receiver: " + yamlQuote(receiver) + "\n")
	}
	b.WriteString("\nreceivers:\n")
	b.WriteString("  - name: 'default'\n")
	for _, ch := range channels {
		receiver := alertmanagerReceiverName(ch.ID)
		if !ch.Enabled {
			b.WriteString("  # disabled\n")
		}
		b.WriteString("  - name: " + yamlQuote(receiver) + "\n")
		switch strings.ToLower(ch.Type) {
		case "email":
			appendEmailReceiver(&b, ch)
		case "webhook", "im", "sms":
			appendWebhookReceiver(&b, ch)
		default:
			b.WriteString("    # unsupported channel type\n")
		}
	}
	return b.String()
}

func resolveKubevisVersion() string {
	if val := strings.TrimSpace(os.Getenv("KUBEVIS_VERSION")); val != "" {
		return val
	}
	return "unknown"
}

func alertmanagerReceiverName(id string) string {
	if id == "" {
		return "kubevis_channel"
	}
	var out strings.Builder
	out.WriteString("kubevis_")
	for _, r := range id {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '_' {
			out.WriteRune(r)
		} else {
			out.WriteRune('_')
		}
	}
	return out.String()
}

func yamlQuote(value string) string {
	escaped := strings.ReplaceAll(value, "'", "''")
	return "'" + escaped + "'"
}

func appendEmailReceiver(b *strings.Builder, ch AlertChannel) {
	config := ch.Config
	to := strings.TrimSpace(config["to"])
	from := strings.TrimSpace(config["from"])
	host := strings.TrimSpace(config["smtp_host"])
	port := strings.TrimSpace(config["smtp_port"])
	user := strings.TrimSpace(config["username"])
	pass := strings.TrimSpace(config["password"])
	if to == "" {
		to = "ops@example.com"
	}
	if from == "" {
		from = "alertmanager@example.com"
	}
	if host == "" {
		host = "smtp.example.com"
	}
	smarthost := host
	if port != "" {
		smarthost = host + ":" + port
	} else if !strings.Contains(smarthost, ":") {
		smarthost = host + ":587"
	}
	requireTLS := strings.ToLower(strings.TrimSpace(config["tls"])) == "true"
	b.WriteString("    email_configs:\n")
	b.WriteString("      - to: " + yamlQuote(to) + "\n")
	b.WriteString("        from: " + yamlQuote(from) + "\n")
	b.WriteString("        smarthost: " + yamlQuote(smarthost) + "\n")
	if user != "" {
		b.WriteString("        auth_username: " + yamlQuote(user) + "\n")
	}
	if pass != "" {
		b.WriteString("        auth_password: " + yamlQuote(pass) + "\n")
	}
	b.WriteString("        require_tls: " + strconv.FormatBool(requireTLS) + "\n")
	b.WriteString("        send_resolved: true\n")
}

func appendWebhookReceiver(b *strings.Builder, ch AlertChannel) {
	config := ch.Config
	urlValue := ""
	switch strings.ToLower(ch.Type) {
	case "webhook":
		urlValue = strings.TrimSpace(config["url"])
	case "im":
		urlValue = strings.TrimSpace(config["webhook_url"])
		if urlValue == "" {
			urlValue = strings.TrimSpace(config["url"])
		}
	case "sms":
		urlValue = strings.TrimSpace(config["api_url"])
	}
	if urlValue == "" {
		urlValue = "https://hooks.example.com/replace-me"
	}
	b.WriteString("    webhook_configs:\n")
	b.WriteString("      - url: " + yamlQuote(urlValue) + "\n")
	b.WriteString("        send_resolved: true\n")
}

func (s *Server) handleMonitoringAlertAck(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	user := auth.CurrentUser(r.Context())
	now := time.Now().UTC()
	state := AlertState{
		Fingerprint: id,
		AckedBy:     user.Name,
		AckedAt:     &now,
		Actions: []AlertAction{{
			Action: "ack",
			By:     user.Name,
			At:     now,
		}},
	}
	if err := s.alertStore.Upsert(state); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "ack_alert", "alert/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"acked": true})
}

func (s *Server) handleMonitoringAlertResolve(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	user := auth.CurrentUser(r.Context())
	now := time.Now().UTC()
	state := AlertState{
		Fingerprint: id,
		ClosedBy:    user.Name,
		ClosedAt:    &now,
		Actions: []AlertAction{{
			Action: "resolve",
			By:     user.Name,
			At:     now,
		}},
	}
	if err := s.alertStore.Upsert(state); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "resolve_alert", "alert/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"resolved": true})
}

func (s *Server) handleMonitoringAlertSilence(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	source, err := s.monitoringSource("alertmanager")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "alertmanager source not configured")
		return
	}
	var reqBody monitoringSilenceRequest
	if err := httpx.DecodeJSON(r, &reqBody); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	if len(reqBody.Labels) == 0 {
		httpx.RespondError(w, http.StatusBadRequest, "labels required")
		return
	}
	if reqBody.DurationMinutes <= 0 {
		reqBody.DurationMinutes = 120
	}
	now := time.Now().UTC()
	ends := now.Add(time.Duration(reqBody.DurationMinutes) * time.Minute)
	matchers := make([]map[string]interface{}, 0, len(reqBody.Labels))
	for k, v := range reqBody.Labels {
		matchers = append(matchers, map[string]interface{}{
			"name":    k,
			"value":   v,
			"isRegex": false,
		})
	}
	user := auth.CurrentUser(r.Context())
	payload := map[string]interface{}{
		"matchers":  matchers,
		"startsAt":  now.Format(time.RFC3339),
		"endsAt":    ends.Format(time.RFC3339),
		"createdBy": user.Name,
		"comment":   reqBody.Comment,
	}
	data, _ := json.Marshal(payload)
	client := buildMonitoringClient(source)
	endpoint, err := joinMonitoringURL(source.URL, "/api/v2/silences")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	req, err := http.NewRequest(http.MethodPost, endpoint, bytes.NewReader(data))
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	req.Header.Set("Content-Type", "application/json")
	applyMonitoringAuth(req, source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode < 300 {
		comment := strings.TrimSpace(reqBody.Comment)
		if comment == "" {
			comment = fmt.Sprintf("silenced %dm", reqBody.DurationMinutes)
		}
		state := AlertState{
			Fingerprint:   id,
			SilencedBy:    user.Name,
			SilencedAt:    &now,
			SilencedUntil: &ends,
			Actions: []AlertAction{{
				Action:  "silence",
				By:      user.Name,
				At:      now,
				Comment: comment,
			}},
		}
		_ = s.alertStore.Upsert(state)
		s.writeAudit(r, "silence_alert", "alert/"+id, map[string]interface{}{"duration_minutes": reqBody.DurationMinutes})
	}
	forwardJSONResponse(w, resp)
}

func (s *Server) handleMonitoringAlertAssign(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	var req monitoringAlertAssignRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	assignee := strings.TrimSpace(req.Assignee)
	if assignee == "" {
		httpx.RespondError(w, http.StatusBadRequest, "assignee is required")
		return
	}
	user := auth.CurrentUser(r.Context())
	now := time.Now().UTC()
	state := AlertState{
		Fingerprint: id,
		AssignedTo:  assignee,
		AssignedAt:  &now,
		Actions: []AlertAction{{
			Action:  "assign",
			By:      user.Name,
			At:      now,
			Comment: strings.TrimSpace(req.Comment),
		}},
	}
	if err := s.alertStore.Upsert(state); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "assign_alert", "alert/"+id, map[string]interface{}{"assignee": assignee})
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
		"assigned": true,
		"assignee": assignee,
	})
}

func (s *Server) handleMonitoringAlertNote(w http.ResponseWriter, r *http.Request) {
	if !s.requireAdmin(w, r) {
		return
	}
	id := chiParam(r, "id")
	var req monitoringAlertNoteRequest
	if err := httpx.DecodeJSON(r, &req); err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	comment := strings.TrimSpace(req.Comment)
	if comment == "" {
		httpx.RespondError(w, http.StatusBadRequest, "comment is required")
		return
	}
	user := auth.CurrentUser(r.Context())
	now := time.Now().UTC()
	state := AlertState{
		Fingerprint: id,
		Actions: []AlertAction{{
			Action:  "note",
			By:      user.Name,
			At:      now,
			Comment: comment,
		}},
	}
	if err := s.alertStore.Upsert(state); err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	s.writeAudit(r, "alert_note", "alert/"+id, nil)
	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"noted": true})
}

func (s *Server) handleMonitoringGrafanaDashboards(w http.ResponseWriter, r *http.Request) {
	source, err := s.monitoringSource("grafana")
	if err != nil {
		httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{
			"items":      []interface{}{},
			"configured": false,
		})
		return
	}
	client := buildMonitoringClient(source)
	endpoint, err := joinMonitoringURL(source.URL, "/api/search")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	q := url.Values{}
	q.Set("type", "dash-db")
	req, err := http.NewRequest(http.MethodGet, endpoint+"?"+q.Encode(), nil)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	applyMonitoringAuth(req, source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	forwardJSONResponse(w, resp)
}

func (s *Server) handleMonitoringGrafanaDashboard(w http.ResponseWriter, r *http.Request) {
	source, err := s.monitoringSource("grafana")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "grafana source not configured")
		return
	}
	uid := chiParam(r, "uid")
	client := buildMonitoringClient(source)
	endpoint, err := joinMonitoringURL(source.URL, "/api/dashboards/uid/"+uid)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	applyMonitoringAuth(req, source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	forwardJSONResponse(w, resp)
}

func (s *Server) handleMonitoringGrafanaProxy(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		httpx.RespondError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	source, err := s.monitoringSource("grafana")
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, "grafana source not configured")
		return
	}
	path := chiParam(r, "path")
	if strings.Contains(path, "..") {
		httpx.RespondError(w, http.StatusBadRequest, "invalid path")
		return
	}
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	endpoint, err := joinMonitoringURL(source.URL, path)
	if err != nil {
		httpx.RespondError(w, http.StatusBadRequest, err.Error())
		return
	}
	query := r.URL.Query()
	if len(query) > 0 {
		endpoint = endpoint + "?" + query.Encode()
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}
	applyMonitoringAuth(req, source)
	client := buildMonitoringClient(source)
	resp, err := client.Do(req)
	if err != nil {
		httpx.RespondError(w, http.StatusBadGateway, err.Error())
		return
	}
	defer resp.Body.Close()
	forwardProxyResponse(w, resp)
}

func validateMonitoringSourceRequest(req monitoringSourceRequest) error {
	if strings.TrimSpace(req.Name) == "" {
		return fmt.Errorf("name is required")
	}
	if strings.TrimSpace(req.Type) == "" {
		return fmt.Errorf("type is required")
	}
	if !isValidMonitoringType(req.Type) {
		return fmt.Errorf("invalid source type")
	}
	if strings.TrimSpace(req.URL) == "" {
		return fmt.Errorf("url is required")
	}
	if err := validateMonitoringURL(req.URL); err != nil {
		return err
	}
	req.Auth = normalizeMonitoringAuth(req.Auth)
	return nil
}

func isValidMonitoringType(value string) bool {
	switch strings.ToLower(value) {
	case "prometheus", "grafana", "alertmanager":
		return true
	default:
		return false
	}
}

func validateMonitoringURL(raw string) error {
	parsed, err := url.Parse(raw)
	if err != nil || parsed.Scheme == "" || parsed.Host == "" {
		return fmt.Errorf("invalid url")
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return fmt.Errorf("url scheme must be http or https")
	}
	return nil
}

func normalizeMonitoringAuth(auth MonitoringAuth) MonitoringAuth {
	if auth.Type == "" {
		auth.Type = "none"
	}
	return auth
}

func (s *Server) checkMonitoringSourceDetail(src *MonitoringSource) monitoringSourceCheckDetail {
	if src == nil {
		return monitoringSourceCheckDetail{Status: "unknown", Message: "source not configured"}
	}
	client := buildMonitoringClient(src)
	switch src.Type {
	case "prometheus":
		return checkPrometheusSource(client, src)
	case "grafana":
		return checkGrafanaSource(client, src)
	case "alertmanager":
		return checkAlertmanagerSource(client, src)
	default:
		return monitoringSourceCheckDetail{Status: "unknown", Message: "unsupported source type"}
	}
}

func checkPrometheusSource(client *http.Client, src *MonitoringSource) monitoringSourceCheckDetail {
	paths := []string{"/api/v1/status/buildinfo", "/-/ready"}
	var lastStatus int
	var lastErr string
	for _, p := range paths {
		endpoint, err := joinMonitoringURL(src.URL, p)
		if err != nil {
			lastErr = err.Error()
			continue
		}
		req, err := http.NewRequest(http.MethodGet, endpoint, nil)
		if err != nil {
			lastErr = err.Error()
			continue
		}
		applyMonitoringAuth(req, src)
		resp, err := client.Do(req)
		if err != nil {
			lastErr = err.Error()
			continue
		}
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
		resp.Body.Close()
		lastStatus = resp.StatusCode
		if resp.StatusCode >= 200 && resp.StatusCode < 300 {
			version := ""
			if strings.Contains(p, "buildinfo") {
				var payload struct {
					Data struct {
						Version string `json:"version"`
					} `json:"data"`
				}
				if err := json.Unmarshal(body, &payload); err == nil {
					version = payload.Data.Version
				}
			}
			return monitoringSourceCheckDetail{
				Status:     "available",
				Message:    "ok",
				HTTPStatus: resp.StatusCode,
				Version:    version,
				Endpoint:   endpoint,
			}
		}
		lastErr = resp.Status
	}
	message := "check failed"
	if lastErr != "" {
		message = lastErr
	}
	return monitoringSourceCheckDetail{
		Status:     "unavailable",
		Message:    message,
		HTTPStatus: lastStatus,
	}
}

func checkGrafanaSource(client *http.Client, src *MonitoringSource) monitoringSourceCheckDetail {
	endpoint, err := joinMonitoringURL(src.URL, "/api/health")
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	applyMonitoringAuth(req, src)
	resp, err := client.Do(req)
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return monitoringSourceCheckDetail{
			Status:     "unavailable",
			Message:    resp.Status,
			HTTPStatus: resp.StatusCode,
			Endpoint:   endpoint,
		}
	}
	version := ""
	var payload struct {
		Version string `json:"version"`
	}
	if err := json.Unmarshal(body, &payload); err == nil {
		version = payload.Version
	}
	user := ""
	userEndpoint, err := joinMonitoringURL(src.URL, "/api/user")
	if err == nil {
		userReq, err := http.NewRequest(http.MethodGet, userEndpoint, nil)
		if err == nil {
			applyMonitoringAuth(userReq, src)
			if userResp, err := client.Do(userReq); err == nil {
				userBody, _ := io.ReadAll(io.LimitReader(userResp.Body, 1<<20))
				userResp.Body.Close()
				if userResp.StatusCode >= 200 && userResp.StatusCode < 300 {
					var userPayload struct {
						Login string `json:"login"`
						Name  string `json:"name"`
						Email string `json:"email"`
					}
					if err := json.Unmarshal(userBody, &userPayload); err == nil {
						if userPayload.Login != "" {
							user = userPayload.Login
						} else if userPayload.Name != "" {
							user = userPayload.Name
						} else if userPayload.Email != "" {
							user = userPayload.Email
						}
					}
				}
			}
		}
	}
	return monitoringSourceCheckDetail{
		Status:     "available",
		Message:    "ok",
		HTTPStatus: resp.StatusCode,
		Version:    version,
		User:       user,
		Endpoint:   endpoint,
	}
}

func checkAlertmanagerSource(client *http.Client, src *MonitoringSource) monitoringSourceCheckDetail {
	endpoint, err := joinMonitoringURL(src.URL, "/api/v2/status")
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	applyMonitoringAuth(req, src)
	resp, err := client.Do(req)
	if err != nil {
		return monitoringSourceCheckDetail{Status: "unavailable", Message: err.Error()}
	}
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return monitoringSourceCheckDetail{
			Status:     "unavailable",
			Message:    resp.Status,
			HTTPStatus: resp.StatusCode,
			Endpoint:   endpoint,
		}
	}
	version := ""
	var payload struct {
		VersionInfo struct {
			Version string `json:"version"`
		} `json:"versionInfo"`
	}
	if err := json.Unmarshal(body, &payload); err == nil {
		version = payload.VersionInfo.Version
	}
	return monitoringSourceCheckDetail{
		Status:     "available",
		Message:    "ok",
		HTTPStatus: resp.StatusCode,
		Version:    version,
		Endpoint:   endpoint,
	}
}

func monitoringQueryEndpoint(base string, params url.Values) (string, error) {
	query := params.Get("query")
	if query == "" {
		return "", fmt.Errorf("query is required")
	}
	rangeParam := params.Get("range")
	startParam := params.Get("start")
	endParam := params.Get("end")
	stepParam := params.Get("step")
	if rangeParam != "" || startParam != "" || endParam != "" {
		start, end, err := parseRangeWindow(rangeParam, startParam, endParam)
		if err != nil {
			return "", err
		}
		step := normalizeStep(stepParam, start, end)
		endpoint, err := joinMonitoringURL(base, "/api/v1/query_range")
		if err != nil {
			return "", err
		}
		q := url.Values{}
		q.Set("query", query)
		q.Set("start", fmt.Sprintf("%d", start.Unix()))
		q.Set("end", fmt.Sprintf("%d", end.Unix()))
		q.Set("step", step)
		return endpoint + "?" + q.Encode(), nil
	}
	endpoint, err := joinMonitoringURL(base, "/api/v1/query")
	if err != nil {
		return "", err
	}
	q := url.Values{}
	q.Set("query", query)
	if timeParam := params.Get("time"); timeParam != "" {
		q.Set("time", timeParam)
	}
	return endpoint + "?" + q.Encode(), nil
}

func parseRangeWindow(rangeParam, startParam, endParam string) (time.Time, time.Time, error) {
	now := time.Now().UTC()
	if rangeParam != "" {
		d, err := time.ParseDuration(rangeParam)
		if err != nil {
			return time.Time{}, time.Time{}, fmt.Errorf("invalid range")
		}
		return now.Add(-d), now, nil
	}
	start, err := parseTimeParam(startParam)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	end, err := parseTimeParam(endParam)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	if end.Before(start) {
		end = start.Add(5 * time.Minute)
	}
	return start, end, nil
}

func parseTimeParam(value string) (time.Time, error) {
	if value == "" {
		return time.Time{}, fmt.Errorf("time param required")
	}
	if t, err := time.Parse(time.RFC3339, value); err == nil {
		return t, nil
	}
	if ts, err := strconv.ParseInt(value, 10, 64); err == nil {
		return time.Unix(ts, 0).UTC(), nil
	}
	return time.Time{}, fmt.Errorf("invalid time param")
}

func normalizeStep(stepParam string, start, end time.Time) string {
	if stepParam != "" {
		if d, err := time.ParseDuration(stepParam); err == nil {
			seconds := int(d.Seconds())
			if seconds <= 0 {
				seconds = 30
			}
			return strconv.Itoa(seconds)
		}
		if _, err := strconv.Atoi(stepParam); err == nil {
			return stepParam
		}
	}
	total := end.Sub(start)
	if total <= 0 {
		return "30"
	}
	step := int(total.Seconds() / 60)
	if step < 15 {
		step = 15
	}
	return strconv.Itoa(step)
}

func forwardJSONResponse(w http.ResponseWriter, resp *http.Response) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	_, _ = io.Copy(w, resp.Body)
}

func forwardProxyResponse(w http.ResponseWriter, resp *http.Response) {
	for key, values := range resp.Header {
		if strings.EqualFold(key, "Content-Length") {
			continue
		}
		for _, value := range values {
			w.Header().Add(key, value)
		}
	}
	if resp.Header.Get("Content-Type") == "" {
		w.Header().Set("Content-Type", "text/plain")
	}
	w.WriteHeader(resp.StatusCode)
	_, _ = io.Copy(w, resp.Body)
}
