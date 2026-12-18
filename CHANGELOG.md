# Changelog

All notable changes, fixes, and database schema revisions for **Landing Commerce Starter Kit** are tracked here using [Semantic Versioning](https://semver.org/).

> **AI Token Rule:** Keep each release concise (user/deployment-facing summary only). Do not read `CHANGELOG.md` during ordinary feature work unless preparing a release or checking past version diffs.

---

## [Unreleased]

- **Always-Visible Dual Card Buttons & Desktop/Mobile Row Layout Controls:** Updated all 6 industry theme presets (including `Velure Fashion & Apparel` and `Bloom Cosmetics & Beauty` `editorial_minimal` cards) to default to `button_mode: 'both'` with always-visible Add to Cart and Order Now buttons (removing hover-only opacity), and added `desktop_button_layout` (`same_row` / `two_rows`) and `mobile_button_layout` (`two_rows` / `same_row`) controls to Storefront Customizer (`productCardConfig`) and live previews.
- **Clean Admin Login Page:** Removed the unnecessary `#login-language` dropdown switcher from [Login.tsx](resources/js/Pages/Admin/Auth/Login.tsx); admin language selection remains available inside the authenticated Admin panel header.

---

## [1.0.1] - 2026-12-18

Post-launch UI/UX, Fraud Shield, Storefront Language, and Design Hub polish release.

### Added
- **Fraud Shield & 1-Click Order Blocking:** Added the **Fraud Shield** tab in Settings (`Customer Phone Validation` BD/International mode, `Phone / Email / IP Blacklists` with wildcard IP support, configurable `Multiple Order Hours & Limit`, and `Checkout Error Contact Phone`) plus 1-click **Block/Unblock Phone** and **Block/Unblock IP** actions on the Admin Orders list and Order Detail drawer.
- **Admin-Controlled Storefront Language & Optional Switcher:** Added `Storefront Default Language` (`English` / `বাংলা`) and `Allow Customer Language Switcher in Header` toggle under **Admin → Settings → Store Details** (`store.language`, `store.language_switcher`, client-readable `storefront_language` cookie), unifying fixed Storefront copy across Header, Mobile Nav, Search, Cart Drawer, `/cart`, `/shop`, PDP, and Checkout.

### Fixed
- **Phase 1 Storefront & Builder Bugfixes:**
  - Fixed Checkout Terms/Privacy 404 links (`/page/terms-conditions` -> resolved active `/pages/*` routes).
  - Added valid `public/placeholder.png` (and included it in `commerce:package-release --type=update`), combo image fallbacks on Cart/Checkout, and crisp `SafeImage` fallbacks so zero 404s or blank boxes appear.
  - Unified product, variant, Cart, and Checkout pricing (`ProductPricing` / `productPricing.ts`) so sale prices fall back properly from variant to product, combo products stay authoritative on product price, and PDP auto-selects real Color/Size variants over stale `Default` rows.
  - Fixed Builder `TemplatesModal` `useEffect` reset loop preventing `TemplateLivePreviewModal` from opening.
- **Phase 2 Theme Parity, Cards & Layout Polish:**
  - Replaced hardcoded emerald/orange/amber colors across Shop filters, Product Detail, Policy pages, and Checkout with semantic Storefront theme tokens (`brand`, `soft`, `heading`, `line`) so non-green presets (`TechPulse`, `Velure`, `Bloom`) theme consistently end-to-end.
  - Improved `ProductCard` & `VariantProductCard`: eager image loading above the fold, 2-line title row alignment, single-row `bazaar_express` button layout in 5-col grids, mobile-friendly `editorial_minimal` actions below the price instead of covering images, and explicit `Out of Stock` button states.
  - Fixed `HeroSlider` & `Home.tsx`: high-contrast `bg-surface text-heading` CTAs on `bg-brand` banners, quick links inside sparse `sidebar_mega_hero`, full-width balanced `full_strip` promos, and removed orphan `View All →` duplicates above category sections.
  - Polished `Shop.tsx` slider sync/arch summary, `Policy.tsx` container alignment, `ProductDetail.tsx` sticky gallery + metadata deduplication, and `Checkout/Show.tsx` `compact_boxed` styling, wrapped shipping/payment labels, and single-bar mobile sticky behavior (`hideMobileBottomBar`).
- **Phase 3 Storefront Header & Footer Polish:**
  - Fixed Desktop **Centered Logo** layout clipping by moving Desktop Search to the left track (`lg:col-start-1`) in `lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`, and compacted mobile (`390px`) admin/guest header controls.
  - Populated default Footer Column 3 (`Shop`) links, prevented blank About column titles from rendering `"Column"` in preview, automatically hid empty `links` columns on the storefront, and wrapped dark-footer logos inside a clean white-pill container.
- **Phase 4 Admin Design Hub & Builder UX Polish:**
  - Unified Design Hub header shell in `Sliders/Index.tsx` (moving `<h1>` into `AdminLayout` above `AppearanceNav`), added mobile card layout for slides to eliminate `390px` table overflow, localized Create/Edit slide placeholders, added Default Hero & Promo Banner button previews, and aligned primary admin hub CTAs with forest-green brand styling (`LandingPages/Index.tsx`, `Sliders/Index.tsx`, `Theme.tsx`).
  - Fixed double `<select>` dropdown chevrons globally (`app.css` `appearance: auto` + `background-image: none`), collapsed 1px `<input type="color">` pickers (`HeaderFooterControls.tsx` `h-9 w-11` swatch + hex input), dead `"Legacy Palette"` boxes in `Theme.tsx`, and double sticky-preview scrollbars (`HeaderFooter.tsx`, `StorefrontCustomizer.tsx`).
  - Polished `Presets.tsx` (disabled `Active` button state, equal 2-column action buttons, top-scroll focus fix on `Preview Details`), `HeaderFooter.tsx` (destination preset picker on Footer links, horizontal scroll scaling for Desktop preview on mobile, unstuck mobile toolbars), and `StorefrontCustomizer` (`Other Products` default + saved DB normalization, Desktop/Mobile toggle on `Product Cards` preview, standardized label casing).
- **Thank You & Admin Page Heading Typography:** Removed hardcoded `font-serif`/`font-sans` overrides in `resources/js/Pages/Checkout/ThankYou.tsx` and `font-serif` from admin page titles in `resources/js/Layouts/AdminLayout.tsx` so Bengali and English headings cleanly use the primary sans font stack (`Inter`, `Hind Siliguri`).

### Upgrade / Schema
- `version`: `1.0.1`
- `schema_revision`: `39` (unchanged; zero new database migrations)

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
