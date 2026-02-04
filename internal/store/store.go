package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	_ "github.com/lib/pq"

	"kubevis/internal/audit"
)

type Store struct {
	db *sql.DB
}

type UserRecord struct {
	Username     string    `json:"name"`
	PasswordHash string    `json:"-"`
	Role         string    `json:"role"`
	Disabled     bool      `json:"disabled"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type ChartVersion struct {
	Name    string `json:"name"`
	Version string `json:"version"`
	Remark  string `json:"remark,omitempty"`
}

func New(dsn string) (*Store, error) {
	if dsn == "" {
		return nil, errors.New("db dsn required")
	}
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(20)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)
	if err := db.Ping(); err != nil {
		return nil, err
	}
	return &Store{db: db}, nil
}

func (s *Store) Close() error {
	if s == nil || s.db == nil {
		return nil
	}
	return s.db.Close()
}

func (s *Store) Init(ctx context.Context) error {
	if s == nil || s.db == nil {
		return errors.New("db not initialized")
	}
	queries := []string{
		`CREATE TABLE IF NOT EXISTS users (
			id SERIAL PRIMARY KEY,
			username TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL,
			role TEXT NOT NULL,
			disabled BOOLEAN NOT NULL DEFAULT FALSE,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS audit_logs (
			id BIGSERIAL PRIMARY KEY,
			timestamp TIMESTAMPTZ NOT NULL,
			actor TEXT NOT NULL,
			role TEXT NOT NULL,
			action TEXT NOT NULL,
			resource TEXT NOT NULL,
			ip TEXT NOT NULL,
			detail JSONB
		)`,
		`CREATE TABLE IF NOT EXISTS system_config (
			key TEXT PRIMARY KEY,
			value JSONB NOT NULL,
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS helm_charts (
			id SERIAL PRIMARY KEY,
			name TEXT UNIQUE NOT NULL,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`,
		`CREATE TABLE IF NOT EXISTS helm_chart_versions (
			id SERIAL PRIMARY KEY,
			chart_id INTEGER NOT NULL REFERENCES helm_charts(id) ON DELETE CASCADE,
			version TEXT NOT NULL,
			remark TEXT,
			created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			UNIQUE(chart_id, version)
		)`,
	}
	for _, q := range queries {
		if _, err := s.db.ExecContext(ctx, q); err != nil {
			return err
		}
	}
	return nil
}

func (s *Store) UserCount(ctx context.Context) (int, error) {
	var count int
	err := s.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM users`).Scan(&count)
	return count, err
}

func (s *Store) CreateUser(ctx context.Context, username, passwordHash, role string) error {
	if username == "" || passwordHash == "" {
		return errors.New("username and password required")
	}
	if role == "" {
		role = "readonly"
	}
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO users (username, password_hash, role)
		VALUES ($1, $2, $3)
	`, username, passwordHash, role)
	return err
}

func (s *Store) UpdateUserRole(ctx context.Context, username, role string) error {
	if username == "" {
		return errors.New("username required")
	}
	if role == "" {
		role = "readonly"
	}
	res, err := s.db.ExecContext(ctx, `
		UPDATE users SET role = $1, updated_at = NOW() WHERE username = $2
	`, role, username)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) UpdateUserPassword(ctx context.Context, username, passwordHash string) error {
	if username == "" || passwordHash == "" {
		return errors.New("username and password required")
	}
	res, err := s.db.ExecContext(ctx, `
		UPDATE users SET password_hash = $1, updated_at = NOW() WHERE username = $2
	`, passwordHash, username)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) DeleteUser(ctx context.Context, username string) error {
	if username == "" {
		return errors.New("username required")
	}
	res, err := s.db.ExecContext(ctx, `DELETE FROM users WHERE username = $1`, username)
	if err != nil {
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return sql.ErrNoRows
	}
	return nil
}

func (s *Store) GetUser(ctx context.Context, username string) (*UserRecord, error) {
	if username == "" {
		return nil, errors.New("username required")
	}
	var rec UserRecord
	err := s.db.QueryRowContext(ctx, `
		SELECT username, password_hash, role, disabled, created_at, updated_at
		FROM users WHERE username = $1
	`, username).Scan(&rec.Username, &rec.PasswordHash, &rec.Role, &rec.Disabled, &rec.CreatedAt, &rec.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &rec, nil
}

func (s *Store) ListUsers(ctx context.Context) ([]UserRecord, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT username, password_hash, role, disabled, created_at, updated_at
		FROM users ORDER BY username
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []UserRecord
	for rows.Next() {
		var rec UserRecord
		if err := rows.Scan(&rec.Username, &rec.PasswordHash, &rec.Role, &rec.Disabled, &rec.CreatedAt, &rec.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, rec)
	}
	return out, rows.Err()
}

func (s *Store) InsertAudit(ctx context.Context, entry audit.Entry) error {
	payload, err := json.Marshal(entry.Detail)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO audit_logs (timestamp, actor, role, action, resource, ip, detail)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, entry.Timestamp, entry.Actor, entry.Role, entry.Action, entry.Resource, entry.IP, payload)
	return err
}

func (s *Store) LoadConfig(ctx context.Context, key string, out interface{}) error {
	if key == "" {
		return errors.New("key required")
	}
	var raw []byte
	err := s.db.QueryRowContext(ctx, `SELECT value FROM system_config WHERE key = $1`, key).Scan(&raw)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if len(raw) == 0 {
		return nil
	}
	return json.Unmarshal(raw, out)
}

func (s *Store) SaveConfig(ctx context.Context, key string, value interface{}) error {
	if key == "" {
		return errors.New("key required")
	}
	payload, err := json.Marshal(value)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, `
		INSERT INTO system_config (key, value, updated_at)
		VALUES ($1, $2, NOW())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
	`, key, payload)
	return err
}

func (s *Store) UpsertChartVersion(ctx context.Context, name, version string) error {
	if name == "" || version == "" {
		return errors.New("name and version required")
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var chartID int
	err = tx.QueryRowContext(ctx, `SELECT id FROM helm_charts WHERE name = $1`, name).Scan(&chartID)
	if errors.Is(err, sql.ErrNoRows) {
		err = tx.QueryRowContext(ctx, `INSERT INTO helm_charts (name) VALUES ($1) RETURNING id`, name).Scan(&chartID)
	}
	if err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, `
		INSERT INTO helm_chart_versions (chart_id, version)
		VALUES ($1, $2)
		ON CONFLICT (chart_id, version) DO NOTHING
	`, chartID, version)
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE helm_charts SET updated_at = NOW() WHERE id = $1`, chartID); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) DeleteChart(ctx context.Context, name string) error {
	if name == "" {
		return errors.New("name required")
	}
	_, err := s.db.ExecContext(ctx, `DELETE FROM helm_charts WHERE name = $1`, name)
	return err
}

func (s *Store) DeleteChartVersion(ctx context.Context, name, version string) error {
	if name == "" || version == "" {
		return errors.New("name and version required")
	}
	_, err := s.db.ExecContext(ctx, `
		DELETE FROM helm_chart_versions
		WHERE chart_id = (SELECT id FROM helm_charts WHERE name = $1) AND version = $2
	`, name, version)
	return err
}

func (s *Store) ListCharts(ctx context.Context) (map[string][]string, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT c.name, v.version
		FROM helm_charts c
		JOIN helm_chart_versions v ON c.id = v.chart_id
		ORDER BY c.name, v.version
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make(map[string][]string)
	for rows.Next() {
		var name, version string
		if err := rows.Scan(&name, &version); err != nil {
			return nil, err
		}
		out[name] = append(out[name], version)
	}
	return out, rows.Err()
}

func BuildPostgresDSN(host, port, db, user, pass, sslmode string) string {
	if sslmode == "" {
		sslmode = "disable"
	}
	return fmt.Sprintf("host=%s port=%s dbname=%s user=%s password=%s sslmode=%s", host, port, db, user, pass, sslmode)
}
