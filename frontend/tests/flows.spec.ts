import { expect, test, type Page } from "@playwright/test";
import { blockLiveStream, listChallenges, openPage, trackErrors, type Challenge } from "./helpers";

const rows = (page: Page) => page.locator("tbody tr:has(td:nth-child(6))");
const row = (page: Page, title: string) => rows(page).filter({ hasText: title });
const popupFlag = (page: Page, challenge: Challenge) =>
  page.getByLabel(`Flag for ${challenge.title}`).or(page.getByText("Your team has solved this challenge"));

let challenges: Challenge[] = [];
let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  await blockLiveStream(page);
  errors = trackErrors(page);
  challenges = await listChallenges(page);
  test.skip(challenges.length === 0, "no challenges in the database");
});

test.afterEach(() => expect(errors).toEqual([]));

test.describe("challenge popup", () => {
  test("opens from the table and puts the challenge in the URL", async ({ page }) => {
    const [challenge] = challenges;
    await openPage(page, "/challenges");
    await row(page, challenge.title).first().click();
    await expect(popupFlag(page, challenge)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`open=${challenge.id}`));
  });

  test("closes with Escape and with the close button", async ({ page }) => {
    const [challenge] = challenges;
    await openPage(page, `/challenges?open=${challenge.id}`);
    await expect(popupFlag(page, challenge)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(popupFlag(page, challenge)).toBeHidden();
    await expect(page).not.toHaveURL(/open=/);

    await row(page, challenge.title).first().click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(popupFlag(page, challenge)).toBeHidden();
  });

  test("a shared link opens the popup directly", async ({ page }) => {
    const challenge = challenges.at(-1)!;
    await openPage(page, `/challenges?open=${challenge.id}`);
    await expect(page.getByRole("heading", { name: challenge.title })).toBeVisible();
  });

  test("the category pill filters the table by category", async ({ page }) => {
    const [challenge] = challenges;
    await openPage(page, `/challenges?open=${challenge.id}`);
    await page
      .getByRole("dialog", { name: challenge.title })
      .getByTitle(new RegExp(`^Show all ${challenge.category} challenges$`, "i"))
      .click();
    await expect(page).toHaveURL(new RegExp(`cat=${challenge.category}`));
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.category === challenge.category).length);
  });

  test("the difficulty pill filters the table by difficulty", async ({ page }) => {
    const [challenge] = challenges;
    const difficulty = challenge.difficulty.toLowerCase();
    await openPage(page, `/challenges?open=${challenge.id}`);
    await page
      .getByRole("dialog", { name: challenge.title })
      .getByTitle(new RegExp(`^Show all ${difficulty} challenges$`, "i"))
      .click();
    await expect(page).toHaveURL(new RegExp(`diff=${difficulty}`));
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.difficulty.toLowerCase() === difficulty).length);
  });

  test("the author pill filters the table by author", async ({ page }) => {
    const challenge = challenges.find((c) => c.author);
    test.skip(!challenge, "no challenge has an author");
    await openPage(page, `/challenges?open=${challenge!.id}`);
    await page.getByTitle(`Show challenges by ${challenge!.author}`).click();
    await expect(page).toHaveURL(/author=/);
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.author === challenge!.author).length);
  });
});

test.describe("challenge list", () => {
  test("the sidebar category puts cat= in the URL and filters", async ({ page }) => {
    const category = challenges[0].category;
    await openPage(page, "/challenges");
    await page
      .locator("aside button")
      .filter({ hasText: new RegExp(`^\\s*${category}`, "i") })
      .click();
    await expect(page).toHaveURL(new RegExp(`cat=${category}`));
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.category === category).length);
  });

  test("search narrows the table by title", async ({ page }) => {
    const [challenge] = challenges;
    await openPage(page, "/challenges");
    await page.getByPlaceholder("Search challenges...").fill(challenge.title);
    await expect(row(page, challenge.title).first()).toBeVisible();
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.title.includes(challenge.title)).length);
  });

  test("a wrong flag says it is incorrect", async ({ page }) => {
    await openPage(page, "/challenges");
    await page.getByLabel("Flag", { exact: true }).fill("CTF{definitely_not_the_flag}");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Incorrect flag, try again.")).toBeVisible();
  });
});

test.describe("filter menu", () => {
  test("difficulty toggles combine and show in the URL and badge", async ({ page }) => {
    await openPage(page, "/challenges");
    await page.getByLabel("Filters").click();
    await page
      .getByRole("dialog", { name: "Filter options" })
      .getByRole("button", { name: "Easy", exact: true })
      .click();
    await expect(page).toHaveURL(/diff=easy/);
    await expect(rows(page)).toHaveCount(challenges.filter((c) => c.difficulty.toLowerCase() === "easy").length);
    await expect(page.getByLabel("Filters")).toContainText("1");
  });

  test("points range filters and survives a reload", async ({ page }) => {
    await openPage(page, "/challenges");
    await page.getByLabel("Filters").click();
    await page.getByLabel("Minimum points").fill("100");
    await expect(page).toHaveURL(/min=100/);
    const expected = challenges.filter((c) => c.points >= 100).length;
    await expect(rows(page)).toHaveCount(expected);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(rows(page)).toHaveCount(expected);
  });

  test("clear filters keeps the category but drops the rest", async ({ page }) => {
    const category = challenges[0].category;
    await openPage(page, `/challenges?cat=${category}&diff=easy&min=1&status=unsolved`);
    await page.getByLabel("Filters").click();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(new RegExp(`/challenges\\?cat=${category}$`));
  });

  test("closes on Escape and on an outside click", async ({ page }) => {
    await openPage(page, "/challenges");
    await page.getByLabel("Filters").click();
    await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Clear filters" })).toBeHidden();
    await page.getByLabel("Filters").click();
    await page.mouse.click(5, 5);
    await expect(page.getByRole("button", { name: "Clear filters" })).toBeHidden();
  });
});

test.describe("command palette", () => {
  const palette = (page: Page) => page.getByPlaceholder("Search challenges, teams and pages...");

  test("Ctrl+K opens it, Escape closes it", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await expect(palette(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(palette(page)).toBeHidden();
  });

  test("typing finds a challenge and Enter opens its popup", async ({ page }) => {
    const [challenge] = challenges;
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await palette(page).fill(challenge.title);
    await expect(page.getByRole("option").first()).toContainText(challenge.title);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/challenges\\?open=${challenge.id}`));
    await expect(popupFlag(page, challenge)).toBeVisible();
  });

  test("loose letters still match", async ({ page }) => {
    const challenge = challenges.find((c) => c.title.includes(" "))!;
    test.skip(!challenge, "no multi-word challenge title");
    const initials = challenge.title
      .split(/\s+/)
      .map((word) => word[0])
      .join("");
    await openPage(page, "/challenges");
    await page.keyboard.press("Control+k");
    await palette(page).fill(initials);
    await expect(page.getByRole("option").filter({ hasText: challenge.title })).toBeVisible();
  });

  test("typing a group name lists the page and the whole group", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await palette(page).fill("challenges");
    await expect(page.getByRole("group", { name: "Pages" }).getByRole("option")).toHaveCount(1);
    await expect(page.getByRole("group", { name: "Challenges" }).getByRole("option")).toHaveCount(challenges.length);
  });

  test("arrow keys move the selection", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("option", { selected: true })).toHaveText("Challenges");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { selected: true })).toHaveText("Teams");
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("option", { selected: true })).toHaveText("Challenges");
  });

  test("filter words become a challenge filter suggestion", async ({ page }) => {
    const category = challenges[0].category;
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await palette(page).fill(`unsolved ${category}`);
    const suggestion = page.getByRole("group", { name: "Filter" }).getByRole("option");
    await expect(suggestion).toContainText(new RegExp(`Show unsolved ${category} challenges`, "i"));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/challenges\\?cat=${category}&status=unsolved`));
  });

  test("shows a message when nothing matches", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await page.keyboard.press("Control+k");
    await palette(page).fill("zzzzqqqq");
    await expect(page.getByText('No matches for "zzzzqqqq"')).toBeVisible();
  });
});

test.describe("scoreboard", () => {
  test("the projector button opens the projector view without the nav", async ({ page }) => {
    await openPage(page, "/scoreboard");
    await page.getByRole("link", { name: "Projector view" }).click();
    await expect(page).toHaveURL(/\/scoreboard\?tv/);
    await expect(page.locator("nav")).toHaveCount(0);
    await expect(page.getByText(/Time left|Starts in/)).toBeVisible();
  });

  test("Escape leaves the projector view", async ({ page }) => {
    await openPage(page, "/scoreboard?tv");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/scoreboard$/);
    await expect(page.locator("nav")).toHaveCount(1);
  });
});

test.describe("navigation", () => {
  for (const [name, path] of [
    ["Challenges", "/challenges"],
    ["Teams", "/teams"],
    ["Scoreboard", "/scoreboard"],
    ["Rules", "/rules"],
  ]) {
    test(`the ${name} nav link goes to ${path}`, async ({ page }) => {
      await openPage(page, "/");
      await page.locator("nav").getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    });
  }
});
