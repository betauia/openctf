package auth

import (
	"context"
	"errors"
	"strings"
	"uuid"

	"github.com/betauia/openctf/backend/internal/auth/passwords"
	"github.com/betauia/openctf/backend/internal/database/dbgen"
	"github.com/jackc/pgx/v5/pgxpool"
)

func EnsureDefaultAdmin(ctx context.Context, pool *pgxpool.Pool, password string, email string) error {
	if password == "" {
		return nil
	}
	hash, err := passwords.Hash(password)
	if err != nil {
		return err
	}
	if email == "" {
		return errors.New("admin email must be set")
	}

	return dbgen.New(pool).EnsureAdmin(ctx, dbgen.EnsureAdminParams{
		ID: uuid.NewV7(), Email: strings.ToLower(email), PasswordHash: hash,
	})
}

func EnsureTestPlayer(ctx context.Context, pool *pgxpool.Pool, username string, password string) error {
	if username == "" || password == "" {
		return nil
	}
	hash, err := passwords.Hash(password)
	if err != nil {
		return err
	}
	return dbgen.New(pool).EnsureTestPlayer(ctx, dbgen.EnsureTestPlayerParams{
		ID: uuid.NewV7(), Username: username, Email: strings.ToLower(username) + "@openctf.local", PasswordHash: hash,
	})
}
