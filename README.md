# KKOO Admin Web

Vue 3 + Vite platform operations & administration panel deployed at **`https://admin.kkooapp.co.tz`**.

> **Repository Directory Note:** This repository lives in the local/git directory **`kkoo-sellers-web-`** for historical reasons, while its deployed production application is **KKOO Admin Web** (`https://admin.kkooapp.co.tz`). Merchant/creator self-service lives in [`../kkoo-biz-web`](../kkoo-biz-web) (`https://biz.kkooapp.co.tz`).

| Environment | URL |
|-------------|-----|
| Production | `https://admin.kkooapp.co.tz` |
| API | `https://api.kkooapp.co.tz/api/v1` |

## Key Features

- **Customer Care Workbench**: Unified operator console for triaging buyer, seller, and rider support tickets, orders, and escalations.
- **Admin 1-Tap Order Progress**: Streamlined order detail controls allowing platform operators to advance order states with one tap while maintaining audit trails.
- **CRM Debts Oversight**: Admin views for monitoring and reconciling business CRM debts and repayments (`CrmDebts.vue` / `CrmDebtDetail.vue`).
- **Pickup Local Map & Selcom Payout Mapping**: `LocalMapAddressPicker` (`src/components/kkoo/LocalMapAddressPicker.vue`) for verifying store/pickup pins and structured Selcom bank & mobile network payout code mapping.
- **Logistics & Service Cities (`/admin/logistics/zones`)**:
  - Toggle **Active** to unlock delivery and rides in a city (e.g., Dar es Salaam, Arusha, Nairobi).
  - **Add region** to configure country code, map center, radius, pricing, and currency.
  - Buyers receive updates dynamically via `GET /logistics/markets/` with no app release required — see [PHASE2_AND_MARKETS.md](../kkoo-buyers-app/docs/PHASE2_AND_MARKETS.md).
- **Unified Typography**: Standardized `Poppins` typography across all admin tables, modals, workbench views, and auth forms.

## Brand Logo Policy

> **No black logo anywhere.** Only the two official brand SVGs are used across the app:
>
> - **Light surfaces** → **Purple + Gold** (`src/assets/images/logo-light.svg` / `public/logo-icon.svg`)
> - **Dark surfaces** → **Gold + Off-white** (`src/assets/images/logo-dark.svg` / `public/logo-icon-dark.svg`)

`LogoBox.vue` accepts `variant?: 'auto' | 'light' | 'dark'` (default `'auto'` follows `layout.theme`):

- `LeftSideBar.vue` binds `:variant` to `leftSideBarColor` so the dark purple sidebar always renders the Gold + Off-white logo.
- `AuthCard.vue` passes `variant="light"` so off-white auth forms always render the Purple + Gold logo even in dark mode.

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Dev server proxies `/api` → **`http://localhost:8000`** (Docker Compose API).  
Platform matrix & cross-app architecture: [../docs/CROSS_APP_INTEGRATION.md](../docs/CROSS_APP_INTEGRATION.md).  
Auth uses WhatsApp OTP; QA test accounts (`112233`) are documented in [TESTER_ACCOUNTS.md](../kkooapp-backend-fiber/docs/TESTER_ACCOUNTS.md).

## Build

```bash
npm run build
# output: dist/
```

## Deploy (Production)

Push to `main` → GitHub Actions SSH deploy to `https://admin.kkooapp.co.tz`:

- `DO_APP_DIR=/home/sammy/kkoo-admin-web`
- `DO_WEB_DIR=/var/www/admin`

Server pipeline: `git pull && npm ci && npm run build && rsync dist/ → /var/www/admin` (served behind host nginx with TLS for `admin.kkooapp.co.tz`).
