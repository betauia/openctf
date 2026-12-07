package challenges

import (
	"net/url"
	"slices"
	"strconv"
	"strings"
)

var difficulties = []string{"easy", "medium", "hard", "insane"}

var sorts = map[string]func(a, b challenge) int{
	"title": func(a, b challenge) int { return strings.Compare(strings.ToLower(a.Title), strings.ToLower(b.Title)) },
	"category": func(a, b challenge) int {
		return strings.Compare(strings.ToLower(a.Category), strings.ToLower(b.Category))
	},
	"solves": func(a, b challenge) int { return a.Solves - b.Solves },
	"points": func(a, b challenge) int { return a.Points - b.Points },
	"difficulty": func(a, b challenge) int {
		return slices.Index(difficulties, strings.ToLower(a.Difficulty)) - slices.Index(difficulties, strings.ToLower(b.Difficulty))
	},
}

// listQuery is the filter and sort for the challenge list endpoints. Unknown or malformed values are ignored.
type listQuery struct {
	cat, author, status, q, sort string
	diff                         []string
	min, max                     *int
	fresh, remote, files, desc   bool
}

func parseListQuery(v url.Values) listQuery {
	number := func(key string) *int {
		n, err := strconv.Atoi(v.Get(key))
		if err != nil {
			return nil
		}
		return &n
	}
	flag := func(key string) bool { return v.Get(key) == "1" || v.Get(key) == "true" }
	lq := listQuery{
		cat: v.Get("cat"), author: v.Get("author"), status: v.Get("status"), sort: v.Get("sort"),
		q:   strings.ToLower(strings.TrimSpace(v.Get("q"))),
		min: number("min"), max: number("max"),
		fresh: flag("fresh"), remote: flag("remote"), files: flag("files"), desc: flag("desc"),
	}
	if lq.cat == "all" {
		lq.cat = ""
	}
	for _, d := range strings.Split(v.Get("diff"), ",") {
		if d = strings.ToLower(strings.TrimSpace(d)); d != "" {
			lq.diff = append(lq.diff, d)
		}
	}
	return lq
}

// needsSolved reports whether matching depends on the caller's solved set.
func (lq listQuery) needsSolved() bool { return lq.status != "" }

// matches reports whether c passes every filter. The search also covers the author when withAuthor is set.
func (lq listQuery) matches(c challenge, solved, withAuthor bool) bool {
	switch {
	case lq.cat != "" && c.Category != lq.cat,
		lq.author != "" && (c.Author == nil || *c.Author != lq.author),
		len(lq.diff) > 0 && !slices.Contains(lq.diff, strings.ToLower(c.Difficulty)),
		lq.status == "solved" && !solved,
		lq.status == "unsolved" && solved,
		lq.min != nil && c.Points < *lq.min,
		lq.max != nil && c.Points > *lq.max,
		lq.fresh && c.Solves != 0,
		lq.remote && !filled(c.ConnectionInfo) && !filled(c.DockerImage),
		lq.files && len(c.Files) == 0:
		return false
	}
	text := strings.ToLower(c.Title)
	if withAuthor && c.Author != nil {
		text += "\n" + strings.ToLower(*c.Author)
	}
	return strings.Contains(text, lq.q)
}

func filled(s *string) bool { return s != nil && *s != "" }

// apply filters and sorts list, keeping the incoming order for ties and for an unknown or missing sort.
func (lq listQuery) apply(list []challenge, solved map[string]bool, withAuthor bool) []challenge {
	out := make([]challenge, 0, len(list))
	for _, c := range list {
		if lq.matches(c, solved[c.ID.String()], withAuthor) {
			out = append(out, c)
		}
	}
	compare, ok := sorts[lq.sort]
	switch {
	case !ok && lq.desc:
		slices.Reverse(out)
	case ok:
		slices.SortStableFunc(out, func(a, b challenge) int {
			if lq.desc {
				return compare(b, a)
			}
			return compare(a, b)
		})
	}
	return out
}
