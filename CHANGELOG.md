# Changelog

All notable changes, fixes, and database schema revisions for **Landing Commerce Starter Kit** are tracked here using [Semantic Versioning](https://semver.org/).

> **AI Token Rule:** Keep each release concise (user/deployment-facing summary only). Do not read `CHANGELOG.md` during ordinary feature work unless preparing a release or checking past version diffs.

---

## [Unreleased]

### Added
- *(Add live-test improvements and upcoming features here before cutting `v1.0.1`)*

### Fixed
- *(Record verified live-site / QA bug fixes here)*

### Upgrade / Schema
- `schema_revision`: `39` (unchanged)

---

## [1.0.0] - 2026-12-18

Initial production-ready self-hosted release (`release/v1.0.0`, tag `v1.0.0`).

### Added
- **Visual Landing Page Builder:** 42 allowlisted AST blocks with React + Blade SSR parity, AI multimodal design generator (merchant Gemini key), draft/publish revision isolation, multi-product linking (`product_ids`), and Desktop/Mobile live template preview.
- **Bangladesh E-Commerce & COD Core:** Multi-variant inventory with `lockForUpdate()` concurrency safety, idempotent COD & unified cart checkout, 64-district / 494-upazila shipping matrix, custom checkout fields, anti-spam rate limiter/blacklist, and abandoned-checkout lead capture (`/admin/incomplete-orders`).
- **Storefront Design Hub:** 6 Industry Theme Presets with 1-level undo, Multi-Layout Storefront Customizer (homepage, cards, shop, product detail, checkout), Header/Footer Customizer, and Hero Sliders under `/admin/appearance/*`.
- **Operations & Integrations:** 9-state Order FSM, idempotent restocking (`is_restocked`), 80mm/A4 barcode invoices, Steadfast/Pathao/RedX courier drivers, Greenweb/SSL Wireless/SMSPoh SMS drivers, AES-256 encrypted settings vault, and Meta/GA4/GTM/TikTok pixel tracking.
- **Zero-SSH cPanel/CloudPanel Installer & Updater:** Light-themed `/install` web wizard (with pre-install runtime bootstrap for `.env`-less fresh installs), WordPress-style schema guard + `/system-update` runner, pure-PHP SQL+media backup center (`/admin/system-update`), and automated SHA-256 release packager (`commerce:package-release`).

### Upgrade / Schema
- **PHP / DB Baseline:** PHP `^8.3` (verified on `8.3.33` & `8.5.11` / CloudPanel `8.5.12`), MySQL `8.0+` / MariaDB `10.6+`.
- **Schema Revision:** `39` (`database/schema/mysql-starter.sql` includes all 34 core tables, `migrations` rows, Bangladesh geographic/shipping baseline, and 1 starter demo category/product/landing page).
