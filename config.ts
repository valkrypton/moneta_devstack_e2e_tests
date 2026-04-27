import * as dotenv from "dotenv";
dotenv.config();

export const BASE_URL       = process.env.FOSS_BASE_URL       ?? "https://foss.arbisoft.com";
export const AUTH_PROXY_URL = process.env.FOSS_AUTH_PROXY_URL ?? "https://foss-auth.arbisoft.com";
export const COGNITO_DOMAIN = process.env.FOSS_COGNITO_DOMAIN ?? "amazoncognito.com";

export const APP_URLS = {
  outline:   process.env.FOSS_OUTLINE_URL   ?? "https://foss-docs.arbisoft.com",
  pm:        process.env.FOSS_PM_URL        ?? "https://foss-pm.arbisoft.com",
  penpot:    process.env.FOSS_PENPOT_URL    ?? "https://foss-design.arbisoft.com",
  surfsense: process.env.FOSS_SURFSENSE_URL ?? "https://foss-research.arbisoft.com",
};

export const APPS = [
  { name: "Outline",   url: APP_URLS.outline },
  { name: "PM",        url: APP_URLS.pm },
  { name: "Penpot",    url: APP_URLS.penpot },
  { name: "SurfSense", url: APP_URLS.surfsense },
];

export const ADMIN_USER = process.env.FOSS_ADMIN_USER ?? "";
export const ADMIN_PASS = process.env.FOSS_ADMIN_PASS ?? "";

export const LOGIN_SELECTORS = [
  'button:has-text("Sign in")',
  'button:has-text("Log in")',
  'a:has-text("Login")',
  'input[type="password"]',
];

// Escape all regex special chars, not just the first dot
export const COGNITO_PATTERN = new RegExp(COGNITO_DOMAIN.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
