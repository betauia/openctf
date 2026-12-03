# OpenCTF frontend

The web app for OpenCTF: challenges, teams, the scoreboard and the admin pages. Built with
SvelteKit 3, Svelte 5, Tailwind v4 and TypeScript. It talks to the Go backend in
`../backend` through a small proxy.

## Quick start

From the repo root:

```sh
docker compose up
```

- Frontend: http://localhost:4000
- Backend: http://localhost:8000

Logins come from `.env.dev`. The backend creates both accounts on startup:

| Account | Username             | Password         | Notes                                                 |
| ------- | -------------------- | ---------------- | ----------------------------------------------------- |
| Admin   | `admin`              | `ADMIN_PASSWORD` | Can open the admin pages                              |
| Player  | `OCTF_USER` (player) | `OCTF_PASS`      | Used by the browser tests; create or join a team once |

Add the example challenges:

```sh
cat backend/seed.sql | docker compose exec -T database psql -U openctf -d openctf
```

## Commands

Run these in `frontend/`.

| Command                      | What it does                                   |
| ---------------------------- | ---------------------------------------------- |
| `npm run dev`                | Dev server with hot reload                     |
| `npm run check`              | Type check (must stay at 0 errors, 0 warnings) |
| `npm run build`              | Production build                               |
| `npx prettier --write src`   | Format the code                                |
| `npm run test:docker`        | All browser tests, in Docker                   |
| `npm run test:layout:docker` | Only the layout tests                          |
| `npm run test:flows:docker`  | Only the click-through tests                   |
| `npm run test:report`        | Open the report of the last test run           |

The `:docker` scripts run Playwright in its official image, so you don't need browsers
installed. Drop `:docker` to use a local Playwright install instead.

## Tests

The browser tests sign in as the player from `.env.dev` (who must be in a team) and read
the challenges from the API, so they work with whatever is seeded.

- **Layout:** every page at 19 screen sizes, from phones and 1024x768 projectors to
  5120x1440 ultrawides. Fails if anything sticks out, scrolls sideways, has text under
  8px, or throws an error.
- **Flows** (Chromium and Firefox): clicks through the challenge popup and links,
  filters, the Ctrl+K search, the projector view and the nav.
- **Signed out:** visitors land on login without a "session expired" warning; a wrong
  password shows an error.

Failed tests keep a screenshot and trace in `test-results/`.

## How it works

- **Single-page app.** Pages render in the browser. The Node server only serves the app
  and forwards `/api/*` to the backend (`src/routes/api/[...path]/+server.ts`).
- **Login.** The backend sets `HttpOnly` cookies, so page scripts never see the tokens.
  When the 15-minute session runs out, `lib/api/api.ts` refreshes it once and retries.
- **Live updates.** The layout keeps one connection to `/api/live`. Each solve shows a
  toast and reloads the current page's data, so scores and counts stay current.
- **Themes.** Each theme is a CSS file in `src/styles/themes/`. `betauia.css` is the
  default, and others override it under `:root[data-theme="<id>"]`. An admin picks the
  theme for the whole site.

## Admin

Players change their password on `/account` (click your name in the nav).

The home page (`/`) is built from the event settings: name, logo, countdown, a
register or sign-in button, the top teams and a rules preview.

Admins get an **Admin** link in the nav. Every admin page has the section tabs at the top;
detail pages (like one container) also show a breadcrumb back to their section. Other users get a 404.

| Page                | What you can do                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------- |
| `/admin/config`     | Event settings, rules and theme on one page, with a live preview of the home and rules pages |
| `/admin/teams`      | See every team (including hidden and banned), rename, hide, ban, delete                      |
| `/admin/challenges` | See every challenge, including hidden ones (read only for now)                               |
| `/admin/status`     | Container instances (waiting on the backend)                                                 |

To add an admin page, create it under `src/routes/admin/`, then add one line to
`SECTIONS` in `src/routes/admin/+layout.svelte` and one to `ADMIN_PAGES` in
`src/lib/palette/palette.ts`.

## Not in the backend yet

- Creating, editing or deleting challenges, and showing flags to admins
- Container instances (`/api/instances`)
- Listing another team's members, so admins can't kick members or change captains
- Saving the theme and rules: the backend keeps them in memory, so they reset when it
  restarts
- Admin users page (the endpoints arrive with backend PR #34)

## Where things live

```
src/
  routes/                 one folder per page
    +layout.svelte        nav, Ctrl+K search, live updates, solve toasts
    admin/                admin pages, with their shared tab bar
    api/[...path]/        proxy to the backend
  lib/
    types.ts              the shapes the backend returns
    utils.ts              formatting helpers
    api/                  api.ts (one function per endpoint), load.ts, home.ts, redirect.ts
    challenges/           filters.ts (filters and shareable links), search.ts (Ctrl+K matching), categories.ts
    palette/              palette.ts: Ctrl+K pages, groups and submenu actions
    scoreboard/           projector.ts: the projector view's saved layout and recent solves
    config/               settings.ts (Config page draft, checks, dates), themes.ts
    ui/                   confetti.ts
    components/           page pieces, grouped by page
      layout/             Nav, SolveToasts, ThemeLogo
      ui/                 small shared pieces: Avatar, CategoryBadge, SearchInput, ...
  styles/                 global.css and the theme files
tests/                    Playwright browser tests
```

## Code style

Prettier handles formatting. These are the rules it can't check.

**General**

- No code comments. Make names and structure explain the code instead.
- Descriptive names (`challenge`, `team`). Single letters only in one-line callbacks.
- Show errors with `errorMessage(e, "fallback")` from `lib/utils.ts`.

**Svelte components**

- Script order: imports, props, constants (`UPPER_CASE`), `$state`, `$derived`,
  `$effect`, functions.
- Callback props are named `on<verb>` (`onselect`, `onclose`). With more than about six
  props, declare a `type Props`.
- Keep logic out of the markup: any handler with more than one statement becomes a
  named function.
- Repeated markup in one file becomes a `{#snippet}`; repeated across files, a
  component. Split a component when it passes about 250 lines.
- Icons come from `lucide-svelte`, never text characters or hand-drawn SVG.

**Styling**

- Tailwind classes go inline on the element. No `<style>` blocks, no new `@apply`, no
  class strings in `<script>`. Use the shared classes in `global.css` instead of rebuilding
  them: `card`, `card-title`, `pill`, `field`, `btn-primary`, `btn-secondary`, `icon-btn`.
  Small labels use `Tag`, with a tone.
- Greys come from five steps: `text-faint`, `text-dim`, `text-subtle`, `text-soft`,
  `text-strong`. Spaced capitals use `tracking-caps`. Transitions default to 100ms.
- Wrap long class lists at the same indent as the element's other attributes.
- Conditional classes use the array form:
  `class={["base", active && "text-accent", { "opacity-50": solved }]}`.
- Colours come from theme tokens (`text-text/60`, `bg-accent`), never raw values.
- Classes containing `cat-` or `diff-` turn an element into a category or difficulty
  badge. For any other use of those colours, use `style:color`.

**TypeScript**

- `api.ts`: one line per endpoint. `types.ts`: the shapes the backend returns.
- Shape page data in load functions. Real aggregation belongs in the backend, not the
  browser.
