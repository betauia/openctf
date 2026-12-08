import { expect, test, type Page } from "@playwright/test";
import { blockLiveStream, listChallenges, openPage, trackErrors } from "./helpers";

const PLACEHOLDER = "Search challenges, teams and pages...";

test.beforeEach(async ({ page }) => blockLiveStream(page));

const dialog = (page: Page) => page.locator("dialog[open]");
const options = (page: Page) => dialog(page).getByRole("option");

async function openPalette(page: Page) {
  await openPage(page, "/scoreboard");
  await page.keyboard.press("Control+k");
  const input = page.getByPlaceholder(PLACEHOLDER);
  await input.waitFor();
  return input;
}

async function search(page: Page, text: string) {
  const input = await openPalette(page);
  await input.fill(text);
  await expect(options(page).first()).toContainText(text);
  return input;
}

test("Ctrl+K opens the palette and Escape closes it", async ({ page }) => {
  const errors = trackErrors(page);
  await openPalette(page);
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("typing filters the list and Enter goes to the page", async ({ page }) => {
  const input = await openPalette(page);
  await input.fill("rules");
  await expect(options(page).first()).toContainText("Rules");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/rules$/);
});

test("a filter phrase suggests a filtered challenge list", async ({ page }) => {
  const input = await openPalette(page);
  await input.fill("unsolved crypto");
  await expect(options(page).first()).toContainText(/^Show /);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/challenges\?/);
});

test("Tab opens a challenge's actions and Escape goes back before closing", async ({ page }) => {
  const [challenge] = await listChallenges(page);
  test.skip(!challenge, "there are no challenges");
  await search(page, challenge.title);
  await page.keyboard.press("Tab");
  await expect(options(page).filter({ hasText: "Open challenge" })).toBeVisible();
  await expect(options(page).filter({ hasText: "Show solves" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeVisible();
  await expect(options(page).filter({ hasText: "Open challenge" })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
});

test("Backspace on an empty search goes back one level", async ({ page }) => {
  const [challenge] = await listChallenges(page);
  test.skip(!challenge, "there are no challenges");
  await search(page, challenge.title);
  await page.keyboard.press("Tab");
  await expect(options(page).filter({ hasText: "Open challenge" })).toBeVisible();
  await page.keyboard.press("Backspace");
  await expect(options(page).filter({ hasText: "Open challenge" })).toHaveCount(0);
});

test.describe("admin actions", () => {
  test.use({ storageState: "tests/.admin-auth.json" });
  test.skip(!process.env.OCTF_ADMIN_PASS, "set OCTF_ADMIN_PASS to the admin password to run the admin tests");

  async function openTeamActions(page: Page) {
    const response = await page.request.get("/api/admin/teams?limit=1");
    const [team] = await response.json();
    test.skip(!team, "there are no teams");
    await search(page, team.name);
    await page.keyboard.press("Tab");
    return team.name as string;
  }

  test("a team offers scout, rename, ban, hide and delete", async ({ page }) => {
    await openTeamActions(page);
    for (const action of ["Scout team", "Rename team", "Delete team"]) {
      await expect(options(page).filter({ hasText: action })).toBeVisible();
    }
    await expect(options(page).filter({ hasText: /^(Ban|Unban) team/ })).toBeVisible();
    await expect(options(page).filter({ hasText: /^(Hide|Show) team/ })).toBeVisible();
  });

  test("rename asks for a name and offers to apply it without applying it", async ({ page }) => {
    const name = await openTeamActions(page);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Tab");
    await expect(options(page)).toHaveText(`Rename to "${name}"`);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    const after = await (await page.request.get("/api/admin/teams?limit=1")).json();
    expect(after[0].name).toBe(name);
  });

  test("delete asks for confirmation and Cancel goes back", async ({ page }) => {
    await openTeamActions(page);
    await options(page).filter({ hasText: "Delete team" }).click();
    await expect(options(page).filter({ hasText: "Cancel" })).toBeVisible();
    await expect(options(page).filter({ hasText: "permanently" })).toBeVisible();
    await options(page).filter({ hasText: "Cancel" }).click();
    await expect(options(page).filter({ hasText: "Delete team" })).toBeVisible();
  });
});
