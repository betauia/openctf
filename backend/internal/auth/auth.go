// Package auth handles session and refresh cookies and the /api/auth endpoints.
// Password hashing lives in auth/passwords and token generation in auth/sessions.
package auth

import (
	"context"
	"fmt"
	"net/http"
	"net/mail"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
	"uuid"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/betauia/openctf/backend/internal/auth/passwords"
	"github.com/betauia/openctf/backend/internal/auth/sessions"
	"github.com/betauia/openctf/backend/internal/database"
	"github.com/betauia/openctf/backend/internal/httpx"
	"github.com/betauia/openctf/backend/internal/policy"
)

const (
	cookieName        = "session"
	refreshCookieName = "refresh"
	refreshPath       = "/api/auth"
	deviceCookieName  = "device"
)

var dummyHash, _ = passwords.Hash("dummy password")

// Auth authenticates requests with signed session cookies and serves the /api/auth endpoints.
type Auth struct {
	pool       *pgxpool.Pool
	secret     []byte
	policies   *policy.Engine
	// Failed logins back off exponentially. A browser that has logged in as a user before
	// holds a signed device cookie, and its attempts are counted in a bucket that strangers
	// cannot reach. Everyone else shares one bucket per username, so guessing stays slow
	// without the account's owner being locked out of a browser they have used. Client IPs
	// are not used: at a venue everyone shares one.
	knownBackoff *httpx.Backoff
	userBackoff  *httpx.Backoff
}

// New returns an Auth that loads users from pool, signs session tokens with secretKey and
// authorises requests with policies.
func New(pool *pgxpool.Pool, secretKey string, policies *policy.Engine) *Auth {
	return &Auth{
		pool: pool, secret: []byte(secretKey), policies: policies,
		knownBackoff: httpx.NewBackoff(5, time.Second, 30*time.Second, 15*time.Minute),
		userBackoff:  httpx.NewBackoff(5, time.Second, 30*time.Second, 15*time.Minute),
	}
}

// Register adds the /api/auth routes to mux.
func (a *Auth) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/auth/register", a.Optional(a.register))
	mux.HandleFunc("POST /api/auth/login", a.Optional(a.login))
	mux.HandleFunc("POST /api/auth/refresh", a.refresh)
	mux.HandleFunc("POST /api/auth/logout", a.logout)
	mux.HandleFunc("GET /api/auth/me", a.Authorise(policy.UserReadPrivate, a.me))
	mux.HandleFunc("PUT /api/auth/password", a.Authorise(policy.UserUpdate, a.changePassword))
	mux.HandleFunc("GET /api/auth/solves", a.Optional(a.solves))
}

type userRef struct {
	ID       uuid.UUID `json:"id"`
	Username string    `json:"username"`
}

func (a *Auth) register(w http.ResponseWriter, r *http.Request, u *User) {
	allowed, err := a.IsAllowed(r, u, policy.UserRegister, policy.Resource{})
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if !allowed {
		httpx.Error(w, http.StatusForbidden, "Registration is closed")
		return
	}
	var body struct {
		Username string `json:"username"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if !httpx.Decode(w, r, &body) {
		return
	}
	if n := utf8.RuneCountInString(body.Username); n < 5 || n > 32 {
		httpx.Error(w, http.StatusBadRequest, "Username must be 5-32 characters")
		return
	}
	if !ValidName(body.Username) {
		httpx.Error(w, http.StatusBadRequest, "Username can't start or end with spaces or contain invisible characters")
		return
	}
	if utf8.RuneCountInString(body.Password) < 12 {
		httpx.Error(w, http.StatusBadRequest, "Password must be at least 12 characters")
		return
	}
	if n := utf8.RuneCountInString(body.Email); n < 5 || n > 255 {
		httpx.Error(w, http.StatusBadRequest, "Email must be 5-255 characters")
		return
	}
	// Only a bare address is accepted: ParseAddress also takes "Name <a@b.c>" and "a@b.c (note)",
	// which would be stored as is. Emails are stored lowercase so case variants are one account.
	if addr, err := mail.ParseAddress(body.Email); err != nil || addr.Address != body.Email {
		httpx.Error(w, http.StatusBadRequest, "Please provide a valid email address")
		return
	}
	body.Email = strings.ToLower(body.Email)
	ctx := r.Context()
	taken, err := userExists(ctx, a.pool, body.Username, body.Email)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if taken {
		httpx.Error(w, http.StatusBadRequest, "Username or email already taken")
		return
	}
	hash, err := passwords.Hash(body.Password)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	created, err := createUser(ctx, a.pool, uuid.NewV7(), body.Username, body.Email, hash)
	if database.IsUniqueViolation(err) { // lost a race with another registration
		httpx.Error(w, http.StatusBadRequest, "Username or email already taken")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if err := a.startSession(w, r, created.ID); err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, userRef{ID: created.ID, Username: created.Username})
}

func (a *Auth) login(w http.ResponseWriter, r *http.Request, current *User) {
	if current != nil {
		httpx.Error(w, http.StatusConflict, "Already logged in")
		return
	}
	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !httpx.Decode(w, r, &body) {
		return
	}
	u, err := getUserByUsername(r.Context(), a.pool, body.Username)
	if err != nil && !database.IsNotFound(err) {
		httpx.InternalError(w, r, err)
		return
	}
	// Charge the attempt before checking the password; a successful login clears it below.
	bucket, key := a.userBackoff, strings.ToLower(body.Username)
	if err == nil && a.knownDevice(r, u.ID) {
		bucket, key = a.knownBackoff, u.ID.String()
	}
	if wait, ok := bucket.Begin(key); !ok {
		tooManyLogins(w, wait)
		return
	}
	hash := dummyHash
	if err == nil {
		hash = u.PasswordHash
	}
	if !passwords.Verify(body.Password, hash) || err != nil {
		httpx.Error(w, http.StatusUnauthorized, "Invalid username or password")
		return
	}
	allowed, err := a.IsAllowed(r, &u, policy.UserLogin, policy.Resource{})
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if !allowed {
		Deny(w, &u)
		return
	}
	if err := a.startSession(w, r, u.ID); err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	bucket.Reset(key)
	httpx.JSON(w, http.StatusOK, userRef{ID: u.ID, Username: u.Username})
}

func tooManyLogins(w http.ResponseWriter, wait time.Duration) {
	secs := max(int(wait.Round(time.Second)/time.Second), 1)
	w.Header().Set("Retry-After", fmt.Sprint(secs))
	httpx.Error(w, http.StatusTooManyRequests, fmt.Sprintf("Too many login attempts, try again in %d seconds", secs))
}

// knownDevice reports whether r carries a device cookie issued for userID.
func (a *Auth) knownDevice(r *http.Request, userID uuid.UUID) bool {
	c, err := r.Cookie(deviceCookieName)
	if err != nil {
		return false
	}
	id, ok := sessions.VerifyDeviceToken(a.secret, c.Value)
	return ok && id == userID
}

// refresh exchanges the refresh cookie for a new session and a rotated refresh token.
func (a *Auth) refresh(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie(refreshCookieName)
	if err != nil {
		httpx.Error(w, http.StatusUnauthorized, "Not logged in")
		return
	}
	ctx := r.Context()
	hash := sessions.HashRefreshToken(c.Value)
	var userID, familyID uuid.UUID
	var token string
	err = pgx.BeginFunc(ctx, a.pool, func(tx pgx.Tx) error {
		uid, family, err := consumeRefreshToken(ctx, tx, hash, time.Now().Add(-sessions.RefreshReuseWindow))
		if err != nil {
			return err
		}
		userID, familyID = uid, family
		token, err = newRefreshToken(ctx, tx, uid, family)
		return err
	})
	if database.IsNotFound(err) {
		// Unknown, expired, revoked, or replayed after the reuse window. A replay means the
		// token may have been stolen, so revoke every token rotated from the same login.
		if family, err := getRefreshTokenFamily(ctx, a.pool, hash); err == nil {
			if err := revokeRefreshFamily(ctx, a.pool, family); err != nil {
				httpx.InternalError(w, r, err)
				return
			}
		}
		a.clearSession(w)
		httpx.Error(w, http.StatusUnauthorized, "Session expired")
		return
	}
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	u, err := getSessionUser(ctx, a.pool, userID, familyID)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	allowed, err := a.IsAllowed(r, &u, policy.UserLogin, policy.Resource{})
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if !allowed {
		a.clearSession(w)
		Deny(w, &u)
		return
	}
	a.setSession(w, userID, familyID)
	a.setRefreshCookie(w, token)
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (a *Auth) logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie(refreshCookieName); err == nil {
		ctx := r.Context()
		family, err := getRefreshTokenFamily(ctx, a.pool, sessions.HashRefreshToken(c.Value))
		if err == nil {
			err = revokeRefreshFamily(ctx, a.pool, family)
		}
		if err != nil && !database.IsNotFound(err) {
			httpx.InternalError(w, r, err)
			return
		}
	}
	a.clearSession(w)
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (a *Auth) me(w http.ResponseWriter, r *http.Request, u *User) {
	rank, err := userRank(r.Context(), a.pool, u.Score)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	gap, err := userPointsGap(r.Context(), a.pool, u.ID)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, struct {
		ID        uuid.UUID `json:"id"`
		Username  string    `json:"username"`
		Score     int32     `json:"score"`
		Role      string    `json:"role"`
		Rank      int32     `json:"rank"`
		PointsGap *int32    `json:"points_gap"`
	}{u.ID, u.Username, u.Score, u.Role, rank, gap})
}

// changePassword replaces the user's password after checking the current one. Every other
// device is logged out: their refresh tokens are revoked, which also ends their sessions.
// The caller gets a fresh session.
func (a *Auth) changePassword(w http.ResponseWriter, r *http.Request, u *User) {
	var body struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if !httpx.Decode(w, r, &body) {
		return
	}
	if !passwords.Verify(body.CurrentPassword, u.PasswordHash) {
		httpx.Error(w, http.StatusBadRequest, "Current password is incorrect")
		return
	}
	if utf8.RuneCountInString(body.NewPassword) < 12 {
		httpx.Error(w, http.StatusBadRequest, "Password must be at least 12 characters")
		return
	}
	hash, err := passwords.Hash(body.NewPassword)
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	ctx := r.Context()
	err = pgx.BeginFunc(ctx, a.pool, func(tx pgx.Tx) error {
		if err := updatePasswordHash(ctx, tx, u.ID, hash); err != nil {
			return err
		}
		return revokeUserRefreshTokens(ctx, tx, u.ID)
	})
	if err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	if err := a.startSession(w, r, u.ID); err != nil {
		httpx.InternalError(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// solves lists the ids of challenges the user's team solved, or the user's own
// when they have no team; empty when not logged in.
func (a *Auth) solves(w http.ResponseWriter, r *http.Request, u *User) {
	ids := []uuid.UUID{}
	if u != nil {
		var err error
		if ids, err = listSolvedChallengeIDs(r.Context(), a.pool, u.ID); err != nil {
			httpx.InternalError(w, r, err)
			return
		}
	}
	httpx.JSON(w, http.StatusOK, ids)
}

// startSession sets the session cookie and a refresh token for a new login.
func (a *Auth) startSession(w http.ResponseWriter, r *http.Request, userID uuid.UUID) error {
	family := uuid.NewV7()
	token, err := newRefreshToken(r.Context(), a.pool, userID, family)
	if err != nil {
		return err
	}
	a.setSession(w, userID, family)
	a.setRefreshCookie(w, token)
	// Logout leaves this in place: it only marks the browser as one this user has logged in from.
	http.SetCookie(w, &http.Cookie{
		Name:     deviceCookieName,
		Value:    sessions.NewDeviceToken(a.secret, userID),
		Path:     refreshPath,
		MaxAge:   int(sessions.DeviceMaxAge.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
	return nil
}

// newRefreshToken stores a refresh token for userID in familyID and returns the cookie value.
func newRefreshToken(ctx context.Context, q database.Querier, userID, familyID uuid.UUID) (string, error) {
	token, hash, err := sessions.NewRefreshToken()
	if err != nil {
		return "", err
	}
	return token, createRefreshToken(ctx, q, userID, familyID, hash, time.Now().Add(sessions.RefreshMaxAge))
}

func (a *Auth) setRefreshCookie(w http.ResponseWriter, token string) {
	http.SetCookie(w, &http.Cookie{
		Name:     refreshCookieName,
		Value:    token,
		Path:     refreshPath,
		MaxAge:   int(sessions.RefreshMaxAge.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
	})
}

func (a *Auth) clearSession(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{Name: cookieName, Path: "/", MaxAge: -1, HttpOnly: true, SameSite: http.SameSiteLaxMode})
	http.SetCookie(w, &http.Cookie{Name: refreshCookieName, Path: refreshPath, MaxAge: -1, HttpOnly: true, SameSite: http.SameSiteStrictMode})
}

func (a *Auth) setSession(w http.ResponseWriter, userID, familyID uuid.UUID) {
	http.SetCookie(w, &http.Cookie{
		Name:     cookieName,
		Value:    sessions.NewToken(a.secret, userID, familyID, time.Now()),
		Path:     "/",
		MaxAge:   int(sessions.MaxAge.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})
}

// ValidName reports whether name has no leading or trailing whitespace and no control or
// invisible formatting characters such as zero-width spaces.
func ValidName(name string) bool {
	if name == "" || strings.TrimSpace(name) != name {
		return false
	}
	for _, r := range name {
		if unicode.IsControl(r) || unicode.Is(unicode.Cf, r) {
			return false
		}
	}
	return true
}
