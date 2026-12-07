import { expect, test } from "@playwright/test";
import { blockLiveStream, openPage, trackErrors } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page }) => blockLiveStream(page));

test("signing in lands on the app and shows the nav badge", async ({ page }) => {
  const errors = trackErrors(page);
  await openPage(page, "/login");
  await page.fill("#username", process.env.OCTF_USER!);
  await page.fill("#password", process.env.OCTF_PASS!);
  await page.click("button[type=submit]");
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.locator("nav a[href='/account']")).toBeVisible();
  expect(errors).toEqual([]);
});

test("signing in from a protected link returns to that page", async ({ page }) => {
  await page.goto("/scoreboard");
  await expect(page).toHaveURL(/\/login\?redirectTo=%2Fscoreboard/);
  await page.fill("#username", process.env.OCTF_USER!);
  await page.fill("#password", process.env.OCTF_PASS!);
  await page.click("button[type=submit]");
  await expect(page).toHaveURL(/\/scoreboard$/);
});

test("logging out sends the visitor to login and blocks protected pages", async ({ page }) => {
  await openPage(page, "/login");
  await page.fill("#username", process.env.OCTF_USER!);
  await page.fill("#password", process.env.OCTF_PASS!);
  await page.click("button[type=submit]");
  await expect(page.locator("nav a[href='/account']")).toBeVisible();

  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.locator("nav a[href='/login']")).toBeVisible();
  await page.goto("/teams");
  await expect(page).toHaveURL(/\/login/);
});

test("the register form shows the server's error for a taken username", async ({ page }) => {
  await openPage(page, "/register");
  await page.fill("#username", process.env.OCTF_USER!);
  await page.fill("#email", "someone-else@example.com");
  await page.fill("#password", "a-long-enough-password");
  await page.click("button[type=submit]");
  await expect(page).toHaveURL(/\/register/);
  await expect(page.locator("form")).toContainText(/taken|exists|already|registration/i);
});
