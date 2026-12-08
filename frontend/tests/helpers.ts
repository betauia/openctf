import type { Page } from "@playwright/test";

export const SCREENS = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "xga-projector", width: 1024, height: 768 },
  { name: "720p-projector", width: 1280, height: 720 },
  { name: "wxga", width: 1280, height: 800 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "half-1440p", width: 1430, height: 1125 },
  { name: "macbook-air", width: 1440, height: 900 },
  { name: "laptop-125%", width: 1536, height: 864 },
  { name: "hd-plus", width: 1600, height: 900 },
  { name: "wsxga-plus", width: 1680, height: 1050 },
  { name: "macbook-pro-16", width: 1728, height: 1117 },
  { name: "1080p", width: 1920, height: 1080 },
  { name: "wuxga", width: 1920, height: 1200 },
  { name: "ultrawide-1080", width: 2560, height: 1080 },
  { name: "1440p", width: 2560, height: 1440 },
  { name: "ultrawide", width: 3440, height: 1440 },
  { name: "4k", width: 3840, height: 2160 },
  { name: "super-ultrawide", width: 5120, height: 1440 },
];

const MIN_TEXT_PX = 8;

export type Challenge = {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  points: number;
  author?: string | null;
};

export async function layoutProblems(page: Page) {
  return page.evaluate((minText) => {
    const viewportWidth = document.documentElement.clientWidth;
    const problems: string[] = [];
    const insideScroller = (element: Element) => {
      for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const overflow = getComputedStyle(parent).overflowX;
        if (overflow === "auto" || overflow === "scroll" || overflow === "hidden") return true;
      }
      return false;
    };
    const label = (element: Element) =>
      `<${element.tagName.toLowerCase()}> "${((element as HTMLElement).innerText ?? "").trim().slice(0, 30)}"`;

    if (document.documentElement.scrollWidth > viewportWidth) {
      problems.push(`page scrolls sideways by ${document.documentElement.scrollWidth - viewportWidth}px`);
    }
    for (const element of document.querySelectorAll("body *")) {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if (box.right > viewportWidth + 1 && style.position !== "fixed" && !insideScroller(element)) {
        problems.push(`${label(element)} sticks out ${Math.round(box.right - viewportWidth)}px past the screen`);
      }
      const hasText = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      );
      if (hasText && parseFloat(style.fontSize) < minText) {
        problems.push(`${label(element)} text is ${style.fontSize}`);
      }
    }
    return [...new Set(problems)];
  }, MIN_TEXT_PX);
}

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

export async function blockLiveStream(page: Page) {
  await page.route("**/api/live", (route) => route.abort());
}

export async function openPage(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export async function listChallenges(page: Page): Promise<Challenge[]> {
  const response = await page.request.get("/api/challenges");
  return response.ok() ? response.json() : [];
}

export type Me = { id: string; username: string; role: string };
export type TeamMember = { id: string; username: string };
export type MyTeam = { id: string; name: string; is_captain: boolean; invite_code?: string; members: TeamMember[] };

export async function currentUser(page: Page): Promise<Me> {
  return (await page.request.get("/api/auth/me")).json();
}

export async function currentTeam(page: Page): Promise<MyTeam | null> {
  const response = await page.request.get("/api/teams/mine");
  return response.ok() ? response.json() : null;
}

export async function slowApi(page: Page, milliseconds = 1500) {
  await page.route("**/api/**", async (route) => {
    if (route.request().url().includes("/api/live")) return route.abort();
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
    return route.continue();
  });
}

export const skeleton = (page: Page) => page.getByRole("status").filter({ hasText: "Loading" });

export const cardBoxes = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".card")]
      .filter((card) => !card.parentElement?.closest(".card"))
      .map((card) => {
        const box = card.getBoundingClientRect();
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      }),
  );
