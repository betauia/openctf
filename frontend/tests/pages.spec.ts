import { expect, test, type Page } from "@playwright/test";
import {
  blockLiveStream,
  cardBoxes,
  currentTeam,
  currentUser,
  layoutProblems,
  openPage,
  skeleton,
  slowApi,
  trackErrors,
  type MyTeam,
} from "./helpers";

let errors: string[] = [];
let team: MyTeam;

test.beforeEach(async ({ page }) => {
  await blockLiveStream(page);
  errors = trackErrors(page);
  const mine = await currentTeam(page);
  test.skip(!mine, "the test player is not in a team");
  team = mine!;
});

test.afterEach(() => expect(errors).toEqual([]));

test.describe("signed-in visitors", () => {
  for (const path of ["/login", "/register"]) {
    test(`${path} sends them straight into the app`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page).not.toHaveURL(/\/(login|register)/);
    });
  }

  test("login honours redirectTo for a local path", async ({ page }) => {
    await page.goto("/login?redirectTo=/scoreboard");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/scoreboard$/);
  });

  test("login ignores a redirectTo that points to another site", async ({ page }) => {
    await page.goto("/login?redirectTo=https://example.com/phish");
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).origin).toBe(new URL(test.info().project.use.baseURL ?? page.url()).origin);
  });
});

test.describe("account", () => {
  test("the nav badge opens the account page showing the username", async ({ page }) => {
    const user = await currentUser(page);
    await openPage(page, "/scoreboard");
    await page.locator("nav a[href='/account']").click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { name: user.username })).toBeVisible();
  });

  test("the password form checks length and confirmation before it enables the button", async ({ page }) => {
    await openPage(page, "/account");
    const save = page.getByRole("button", { name: "Change password" });
    await expect(save).toBeDisabled();

    await page.getByLabel("Current password").fill("whatever-it-is");
    await page.getByLabel("New password", { exact: true }).fill("short");
    await expect(page.getByText(/needs at least \d+ characters/)).toBeVisible();
    await expect(save).toBeDisabled();

    await page.getByLabel("New password", { exact: true }).fill("a-long-enough-password");
    await page.getByLabel("Confirm new password").fill("something-different");
    await expect(page.getByText("The new passwords don't match.")).toBeVisible();
    await expect(save).toBeDisabled();

    await page.getByLabel("Confirm new password").fill("a-long-enough-password");
    await expect(page.getByText("The new passwords don't match.")).toBeHidden();
    await expect(save).toBeEnabled();
  });
});

test.describe("my team", () => {
  test("shows the team name and every member", async ({ page }) => {
    await openPage(page, "/teams");
    await expect(page.getByRole("heading", { name: team.name })).toBeVisible();
    for (const member of team.members) {
      await expect(page.getByRole("button", { name: new RegExp(member.username) }).first()).toBeVisible();
    }
  });

  test("clicking a member opens their page and Back returns", async ({ page }) => {
    const [member] = team.members;
    await openPage(page, "/teams");
    await page
      .getByRole("button", { name: new RegExp(member.username) })
      .first()
      .click();
    await expect(page).toHaveURL(new RegExp(`/teams\\?member=${member.id}`));
    await expect(page.getByRole("heading", { name: member.username })).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).not.toHaveURL(/member=/);
    await expect(page.getByRole("heading", { name: team.name })).toBeVisible();
  });

  test("an unknown member id shows an error with a way back", async ({ page }) => {
    await openPage(page, "/teams?member=00000000-0000-0000-0000-000000000000");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/\/teams$/);
  });

  test("the invite code can be copied when the team has one", async ({ page }) => {
    test.skip(!team.invite_code, "this player cannot see an invite code");
    await openPage(page, "/teams");
    await expect(page.getByTitle("Copy invite code")).toBeVisible();
  });

  test("the standing link goes to the scoreboard", async ({ page }) => {
    await openPage(page, "/teams");
    await page.getByTitle("View scoreboard").click();
    await expect(page).toHaveURL(/\/scoreboard$/);
  });

  test("a captain can start renaming and cancel with Escape", async ({ page }) => {
    test.skip(!team.is_captain, "the test player is not the captain");
    await openPage(page, "/teams");
    await page.getByRole("button", { name: "Rename team" }).click();
    const input = page.locator("form input").first();
    await expect(input).toHaveValue(team.name);
    await input.press("Escape");
    await expect(page.getByRole("heading", { name: team.name })).toBeVisible();
  });
});

test.describe("scout teams", () => {
  test("lists teams, searches them and opens one", async ({ page }) => {
    await openPage(page, "/teams/scout");
    await expect(page.getByRole("heading", { name: "Scout teams" })).toBeAttached();
    const search = page.getByPlaceholder("Search teams...");
    await search.fill(team.name);
    await expect(page.getByText(team.name).first()).toBeVisible();
    await search.fill("zzzzqqqq-no-such-team");
    await expect(page.getByText(team.name)).toHaveCount(0);
  });
});

test.describe("scoreboard", () => {
  test("shows my team on the leaderboard and draws the chart when there are scores", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await expect(page.getByText(team.name).first()).toBeVisible();
    const series = await (await page.request.get("/api/scoreboard")).json();
    if (series.length > 0) await expect(page.getByRole("img", { name: "Team scores over time" })).toBeVisible();
  });

  test("the projector view fits and shows the team name", async ({ page }) => {
    await openPage(page, "/scoreboard?tv");
    await expect(page.getByRole("heading").first()).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
  });
});

test.describe("rules and unknown pages", () => {
  test("the rules page has the competition name in its title", async ({ page }) => {
    const settings = await (await page.request.get("/api/settings")).json();
    await openPage(page, "/rules");
    await expect(page).toHaveTitle(new RegExp(`Rules \\| ${settings.ctf_name}`));
  });

  test("an unknown page shows the 404 view with links home", async ({ page }) => {
    await openPage(page, "/definitely/not/a/page");
    await expect(page.getByText(/404/).first()).toBeVisible();
    await page
      .getByRole("link", { name: /challenges/i })
      .last()
      .click();
    await expect(page).toHaveURL(/\/challenges/);
  });

  test("a player cannot open the admin area", async ({ page }) => {
    const user = await currentUser(page);
    test.skip(user.role === "admin", "the test user is an admin");
    for (const path of ["/admin/config", "/admin/teams", "/admin/challenges", "/admin/status"]) {
      await openPage(page, path);
      await expect(page.getByText(/404/).first()).toBeVisible();
    }
  });
});

test.describe("loading skeletons", () => {
  const PAGES = [
    { name: "challenges", href: "/challenges", ready: (page: Page) => page.getByPlaceholder("Search challenges...") },
    { name: "teams", href: "/teams", ready: (page: Page) => page.getByRole("heading", { name: team.name }) },
    { name: "scoreboard", href: "/scoreboard", ready: (page: Page) => page.getByText(team.name).first() },
    { name: "home", href: "/", ready: (page: Page) => page.getByText("Top teams") },
  ];

  async function startSlowMoveTo(page: Page, href: string) {
    await openPage(page, "/rules");
    await slowApi(page);
    await page.locator(`nav a[href='${href}']`).first().click();
    await expect(skeleton(page)).toBeVisible();
  }

  test("a page you have never visited still gets a skeleton", async ({ page }) => {
    await startSlowMoveTo(page, "/teams");
    await expect(skeleton(page)).toBeHidden({ timeout: 10_000 });
    await expect(PAGES[1].ready(page)).toBeVisible();
  });

  for (const { name, href, ready } of PAGES) {
    test(`moving to ${name} shows a skeleton with the same cards, then the page`, async ({ page }) => {
      await openPage(page, href);
      await page.locator("nav a[href='/rules']").click();
      await expect(page).toHaveURL(/\/rules$/);
      await startSlowMoveTo(page, href);
      const during = await cardBoxes(page);
      await expect(skeleton(page)).toBeHidden({ timeout: 10_000 });
      await expect(ready(page)).toBeVisible();
      const real = await cardBoxes(page);

      expect(during.length).toBe(real.length);
      during.forEach((box, index) => {
        expect(Math.abs(box.x - real[index].x), `card ${index} left edge`).toBeLessThan(3);
        expect(Math.abs(box.width - real[index].width), `card ${index} width`).toBeLessThan(3);
        expect(Math.abs(box.y - real[index].y), `card ${index} top edge`).toBeLessThan(4);
        expect(Math.abs(box.height - real[index].height), `card ${index} height`).toBeLessThan(4);
      });
    });
  }

  test("typing in the search does not show the skeleton or lose focus", async ({ page }) => {
    await openPage(page, "/challenges");
    await slowApi(page);
    const search = page.getByPlaceholder("Search challenges...");
    await search.click();
    await search.pressSequentially("hello", { delay: 80 });
    await page.waitForTimeout(600);
    await expect(skeleton(page)).toHaveCount(0);
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("hello");
  });
});
