import { expect, test } from "@playwright/test";
import { blockLiveStream, layoutProblems, listChallenges, openPage, SCREENS, trackErrors } from "./helpers";

const PAGES = [
  "/challenges",
  "/challenges?status=unsolved&diff=easy,medium",
  "/teams",
  "/teams/scout",
  "/scoreboard",
  "/scoreboard?tv",
  "/rules",
  "/admin/status",
  "/",
  "/admin/config",
  "/admin/teams",
  "/admin/challenges",
  "/login",
  "/register",
  "/does-not-exist",
];

test.beforeEach(async ({ page }) => blockLiveStream(page));

for (const path of PAGES) {
  for (const screen of SCREENS) {
    test(`${path} fits on ${screen.name} (${screen.width}x${screen.height})`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize(screen);
      await openPage(page, path);
      expect(await layoutProblems(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test(`${path} survives live resizing`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPage(page, path);
    for (const screen of [...SCREENS, ...[...SCREENS].reverse()]) {
      await page.setViewportSize(screen);
      await page.waitForTimeout(150);
      expect(await layoutProblems(page), `after resizing to ${screen.name}`).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

for (const screen of SCREENS) {
  test(`challenge popup fits on ${screen.name} (${screen.width}x${screen.height})`, async ({ page }) => {
    const [challenge] = await listChallenges(page);
    test.skip(!challenge, "no challenges in the database");
    const errors = trackErrors(page);
    await page.setViewportSize(screen);
    await openPage(page, `/challenges?open=${challenge.id}`);
    await expect(
      page.getByLabel(`Flag for ${challenge.title}`).or(page.getByText("Your team has solved")),
    ).toBeVisible();
    expect(await layoutProblems(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}
