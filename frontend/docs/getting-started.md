# Getting started

Start everything from the repository root:

```sh
docker compose up
```

The frontend runs on http://localhost:4000 and the backend on
http://localhost:8000.

## Accounts

The logins come from `.env.dev`. The backend creates both accounts when it
starts.

The admin account is `admin`, with the password in `ADMIN_PASSWORD`. It opens
the admin pages.

The player account uses `OCTF_USER` and `OCTF_PASS`. The browser tests sign in
with it. Create or join a team with this player once, because the tests need a
player who is in a team.

## Seed data

To add the example challenges, run this from the repository root:

```sh
docker compose exec -T database psql -U openctf -d openctf < backend/seed/challenges.sql
```

## Checks

The dev server runs in the `frontend` container. The source is mounted, so a
saved change reloads the page. There is no separate dev command.

Two checks run inside the same container. Run them from the repository root:

```sh
docker compose exec frontend npx svelte-check --tsconfig ./tsconfig.json
docker compose exec frontend npx prettier --write src
```

The first is the type check. It must stay at 0 errors and 0 warnings. The second
formats the code.

## Running the tests

The browser tests run in Playwright's official image, so no local browsers are
needed. Run them from `frontend/`.

Set the test player first. In fish:

```sh
set -x OCTF_USER player
set -x OCTF_PASS <the OCTF_PASS from .env.dev>
```

Then run every test:

```sh
docker run --rm --network host -e OCTF_USER -e OCTF_PASS \
  -v "$PWD":/app -w /app \
  mcr.microsoft.com/playwright:v1.65.1-noble \
  npx playwright test
```

To run only the layout tests, end the command with
`npx playwright test layout --project=chromium`.

To run only the click-through tests, end it with
`npx playwright test flows public`.

The report of the last run is `frontend/playwright-report/index.html`. Open it
in a browser.
