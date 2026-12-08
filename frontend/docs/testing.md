# Testing

The browser tests sign in as the player from `.env.dev`, so that player must be
in a team. The tests read the challenges from the API, so they work with
whatever is seeded.

The commands are in [Getting started](getting-started.md#running-the-tests).

## What the tests cover

**Layout.** Every page is opened at 19 screen sizes, from phones to 5120x1440
ultrawides. A test fails if anything sticks out, if the page scrolls sideways,
if text is under 8px, or if the page throws an error.

**Flows.** The challenge popup and its links, the filters, the Ctrl+K search,
the projector view and the nav.

**Pages.** The account form, my team and its members, scout teams, the
scoreboard and the 404 page. They also check that signed-in visitors on `/login`
are sent on, and that players cannot open the admin area.

**Loading skeletons.** Humans are impatient beings. Give them a slow API and
they click again, then again, then blame the website. So after 100 milliseconds
they get a skeleton instead: every card and the whole layout, minus the data. A
calming ghost of the page, until the real one shows up.

The tests slow the API on purpose. Moving to challenges, teams, the scoreboard
and home must show the skeleton and then the page. The tests visit a page and
leave it first, so the app has saved a copy of it. Every card in the skeleton
must then sit within 4 pixels of the real card, so nothing jumps when the data
arrives. Moving between admin pages keeps the tabs. Typing in the search does
not show a skeleton or lose focus.

**Look and feel.** Cards have no outline border, scrollbars are hidden, and a
scrolling list fades the edge that has more content. A plain button is 2.25rem
tall and `btn-sm` is 2rem. The 404 card is as wide as the register card, and all
20 jokes fit it at one size. The projector explains each empty widget. Open team
slots get one row each, and the list scrolls after five.

**Command palette.** Ctrl+K opens it, typing filters, Enter goes to the page and
Tab opens a challenge's actions. Escape and Backspace go back one level before
the palette closes. For admins a team offers its actions and the rename and
delete steps are shown without being run.

**Register form.** The length hints show, a short username or password is
rejected, a username cannot go past 32 characters and the fields sit the same
distance apart.

**Session.** Signing in, returning to the page the visitor came from, logging
out, and a taken username.

**Signed out.** Visitors land on login without a "session expired" warning. A
wrong password shows an error.

## An example

A flow test opens a page, clicks something and checks the result:

```ts
test("the standing link goes to the scoreboard", async ({ page }) => {
  await openPage(page, "/teams");
  await page.getByTitle("View scoreboard").click();
  await expect(page).toHaveURL(/\/scoreboard$/);
});
```

A layout test needs no code of its own. A page listed in `PAGES` in
`tests/layout.spec.ts` is opened at every screen size automatically.

## Admin tests

The admin tests need an admin login. Set `OCTF_ADMIN_PASS`, and
`OCTF_ADMIN_USER` as well if the username is not `admin`.

Each admin section must load, fit the screen and have no errors. Without the
password these tests are skipped.

## Failures

A failed test keeps a screenshot and a trace in `test-results/`.

## Screenshots

The pictures in the repo's `images/` folder come from a Playwright project
called `gallery`. It is not part of the normal test run.

It needs the app running with a database that looks like a live event: teams,
players and solves spread over a few days. The seed files in `backend/seed` give
that. It signs in as the test player and the admin, publishes the rules text,
and writes 30 PNG files of 1552 x 1209 pixels into `images/`. It overwrites
files with the same names.

```sh
set -x OCTF_ADMIN_PASS <the ADMIN_PASSWORD from .env.dev>
npx playwright test --project=gallery
```

To use the Playwright image instead, mount the repository root so the tests can
reach `images/`:

```sh
docker run --rm --network host -e OCTF_USER -e OCTF_PASS -e OCTF_ADMIN_PASS \
  -v "$(git rev-parse --show-toplevel)":/repo -w /repo/frontend \
  mcr.microsoft.com/playwright:v1.65.1-noble \
  npx playwright test --project=gallery
```

Set `OCTF_IMAGES` to write somewhere else.
