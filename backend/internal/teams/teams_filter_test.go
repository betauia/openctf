package teams

import (
	"net/url"
	"slices"
	"strings"
	"testing"
	"uuid"

	"github.com/betauia/openctf/backend/internal/testutil/testdb"
)

func TestParseTeamFilter(t *testing.T) {
	tests := []struct {
		query string
		want  teamFilter
	}{
		{"", teamFilter{}},
		{"q=+alpha+", teamFilter{Name: "alpha"}},
		{"status=hidden", teamFilter{Status: "hidden"}},
		{"status=all", teamFilter{}},
		{"q=a&status=banned", teamFilter{Name: "a", Status: "banned"}},
	}
	for _, tc := range tests {
		t.Run(tc.query, func(t *testing.T) {
			v, err := url.ParseQuery(tc.query)
			if err != nil {
				t.Fatal(err)
			}
			if got := parseTeamFilter(v); got != tc.want {
				t.Errorf("parseTeamFilter(%q) = %+v, want %+v", tc.query, got, tc.want)
			}
		})
	}
}

func TestAdminListFiltersByNameAndStatus(t *testing.T) {
	e := newEnv(t)
	admin := testdb.NewAdmin(t)
	token := "flt" + testdb.Unique()
	named := func(kind string, hidden, banned bool) uuid.UUID {
		id, _, _ := scoredTeam(t, 1)
		testdb.Exec(t, `UPDATE teams SET name = $1, hidden = $2, banned = $3 WHERE id = $4`, token+"-"+kind, hidden, banned, id)
		return id
	}
	visible := named("visible", false, false)
	hidden := named("hidden", true, false)
	banned := named("banned", false, true)
	both := named("both", true, true)
	list := func(query string) []uuid.UUID {
		var ids []uuid.UUID
		for _, tm := range decodeTeams(t, e.adminList(t, admin, "?limit=100&"+query)) {
			if slices.Contains([]uuid.UUID{visible, hidden, banned, both}, tm.ID) {
				ids = append(ids, tm.ID)
			}
		}
		slices.SortFunc(ids, uuid.UUID.Compare)
		return ids
	}
	sorted := func(ids ...uuid.UUID) []uuid.UUID { slices.SortFunc(ids, uuid.UUID.Compare); return ids }

	tests := []struct {
		name  string
		query string
		want  []uuid.UUID
	}{
		{"no filter", "q=" + token, sorted(visible, hidden, banned, both)},
		{"a name is a case-insensitive substring", "q=" + strings.ToUpper(token) + "-HID", sorted(hidden)},
		{"a name that matches nothing", "q=" + token + "-nothing", nil},
		{"status all is no filter", "status=all&q=" + token, sorted(visible, hidden, banned, both)},
		{"status visible is neither hidden nor banned", "status=visible&q=" + token, sorted(visible)},
		{"status hidden", "status=hidden&q=" + token, sorted(hidden, both)},
		{"status banned", "status=banned&q=" + token, sorted(banned, both)},
		{"name and status together", "status=banned&q=" + token + "-both", sorted(both)},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := list(tc.query); !slices.Equal(got, tc.want) {
				t.Errorf("?%s = %v, want %v", tc.query, got, tc.want)
			}
		})
	}
}
