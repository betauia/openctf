import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { blockLiveStream, listChallenges, openPage, trackErrors } from "./helpers";

const PAGES = ["/", "/teams", "/scoreboard", "/account", "/rules"];

test.beforeEach(async ({ page }) => blockLiveStream(page));

test.describe("surfaces", () => {
  for (const path of PAGES) {
    test(`${path} cards have no outline border`, async ({ page }) => {
      await openPage(page, path);
      const bordered = await page.evaluate(() =>
        [...document.querySelectorAll(".card")]
          .filter((card) => parseFloat(getComputedStyle(card).borderTopWidth) > 0)
          .map((card) => card.className),
      );
      expect(bordered).toEqual([]);
    });

    test(`${path} hides scrollbars on every scrolling element`, async ({ page }) => {
      await openPage(page, path);
      const visible = await page.evaluate(() => {
        const found: string[] = [];
        if (getComputedStyle(document.documentElement).scrollbarWidth !== "none") found.push("page");
        for (const element of document.querySelectorAll<HTMLElement>("body *")) {
          const style = getComputedStyle(element);
          const scrolls = ["auto", "scroll"].includes(style.overflowY) || ["auto", "scroll"].includes(style.overflowX);
          if (scrolls && style.scrollbarWidth !== "none") found.push(element.className.toString().slice(0, 60));
        }
        return found;
      });
      expect(visible).toEqual([]);
    });
  }
});

test.describe("scroll fade", () => {
  const fadeState = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".scroll-fade")]
        .filter((list) => list.scrollHeight > list.clientHeight + 4)
        .map((list) => ({
          above: list.hasAttribute("data-above"),
          more: list.hasAttribute("data-more"),
          scrolledDown: list.scrollTop > 4,
          atEnd: list.scrollHeight - list.scrollTop - list.clientHeight <= 4,
        })),
    );

  for (const path of ["/teams", "/scoreboard", "/scoreboard?tv"]) {
    test(`${path} fades the edges that have more content`, async ({ page }) => {
      await openPage(page, path);
      await page.waitForTimeout(300);
      for (const list of await fadeState(page)) {
        expect(list.above).toBe(list.scrolledDown);
        expect(list.more).toBe(!list.atEnd);
      }
    });
  }

  test("scrolling to the end removes the bottom fade and adds the top one", async ({ page }) => {
    await openPage(page, "/scoreboard");
    const index = await page.evaluate(() =>
      [...document.querySelectorAll(".scroll-fade")].findIndex((list) => list.hasAttribute("data-more")),
    );
    test.skip(index < 0, "no list is long enough to scroll");
    const scrollable = page.locator(".scroll-fade").nth(index);
    await scrollable.evaluate((list) => (list.scrollTop = list.scrollHeight));
    await expect(scrollable).not.toHaveAttribute("data-more", /.*/);
    await expect(scrollable).toHaveAttribute("data-above", "");
  });
});

test.describe("buttons", () => {
  const heightInRem = (page: Page, selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((button) => {
        const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
        return button.getBoundingClientRect().height / root;
      });

  test("a plain button is 2.25rem and btn-sm is 2rem", async ({ page }) => {
    await openPage(page, "/account");
    expect(await heightInRem(page, "button.btn-primary")).toBeCloseTo(2.25, 1);
    await page.goto("/does-not-exist");
    expect(await heightInRem(page, "a.btn-primary.btn-sm")).toBeCloseTo(2, 1);
  });

  test("side padding follows the cap height", async ({ page }) => {
    await openPage(page, "/account");
    const { padding, expected } = await page
      .locator("button.btn-primary")
      .first()
      .evaluate((button) => {
        const style = getComputedStyle(button);
        const probe = document.createElement("span");
        probe.style.cssText = `position:absolute;visibility:hidden;font:${style.font};width:1cap`;
        document.body.append(probe);
        const cap = probe.getBoundingClientRect().width;
        probe.remove();
        return { padding: parseFloat(style.paddingLeft), expected: (button.getBoundingClientRect().height - cap) / 2 };
      });
    expect(padding).toBeCloseTo(expected, 0);
  });
});

test.describe("error and auth cards", () => {
  const cardWidth = (page: Page, heading: string) =>
    page
      .locator(heading)
      .first()
      .evaluate((title) => title.parentElement!.getBoundingClientRect().width);

  test("the 404 card is as wide as the register card", async ({ page, browser }) => {
    await page.goto("/does-not-exist");
    await page.waitForLoadState("networkidle");
    const errorWidth = await cardWidth(page, "h1");

    const visitor = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
      viewport: page.viewportSize() ?? undefined,
      storageState: { cookies: [], origins: [] },
    });
    const register = await visitor.newPage();
    await register.goto("/register");
    await register.waitForLoadState("networkidle");
    const registerWidth = await cardWidth(register, "h1");
    await visitor.close();

    expect(Math.round(errorWidth)).toBe(Math.round(registerWidth));
  });

  test("every joke fits the card at the same size", async ({ page }) => {
    const source = readFileSync("src/routes/+error.svelte", "utf8");
    const block = source.slice(
      source.indexOf("const JOKES = ["),
      source.indexOf("];", source.indexOf("const JOKES")) + 1,
    );
    const jokes: string[] = new Function(`${block.replace("const JOKES =", "return")}`)();
    expect(jokes.length).toBeGreaterThanOrEqual(20);

    await page.goto("/does-not-exist");
    await page.waitForLoadState("networkidle");
    const sizes = new Set<string>();
    for (const joke of jokes) {
      const result = await page.evaluate((text) => {
        const paragraph = document.querySelector("h1")!.nextElementSibling as HTMLElement;
        paragraph.textContent = text;
        const card = paragraph.parentElement!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(paragraph);
        const lines = Math.round(
          range.getBoundingClientRect().height / parseFloat(getComputedStyle(paragraph).lineHeight),
        );
        return { size: `${Math.round(card.width)}x${Math.round(card.height)}`, lines };
      }, joke);
      expect(result.lines, joke).toBeLessThanOrEqual(3);
      sizes.add(result.size);
    }
    expect([...sizes]).toHaveLength(1);
  });
});

test.describe("empty states", () => {
  test("the projector explains each empty widget", async ({ page }) => {
    const errors = trackErrors(page);
    for (const pattern of [
      "**/api/teams?*",
      "**/api/scoreboard",
      "**/api/scoreboard/players*",
      "**/api/challenges/recent-solves*",
    ]) {
      await page.route(pattern, (route) => route.fulfill({ contentType: "application/json", body: "[]" }));
    }
    await openPage(page, "/scoreboard?tv");
    for (const text of ["No teams yet", "Waiting for the first solve", "No solves yet", "No players yet"]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});

test.describe("challenge popup", () => {
  test("is never smaller on the Solves tab and scrolls a long list inside it", async ({ page }) => {
    const challenges = (await listChallenges(page)).slice(0, 8);
    await openPage(page, "/challenges");
    const dialog = page.locator("[role=dialog]");
    let scrolled = false;
    for (const challenge of challenges) {
      await page.getByText(challenge.title, { exact: true }).first().click();
      await dialog.waitFor();
      const overview = (await dialog.boundingBox())!.height;
      await dialog.getByText("Solves", { exact: true }).click();
      await page.waitForTimeout(500);
      expect((await dialog.boundingBox())!.height, challenge.title).toBeGreaterThanOrEqual(overview);

      const list = dialog.locator(".absolute .overflow-y-auto");
      const overflows = await list.evaluate((element) => element.scrollHeight > element.clientHeight);
      if (overflows) {
        const box = (await list.boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(0, 300);
        await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
        scrolled = true;
      }
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
    }
    test.skip(!scrolled, "no challenge has enough solves to scroll");
  });
});
