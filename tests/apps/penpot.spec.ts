import { test, expect } from "../../fixtures";
import { APP_URLS, COGNITO_DOMAIN } from "../../config";

const BASE = APP_URLS.penpot;

test.describe("Penpot (Design) — Multi-App Validation", () => {
  test("dashboard loads and user is authenticated", async ({ page }) => {
    const res = await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    expect(res?.status()).toBeLessThan(400);
    expect(page.url()).toContain(new URL(BASE).hostname);
    expect(page.url()).not.toContain(COGNITO_DOMAIN);
  });

  test("no sign-in wall on dashboard", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    const loginForm = page.locator('form[class*="login"], [data-testid="login-form"], input[name="email"]');
    await expect(loginForm.first()).not.toBeVisible();
  });

  test("page title matches Penpot branding", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });
    const title = await page.title();
    expect(title).toMatch(/penpot/i);
    expect(title.toLowerCase()).not.toContain("error");
  });

  test("dashboard has navigable content", async ({ page }) => {
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 30000 });

    expect(page.url()).toContain(new URL(BASE).hostname);
    expect(page.url()).not.toContain(COGNITO_DOMAIN);

    await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible({ timeout: 15000 });
  });
});
