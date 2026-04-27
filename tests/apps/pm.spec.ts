import { test, expect } from "../../fixtures";
import { APP_URLS, COGNITO_DOMAIN, AUTH_PROXY_URL, LOGIN_SELECTORS, ADMIN_USER, ADMIN_PASS } from "../../config";

const BASE = APP_URLS.pm;
const GOD_MODE_URL = `${BASE}/god-mode/`;

function isAuthWall(url: string): boolean {
  return url.includes(COGNITO_DOMAIN) || url.includes(AUTH_PROXY_URL);
}

test.describe("PM / Onboarding — Multi-App Validation", () => {
  test("home page loads and user is authenticated", async ({ page }) => {
    const res = await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    expect(res?.status()).toBeLessThan(400);
    expect(page.url()).toContain(new URL(BASE).hostname);
    expect(page.url()).not.toContain(COGNITO_DOMAIN);
  });

  test("no login wall on home page", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    for (const sel of LOGIN_SELECTORS) {
      await expect(page.locator(sel).first()).not.toBeVisible();
    }
  });

  test("page title is set and meaningful", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });
    const title = await page.title();
    expect(title.length).toBeGreaterThan(0);
    expect(title.toLowerCase()).not.toContain("error");
    expect(title.toLowerCase()).not.toContain("404");
  });

  test("onboarding content is visible", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    await expect(page.locator("main, [role='main'], nav, h1, h2").first()).toBeAttached({ timeout: 10000 });
  });
});

// ---------------------------------------------------------------------------
// God-mode — access control (PM-specific)
// ---------------------------------------------------------------------------

test.describe("PM God-mode — Access Control", () => {
  test("god-mode shows login form — SSO session does not grant access", async ({ page }) => {
    // SSO cookie is present but god-mode has its own Django login, independent of SSO
    await page.goto(GOD_MODE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });

    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    expect(page.url()).not.toContain(COGNITO_DOMAIN);
  });

  test("god-mode rejects invalid admin credentials", async ({ page }) => {
    await page.goto(GOD_MODE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });

    await page.fill('input[name="email"]', "notanadmin@arbisoft.com");
    await page.fill('input[name="password"]', "wrongpassword");
    await page.keyboard.press("Enter");
    await page.waitForLoadState("domcontentloaded", { timeout: 20000 });

    // Must stay on login page with an error
    await expect(page.locator('input[name="email"]')).toBeVisible();
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(
      bodyText.includes("Admin user does not exist."),
      "Expected login error message after wrong credentials"
    ).toBe(true);
  });
});

const GOD_MODE_SECTIONS = [
  { path: "general/",   label: "General" },
  { path: "email/",     label: "Email" },
  { path: "workspace/", label: "Workspace" },
  { path: "ai/",        label: "AI" },
  { path: "image/",     label: "Image" },
];

async function godModeLogin(page: import("@playwright/test").Page) {
  await page.goto(GOD_MODE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.fill('input[name="email"]', ADMIN_USER);
  await page.fill('input[name="password"]', ADMIN_PASS);
  await page.keyboard.press("Enter");
  await page.waitForLoadState("domcontentloaded", { timeout: 20000 });
  await expect(page.locator('input[name="email"]')).not.toBeVisible();
}

test.describe("PM God-mode — Admin Login", () => {
  test.skip(!ADMIN_USER || !ADMIN_PASS, "FOSS_ADMIN_USER / FOSS_ADMIN_PASS not set");

  test("admin credentials grant access to god-mode", async ({ page }) => {
    await godModeLogin(page);
    expect(page.url()).toContain(new URL(GOD_MODE_URL).hostname);
  });

  test("all god-mode sections are accessible after admin login", async ({ page }) => {
    await godModeLogin(page);

    for (const { path, label } of GOD_MODE_SECTIONS) {
      const url = `${GOD_MODE_URL}${path}`;
      const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });

      expect(res?.status(), `${label} section returned unexpected status`).toBeLessThan(400);
      expect(page.url(), `${label} section redirected away`).toContain(new URL(url).pathname.replace(/\/$/, ""));
      await expect(
        page.locator('input[name="email"]'),
        `${label} section showed login form — session not preserved`
      ).not.toBeVisible();
    }
  });
});
