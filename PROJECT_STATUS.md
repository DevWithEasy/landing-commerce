# Project Status & AI Quick-Start Map — Landing Commerce Starter Kit

**Current Release:** `v1.0.0` (tag `v1.0.0`, frozen branch `release/v1.0.0`, merged to `main`)
**Active Development Branch:** `arena/8b5e8f6a-landing-commerce`
**Workspace:** `I:\coding_world\laragon\www\landing-commerce`
**Stack:** Laravel 13.37.0 (PHP ^8.3; verified on 8.3.33 & 8.5.11), MySQL 8.4.3 / MariaDB 10.6+, Inertia.js, React 19, TypeScript, Tailwind CSS v4, Zustand, `@dnd-kit`.

---

## 1. Compact Codebase & Module Map (Read This First to Save Tokens)

### Backend (`app/Modules/`)
- `Ai/` — Customer-owned Gemini HTML/CSS & Editable Blocks generator (`GeminiClient`, `AiBlockGenerator`, `AiEditableBlocks`, `AiAstValidator`).
- `Auth/` — Admin/staff login, logout & brute-force rate limiting (`AuthController`).
- `Backup/` — Pure-PHP SQL+media backup/restore (`BackupService`, `RestoreService`, `DatabaseDumpService`, `commerce:backup`, `commerce:restore`).
- `Cart/` — Server-authoritative cart & mini-cart (`CartManagerService`, `CartController`).
- `Catalog/` — Products, variants, attributes matrix, categories (2-level tree), sliders, WebP media upload (`ProductController`, `CategoryController`, `SliderController`, `VariantMatrixGenerator`).
- `Checkout/` — One-step COD & unified cart checkout with `lockForUpdate()`, UUID idempotency, BD 64-district shipping calculator, custom checkout fields, anti-spam rate limiter/blacklist, and incomplete-order lead capture (`ProcessCodOrderAction`, `CodCheckoutController`, `IncompleteOrderCaptureController`).
- `Couriers/` — `CourierManager` + `mock`, `steadfast`, `pathao`, `redx` drivers.
- `Customer/` — Multi-guard `'customer'` auth, order history, wishlist, guest order tracking (`/track-order`).
- `Dashboard/` — Admin KPI summary (`DashboardController`).
- `Installer/` — Zero-SSH cPanel/CloudPanel `/install` wizard (`WebInstallerController`, `InstallationService`, `SqlImportValidator`, `EnsureInstalledMiddleware`).
- `Media/` — Admin media library & picker (`MediaController`, `MediaUploadService`).
- `Orders/` — 9-state FSM (`OrderStateMachine`), idempotent `is_restocked`, audit trail (`order_histories`), barcode SVG & 80mm/A4 invoices, incomplete orders UI.
- `PageBuilder/` — 42 allowlisted AST blocks (`BlockRegistry`, `PageAstValidator`), React+Blade parity (`BlockRendererService`), multi-product linking (`product_ids`), independent per-page funnels (`LandingPageFunnelConfig`), draft/publish revision isolation.
- `Payments/` — Dynamic payment methods (`PaymentMethodController`).
- `Settings/` — Encrypted AES-256 vault (`Setting`, `SettingsService`), Industry Theme Presets (6 presets + 1-level undo), Storefront Customizer (multi-layout), Header & Footer Customizer.
- `Setup/` — `commerce:preflight`, `commerce:install`, `commerce:generate-starter-sql`, `commerce:package-release`.
- `Shipping/` — BD 64 districts / 494 upazilas, shipping zones & methods.
- `Sms/` — `SmsManager` + `mock`, `greenweb`, `ssl_wireless`, `smspoh` drivers.
- `Storefront/` — Home, Shop, Product Detail, Sitemap, SEO JSON-LD.
- `SystemUpdate/` — WordPress-style schema guard (`EnsureDatabaseUpToDateMiddleware`), standalone `/system-update` runner (`SchemaUpdateService`), and `/admin/system-update` ZIP updater + pure-PHP backup center (`PackageUpdateService`, `AdminSystemUpdateController`).
- `Tracking/` — Meta Pixel, GA4, Google Ads, TikTok Pixel & GTM with purchase deduplication.

### Frontend (`resources/js/`)
- `Builder/` — Visual drag-and-drop editor (`stores/useBuilderStore.ts`, `blocks/*`, `components/*`, `templates/landingPageTemplates.ts`).
- `Layouts/` — `AdminLayout.tsx` (consolidated `Storefront Design` + `System & Updates` nav), `StorefrontLayout.tsx`, `CustomerLayout.tsx`.
- `Pages/Admin/` — `Appearance/` (`Presets.tsx`, `Theme.tsx`, `HeaderFooter.tsx`, `StorefrontCustomizer.tsx`, `components/AppearanceNav.tsx`), `Sliders/`, `LandingPages/` (`Index.tsx`, `FunnelSettingsModal.tsx`, `LinkedProductsPicker.tsx`), `SystemUpdate/Index.tsx`, `Products/`, `Orders/`, `IncompleteOrders/`, `Settings/`, `Tracking/`.
- `Pages/Storefront/` & `Pages/Checkout/` — Multi-layout `Home.tsx`, `Shop.tsx`, `ProductDetail.tsx`, `Show.tsx` (Checkout), `ThankYou.tsx`.
- `Shared/Storefront/` — `VariantProductCard.tsx`, `HomepageLayouts.tsx`, `CustomStorefrontParts.tsx`, `ProductQuickSelectModal.tsx`.

---

## 2. Verification & Release Commands

```powershell
# PHP binary (Laragon CLI includes zip, gd, pdo_mysql; or C:\tools\php85\php.exe for PHP 8.5)
$php = "I:\coding_world\laragon\bin\php\php-8.3.33-Win32-vs16-x64\php.exe"

# Code formatting & Backend tests (run outside sandbox on Windows)
& $php vendor/bin/pint --test
& $php vendor/bin/pest --compact

# Frontend checks (run inside sandbox)
npm run type-check
npm run lint
node --test --test-concurrency=4 tests/js/*.test.mjs
npm run build

# Release packaging (regenerate starter SQL when migrations change, then build ZIPs)
& $php artisan commerce:generate-starter-sql
& $php artisan commerce:package-release --type=both
```

---

## 3. Verified Baseline (`v1.0.0`, 2026-12-18)

- **Backend (`vendor/bin/pest --compact` on PHP 8.3.33):** `774/774` passed (`6,219` assertions), plus `29/29` `WebInstallerTest` after light-theme UI update.
- **PHP 8.5.11 Smoke Run:** Core AST, COD Checkout, Order FSM & AI Design tests passed (`87/87` runnable, `1` skipped without `pdo_mysql`).
- **Code Style (`vendor/bin/pint --test`):** Passed (`0` violations).
- **Frontend:** `npm run type-check` (`0` errors), `npm run lint` (`0` errors, 5 pre-existing hook warnings), `186/186` JS tests passed, `vite build` passed.
- **Live Deployment Verified:** Installed cleanly on CloudPanel (PHP 8.5.12 + MySQL) via `/install`.

---

## 4. Remaining Backlog (For Future `v1.0.1+` Releases)

1. Verify `LandingPageFunnelCheckoutTest` order-bump concurrency and `CodConcurrencyMysqlTest` under high parallel load on MySQL 8.4+.
2. Add Playwright E2E test suite (`tests/e2e`) and perform manual touch/screen-reader accessibility audit.
3. Enrich visual aesthetics of starter templates in `resources/js/Builder/templates/landingPageTemplates.ts`.
4. Optional polish: split `Editor` Vite chunk (`~1 MB`), resolve 5 React Hook `exhaustive-deps` warnings (`CodCheckoutBlock.tsx`, `Checkout/Show.tsx`), and add remote `releases.json` auto-check to `/admin/system-update`.

---

## 5. Token-Saving Rules for AI Agents

1. Read **`AGENTS.md`** + **`PROJECT_STATUS.md`** first; consult **`ARCHITECTURE.md`** or **`DEPLOYMENT.md`** only when relevant.
2. Track release-level changes concisely in **`CHANGELOG.md`** (`[Unreleased]` -> `v1.0.x`); skip reading `CHANGELOG.md` during ordinary coding tasks.
3. Never scan the whole repo—locate target symbols with search (`Select-String`/`rg`), then read only needed line ranges.
4. Never invent test results; report exact terminal outputs observed after final edits.
