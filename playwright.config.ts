import { defineConfig, devices } from "@playwright/test";
import * as dotenv from "dotenv";

dotenv.config();

import { BASE_URL } from "./config";

const ALL_PROJECTS = [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "firefox",  use: { ...devices["Desktop Firefox"] } },
  { name: "webkit",   use: { ...devices["Desktop Safari"] } },
];

// BROWSERS=chromium,firefox,webkit  (comma-separated, defaults to all three)
const selectedBrowsers = (process.env.BROWSERS ?? "chromium,firefox,webkit")
  .split(",")
  .map((b) => b.trim().toLowerCase());

const projects = ALL_PROJECTS.filter((p) => selectedBrowsers.includes(p.name));

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  reporter: [["html", { open: "never" }], ["list"]],

  use: {
    baseURL: BASE_URL,
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "retain-on-failure",
  },

  projects,
});
