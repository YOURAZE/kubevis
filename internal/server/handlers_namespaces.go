package server

import (
	"net/http"
	"sort"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"

	"kubevis/internal/httpx"
)

func (s *Server) handleNamespaces(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	list, err := s.kube().CoreV1().Namespaces().List(ctx, metav1.ListOptions{})
	if err != nil {
		httpx.RespondError(w, http.StatusInternalServerError, err.Error())
		return
	}

	items := make([]string, 0, len(list.Items))
	for _, ns := range list.Items {
		if ns.Name == "" {
			continue
		}
		items = append(items, ns.Name)
	}
	sort.Strings(items)

	httpx.RespondJSON(w, http.StatusOK, map[string]interface{}{"items": items})
}
