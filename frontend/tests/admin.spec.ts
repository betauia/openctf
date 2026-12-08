import { expect, test } from "@playwright/test";
import { blockLiveStream, layoutProblems, openPage, skeleton, slowApi, trackErrors } from "./helpers";

test.use({ storageState: "tests/.admin-auth.json" });

test.skip(!process.env.OCTF_ADMIN_PASS, "set OCTF_ADMIN_PASS to the admin password to run the admin tests");

const SECTIONS = [
  { path: "/admin/config", name: "Config" },
  { path: "/admin/teams", name: "Teams" },
  { path: "/admin/challenges", name: "Challenges" },
  { path: "/admin/status", name: "Status" },
];

test.beforeEach(async ({ page }) => blockLiveStream(page));

test("/admin goes to the config section", async ({ page }) => {
  await openPage(page, "/admin");
  await expect(page).toHaveURL(/\/admin\/config$/);
});

for (const section of SECTIONS) {
  test(`${section.path} loads, fits and has no errors`, async ({ page }) => {
    const errors = trackErrors(page);
    await openPage(page, section.path);
    await expect(page.getByText(/^404/)).toHaveCount(0);
    expect(await layoutProblems(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the admin sections link to each other", async ({ page }) => {
  await openPage(page, "/admin/config");
  for (const section of SECTIONS.slice(1)) {
    await page.locator(`a[href='${section.path}']`).first().click();
    await expect(page).toHaveURL(new RegExp(`${section.path}$`));
  }
});

test("moving between admin pages keeps the tabs in the skeleton", async ({ page }) => {
  await openPage(page, "/admin/teams");
  await page.locator("a[href='/admin/config']").first().click();
  await expect(page).toHaveURL(/\/admin\/config$/);
  await slowApi(page);
  await page.locator("a[href='/admin/teams']").first().click();
  await expect(skeleton(page)).toBeVisible();
  await expect(skeleton(page).locator("a")).not.toHaveCount(0);
  await expect(skeleton(page)).toBeHidden({ timeout: 10_000 });
  await expect(page.getByPlaceholder("Search teams")).toBeVisible();
});
