package server

import (
	"net/http"
	"strings"
	"time"

	"k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/httpx"
)

type EventsResponse struct {
	Items []EventSummary `json:"items"`
}

func (s *Server) handleEvents(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	level := strings.ToLower(paramOrDefault(r, "level", "warning"))
	namespace := sanitizeNamespace(r.URL.Query().Get("namespace"))

	events, err := s.kube().CoreV1().Events(namespace).List(ctx, v1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	results := make([]EventSummary, 0)
	for _, ev := range events.Items {
		typeLower := strings.ToLower(ev.Type)
		if level == "warning" && typeLower != "warning" {
			continue
		}
		if level == "error" && typeLower != "error" {
			continue
		}
		results = append(results, EventSummary{
			Namespace: ev.Namespace,
			Message:   ev.Message,
			Reason:    ev.Reason,
			Type:      ev.Type,
			LastSeen:  ev.LastTimestamp.Time.Format(time.RFC3339),
		})
	}

	httpx.RespondJSON(w, http.StatusOK, EventsResponse{Items: results})
}
