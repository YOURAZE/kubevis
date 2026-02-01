package server

import (
	"bytes"
	"crypto/tls"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/smtp"
	"strings"
	"time"
)

func sendTestAlert(channel AlertChannel) error {
	switch strings.ToLower(channel.Type) {
	case "email":
		return sendEmailTest(channel)
	case "webhook":
		return sendWebhookTest(channel, channel.Config)
	case "im":
		return sendIMTest(channel)
	case "sms":
		return sendSMSTest(channel)
	default:
		return fmt.Errorf("unsupported channel type")
	}
}

func sendEmailTest(channel AlertChannel) error {
	host := strings.TrimSpace(channel.Config["smtp_host"])
	port := strings.TrimSpace(channel.Config["smtp_port"])
	from := strings.TrimSpace(channel.Config["from"])
	toRaw := strings.TrimSpace(channel.Config["to"])
	if host == "" || port == "" || from == "" || toRaw == "" {
		return errors.New("smtp_host/smtp_port/from/to are required")
	}
	addr := net.JoinHostPort(host, port)
	subject := "KubeVis Test Alert"
	body := fmt.Sprintf("Test alert from KubeVis at %s", time.Now().Format(time.RFC3339))
	msg := []byte("Subject: " + subject + "\r\n" +
		"MIME-Version: 1.0\r\n" +
		"Content-Type: text/plain; charset=UTF-8\r\n\r\n" +
		body + "\r\n")
	to := splitRecipients(toRaw)
	if len(to) == 0 {
		return errors.New("no recipients")
	}
	user := strings.TrimSpace(channel.Config["username"])
	pass := strings.TrimSpace(channel.Config["password"])
	var auth smtp.Auth
	if user != "" && pass != "" {
		auth = smtp.PlainAuth("", user, pass, host)
	}
	if strings.ToLower(channel.Config["tls"]) == "true" {
		conn, err := tls.Dial("tcp", addr, &tls.Config{ServerName: host})
		if err != nil {
			return err
		}
		defer conn.Close()
		client, err := smtp.NewClient(conn, host)
		if err != nil {
			return err
		}
		defer client.Close()
		if auth != nil {
			if err := client.Auth(auth); err != nil {
				return err
			}
		}
		if err := client.Mail(from); err != nil {
			return err
		}
		for _, rcpt := range to {
			if err := client.Rcpt(rcpt); err != nil {
				return err
			}
		}
		w, err := client.Data()
		if err != nil {
			return err
		}
		if _, err := w.Write(msg); err != nil {
			_ = w.Close()
			return err
		}
		if err := w.Close(); err != nil {
			return err
		}
		return client.Quit()
	}
	return smtp.SendMail(addr, auth, from, to, msg)
}

func sendWebhookTest(channel AlertChannel, config map[string]string) error {
	endpoint := strings.TrimSpace(config["url"])
	if endpoint == "" {
		endpoint = strings.TrimSpace(config["api_url"])
	}
	if endpoint == "" {
		return errors.New("url is required")
	}
	method := strings.ToUpper(strings.TrimSpace(config["method"]))
	if method == "" {
		method = http.MethodPost
	}
	payload := strings.TrimSpace(config["template"])
	if payload == "" {
		payload = `{"text":"KubeVis test alert","channel":"` + channel.Name + `"}`
	}
	payload = strings.ReplaceAll(payload, "{{channel}}", channel.Name)
	payload = strings.ReplaceAll(payload, "{{time}}", time.Now().Format(time.RFC3339))
	req, err := http.NewRequest(method, endpoint, bytes.NewBuffer([]byte(payload)))
	if err != nil {
		return err
	}
	headers := parseHeaders(config["header"])
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	if req.Header.Get("Content-Type") == "" {
		if looksLikeJSON(payload) {
			req.Header.Set("Content-Type", "application/json")
		} else {
			req.Header.Set("Content-Type", "text/plain")
		}
	}
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return fmt.Errorf("webhook status %s", resp.Status)
	}
	return nil
}

func sendIMTest(channel AlertChannel) error {
	config := channel.Config
	if config == nil {
		config = map[string]string{}
	}
	if config["template"] == "" {
		config["template"] = `{"msgtype":"text","text":{"content":"KubeVis test alert: {{channel}} at {{time}}"}}`
	}
	if config["url"] == "" && config["webhook_url"] != "" {
		config["url"] = config["webhook_url"]
	}
	return sendWebhookTest(channel, config)
}

func sendSMSTest(channel AlertChannel) error {
	if strings.TrimSpace(channel.Config["api_url"]) == "" {
		return errors.New("sms test requires api_url")
	}
	config := map[string]string{}
	for k, v := range channel.Config {
		config[k] = v
	}
	if config["template"] == "" {
		payload := map[string]string{
			"provider":    config["provider"],
			"template_id": config["template_id"],
			"receivers":   config["receivers"],
			"sign":        config["sign"],
			"message":     "KubeVis test alert",
		}
		data, _ := json.Marshal(payload)
		config["template"] = string(data)
	}
	if config["url"] == "" {
		config["url"] = config["api_url"]
	}
	if config["header"] == "" && config["api_key"] != "" {
		config["header"] = fmt.Sprintf("Authorization: Bearer %s", config["api_key"])
	}
	return sendWebhookTest(channel, config)
}

func parseHeaders(raw string) map[string]string {
	headers := map[string]string{}
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return headers
	}
	if strings.HasPrefix(raw, "{") {
		_ = json.Unmarshal([]byte(raw), &headers)
		return headers
	}
	lines := strings.Split(raw, "\n")
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		parts := strings.SplitN(line, ":", 2)
		if len(parts) != 2 {
			continue
		}
		headers[strings.TrimSpace(parts[0])] = strings.TrimSpace(parts[1])
	}
	return headers
}

func looksLikeJSON(value string) bool {
	trim := strings.TrimSpace(value)
	return strings.HasPrefix(trim, "{") || strings.HasPrefix(trim, "[")
}

func splitRecipients(value string) []string {
	if value == "" {
		return nil
	}
	value = strings.ReplaceAll(value, ";", ",")
	parts := strings.Split(value, ",")
	out := make([]string, 0, len(parts))
	for _, item := range parts {
		item = strings.TrimSpace(item)
		if item != "" {
			out = append(out, item)
		}
	}
	return out
}
