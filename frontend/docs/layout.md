# Layout

```
src/routes/          one folder per page
  +layout.svelte     nav, Ctrl+K search, live updates, solve toasts
  admin/             the admin pages and their tab bar
  api/               proxy to the backend

src/lib/
  api/               one function per endpoint, and the load helpers
  challenges/        filters, Ctrl+K search, categories
  palette/           what Ctrl+K lists
  scoreboard/        the projector view's saved layout
  config/            the Config page's draft, checks and themes
  components/        page pieces, grouped by page
  components/ui/     small shared pieces like Avatar and SearchInput
  types.ts           the shapes the backend returns
  utils.ts           formatting helpers

src/styles/          global.css and the themes
tests/               Playwright browser tests
```

## How it works

### Single-page app

Pages render in the browser. The Node server only serves the app and forwards
`/api/*` to the backend, through `src/routes/api/[...path]/+server.ts`.

A request for the teams takes this path:

```
browser  GET /api/teams
   |
frontend  localhost:4000   forwards it
   |
backend   localhost:8000   answers with JSON
```

### Login

The backend sets `HttpOnly` cookies, so page scripts never see the tokens.

A session lasts 15 minutes. When it runs out, `lib/api/api.ts` refreshes it once
and retries the request.

### Live updates

The layout keeps one connection to `/api/live`. Each solve shows a toast and
reloads the data of the current page, so scores and counts stay current.

### Themes

A theme is a CSS file in `src/styles/themes/`. `betauia.css` is the default, and
the other themes override it under `:root[data-theme="<id>"]`.

An admin picks the theme for the whole site.
