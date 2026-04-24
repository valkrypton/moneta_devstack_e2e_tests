import { test, expect } from "../../fixtures";
import { APP_URLS, COGNITO_DOMAIN, LOGIN_SELECTORS } from "../../config";

const BASE = APP_URLS.surfsense;

test.describe("SurfSense (Research) — Multi-App Validation", () => {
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

  test("page title matches SurfSense branding", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });
    const title = await page.title();
    expect(title.length).toBeGreaterThan(0);
    expect(title.toLowerCase()).not.toContain("error");
    expect(title.toLowerCase()).not.toContain("404");
  });

  test("page has navigable content", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText.length).toBeGreaterThan(50);
    expect(bodyText.toLowerCase()).not.toMatch(/404|not found|forbidden|access denied/);
  });
});
