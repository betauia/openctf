import path from "node:path";
import { test, type Browser, type Page } from "@playwright/test";
import { skeleton, slowApi } from "./helpers";

const OUT = path.resolve(process.env.OCTF_IMAGES ?? "../images");
const BASE = process.env.OCTF_URL ?? "http://localhost:4000";

const RULES = `Welcome to the CTF. Read this once, then go solve things.

1. Play fair
   Work with your own team only. Do not share flags or hints with other teams.

2. Hands off the infrastructure
   Attack the challenges, never the platform, the scoreboard or other players.
   No denial of service, no scanning of the event network.

3. Flags
   Flags look like CTF{...}. Submit them on the challenges page. A solve counts
   for your whole team, and each challenge can be solved once per team.

4. Teams
   Teams have up to 5 players. Create a team or join one with an invite code
   before you start solving.

5. Scoring
   Every challenge has a fixed number of points. Ties are broken by whoever
   reached the score first.

6. Problems
   If something is broken, tell an organiser. Do not try to work around it.

Good luck and have fun.`;

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1552, height: 1209 } });

async function ready(page: Page, route: string) {
  await page.route("**/api/live", (r) => r.abort());
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({
    content: "html { scrollbar-gutter: auto !important; } html::-webkit-scrollbar { display: none; }",
  });
  await page.waitForTimeout(700);
}

const shot = (page: Page, name: string) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

async function challengeId(page: Page, title: string) {
  const list = await (await page.request.get("/api/challenges")).json();
  return (list.find((item: { title: string }) => item.title === title) ?? list[0]).id as string;
}

async function asAdmin(browser: Browser) {
  return browser.newContext({ storageState: "tests/.admin-auth.json", baseURL: BASE });
}

test.beforeAll(async ({ browser }) => {
  const admin = await asAdmin(browser);
  await admin.request.put("/api/admin/settings", { data: { rules: RULES } });
  await admin.close();
});

test("challenges", async ({ page }) => {
  await ready(page, "/challenges");
  await shot(page, "challenges");
});

test("challenges - search", async ({ page }) => {
  await ready(page, "/challenges");
  await page.getByPlaceholder("Search challenges...").click();
  await shot(page, "challenges - search");
});

test("challenges - search in action", async ({ page }) => {
  await ready(page, "/challenges");
  await page.getByPlaceholder("Search challenges...").fill("st");
  await page.waitForTimeout(900);
  await shot(page, "challenges - search in action");
});

test("challenges - filtering", async ({ page }) => {
  await ready(page, "/challenges");
  await page.getByLabel("Filters").click();
  await page.waitForTimeout(300);
  await shot(page, "challenges - filtering");
});

test("challenges - filtering in action", async ({ page }) => {
  await ready(page, "/challenges?diff=easy&status=unsolved");
  await page.getByLabel("Filters").click();
  await page.waitForTimeout(300);
  await shot(page, "challenges - filtering in action");
});

test("challenges - popup", async ({ page }) => {
  await ready(page, `/challenges?open=${await challengeId(page, "SSRF Descent")}`);
  await shot(page, "challenges - popup");
});

test("challenges - popup solved", async ({ page }) => {
  await ready(page, `/challenges?open=${await challengeId(page, "SQL Safari")}`);
  await shot(page, "challenges - popup solved");
});

test("challenges - popup solves", async ({ page }) => {
  await ready(page, `/challenges?open=${await challengeId(page, "Hello World")}&tab=solves`);
  await shot(page, "challenges - popup solves");
});

const PALETTE_PLACEHOLDER = "Search challenges, teams and pages...";

async function openPalette(page: Page) {
  await ready(page, "/scoreboard");
  await page.keyboard.press("Control+k");
  const input = page.getByPlaceholder(PALETTE_PLACEHOLDER);
  await input.waitFor();
  await page.waitForTimeout(500);
  return input;
}

test("command palette", async ({ page }) => {
  await openPalette(page);
  await shot(page, "command palette");
});

test("command palette - in action", async ({ page }) => {
  const input = await openPalette(page);
  await input.fill("unsolved crypto");
  await page.waitForTimeout(500);
  await shot(page, "command palette - in action");
});

test("command palette - challenge actions", async ({ page }) => {
  const list = await (await page.request.get("/api/challenges")).json();
  const input = await openPalette(page);
  await input.fill(list[0].title);
  await page.waitForTimeout(300);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(300);
  await shot(page, "command palette - challenge actions");
});

test("home", async ({ page }) => {
  await ready(page, "/");
  await shot(page, "home");
});

test("teams", async ({ page }) => {
  await ready(page, "/teams");
  await shot(page, "teams");
});

test("teams - scouting", async ({ page }) => {
  await ready(page, "/teams/scout");
  await shot(page, "teams - scouting");
});

test("scoreboard", async ({ page }) => {
  await ready(page, "/scoreboard");
  await shot(page, "scoreboard");
});

test("scoreboard - projector", async ({ page }) => {
  await ready(page, "/scoreboard?tv");
  await shot(page, "scoreboard - projector");
});

test("rules", async ({ page }) => {
  await ready(page, "/rules");
  await shot(page, "rules");
});

test("account", async ({ page }) => {
  await ready(page, "/account");
  await shot(page, "account");
});

test("loading skeleton", async ({ page }) => {
  await ready(page, "/challenges");
  await page.locator("nav a[href='/rules']").click();
  await page.waitForURL(/rules/);
  await slowApi(page, 3000);
  await page.locator("nav a[href='/challenges']").first().click();
  await skeleton(page).waitFor();
  await page.waitForTimeout(700);
  await shot(page, "loading skeleton");
});

test.describe("admin", () => {
  test.use({ storageState: "tests/.admin-auth.json" });

  for (const name of ["config", "teams", "challenges", "status"]) {
    test(`admin - ${name}`, async ({ page }) => {
      await ready(page, `/admin/${name}`);
      await shot(page, `admin - ${name}`);
    });
  }

  for (const filter of ["Hidden", "Banned"]) {
    test(`admin - teams ${filter.toLowerCase()}`, async ({ page }) => {
      await ready(page, "/admin/teams");
      await page.getByRole("button", { name: filter, exact: true }).click();
      await page.waitForTimeout(400);
      await shot(page, `admin - teams ${filter.toLowerCase()}`);
    });
  }

  test("admin - command palette team actions", async ({ page }) => {
    const teams = await (await page.request.get("/api/admin/teams?limit=1")).json();
    const input = await openPalette(page);
    await input.fill(teams[0].name);
    await page.waitForTimeout(300);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    await shot(page, "command palette - team actions");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    await shot(page, "command palette - rename team");
  });

  test("admin - config appearance", async ({ page }) => {
    await ready(page, "/admin/config");
    await page.getByText("Appearance", { exact: true }).click();
    await page.waitForTimeout(500);
    await shot(page, "admin - config appearance");
  });
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const name of ["login", "register"]) {
    test(name, async ({ page }) => {
      await ready(page, `/${name}`);
      await shot(page, name);
    });
  }
});
