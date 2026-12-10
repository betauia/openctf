import { chromium, type Browser, type FullConfig } from "@playwright/test";

async function signIn(browser: Browser, baseURL: string | undefined, username: string, password: string, file: string) {
  const page = await browser.newPage({ baseURL });
  await page.goto("/login");
  await page.fill("#username", username);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await page.context().storageState({ path: file });
  await page.close();
}

export default async function login(config: FullConfig) {
  const { OCTF_USER, OCTF_PASS, OCTF_ADMIN_USER, OCTF_ADMIN_PASS } = process.env;
  if (!OCTF_USER || !OCTF_PASS) throw new Error("Set OCTF_USER and OCTF_PASS to a user that is in a team");

  const baseURL = config.projects[0].use.baseURL;
  const browser = await chromium.launch();
  await signIn(browser, baseURL, OCTF_USER, OCTF_PASS, "tests/.auth.json");
  if (OCTF_ADMIN_PASS)
    await signIn(browser, baseURL, OCTF_ADMIN_USER ?? "admin", OCTF_ADMIN_PASS, "tests/.admin-auth.json");
  await browser.close();
}
