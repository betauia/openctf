package teams

import (
	"testing"

	"github.com/betauia/openctf/backend/internal/testutil/testdb"
	"github.com/betauia/openctf/backend/internal/testutil/testenv"
)

// mineExtras are the fields GET /api/teams/mine has besides the ones mineResponse reads.
type mineExtras struct {
	IsCaptain bool `json:"is_captain"`
	OpenSlots *int `json:"open_slots"`
	PointsGap *int `json:"points_gap"`
}

func (e *env) mineExtras(t *testing.T, p *testdb.User) mineExtras {
	t.Helper()
	return testenv.Decode[mineExtras](t, e.Do(t, p, "GET", "/api/teams/mine", nil))
}

func TestMineSaysWhetherTheCallerIsCaptain(t *testing.T) {
	e := newEnv(t)
	captain, member := testdb.NewUser(t), testdb.NewUser(t)
	testdb.NewTeam(t, captain, member)

	if !e.mineExtras(t, captain).IsCaptain {
		t.Error("is_captain = false for the captain")
	}
	if e.mineExtras(t, member).IsCaptain {
		t.Error("is_captain = true for a member who is not the captain")
	}
}

func TestMineOpenSlots(t *testing.T) {
	tests := []struct {
		name    string
		maxSize int
		members int
		want    *int
	}{
		{"room left", 5, 3, new(2)},
		{"a full team", 3, 3, new(0)},
		{"over the limit after the limit was lowered", 2, 3, new(0)},
		{"no limit", 0, 3, nil},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			e := newEnv(t)
			testdb.SetMaxTeamSize(t, tc.maxSize)
			captain := testdb.NewUser(t)
			members := make([]*testdb.User, tc.members-1)
			for i := range members {
				members[i] = testdb.NewUser(t)
			}
			testdb.NewTeam(t, captain, members...)

			got := e.mineExtras(t, captain).OpenSlots

			switch {
			case tc.want == nil && got != nil:
				t.Errorf("open_slots = %d, want null: the team size is unlimited", *got)
			case tc.want != nil && (got == nil || *got != *tc.want):
				t.Errorf("open_slots = %v, want %d", got, *tc.want)
			}
		})
	}
}

func TestMinePointsGapIsTheDistanceToTheNeighbourInTheRanking(t *testing.T) {
	e := newEnv(t)
	// The scores are far above the other tests', so these teams are the top of the ranking.
	const base = 900_000_000
	_, topCaptain, _ := scoredTeam(t, base+300)
	_, midCaptain, _ := scoredTeam(t, base+100)
	_, lowCaptain, _ := scoredTeam(t, base+50)
	// Between top and mid, but not ranked.
	hidden, hiddenCaptain, _ := scoredTeam(t, base+200)
	testdb.Exec(t, `UPDATE teams SET hidden = true WHERE id = $1`, hidden)

	for _, tc := range []struct {
		name string
		who  *testdb.User
		want int
	}{
		{"first place: their score minus the team below", topCaptain, 200},
		{"second place: their score minus the team above", midCaptain, -200},
		{"last of the three: their score minus the team above", lowCaptain, -50},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if got := e.mineExtras(t, tc.who).PointsGap; got == nil || *got != tc.want {
				t.Errorf("points_gap = %v, want %d", got, tc.want)
			}
		})
	}
	t.Run("a hidden team is not ranked", func(t *testing.T) {
		if got := e.mineExtras(t, hiddenCaptain).PointsGap; got != nil {
			t.Errorf("points_gap = %d, want null", *got)
		}
	})
}
