import { expect, test, type Page } from "@playwright/test";
import { blockLiveStream, openPage } from "./helpers";

test.use({ viewport: { width: 1440, height: 900 } });

const FROZEN = new Date("2026-12-09T12:00:00Z");

const SIGNED_IN = [
  { name: "home", path: "/", mask: ["h1"] },
  { name: "challenges", path: "/challenges", mask: [] },
  { name: "teams", path: "/teams", mask: [".font-mono"] },
  { name: "scout", path: "/teams/scout", mask: [] },
  { name: "scoreboard", path: "/scoreboard", mask: [] },
  { name: "projector", path: "/scoreboard?tv", mask: [] },
  { name: "rules", path: "/rules", mask: [] },
  { name: "account", path: "/account", mask: [] },
  { name: "not-found", path: "/does-not-exist", mask: ["h1 + p"] },
];

async function snapshot(page: Page, name: string, mask: string[]) {
  await page.waitForTimeout(600);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: "disabled",
    caret: "hide",
    threshold: 0.02,
    maxDiffPixels: 100,
    mask: mask.map((selector) => page.locator(selector)),
  });
}

test.describe("signed in", () => {
  for (const { name, path, mask } of SIGNED_IN) {
    test(`${name} looks the same`, async ({ page }) => {
      await blockLiveStream(page);
      await page.clock.setFixedTime(FROZEN);
      await openPage(page, path);
      await snapshot(page, name, mask);
    });
  }
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const name of ["login", "register"]) {
    test(`${name} looks the same`, async ({ page }) => {
      await blockLiveStream(page);
      await page.clock.setFixedTime(FROZEN);
      await openPage(page, `/${name}`);
      await snapshot(page, name, []);
    });
  }
});
