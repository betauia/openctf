package challenges

import (
	"net/url"
	"slices"
	"testing"
	"uuid"
)

func ptr[T any](v T) *T { return &v }

// sample is the list the filter tests narrow down. The titles are unique, and the order here is the
// order a list comes in from the database.
func sample() []challenge {
	return []challenge{
		{ID: uuid.NewV7(), Title: "Alpha", Category: "web", Difficulty: "Easy", Points: 100, Solves: 5, Author: ptr("ann")},
		{ID: uuid.NewV7(), Title: "bravo", Category: "web", Difficulty: "Hard", Points: 300, Solves: 0, Author: ptr("bob"), ConnectionInfo: ptr("nc host 1")},
		{ID: uuid.NewV7(), Title: "Charlie", Category: "pwn", Difficulty: "Medium", Points: 200, Solves: 2, DockerImage: ptr("img"), Files: []string{"a.zip"}},
		{ID: uuid.NewV7(), Title: "delta", Category: "pwn", Difficulty: "Insane", Points: 500, Solves: 0, ConnectionInfo: ptr(""), Files: []string{}},
	}
}

func titles(list []challenge) []string {
	out := make([]string, len(list))
	for i, c := range list {
		out[i] = c.Title
	}
	return out
}

func apply(t *testing.T, query string, solved map[string]bool, withAuthor bool) []string {
	t.Helper()
	v, err := url.ParseQuery(query)
	if err != nil {
		t.Fatal(err)
	}
	return titles(parseListQuery(v).apply(sample(), solved, withAuthor))
}

func TestParseListQuery(t *testing.T) {
	parse := func(q string) listQuery {
		v, err := url.ParseQuery(q)
		if err != nil {
			t.Fatal(err)
		}
		return parseListQuery(v)
	}

	t.Run("the category all means no category", func(t *testing.T) {
		if got := parse("cat=all").cat; got != "" {
			t.Errorf("cat = %q, want empty", got)
		}
	})
	t.Run("a search is trimmed and lowercased", func(t *testing.T) {
		if got := parse("q=+SQL+Safari+").q; got != "sql safari" {
			t.Errorf("q = %q", got)
		}
	})
	t.Run("difficulties are split, trimmed and lowercased, and empty ones dropped", func(t *testing.T) {
		if got, want := parse("diff=Easy,+HARD,,").diff, []string{"easy", "hard"}; !slices.Equal(got, want) {
			t.Errorf("diff = %v, want %v", got, want)
		}
	})
	t.Run("a bad number is ignored", func(t *testing.T) {
		lq := parse("min=abc&max=")
		if lq.min != nil || lq.max != nil {
			t.Errorf("min = %v, max = %v, want both unset", lq.min, lq.max)
		}
	})
	t.Run("numbers are read", func(t *testing.T) {
		lq := parse("min=100&max=0")
		if lq.min == nil || *lq.min != 100 || lq.max == nil || *lq.max != 0 {
			t.Errorf("min = %v, max = %v, want 100 and 0", lq.min, lq.max)
		}
	})
	t.Run("a flag is on for 1 and true only", func(t *testing.T) {
		for q, want := range map[string]bool{"fresh=1": true, "fresh=true": true, "fresh=yes": false, "fresh=0": false, "": false} {
			if got := parse(q).fresh; got != want {
				t.Errorf("%q: fresh = %v, want %v", q, got, want)
			}
		}
	})
}

func TestFilters(t *testing.T) {
	tests := []struct {
		name  string
		query string
		want  []string
	}{
		{"no query keeps everything in order", "", []string{"Alpha", "bravo", "Charlie", "delta"}},
		{"category", "cat=pwn", []string{"Charlie", "delta"}},
		{"category matches exactly", "cat=we", nil},
		{"author", "author=bob", []string{"bravo"}},
		{"an empty author filters nothing", "author=", []string{"Alpha", "bravo", "Charlie", "delta"}},
		{"difficulty, in any case", "diff=easy,INSANE", []string{"Alpha", "delta"}},
		{"minimum points is inclusive", "min=200", []string{"bravo", "Charlie", "delta"}},
		{"maximum points is inclusive", "max=200", []string{"Alpha", "Charlie"}},
		{"a range", "min=200&max=300", []string{"bravo", "Charlie"}},
		{"fresh keeps the unsolved", "fresh=1", []string{"bravo", "delta"}},
		{"remote needs connection info or an image", "remote=1", []string{"bravo", "Charlie"}},
		{"files needs at least one file", "files=1", []string{"Charlie"}},
		{"search ignores case", "q=ALP", []string{"Alpha"}},
		{"search finds part of a title", "q=l", []string{"Alpha", "Charlie", "delta"}},
		{"filters combine", "cat=web&min=200", []string{"bravo"}},
		{"a bad number filters nothing", "min=lots", []string{"Alpha", "bravo", "Charlie", "delta"}},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := apply(t, tc.query, nil, false); !slices.Equal(got, tc.want) {
				t.Errorf("?%s = %v, want %v", tc.query, got, tc.want)
			}
		})
	}
}

func TestSearchCoversTheAuthorOnlyWhenAsked(t *testing.T) {
	if got := apply(t, "q=bob", nil, false); len(got) != 0 {
		t.Errorf("player search found %v by author", got)
	}
	if got := apply(t, "q=bob", nil, true); !slices.Equal(got, []string{"bravo"}) {
		t.Errorf("admin search = %v, want [bravo]", got)
	}
}

func TestStatusFilterUsesTheSolvedSet(t *testing.T) {
	list := sample()
	solved := map[string]bool{list[0].ID.String(): true, list[2].ID.String(): true}
	run := func(query string) []string {
		v, _ := url.ParseQuery(query)
		return titles(parseListQuery(v).apply(list, solved, false))
	}

	if got := run("status=solved"); !slices.Equal(got, []string{"Alpha", "Charlie"}) {
		t.Errorf("solved = %v", got)
	}
	if got := run("status=unsolved"); !slices.Equal(got, []string{"bravo", "delta"}) {
		t.Errorf("unsolved = %v", got)
	}
	if got := run("status=anything"); len(got) != len(list) {
		t.Errorf("an unknown status = %v, want everything", got)
	}
}

func TestSorting(t *testing.T) {
	tests := []struct {
		query string
		want  []string
	}{
		{"sort=title", []string{"Alpha", "bravo", "Charlie", "delta"}},
		{"sort=title&desc=1", []string{"delta", "Charlie", "bravo", "Alpha"}},
		{"sort=category", []string{"Charlie", "delta", "Alpha", "bravo"}},
		{"sort=points", []string{"Alpha", "Charlie", "bravo", "delta"}},
		{"sort=points&desc=1", []string{"delta", "bravo", "Charlie", "Alpha"}},
		{"sort=solves", []string{"bravo", "delta", "Charlie", "Alpha"}},
		{"sort=solves&desc=1", []string{"Alpha", "Charlie", "bravo", "delta"}},
		{"sort=difficulty", []string{"Alpha", "Charlie", "bravo", "delta"}},
		{"sort=difficulty&desc=1", []string{"delta", "bravo", "Charlie", "Alpha"}},
		{"sort=nonsense", []string{"Alpha", "bravo", "Charlie", "delta"}},
		{"desc=1", []string{"delta", "Charlie", "bravo", "Alpha"}},
	}
	for _, tc := range tests {
		t.Run(tc.query, func(t *testing.T) {
			if got := apply(t, tc.query, nil, false); !slices.Equal(got, tc.want) {
				t.Errorf("?%s = %v, want %v", tc.query, got, tc.want)
			}
		})
	}
}

func TestSortKeepsTheIncomingOrderForTies(t *testing.T) {
	// bravo and delta both have 0 solves, Alpha and Charlie differ; a descending sort must not
	// flip the tied pair.
	if got := apply(t, "sort=solves&desc=1&cat=", nil, false); !slices.Equal(got[2:], []string{"bravo", "delta"}) {
		t.Errorf("tied challenges = %v, want bravo before delta", got[2:])
	}
}

func TestSortAndFilterTogether(t *testing.T) {
	if got := apply(t, "cat=web&sort=points&desc=1", nil, false); !slices.Equal(got, []string{"bravo", "Alpha"}) {
		t.Errorf("got %v, want [bravo Alpha]", got)
	}
}
