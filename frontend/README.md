# OpenCTF frontend

The web app for OpenCTF. It has the challenges, the teams, the scoreboard and
the admin pages.

It uses SvelteKit 3, Svelte 5, Tailwind v4 and TypeScript. It talks to the Go
backend in `../backend` through a small proxy.

## Quick start

From the repository root:

```sh
docker compose up
```

The frontend runs on http://localhost:4000 and the backend on
http://localhost:8000.

## Documentation

- [Getting started](docs/getting-started.md): accounts, seed data, the checks
  and the tests.
- [Layout](docs/layout.md): what each folder holds, and how login, live updates
  and themes work.
- [Adding a page](docs/adding-a-page.md): where a new page, API call, button or
  admin page goes.
- [Code style and styling](docs/styling.md): Svelte, Tailwind, spacing, corners
  and buttons.
- [Testing](docs/testing.md): what the browser tests cover.
- [Admin](docs/admin.md): the admin pages, and what the backend does not support
  yet.
