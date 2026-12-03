package challenges

import (
	"context"
	"errors"
	"io/fs"
	"mime"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
	"uuid"

	"github.com/jackc/pgx/v5"

	"github.com/betauia/openctf/backend/internal/auth"
	"github.com/betauia/openctf/backend/internal/database"
	"github.com/betauia/openctf/backend/internal/database/dbgen"
	"github.com/betauia/openctf/backend/internal/httpx"
	"github.com/betauia/openctf/backend/internal/policy"
)

func (h *Handler) Register(mux *http.ServeMux) {
	// Player
	mux.HandleFunc("GET /api/challenges", h.a.Authorise(policy.ChallengeRead, h.getChallenges))
	mux.HandleFunc("GET /api/challenges/recent-solves", h.a.Authorise(policy.ChallengeViewSolves, h.recentSolves))
	mux.HandleFunc("GET /api/challenges/stats", h.a.Authorise(policy.ChallengeRead, h.stats))
	mux.HandleFunc("GET /api/challenges/{id}", h.a.Authorise(policy.ChallengeRead, h.getChallenge))
	mux.HandleFunc("GET /api/challenges/{id}/solves", h.a.Authorise(policy.ChallengeViewSolves, h.viewSolves))
	mux.HandleFunc("GET /api/challenges/{id}/files", h.a.Authorise(policy.ChallengeDownload, h.getFiles))
	mux.HandleFunc("GET /api/challenges/{id}/files/{fid}", h.a.Authorise(policy.ChallengeDownload, h.getFile))
	mux.HandleFunc("POST /api/challenges/submit", h.a.Authorise(policy.ChallengeSubmit, h.submitFlag))

	// Admin
	mux.HandleFunc("GET /api/admin/challenges", h.a.Authorise(policy.ChallengeReadSecrets, h.adminGetChallenges))
	mux.HandleFunc("GET /api/admin/challenges/{id}", h.a.Authorise(policy.ChallengeReadSecrets, h.adminGetChallenge))
	mux.HandleFunc("GET /api/admin/challenges/{id}/files", h.a.Authorise(policy.ChallengeManageFiles, h.adminGetFiles))
	mux.HandleFunc("GET /api/admin/challenges/{id}/files/{fid}", h.a.Authorise(policy.ChallengeManageFiles, h.adminGetFile))
}

// Player Functions

// getChallenges lists the visible challenges, filtered and sorted by the query parameters.
func (h *Handler) getChallenges(w http.ResponseWriter, r *http.Request, u *auth.User) {
	h.listFiltered(w, r, u, policy.ChallengeRead, false)
}

// listFiltered answers a challenge list request: the authorised challenges narrowed by the
// query parameters, in the default order unless sort is given.
func (h *Handler) listFiltered(w http.ResponseWriter, r *http.Request, u *auth.User, action string, includeHidden bool) {
	lq := parseListQuery(r.URL.Query())
	challenges, ok := h.allowedChallenges(w, r, u, action, includeHidden)
	if !ok {
		return
	}
	var solved map[string]bool
	if lq.needsSolved() && u != nil {
		ids, err := dbgen.New(h.pool).ListSolvedChallengeIDs(r.Context(), u.ID)
		if err != nil {
			httpx.InternalError(w, r, err)
			return
		}
		solved = make(map[string]bool, len(ids))
		for _, id := range ids {
			solved[id.String()] = true
		}
	}
	httpx.JSON(w, http.StatusOK, lq.apply(challenges, solved, includeHidden))
}

// recentSolves lists the latest solves, newest first, in the shape of the live "solve" event.
func (h *Handler) recentSolves(w http.ResponseWriter, r *http.Request, u *auth.User) {
	limit, err := strconv.Atoi(r.URL.Query().Get("limit"))
	if err != nil || limit < 1 || limit > 50 {
		limit = 12
	}
	rows, err := dbgen.New(h.pool).ListRecentSolves(r.Context(), int32(limit))
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	out := make([]solveEvent, len(rows))
	for i, s := range rows {
		out[i] = solveEvent{ChallengeID: s.ChallengeID, Challenge: s.Challenge, Category: s.Category, Points: int(s.Points),
			UserID: s.UserID, Username: s.Username, TeamID: s.TeamID, Team: s.Team, SolvedAt: s.SolvedAt}
	}
	httpx.JSON(w, http.StatusOK, out)
}

// stats reports how many of the challenges the caller can see their team (or they alone) have solved.
func (h *Handler) stats(w http.ResponseWriter, r *http.Request, u *auth.User) {
	challenges, ok := h.allowedChallenges(w, r, u, policy.ChallengeRead, false)
	if !ok {
		return
	}
	solved := 0
	if u != nil {
		ids, err := dbgen.New(h.pool).ListSolvedChallengeIDs(r.Context(), u.ID)
		if err != nil {
			httpx.InternalError(w, r, err)
			return
		}
		solvedSet := make(map[uuid.UUID]bool, len(ids))
		for _, id := range ids {
			solvedSet[id] = true
		}
		for _, c := range challenges {
			if solvedSet[c.ID] {
				solved++
			}
		}
	}
	httpx.JSON(w, http.StatusOK, struct {
		Solved int `json:"solved"`
		Total  int `json:"total"`
	}{solved, len(challenges)})
}

func (h *Handler) getChallenge(w http.ResponseWriter, r *http.Request, u *auth.User) {
	challenge, ok := h.allowedChallenge(w, r, u, policy.ChallengeRead)
	if !ok {
		return
	}
	httpx.JSON(w, http.StatusOK, challenge)
}

func (h *Handler) viewSolves(w http.ResponseWriter, r *http.Request, u *auth.User) {
	c, ok := h.allowedChallenge(w, r, u, policy.ChallengeViewSolves)
	if !ok {
		return
	}
	solves, err := listSolves(r.Context(), h.pool, c.ID)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, solves)
}
func (h *Handler) getFile(w http.ResponseWriter, r *http.Request, u *auth.User) {
	c, ok := h.allowedChallenge(w, r, u, policy.ChallengeDownload)
	if !ok {
		return
	}
	cid := c.ID
	fid, ok := httpx.PathID(w, r, "fid")
	if !ok {
		return
	}
	f, err := getChallengeFile(r.Context(), h.pool, cid, fid, false)
	if database.IsNotFound(err) {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}

	root, err := os.OpenRoot(h.filesDir)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	defer root.Close()

	file, err := root.Open(f.Filepath)
	if errors.Is(err, fs.ErrNotExist) {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	defer file.Close()

	info, err := file.Stat()
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if info.IsDir() {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}

	w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": f.Filename}))
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, f.Filename, info.ModTime(), file)
}

func (h *Handler) getFiles(w http.ResponseWriter, r *http.Request, u *auth.User) {
	c, ok := h.allowedChallenge(w, r, u, policy.ChallengeDownload)
	if !ok {
		return
	}
	files, err := getChallengeFiles(r.Context(), h.pool, c.ID, false)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, files)
}

func (h *Handler) submitFlag(w http.ResponseWriter, r *http.Request, u *auth.User) {
	check, err := h.a.Checker(r, u)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if u == nil {
		auth.Deny(w, u)
		return
	}
	if !h.submitLimit.Allow(u.ID.String()) {
		httpx.Error(w, http.StatusTooManyRequests, "Too many flag submissions, try again in a minute")
		return
	}
	var body struct {
		Flag        string     `json:"flag"`
		ChallengeID *uuid.UUID `json:"challenge_id"`
	}
	if !httpx.Decode(w, r, &body) {
		return
	}
	flag := strings.TrimSpace(body.Flag)
	if flag == "" {
		httpx.Error(w, http.StatusBadRequest, "Flag is required")
		return
	}

	ctx := r.Context()
	c, err := findChallengeByFlag(ctx, h.pool, flag, body.ChallengeID)
	if database.IsNotFound(err) {
		httpx.JSON(w, http.StatusOK, submitResult{Correct: false})
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if !check(policy.ChallengeSubmit, c.resource()) {
		if !c.IsVisible {
			httpx.JSON(w, http.StatusOK, submitResult{Correct: false})
			return
		}
		auth.Deny(w, u)
		return
	}

	var points int
	err = pgx.BeginFunc(ctx, h.pool, func(tx pgx.Tx) error {
		solved, err := recordSolve(ctx, tx, u.ID, c.ID)
		if err != nil || !solved {
			return err
		}
		points = c.Points
		q := dbgen.New(tx)
		if err := q.IncrementChallengeSolves(ctx, c.ID); err != nil {
			return err
		}
		return q.AddUserScore(ctx, dbgen.AddUserScoreParams{Points: int32(c.Points), ID: u.ID})
	})
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if points > 0 {
		h.publishSolve(ctx, c, u)
	}
	httpx.JSON(w, http.StatusOK, submitResult{Correct: true, ChallengeID: &c.ID, Points: points})
}

func (h *Handler) publishSolve(ctx context.Context, c challenge, u *auth.User) {
	var teamID *uuid.UUID
	var team *string
	if u.TeamID != nil {
		if t, err := dbgen.New(h.pool).GetVisibleTeamName(ctx, *u.TeamID); err == nil {
			teamID, team = &t.ID, &t.Name
		}
	}
	h.publish("solve", solveEvent{
		ChallengeID: c.ID,
		Challenge:   c.Title,
		Category:    c.Category,
		Points:      c.Points,
		UserID:      u.ID,
		Username:    u.Username,
		TeamID:      teamID,
		Team:        team,
		SolvedAt:    time.Now(),
	})
}

// Admin Functions
func (h *Handler) adminGetChallenges(w http.ResponseWriter, r *http.Request, u *auth.User) {
	h.listFiltered(w, r, u, policy.ChallengeReadSecrets, true)
}
func (h *Handler) adminGetChallenge(w http.ResponseWriter, r *http.Request, u *auth.User) {
	challenge, ok := h.allowedChallenge(w, r, u, policy.ChallengeReadSecrets)
	if !ok {
		return
	}
	httpx.JSON(w, http.StatusOK, challenge)
}
func (h *Handler) adminGetFile(w http.ResponseWriter, r *http.Request, u *auth.User) {
	c, ok := h.allowedChallenge(w, r, u, policy.ChallengeManageFiles)
	if !ok {
		return
	}
	cid := c.ID
	fid, ok := httpx.PathID(w, r, "fid")
	if !ok {
		return
	}
	f, err := getChallengeFile(r.Context(), h.pool, cid, fid, true)
	if database.IsNotFound(err) {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}

	root, err := os.OpenRoot(h.filesDir)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	defer root.Close()

	file, err := root.Open(f.Filepath)
	if errors.Is(err, fs.ErrNotExist) {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	defer file.Close()

	info, err := file.Stat()
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if info.IsDir() {
		httpx.Error(w, http.StatusNotFound, "File not found")
		return
	}

	w.Header().Set("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": f.Filename}))
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	http.ServeContent(w, r, f.Filename, info.ModTime(), file)
}

func (h *Handler) adminGetFiles(w http.ResponseWriter, r *http.Request, u *auth.User) {
	c, ok := h.allowedChallenge(w, r, u, policy.ChallengeManageFiles)
	if !ok {
		return
	}
	files, err := getChallengeFiles(r.Context(), h.pool, c.ID, true)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, files)
}

func (h *Handler) allowedChallenges(w http.ResponseWriter, r *http.Request, u *auth.User, action string, includeHidden bool) ([]challenge, bool) {
	check, err := h.a.Checker(r, u)
	if err != nil {
		httpx.InternalError(w, r, err)
		return nil, false
	}
	challenges, err := listChallenges(r.Context(), h.pool, includeHidden)
	if err != nil {
		httpx.InternalError(w, r, err)
		return nil, false
	}
	allowed := []challenge{}
	for _, c := range challenges {
		if check(action, c.resource()) {
			allowed = append(allowed, c)
		}
	}
	return allowed, true
}

func (h *Handler) allowedChallenge(w http.ResponseWriter, r *http.Request, u *auth.User, action string) (challenge, bool) {
	id, ok := httpx.PathID(w, r, "id")
	if !ok {
		return challenge{}, false
	}
	c, err := listChallengeByID(r.Context(), h.pool, id, true)
	if err != nil {
		auth.Fail(w, r, u, err, "Challenge not found")
		return challenge{}, false
	}
	allowed, err := h.a.IsAllowed(r, u, action, c.resource())
	if err != nil {
		httpx.InternalError(w, r, err)
		return challenge{}, false
	}
	if !allowed {
		if !c.IsVisible && u != nil {
			httpx.Error(w, http.StatusNotFound, "Challenge not found")
		} else {
			auth.Deny(w, u)
		}
		return challenge{}, false
	}
	return c, true
}
