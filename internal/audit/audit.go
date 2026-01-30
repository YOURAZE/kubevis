package audit

import (
	"encoding/json"
	"os"
	"sync"
	"time"
)

type Logger struct {
	mu   sync.Mutex
	file *os.File
}

type Entry struct {
	Timestamp time.Time              `json:"timestamp"`
	Actor     string                 `json:"actor"`
	Role      string                 `json:"role"`
	Action    string                 `json:"action"`
	Resource  string                 `json:"resource"`
	IP        string                 `json:"ip"`
	Detail    map[string]interface{} `json:"detail,omitempty"`
}

func NewLogger(path string) (*Logger, error) {
	file, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return nil, err
	}
	return &Logger{file: file}, nil
}

func (l *Logger) Write(entry Entry) error {
	l.mu.Lock()
	defer l.mu.Unlock()

	payload, err := json.Marshal(entry)
	if err != nil {
		return err
	}
	_, err = l.file.Write(append(payload, '\n'))
	return err
}

func (l *Logger) Close() error {
	return l.file.Close()
}
