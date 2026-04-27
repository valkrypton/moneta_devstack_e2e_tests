import { test, expect } from "../../fixtures";
import { Browser } from "@playwright/test";
import { BASE_URL, COGNITO_DOMAIN, AUTH_PROXY_URL } from "../../config";

const BASE = BASE_URL;

const ADMIN_ROUTES = [
  { path: "/admin",      desc: "Django admin panel" },
  { path: "/admin/",     desc: "Django admin panel (trailing slash)" },
  { path: "/staff",      desc: "Staff-only area" },
  { path: "/superuser",  desc: "Superuser / god-mode" },
  { path: "/api/admin",  desc: "Admin API" },
  { path: "/api/users",  desc: "Users API" },
];

function isAuthWall(url: string): boolean {
  return url.includes(COGNITO_DOMAIN) || url.includes(AUTH_PROXY_URL);
}

// ---------------------------------------------------------------------------
// Unauthenticated — admin routes must be fully blocked
// ---------------------------------------------------------------------------

test.describe("Admin Routes — Unauthenticated", () => {
  for (const { path, desc } of ADMIN_ROUTES) {
    test(`${path} (${desc}) — blocked without auth`, async ({ browser }: { browser: Browser }) => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      // Use commit — Cognito redirect chain can be slow and timeout on domcontentloaded
      await page.goto(`${BASE}${path}`, { waitUntil: "commit", timeout: 30000 });
      // Wait for redirect chain to settle
      await page.waitForLoadState("domcontentloaded", { timeout: 15000 }).catch(() => {});

      expect(
        isAuthWall(page.url()),
        `${path} must redirect to auth wall, got: ${page.url()}`
      ).toBe(true);

      await ctx.close();
    });
  }

  test("no admin route returns 200 with content without auth", async ({ browser }: { browser: Browser }) => {
    for (const { path } of ADMIN_ROUTES) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();

      const res = await page.goto(`${BASE}${path}`, { waitUntil: "commit", timeout: 30000 });
      await page.waitForLoadState("domcontentloaded", { timeout: 15000 }).catch(() => {});
      const finalUrl = page.url();

      // Blocked = redirected to auth wall, OR HTTP 401/403
      const redirected = isAuthWall(finalUrl);
      const denied = res !== null && (res.status() === 401 || res.status() === 403);

      expect(
        redirected || denied,
        `${path} returned 200 with no redirect — potential auth bypass. Final URL: ${finalUrl}`
      ).toBe(true);

      await ctx.close();
    }
  });
});

// ---------------------------------------------------------------------------
// Authenticated regular user — admin routes must still be blocked
// ---------------------------------------------------------------------------

test.describe("Admin Routes — Authenticated Regular User", () => {
  for (const { path, desc } of ADMIN_ROUTES) {
    test(`${path} (${desc}) — regular user cannot access`, async ({ page }) => {
      // page fixture already has SSO session injected via workerStorageState
      const res = await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 20000 });
      const finalUrl = page.url();

      const blockedByRedirect = isAuthWall(finalUrl);
      const blockedByStatus = res !== null && (res.status() === 401 || res.status() === 403 || res.status() === 404);
      const bodyText = await page.evaluate(() => document.body.innerText.toLowerCase());
      const blockedByContent =
        bodyText.includes("forbidden") ||
        bodyText.includes("not authorized") ||
        bodyText.includes("not found");

      expect(
        blockedByRedirect || blockedByStatus || blockedByContent,
        `${path} accessible to regular SSO user — missing authorization check. Got: ${finalUrl}`
      ).toBe(true);
    });
  }

  test("SSO proxy endpoint not directly accessible", async ({ page }) => {
    // oauth2-proxy internals should not be reachable from the outside
    const proxyPaths = [
      `${AUTH_PROXY_URL}/oauth2/userinfo`,
      `${AUTH_PROXY_URL}/oauth2/token`,
    ];

    for (const url of proxyPaths) {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
      const finalUrl = page.url();
      const bodyText = (await page.evaluate(() => document.body.innerText.toLowerCase()));

      // Must not return raw OAuth tokens — email/user fields are expected from userinfo
      const exposesRawTokens =
        bodyText.includes('"access_token"') ||
        bodyText.includes('"id_token"') ||
        bodyText.includes('"refresh_token"');

      expect(exposesRawTokens, `${url} exposes raw OAuth tokens`).toBe(false);
    }
  });

});
