import { expect, test } from "@playwright/test";
import { blockLiveStream, openPage } from "./helpers";

test.beforeEach(async ({ page }) => blockLiveStream(page));

test.describe("register form", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const valid = (page: import("@playwright/test").Page, selector: string) =>
    page.locator(selector).evaluate((input: HTMLInputElement) => input.checkValidity());

  test("shows the length hints next to the labels", async ({ page }) => {
    await openPage(page, "/register");
    await expect(page.getByText("5–32 characters")).toBeVisible();
    await expect(page.getByText("At least 12 characters")).toBeVisible();
  });

  test("a username under 5 characters is rejected, 5 is accepted", async ({ page }) => {
    await openPage(page, "/register");
    await page.fill("#username", "abcd");
    expect(await valid(page, "#username")).toBe(false);
    await page.fill("#username", "abcde");
    expect(await valid(page, "#username")).toBe(true);
  });

  test("a username over 32 characters cannot be typed", async ({ page }) => {
    await openPage(page, "/register");
    await page.locator("#username").pressSequentially("a".repeat(40));
    await expect(page.locator("#username")).toHaveValue("a".repeat(32));
  });

  test("a password under 12 characters is rejected, 12 is accepted", async ({ page }) => {
    await openPage(page, "/register");
    await page.fill("#password", "elevenchars");
    expect(await valid(page, "#password")).toBe(false);
    await page.fill("#password", "twelve-chars");
    expect(await valid(page, "#password")).toBe(true);
  });

  test("an invalid form does not leave the page", async ({ page }) => {
    await openPage(page, "/register");
    await page.fill("#username", "abc");
    await page.fill("#email", "someone@example.com");
    await page.fill("#password", "short");
    await page.click("button[type=submit]");
    await expect(page).toHaveURL(/\/register/);
  });

  test("every field sits the same distance apart", async ({ page }) => {
    await openPage(page, "/register");
    const gaps = await page.evaluate(() => {
      const boxes = ["#username", "#email", "#password"].map((selector) => {
        const group = document.querySelector(selector)!.parentElement!;
        return group.getBoundingClientRect();
      });
      return [boxes[1].top - boxes[0].bottom, boxes[2].top - boxes[1].bottom].map(Math.round);
    });
    expect(gaps[0]).toBe(gaps[1]);
  });
});

test.describe("open team slots", () => {
  test("the members card shows one row per open slot", async ({ page }) => {
    const response = await page.request.get("/api/teams/mine");
    test.skip(!response.ok(), "the test player is not in a team");
    const team = await response.json();
    await openPage(page, "/teams");
    await expect(page.getByText("Open slot", { exact: true })).toHaveCount(team.open_slots ?? 0);
  });
});
