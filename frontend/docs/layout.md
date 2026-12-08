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

### Loading

A page waits for its load function before it shows. If a move to another page
takes longer than 100ms, a skeleton takes its place until the page is ready. It
fades in over 250ms, so a page that arrives a moment later barely shows it.

The skeleton is a copy of the page. When you leave a page, `skeletonSnapshot.ts`
saves its markup in one `localStorage` entry, with the text, links and data
removed. The next slow move to that page plays the copy back as plain HTML. It
needs no work from you: a card you add or resize shows up in the skeleton the
next time you leave the page.

A page you have never visited gets a generic skeleton. The copies belong to one
version of the app, so a new deploy starts fresh.

The skeleton costs almost nothing to draw. It is static HTML with no components,
and it animates only opacity, so it stays smooth on slow hardware. People who
prefer reduced motion get no animation.

Changes on the same page, like a filter or a search, do not show the skeleton.
It would unmount the search box while you type.

### Login

The backend sets `HttpOnly` cookies, so page scripts never see the tokens.

A session lasts 15 minutes. When it runs out, `lib/api/api.ts` refreshes it once
and retries the request.

### Live updates

The layout keeps one connection to `/api/live`. Each solve shows a toast and
reloads the data of the current page, so scores and counts stay current.

### Themes

A theme is a CSS file in `src/styles/themes/`. `betauia.css` is the default, and
the other themes set the same variables under `[data-theme="<id>"]`.
`openctf.css` is the second one.

Colours are written in OKLCH, like `oklch(0.66 0.19 285)`: lightness, then
chroma (how vivid), then hue. Two colours with the same lightness look equally
bright, which makes it easier to tune a palette. The picker swatches in
`themes.ts` are hex copies and are kept in step by hand.

A theme sets three surfaces (`--background-color`, `--raised-color`,
`--elevated-color`), the text colours, `--accent-color`, `--accent-dark` for the
primary button and `--border-subtle`.

An admin picks the theme for the whole site. To add one, add the CSS file, its
id to `Themes` in the backend and to `ThemeId` and `THEMES` in the frontend, and
a logo in `src/lib/assets/<id>.svg` that `ThemeLogo` knows about.
