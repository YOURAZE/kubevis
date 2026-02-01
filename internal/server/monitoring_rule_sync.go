package server

import (
	"context"
	"fmt"
	"sort"
	"strings"

	apierrors "k8s.io/apimachinery/pkg/api/errors"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/apis/meta/v1/unstructured"
	"k8s.io/apimachinery/pkg/runtime/schema"
	"k8s.io/client-go/dynamic"
)

var prometheusRuleGVR = schema.GroupVersionResource{
	Group:    "monitoring.coreos.com",
	Version:  "v1",
	Resource: "prometheusrules",
}

func (s *Server) syncPrometheusRule(ctx context.Context, rule AlertRule) error {
	if s.rest() == nil {
		return fmt.Errorf("kubeconfig unavailable")
	}
	client, err := dynamic.NewForConfig(s.rest())
	if err != nil {
		return err
	}
	namespace := s.resolveMonitoringRuleNamespace(rule)
	resource := client.Resource(prometheusRuleGVR).Namespace(namespace)
	obj := buildPrometheusRule(rule, namespace)
	_, err = resource.Get(ctx, obj.GetName(), metav1.GetOptions{})
	if err != nil {
		if apierrors.IsNotFound(err) {
			_, err = resource.Create(ctx, obj, metav1.CreateOptions{})
			return err
		}
		return err
	}
	current, err := resource.Get(ctx, obj.GetName(), metav1.GetOptions{})
	if err != nil {
		return err
	}
	obj.SetResourceVersion(current.GetResourceVersion())
	_, err = resource.Update(ctx, obj, metav1.UpdateOptions{})
	return err
}

func (s *Server) deletePrometheusRule(ctx context.Context, rule AlertRule) error {
	if s.rest() == nil {
		return fmt.Errorf("kubeconfig unavailable")
	}
	client, err := dynamic.NewForConfig(s.rest())
	if err != nil {
		return err
	}
	namespace := s.resolveMonitoringRuleNamespace(rule)
	resource := client.Resource(prometheusRuleGVR).Namespace(namespace)
	name := prometheusRuleName(rule.ID)
	if err := resource.Delete(ctx, name, metav1.DeleteOptions{}); err != nil {
		if apierrors.IsNotFound(err) {
			return nil
		}
		return err
	}
	return nil
}

func (s *Server) resolveMonitoringRuleNamespace(rule AlertRule) string {
	if rule.Namespace != "" {
		return rule.Namespace
	}
	if s.monitoringRulesNamespace != "" {
		return s.monitoringRulesNamespace
	}
	return "monitoring"
}

func prometheusRuleName(id string) string {
	return "kubevis-rule-" + id
}

func buildPrometheusRule(rule AlertRule, namespace string) *unstructured.Unstructured {
	name := prometheusRuleName(rule.ID)
	labels := toInterfaceMap(rule.Labels)
	if labels["severity"] == nil && rule.Severity != "" {
		labels["severity"] = rule.Severity
	}
	if labels["kubevis_channels"] == nil && len(rule.ChannelIDs) > 0 {
		ids := append([]string{}, rule.ChannelIDs...)
		sort.Strings(ids)
		labels["kubevis_channels"] = strings.Join(ids, ",")
	}
	annotations := toInterfaceMap(rule.Annotations)
	alertRule := map[string]interface{}{
		"alert":       rule.Name,
		"expr":        rule.Expr,
		"labels":      labels,
		"annotations": annotations,
	}
	if rule.ForDuration != "" {
		alertRule["for"] = rule.ForDuration
	}
	obj := &unstructured.Unstructured{Object: map[string]interface{}{
		"apiVersion": "monitoring.coreos.com/v1",
		"kind":       "PrometheusRule",
		"metadata": map[string]interface{}{
			"name":      name,
			"namespace": namespace,
			"labels": map[string]interface{}{
				"kubevis.rule/id":   rule.ID,
				"kubevis.rule/name": rule.Name,
				"kubevis.rule/app":  "kubevis",
			},
		},
		"spec": map[string]interface{}{
			"groups": []interface{}{
				map[string]interface{}{
					"name":  "kubevis.rules",
					"rules": []interface{}{alertRule},
				},
			},
		},
	}}
	return obj
}

func toInterfaceMap(input map[string]string) map[string]interface{} {
	out := map[string]interface{}{}
	for k, v := range input {
		out[k] = v
	}
	return out
}
