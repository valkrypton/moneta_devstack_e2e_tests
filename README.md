# FOSS E2E — Playwright Test Suite

End-to-end tests for the FOSS platform — SSO authentication, multi-app session sharing, access control, admin route protection, session lifecycle, and cross-browser validation across all 4 apps.

## Prerequisites

- Node.js 18+
- Playwright browsers installed

```bash
npm install
npm run install:browsers
```

## Configuration

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|---|---|---|
| `FOSS_USER` | Yes | SSO login email |
| `FOSS_PASS` | Yes | SSO login password |
| `FOSS_ADMIN_USER` | No* | PM god-mode admin email |
| `FOSS_ADMIN_PASS` | No* | PM god-mode admin password |
| `FOSS_BASE_URL` | No | Main portal URL |
| `FOSS_AUTH_PROXY_URL` | No | oauth2-proxy URL |
| `FOSS_COGNITO_DOMAIN` | No | Cognito domain (for auth wall detection) |
| `FOSS_OUTLINE_URL` | No | Outline app URL |
| `FOSS_PM_URL` | No | PM / Onboarding app URL |
| `FOSS_PENPOT_URL` | No | Penpot design app URL |
| `FOSS_SURFSENSE_URL` | No | SurfSense research app URL |
| `BROWSERS` | No | Comma-separated browsers to run: `chromium,firefox,webkit` |

All URL variables default to the production deployment values — only set them if your deployment differs.

\* `FOSS_ADMIN_USER`/`FOSS_ADMIN_PASS` are god-mode Django credentials (separate from SSO). God-mode admin login tests are skipped if these are not set.

## Running Tests

```bash
# All tests, all browsers
npm test

# Auth tests only — Chromium
npm run test:auth

# App tests only — Chromium
npm run test:apps

# Auth tests across all browsers
npm run test:all-browsers

# Single browser
BROWSERS=chromium npm test
BROWSERS=firefox npm test
BROWSERS=chromium,webkit npm test

# Open HTML report
npm run report
```

## Test Structure

```
tests/
├── auth/
│   ├── sso-login.spec.ts          # SSO login flow, Cognito redirect, PKCE params
│   ├── session-sharing.spec.ts    # Single session shared across all apps
│   └── session-lifecycle.spec.ts  # Logout, session invalidation, cookie replay
├── apps/
│   ├── cross-app.spec.ts          # HTTP status, titles, domain, login wall checks
│   ├── outline.spec.ts            # Outline (Docs) page navigation
│   ├── pm.spec.ts                 # PM / Onboarding + god-mode access control
│   ├── penpot.spec.ts             # Penpot design dashboard (runs headed — WebGL)
│   └── surfsense.spec.ts          # SurfSense research app
└── security/
    ├── access-control.spec.ts     # Unauthenticated access blocked on all routes/apps
    └── admin-routes.spec.ts       # Admin routes blocked for unauth and regular users
```

## Auth Architecture

Login runs once per worker via AWS Cognito SSO. Session state (cookies + localStorage) is captured and injected into every test context — no repeated logins per test.

Session lifecycle tests manage their own isolated contexts and perform a full login/logout cycle to avoid contaminating the shared session.

**Known finding:** `_oauth2_proxy` uses stateless JWTs. Logout clears the cookie client-side but does not invalidate the token server-side. A replayed pre-logout cookie grants access until the token naturally expires.

**PM god-mode** (`/god-mode/`) has its own Django login form independent of SSO. SSO session does not grant access — admin credentials required. Sections tested: `general`, `email`, `workspace`, `ai`, `image`.

## CI

```bash
CI=true npm test
```

CI mode: 2 workers, 1 retry per failed test, HTML report saved but not auto-opened. Screenshots, videos, and traces captured on failure in `test-results/`.
