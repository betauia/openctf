import { expect, test } from "@playwright/test";
import { layoutProblems, openPage, trackErrors } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

for (const path of ["/challenges", "/teams", "/scoreboard", "/scoreboard?tv"]) {
  test(`${path} sends a signed-out visitor to login without a session warning`, async ({ page }) => {
    const errors = trackErrors(page);
    await openPage(page, path);
    await expect(page).toHaveURL(/\/login\?redirectTo=/);
    await expect(page).not.toHaveURL(/reason=/);
    await expect(page.getByText("Your session has expired")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("login and register pages load and fit for a signed-out visitor", async ({ page }) => {
  for (const path of ["/login", "/register"]) {
    await openPage(page, path);
    await expect(page.getByRole("heading").first()).toBeVisible();
    expect(await layoutProblems(page), path).toEqual([]);
  }
});

test("a wrong password shows an error and stays on login", async ({ page }) => {
  await openPage(page, "/login");
  await page.fill("#username", "nobody-here");
  await page.fill("#password", "definitely-wrong-password");
  await page.click("button[type=submit]");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator("form")).toContainText(/invalid|incorrect|wrong/i);
});
