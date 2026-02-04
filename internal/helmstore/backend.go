package helmstore

type Backend interface {
	ImportChart(filePath string) (string, string, error)
	ListCharts() ([]ChartItem, error)
	ListFiles(name, version string) ([]string, error)
	ReadFile(name, version, filePath string) (string, error)
	WriteFile(name, version, filePath, content string) error
	SaveNewVersion(name, version, newVersion string) (string, error)
	ResolveLocalChart(name, version string) (string, error)
	HasVersion(name, version string) bool
	DeleteVersion(name, version string) error
	DeleteChart(name string) error
}
