// Command server is the OpenCTF API server.
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/betauia/openctf/backend/internal/auth"
	"github.com/betauia/openctf/backend/internal/config"
	"github.com/betauia/openctf/backend/internal/database"
	"github.com/betauia/openctf/backend/internal/httpserver"
	"github.com/betauia/openctf/backend/internal/policy"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err := database.Migrate(ctx, pool); err != nil {
		return err
	}
	if err := auth.EnsureDefaultAdmin(ctx, pool, cfg.AdminPassword, cfg.AdminEmail); err != nil {
		return err
	}
	if err := auth.EnsureTestPlayer(ctx, pool, cfg.PlayerName, cfg.PlayerPass); err != nil {
		return err
	}

	ps, err := policy.LoadFile(cfg.PolicyFile)
	if err != nil {
		return fmt.Errorf("load policies from %s: %w", cfg.PolicyFile, err)
	}
	slog.Info("loaded policies", "file", cfg.PolicyFile, "count", len(ps))

	srv := httpserver.NewServer(cfg.Addr, httpserver.NewMux(pool, cfg, policy.NewEngine(ps)))
	// this goroutine will wait for the server process is killed (SIGTERM/INT) and will shutdown the server gracefully
	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		srv.Shutdown(shutdownCtx)
	}()

	slog.Info("listening", "addr", cfg.Addr)
	if err := srv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
