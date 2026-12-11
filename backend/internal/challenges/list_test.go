package challenges

import (
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"
	"uuid"

	"github.com/betauia/openctf/backend/internal/testutil/testdb"
	"github.com/betauia/openctf/backend/internal/testutil/testenv"
)

// idsInCategory returns the ids of the listed challenges whose category starts with prefix, in
// list order. The database is shared, so a test only looks at its own challenges.
func idsInCategory(list []listed, prefix string) []uuid.UUID {
	var out []uuid.UUID
	for _, c := range list {
		if strings.HasPrefix(c.Category, prefix) {
			out = append(out, c.ID)
		}
	}
	return out
}

func TestListIsOrderedByCategoryThenPointsThenTitle(t *testing.T) {
	h := newHarness(t)
	p, _ := newPlayer(t)
	cat := "cat" + testdb.Unique()
	// Added out of order on purpose.
	lastCategory := testdb.AddChallenge(t, testdb.Challenge{Title: "a", Category: cat + "-b", Points: 100})
	morePoints := testdb.AddChallenge(t, testdb.Challenge{Title: "b", Category: cat + "-a", Points: 200})
	laterTitle := testdb.AddChallenge(t, testdb.Challenge{Title: "z", Category: cat + "-a", Points: 100})
	earlierTitle := testdb.AddChallenge(t, testdb.Challenge{Title: "m", Category: cat + "-a", Points: 100})

	got := idsInCategory(testenv.Decode[[]listed](t, h.Get(t, p, "/api/challenges")), cat)

	want := []uuid.UUID{earlierTitle, laterTitle, morePoints, lastCategory}
	if !slices.Equal(got, want) {
		t.Errorf("order = %v, want %v: category, then points, then title", got, want)
	}
}

func TestListFiltersAndSortsByTheQuery(t *testing.T) {
	h := newHarness(t)
	p, _ := newPlayer(t)
	cat := "cat" + testdb.Unique()
	low := testdb.AddChallenge(t, testdb.Challenge{Title: "low", Category: cat, Points: 100})
	mid := testdb.AddChallenge(t, testdb.Challenge{Title: "mid", Category: cat, Points: 300})
	high := testdb.AddChallenge(t, testdb.Challenge{Title: "high", Category: cat, Points: 500})
	hidden := testdb.AddChallenge(t, testdb.Challenge{Title: "hidden", Category: cat, Points: 300, Hidden: true})
	list := func(query string) []uuid.UUID {
		return idsOf(testenv.Decode[[]listed](t, h.Get(t, p, "/api/challenges?cat="+cat+query)))
	}

	tests := []struct {
		name  string
		query string
		want  []uuid.UUID
	}{
		{"by category alone", "", []uuid.UUID{low, mid, high}},
		{"a minimum", "&min=300", []uuid.UUID{mid, high}},
		{"a maximum", "&max=300", []uuid.UUID{low, mid}},
		{"a sort, descending", "&sort=points&desc=1", []uuid.UUID{high, mid, low}},
		{"a search", "&q=HI", []uuid.UUID{high}},
		{"a bad number is ignored", "&min=lots", []uuid.UUID{low, mid, high}},
		{"an unknown sort keeps the default order", "&sort=nonsense", []uuid.UUID{low, mid, high}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := list(tc.query); !slices.Equal(got, tc.want) {
				t.Errorf("?cat=%s%s = %v, want %v", cat, tc.query, got, tc.want)
			}
		})
	}
	if slices.Contains(list("&q=hidden"), hidden) {
		t.Error("a search finds a hidden challenge on the player route")
	}
}

func TestListStatusFollowsTheCallersTeam(t *testing.T) {
	h := newHarness(t)
	captain, mate, outsider := testdb.NewUser(t), testdb.NewUser(t), testdb.NewUser(t)
	team, _ := testdb.NewTeam(t, captain, mate)
	testdb.NewTeam(t, outsider)
	cat := "cat" + testdb.Unique()
	solvedByTeam := testdb.AddChallenge(t, testdb.Challenge{Title: "solved", Category: cat})
	open := testdb.AddChallenge(t, testdb.Challenge{Title: "open", Category: cat})
	addSolveRow(t, captain, team, solvedByTeam, time.Minute)
	list := func(u *testdb.User, status string) []uuid.UUID {
		return idsOf(testenv.Decode[[]listed](t, h.Get(t, u, "/api/challenges?cat="+cat+"&status="+status)))
	}

	if got := list(mate, "solved"); !slices.Equal(got, []uuid.UUID{solvedByTeam}) {
		t.Errorf("a teammate's solved = %v, want the challenge the captain solved", got)
	}
	if got := list(mate, "unsolved"); !slices.Equal(got, []uuid.UUID{open}) {
		t.Errorf("a teammate's unsolved = %v, want only the open one", got)
	}
	if got := list(outsider, "solved"); len(got) != 0 {
		t.Errorf("another team's solved = %v, want none", got)
	}
}

func TestAdminListFiltersAndSearchesTheAuthor(t *testing.T) {
	h := newHarness(t)
	admin := testdb.NewAdmin(t)
	p, _ := newPlayer(t)
	cat := "cat" + testdb.Unique()
	author := "author" + testdb.Unique()
	testdb.AddChallenge(t, testdb.Challenge{Title: "shown", Category: cat, Points: 100})
	hidden := testdb.AddChallenge(t, testdb.Challenge{Title: "hidden", Category: cat, Points: 200, Hidden: true})
	testdb.Exec(t, `UPDATE challenges SET author = $1 WHERE id = $2`, author, hidden)

	t.Run("the admin route lists hidden challenges and filters them", func(t *testing.T) {
		got := idsOf(testenv.Decode[[]listed](t, h.Get(t, admin, "/api/admin/challenges?cat="+cat+"&min=150")))

		if !slices.Equal(got, []uuid.UUID{hidden}) {
			t.Errorf("challenges = %v, want only the hidden one above 150 points", got)
		}
	})
	t.Run("the admin search covers the author", func(t *testing.T) {
		got := idsOf(testenv.Decode[[]listed](t, h.Get(t, admin, "/api/admin/challenges?q="+author)))

		if !slices.Equal(got, []uuid.UUID{hidden}) {
			t.Errorf("challenges = %v, want the one by %s", got, author)
		}
	})
	t.Run("the player search does not", func(t *testing.T) {
		got := idsOf(testenv.Decode[[]listed](t, h.Get(t, p, "/api/challenges?cat="+cat+"&q="+author)))

		if len(got) != 0 {
			t.Errorf("challenges = %v, want none", got)
		}
	})
}

// --- stats ---

type stats struct {
	Solved int `json:"solved"`
	Total  int `json:"total"`
}

func TestStatsCountTheTeamsSolvesOutOfWhatTheCallerCanSee(t *testing.T) {
	h := newHarness(t)
	captain, mate, outsider := testdb.NewUser(t), testdb.NewUser(t), testdb.NewUser(t)
	team, _ := testdb.NewTeam(t, captain, mate)
	testdb.NewTeam(t, outsider)
	first := testdb.AddChallenge(t, testdb.Challenge{})
	second := testdb.AddChallenge(t, testdb.Challenge{})
	hidden := testdb.AddChallenge(t, testdb.Challenge{Hidden: true})
	addSolveRow(t, captain, team, first, time.Minute)
	addSolveRow(t, mate, team, second, time.Minute)
	addSolveRow(t, captain, team, hidden, time.Minute)
	visible := testdb.QueryRow[int](t, `SELECT count(*) FROM challenges WHERE is_visible`)

	if got := testenv.Decode[stats](t, h.Get(t, mate, "/api/challenges/stats")); got != (stats{Solved: 2, Total: visible}) {
		t.Errorf("a teammate's stats = %+v, want 2 solved of %d: the team's solves, hidden challenges left out", got, visible)
	}
	if got := testenv.Decode[stats](t, h.Get(t, outsider, "/api/challenges/stats")); got != (stats{Solved: 0, Total: visible}) {
		t.Errorf("another team's stats = %+v, want 0 solved of %d", got, visible)
	}
}

func TestStatsRequireLogin(t *testing.T) {
	h := newHarness(t)

	testenv.Expect(t, h.Get(t, nil, "/api/challenges/stats"), http.StatusUnauthorized, "Not authenticated")
}

// --- recent solves ---

func TestRecentSolvesAreNewestFirstAndLeaveOutWhatIsHidden(t *testing.T) {
	h := newHarness(t)
	viewer, team := newPlayer(t)
	other, otherTeam := newPlayer(t)
	banned, bannedTeam := newPlayer(t)
	hiddenMember, hiddenTeam := newPlayer(t)
	hideTeam(t, hiddenTeam)
	banned.Ban(t)
	cat := "cat" + testdb.Unique()
	older := testdb.AddChallenge(t, testdb.Challenge{Title: "older", Category: cat, Points: 111})
	newer := testdb.AddChallenge(t, testdb.Challenge{Title: "newer", Category: cat, Points: 222})
	hiddenChallenge := testdb.AddChallenge(t, testdb.Challenge{Category: cat, Hidden: true})
	// Negative durations put the solves in the future, so they are the newest in the database.
	// The ones that must be left out are newer still.
	addSolveRow(t, viewer, team, older, -1*time.Hour)
	addSolveRow(t, other, otherTeam, newer, -2*time.Hour)
	addSolveRow(t, banned, bannedTeam, newer, -3*time.Hour)
	addSolveRow(t, hiddenMember, hiddenTeam, newer, -4*time.Hour)
	addSolveRow(t, viewer, team, hiddenChallenge, -5*time.Hour)

	got := testenv.Decode[[]solveEvent](t, h.Get(t, viewer, "/api/challenges/recent-solves?limit=2"))

	if len(got) != 2 {
		t.Fatalf("got %d solves, want 2", len(got))
	}
	if got[0].ChallengeID != newer || got[0].UserID != other.ID || got[0].Username != other.Name || got[0].Points != 222 || got[0].Category != cat || got[0].Challenge != "newer" {
		t.Errorf("newest solve = %+v, want %s's solve of newer: a banned user, a hidden team and a hidden challenge are left out", got[0], other.Name)
	}
	if got[0].TeamID == nil || *got[0].TeamID != otherTeam || got[0].Team == nil {
		t.Errorf("newest solve's team = %v %v, want the solver's team", got[0].TeamID, got[0].Team)
	}
	if got[1].ChallengeID != older || got[1].UserID != viewer.ID {
		t.Errorf("second solve = %+v, want %s's solve of older", got[1], viewer.Name)
	}
}

func TestRecentSolvesLimit(t *testing.T) {
	h := newHarness(t)
	p, team := newPlayer(t)
	// 13 future solves, so every request below is filled by these.
	for i := 1; i <= 13; i++ {
		addSolveRow(t, p, team, testdb.AddChallenge(t, testdb.Challenge{}), -time.Duration(i)*time.Hour)
	}

	for _, tc := range []struct {
		query string
		want  int
	}{
		{"", 12},
		{"?limit=3", 3},
		{"?limit=13", 13},
		{"?limit=50", 13},
		{"?limit=0", 12},
		{"?limit=-1", 12},
		{"?limit=51", 12},
		{"?limit=lots", 12},
	} {
		got := len(testenv.Decode[[]solveEvent](t, h.Get(t, p, "/api/challenges/recent-solves"+tc.query)))
		// A limit of 50 returns every solve in the database, which may hold more than ours.
		if got != tc.want && !(tc.query == "?limit=50" && got > tc.want) {
			t.Errorf("recent-solves%s returned %d solves, want %d", tc.query, got, tc.want)
		}
	}
}

func TestRecentSolvesRequireLogin(t *testing.T) {
	h := newHarness(t)

	testenv.Expect(t, h.Get(t, nil, "/api/challenges/recent-solves"), http.StatusUnauthorized, "Not authenticated")
}
