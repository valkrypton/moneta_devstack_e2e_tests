import { test, expect, Browser } from "@playwright/test";
import { BASE_URL, COGNITO_DOMAIN, AUTH_PROXY_URL, APPS } from "../../config";

const BASE = BASE_URL;
const PROTECTED_APPS = APPS;

const PROTECTED_ROUTES = [
  "/dashboard",
  "/admin",
  "/admin/",
  "/staff",
  "/manage",
  "/settings",
  "/superuser",
  "/api/users",
  "/api/admin",
];

function isAuthWall(url: string): boolean {
  return url.includes(COGNITO_DOMAIN) || url.includes(AUTH_PROXY_URL);
}

// All tests use a fresh unauthenticated context — no workerStorageState
test.describe("Access Control — Unauthenticated", () => {
  test("unauthenticated request to base URL redirects to Cognito", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 20000 });
    expect(isAuthWall(page.url())).toBe(true);
    expect(page.url()).toContain("client_id=");

    await ctx.close();
  });

  for (const route of PROTECTED_ROUTES) {
    test(`${route} — blocked without auth`, async ({ browser }) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 20000 });

      const blocked = isAuthWall(page.url()) || (await page.locator('input[type="password"]').count()) > 0;
      expect(blocked, `${route} must not be accessible without auth, got: ${page.url()}`).toBe(true);

      await ctx.close();
    });
  }

  for (const app of PROTECTED_APPS) {
    test(`${app.name} — blocked without auth`, async ({ browser }) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      await page.goto(app.url, { waitUntil: "domcontentloaded", timeout: 20000 });

      const blocked = isAuthWall(page.url()) || (await page.locator('input[type="password"]').count()) > 0;
      expect(blocked, `${app.name} must redirect to auth wall, got: ${page.url()}`).toBe(true);

      await ctx.close();
    });
  }

  test("Cognito redirect carries valid OAuth2 PKCE params", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForURL(new RegExp(COGNITO_DOMAIN.replace(".", "\\.")), { timeout: 10000 });

    const url = new URL(page.url());
    expect(url.searchParams.get("redirect_uri")).toContain(AUTH_PROXY_URL);
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toContain("openid");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");

    await ctx.close();
  });

  test("no sensitive data exposed in unauthenticated redirect response", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();

    await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 20000 });

    // Should not leak any app content before auth wall
    const bodyText = await page.evaluate(() => document.body.innerText.toLowerCase());
    expect(bodyText).not.toContain("projects");
    expect(bodyText).not.toContain("dashboard");
    expect(bodyText).not.toContain("drafts");

    await ctx.close();
  });
});
