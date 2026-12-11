package auth

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/betauia/openctf/backend/internal/testutil/testdb"
)

// scoredUser is a user with the given score who is logged in. The score is put back to 0 when the
// test ends, so it does not move other tests' neighbours in the ranking.
func scoredUser(t *testing.T, mux http.Handler, score int) (*testdb.User, *http.Cookie) {
	t.Helper()
	u := testdb.NewUser(t)
	testdb.Exec(t, `UPDATE users SET score = $1 WHERE id = $2`, score, u.ID)
	t.Cleanup(func() { testdb.Exec(t, `UPDATE users SET score = 0 WHERE id = $1`, u.ID) })
	rec := login(t, mux, u.Name, testdb.Password)
	if rec.Code != http.StatusOK {
		t.Fatalf("login: status %d, body %s", rec.Code, rec.Body)
	}
	return u, cookie(rec, "session")
}

// pointsGap is points_gap of GET /api/auth/me: nil when the body has it as null.
func pointsGap(t *testing.T, mux http.Handler, c *http.Cookie) *int {
	t.Helper()
	rec := do(t, mux, "GET", "/api/auth/me", nil, c)
	if rec.Code != http.StatusOK {
		t.Fatalf("me: status %d, body %s", rec.Code, rec.Body)
	}
	var body map[string]json.RawMessage
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	raw, ok := body["points_gap"]
	if !ok {
		t.Fatalf("me has no points_gap: %s", rec.Body)
	}
	var gap *int
	if err := json.Unmarshal(raw, &gap); err != nil {
		t.Fatalf("points_gap %s: %v", raw, err)
	}
	return gap
}

func TestMePointsGapIsTheDistanceToTheNeighbourInTheRanking(t *testing.T) {
	mux := newMux(t)
	// The scores are far above any other test's, so these users are the top of the ranking.
	const base = 1_000_000_000
	_, first := scoredUser(t, mux, base+300)
	_, second := scoredUser(t, mux, base+100)
	_, third := scoredUser(t, mux, base+50)
	// Between first and second, but not ranked: a banned user and a member of a hidden team.
	banned, _ := scoredUser(t, mux, base+250)
	banned.Ban(t)
	hiddenMember, hiddenCookie := scoredUser(t, mux, base+200)
	team, _ := testdb.NewTeam(t, hiddenMember)
	testdb.Exec(t, `UPDATE teams SET hidden = true WHERE id = $1`, team)

	for _, tc := range []struct {
		name   string
		cookie *http.Cookie
		want   int
	}{
		{"first place: their score minus the one below", first, 200},
		{"second place: their score minus the one above", second, -200},
		{"last of the three: their score minus the one above", third, -50},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if got := pointsGap(t, mux, tc.cookie); got == nil || *got != tc.want {
				t.Errorf("points_gap = %v, want %d", got, tc.want)
			}
		})
	}
	t.Run("a member of a hidden team is not ranked", func(t *testing.T) {
		if got := pointsGap(t, mux, hiddenCookie); got != nil {
			t.Errorf("points_gap = %d, want null", *got)
		}
	})
}
