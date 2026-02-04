package helmstore

import "sigs.k8s.io/yaml"

func updateChartVersionContent(payload []byte, version string) ([]byte, error) {
	var data map[string]interface{}
	if err := yaml.Unmarshal(payload, &data); err != nil {
		return nil, err
	}
	data["version"] = version
	return yaml.Marshal(data)
}
