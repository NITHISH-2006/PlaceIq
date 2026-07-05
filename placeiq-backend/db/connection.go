package db

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Connect creates a PostgreSQL connection pool from the given connection URL.
// Configured with sensible timeouts and health-check intervals for Supabase pooler.
func Connect(databaseURL string) (*pgxpool.Pool, error) {
	if databaseURL == "" {
		return nil, fmt.Errorf("DATABASE_URL is not set")
	}

	cfg, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, fmt.Errorf("unable to parse database config: %w", err)
	}

	// Keep connections alive and reconnect quickly on drop
	cfg.MaxConns              = 5
	cfg.MinConns              = 1
	cfg.MaxConnLifetime       = 5 * time.Minute
	cfg.MaxConnIdleTime       = 3 * time.Minute
	cfg.HealthCheckPeriod     = 30 * time.Second
	cfg.ConnConfig.ConnectTimeout = 15 * time.Second

	pool, err := pgxpool.NewWithConfig(context.Background(), cfg)
	if err != nil {
		return nil, fmt.Errorf("unable to create connection pool: %w", err)
	}

	return pool, nil
}
