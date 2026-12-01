# OpenCTF frontend

SvelteKit 3 + Svelte 5 (runes), Tailwind v4, TypeScript, served by `adapter-node` on
port 4000. Pages render in the browser (`ssr = false` in `src/routes/+layout.ts`); the
Node server only serves the app shell and proxies `/api/*` to the Go backend.

```sh
npm install
npm run dev      # vite dev
npm run check    # svelte-check, must stay at 0 errors
npm run build    # production build
```

Needs the Go backend reachable at `BACKEND_URL` (default `http://backend:8000`, the
compose service name). With `docker compose up` from the repo root, the frontend is on
http://localhost:4000 and the backend on http://localhost:8000.

## Accounts for local testing

`.env.dev` holds the dev values:

- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the backend creates this admin (username `admin`)
  on startup, so it survives a database wipe.
- `OCTF_USER` / `OCTF_PASS` — the test player used by the browser tests. The backend
  creates this account on startup too, but not a team for it: after a database wipe,
  sign in as it and create or join a team once.

Seed challenges with:

```sh
cat backend/seed.sql | docker compose exec -T database psql -U openctf -d openctf
```

## Browser tests

Playwright, in `tests/`. `tests/login.ts` signs in once before the run, so set a player
that is in a team (`OCTF_USER` / `OCTF_PASS`, both in `.env.dev`). `OCTF_URL` overrides
the default `http://localhost:4000`.

- `layout.spec.ts` (Chromium): every page, a filtered challenge list, the projector view
  and the challenge popup at 19 screen sizes, from phone and 1024x768 projectors to
  5120x1440 ultrawide, plus live resizing. Fails on sideways scrolling, elements past the
  screen edge, text under 8px, or a page error.
- `flows.spec.ts` (Chromium and Firefox): the challenge popup and shareable links, popup
  pills, sidebar, search, wrong flags, the filter menu, the Ctrl+K search, the projector
  view and the nav.
- `public.spec.ts` (Chromium and Firefox): signed-out visitors go to login without a
  session warning, and a wrong password shows an error.

The tests read the challenge list from the API, so they work with whatever is seeded.

```sh
npm test                    # everything, local Playwright
npm run test:layout         # layout only
npm run test:flows          # flows + signed-out tests
npm run test:report         # open the HTML report of the last run
npm run test:docker         # same as npm test, in the pinned Playwright image
npm run test:layout:docker
npm run test:flows:docker
```

Failures keep a trace and a screenshot in `test-results/`.

## Backend status

Every page calls the real endpoints; nothing is mocked. All of them exist except the
container instances API, which the backend has not built yet:

| Area         | Endpoints                                                                                                                                                                       | Backend                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Auth         | `POST /api/auth/{login,register,logout,refresh}`, `GET /api/auth/me`, `GET /api/auth/solves`                                                                                    | implemented                                               |
| Teams        | `GET/POST /api/teams`, `GET/PATCH /api/teams/mine`, `POST /api/teams/join`, `POST /api/teams/mine/leave`, `PUT /api/teams/mine/captain`, `DELETE /api/teams/mine/members/{uid}` | implemented                                               |
| Team stats   | `GET /api/teams/{id}/{activity,progress,compare}`, `GET /api/users/{id}`                                                                                                        | implemented                                               |
| Scoreboard   | `GET /api/scoreboard`, `GET /api/scoreboard/players`                                                                                                                            | implemented                                               |
| Challenges   | `GET /api/challenges`, `POST /api/challenges/submit`, `GET /api/challenges/{id}/{solves,files}`, `GET /api/challenges/{id}/files/{fid}`                                         | implemented                                               |
| Settings     | `GET /api/settings` (public), `PUT /api/admin/settings`                                                                                                                         | implemented                                               |
| Live updates | `GET /api/live`                                                                                                                                                                 | implemented                                               |
| Instances    | `GET/POST /api/instances`, `DELETE /api/instances/{id}`                                                                                                                         | **missing** — `/admin/status` says so instead of erroring |

`POST /api/challenges/submit` takes `{flag, challenge_id?}` and returns
`{correct, challenge_id, points}`. `challenge_id` scopes the check to one challenge (the
modal); without it the backend finds the challenge the flag belongs to (the global flag
bar). Players must be in a team to submit.

Still not returned by the backend: the roster of a team other than your own
(`GET /api/teams` has `member_count` only).

Access control is decided by the backend's policy engine
(`backend/internal/policies/default.json`). The frontend only hides what a user can't
use; it never grants anything.

## Auth

The backend sets `HttpOnly` `session` (15 min) and `refresh` (14 days) cookies. The
`/api` proxy forwards only those two cookies to the backend and passes their
`Set-Cookie` headers back (adding `Secure` on https), so scripts on the page never see
the tokens. On a 401, `lib/api.ts` calls `/api/auth/refresh` once and retries. Old
builds kept the tokens in `localStorage`; `api.ts` deletes those leftovers on load.

## Themes

Each theme is a CSS file in `src/styles/themes/` that sets the colour variables, and is
listed in `THEMES` in `src/lib/themes.ts`. `betauia.css` is the default under `:root`;
other themes override it under `:root[data-theme="<id>"]` (see `uiactf.css`), so a theme
only needs the variables it changes. `special.css` holds colours shared by every theme. An admin picks
the theme for the whole site on `/admin/config`; it is saved as `theme` in the backend
settings, so every visitor gets it. The inline script in `src/app.html` applies the last
seen theme from `localStorage` before the page draws, to avoid a flash of the default.

To add a theme: add the CSS file, import it in `src/styles/global.css`, add it to
`THEMES` and to the `ThemeId` type in `src/lib/types.ts`.

## Real-time data

The root layout opens one stream, `GET /api/live` (server-sent events). On every
`solve` event it shows a toast and re-runs the current page's load functions (debounced,
and deferred while the tab is hidden), so counts, scores and the leaderboard stay
current without page-specific patching. `api.listen` reads the stream with `fetch`
rather than `EventSource` and reconnects when it drops.

## Layout

```
src/
  app.html                  shell; applies the cached theme before first paint
  routes/
    +layout.svelte          nav, live stream, global css
    +layout.ts              signed-in user and public settings (ssr off)
    +error.svelte           shows the real status and message
    api/[...path]/+server.ts  proxies every /api/* call to the Go backend
    challenges/  teams/  teams/scout/  scoreboard/  rules/
    login/  register/
    admin/status/  admin/config/
  lib/
    api.ts          one typed function per endpoint, throws ApiError; token handling
    load.ts         required() / optional() / tolerated() for load functions
    redirect.ts     safe ?redirectTo= handling for login
    themes.ts       theme list and applyTheme()
    types.ts        response shapes as the API returns them
    filters.ts      challenge filters: read from / write to the URL, match a challenge
    search.ts       fuzzy matching and highlighting for the Ctrl+K search
    confetti.ts     solve celebration on a correct flag
    utils.ts        formatting helpers and errorMessage()
    categories.ts   category icons
    components/     challenges/, teams/, scoreboard/, shared top-level components
      ui/           small shared building blocks: Avatar, CategoryBadge, CategoryIcon,
                    SearchInput, Tag, ProgressBar, ArrowLink, EmptyState
  styles/           global.css + themes; category and difficulty colours
tests/              Playwright layout, flow and signed-out tests
```

## Code style

Prettier (`npx prettier --write src`) owns formatting; `npm run check` must stay at 0
errors and 0 warnings. Everything below is what Prettier can't decide.

**No comments.** Names and structure carry the meaning. If code needs a comment, rename
or split it instead.

**Components** (`.svelte`)

- The `<script>` reads top to bottom in this order: imports, props, constants
  (`UPPER_CASE`), `$state`, `$derived`, `$effect`, functions. Imports go `$app`/`svelte`,
  then `#components`, then `#library`, then packages (`lucide-svelte`), then
  `./$types`.
- Props are destructured from `$props()` with an inline type. With more than about six
  props, declare `type Props = { ... }` above and write `let { ... }: Props = $props()`.
  Callback props are named `on<verb>` (`onselect`, `onclose`).
- Markup only calls things. An event handler with more than one statement, or any
  branching, becomes a named function in the script (`function rename() {}` not
  `onclick={() => { a; b; if (c) d }}`).
- Conditional classes use Svelte's array/object form, not nested ternaries in a string:
  `class={["base classes", active && "text-accent", { "opacity-50": solved }]}`. A single
  `{a ? "x" : "y"}` inside a class string is fine.
- Markup repeated inside one file becomes a `{#snippet}`. Markup repeated across files
  becomes a component (small shared pieces go in `components/ui/`), and only then. Icons
  come from `lucide-svelte`, never text characters or hand-drawn SVG.
- A component that grows past about 250 lines, or holds sections that don't share state,
  is split into child components in the same folder.
- Async actions use `try/catch` with `errorMessage(e, "fallback")` from `utils.ts` for
  the user-facing text.

**Styling**

- Tailwind classes inline on the element. No `<style>` blocks, no new `@apply`
  classes, no style-only components, no class strings stored in `<script>`. The existing
  shared classes in `global.css` (`card`, `pill`, `avatar`, `field`, ...) are fine to use.
- Long class lists wrap across lines at the same shallow indent as the element's other
  attributes, grouped roughly as layout, box, text, colour, state.
- Colours come from the theme tokens (`text-text/60`, `bg-accent`, `border-text/10`),
  never raw values.

**TypeScript** (`lib/`)

- `api.ts`: one line per endpoint, grouped by area.
- `types.ts`: shapes the API returns. Types used by one component live in that component.
- Pure helpers live in `lib/` by topic (`utils.ts` for formatting, `filters.ts` for
  challenge filters and links). Data that pages need is shaped in load functions, and
  anything that is real aggregation belongs in a Go endpoint, not the browser.
- Names say what a thing is: `challenge`, `team`, `member`. One-letter names only as
  the parameter of a one-line callback (`(c) => c.id`).
