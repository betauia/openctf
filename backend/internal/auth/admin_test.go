package auth

import (
	"context"
	"net/http"
	"strings"
	"testing"

	"github.com/betauia/openctf/backend/internal/testutil/testdb"
)

func TestDefaultAdminEmailIsStoredLowercase(t *testing.T) {
	// The server creates the user named admin once, so remove it before and after this test.
	remove := func() { testdb.Exec(t, `DELETE FROM users WHERE username = 'admin'`) }
	remove()
	t.Cleanup(remove)

	if err := EnsureDefaultAdmin(context.Background(), testdb.Pool, "a-password", "Admin@Example.COM"); err != nil {
		t.Fatalf("EnsureDefaultAdmin: %v", err)
	}
	if got := testdb.QueryRow[string](t, `SELECT email FROM users WHERE username = 'admin'`); got != "admin@example.com" {
		t.Errorf("stored email = %q, want %q", got, "admin@example.com")
	}
}

func TestEnsureTestPlayerCreatesAPlayerWhoCanLogIn(t *testing.T) {
	mux := newMux(t)
	name := "Player" + testdb.Unique()
	t.Cleanup(func() { testdb.Exec(t, `DELETE FROM users WHERE username = $1`, name) })

	if err := EnsureTestPlayer(context.Background(), testdb.Pool, name, "player-password"); err != nil {
		t.Fatalf("EnsureTestPlayer: %v", err)
	}

	if rec := login(t, mux, name, "player-password"); rec.Code != http.StatusOK {
		t.Errorf("login: status %d, want 200 (body %s)", rec.Code, rec.Body)
	}
	if got := testdb.QueryRow[string](t, `SELECT role FROM users WHERE username = $1`, name); got != "user" {
		t.Errorf("role = %q, want a plain user", got)
	}
	if got, want := testdb.QueryRow[string](t, `SELECT email FROM users WHERE username = $1`, name), strings.ToLower(name)+"@openctf.local"; got != want {
		t.Errorf("email = %q, want %q", got, want)
	}
}

func TestEnsureTestPlayerKeepsAnExistingPlayerAsItIs(t *testing.T) {
	mux := newMux(t)
	name := "Player" + testdb.Unique()
	t.Cleanup(func() { testdb.Exec(t, `DELETE FROM users WHERE username = $1`, name) })
	if err := EnsureTestPlayer(context.Background(), testdb.Pool, name, "first-password"); err != nil {
		t.Fatal(err)
	}

	// Starting the server again with another password must not change the account.
	if err := EnsureTestPlayer(context.Background(), testdb.Pool, name, "second-password"); err != nil {
		t.Fatalf("EnsureTestPlayer on an existing player: %v", err)
	}

	if rec := login(t, mux, name, "first-password"); rec.Code != http.StatusOK {
		t.Errorf("login with the first password: status %d, want 200", rec.Code)
	}
	if rec := login(t, mux, name, "second-password"); rec.Code == http.StatusOK {
		t.Error("login with the second password worked: the existing player was overwritten")
	}
}

func TestEnsureTestPlayerDoesNothingWithoutANameAndAPassword(t *testing.T) {
	name := "Player" + testdb.Unique()
	before := testdb.QueryRow[int](t, `SELECT count(*) FROM users`)

	for _, tc := range []struct{ name, password string }{{"", "password"}, {name, ""}, {"", ""}} {
		if err := EnsureTestPlayer(context.Background(), testdb.Pool, tc.name, tc.password); err != nil {
			t.Errorf("EnsureTestPlayer(%q, %q): %v", tc.name, tc.password, err)
		}
	}

	if after := testdb.QueryRow[int](t, `SELECT count(*) FROM users`); after != before {
		t.Errorf("%d users, want %d: nothing should be created", after, before)
	}
}
