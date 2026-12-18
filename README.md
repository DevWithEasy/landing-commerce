# Landing Commerce Starter Kit

Enterprise-grade, single-tenant, self-hosted e-commerce & visual landing page builder built for the Bangladesh market (**Laravel 13**, **PHP 8.3–8.5**, **Inertia.js + React + TypeScript**, **Tailwind CSS v4**, **MySQL 8.0+ / MariaDB 10.6+**).

## Key Features
- **Visual Drag-and-Drop Page Builder:** 42 allowlisted AST blocks with React + Blade SSR parity, AI design generator (HTML/CSS & Editable Blocks via merchant Gemini key), draft/publish revision isolation, multi-product linking, and live Desktop/Mobile template preview.
- **Bangladesh-Ready E-Commerce Core:** Multi-variant catalog, pessimistic row-locked inventory (`lockForUpdate()`), idempotent COD & multi-item checkout, 64-district / 494-upazila shipping matrix, anti-spam rate limiting/blacklist, and incomplete-order lead capture.
- **Storefront Customization:** 6 Industry Theme Presets, Multi-Layout Storefront Customizer (homepage, cards, shop, product detail, checkout), Header/Footer Customizer, and Hero Sliders under one **Storefront Design** hub.
- **Fulfillment & Integrations:** 9-state Order FSM, idempotent restocking (`is_restocked`), 80mm/A4 barcode invoices, Steadfast/Pathao/RedX courier drivers, Greenweb/SSL Wireless/SMSPoh SMS drivers, and Meta/GA4/GTM/TikTok pixel tracking.
- **Zero-SSH cPanel/CloudPanel Deployment & Updates:** Light-themed `/install` web wizard, WordPress-style schema guard + `/system-update` runner, pure-PHP SQL+media backup center (`/admin/system-update`), and automated SHA-256 release ZIP packaging.

## Documentation Map
- [AGENTS.md](AGENTS.md) — Mandatory coding conventions, security guardrails, and verification rules.
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — Compact module map, CLI/test commands, verified `v1.0.0` baseline, and remaining backlog.
- [ARCHITECTURE.md](ARCHITECTURE.md) — System architecture, module boundaries, AST security model, and database schema overview.
- [DEPLOYMENT.md](DEPLOYMENT.md) — cPanel/CloudPanel web installer, VPS checklist, and zero-SSH update packaging workflow.
- [CHANGELOG.md](CHANGELOG.md) — Version-by-version release notes, bug fixes, and schema upgrade tracking (`v1.0.0+`).

## Quick Verification
```bash
php artisan commerce:preflight
php artisan test
npm run type-check && npm run build
```
