# Project Specification: Landing Commerce Starter Kit

## 1. Executive Summary & Vision

**Landing Commerce Starter Kit** is an enterprise-grade, secure, self-hosted e-commerce application tailored specifically for single-product and high-converting campaign landing pages in Bangladesh. 

Unlike multi-tenant SaaS platforms (e.g., Shopify, StoreX) where businesses pay recurring monthly subscription fees and share a single database, this system is a **reusable, white-label core application**. Each client receives their own standalone installation, custom domain, independent database, and dedicated server environment (such as shared cPanel hosting, VPS, or Docker).

The starter kit combines the conversion power of a **visual drag-and-drop landing page builder** with a robust **e-commerce core** featuring product variants, inventory control, and a localized **Cash on Delivery (COD)** checkout flow optimized for the Bangladesh market.

---

### Industry Theme Presets & Multi-Layout Storefront

The bilingual, appearance-manager-only gallery at `/admin/appearance/presets` offers six server-owned industry presets (`velure_fashion`, `techpulse_gadgets`, `silicon_pc`, `freshmart_grocery`, `bloom_cosmetics`, `bazaar_cod`) united under the 5-tab **Storefront Design** navigation hub (`AppearanceNav`: `Theme Presets`, `Theme & Colors`, `Header & Footer`, `Storefront Customizer`, `Hero Sliders`). Illustrative previews display each preset's colors, hero layout, and product card architecture; applying one updates storefront visual settings, layout variants (homepage hero/category/promo/headings, product cards, shop catalog, product detail, checkout), and homepage section order while retaining merchant-written content, products, logo, menus, and visibility choices. Previous visual settings can be restored once via transactional undo; applying another preset replaces that undo snapshot. Campaign revisions without explicit primary colors retain their resolved fallback across preset apply/undo through bounded internal fallback history. The admin dashboard retains its dedicated deep-green/cream shell regardless of storefront preset selection.

---

### Storefront Customizer (Multi-Layout)

The main Inertia storefront supports a bilingual, role-gated customizer at `/admin/appearance/storefront`. Three independent settings cover **Product Cards & Responsive Grids** (including `classic`, `editorial_minimal`, `tech_spec`, `grocery_quick_qty`, and `bazaar_express` card variants), **Homepage Sections & Layouts** (hero, category, promo, section heading variants, ordered sections, and trust badges), and **Shop, Product Detail & Checkout Layouts** (`sidebar`/`top_filter_bar`/`compact` shop, `split_gallery`/`editorial_lookbook`/`spec_first` detail with DOMPurify-sanitized descriptions, and `two_column_classic`/`express_single_column`/`compact_summary` checkout). The editor saves and resets one tab at a time; unconfigured or reset areas fall back to the original storefront presentation. Campaign landing pages remain independent.

---

### Storefront Header & Footer Customizer

The main Inertia storefront supports a structured, bilingual admin customizer at `/admin/appearance/header-footer`, restricted to users authorized for `manage-appearance`. Header layout (`clean_single_row`, `centered_logo`, `classic_two_row`), announcement, branding, navigation, element visibility and colors, and footer columns, social links, policy links and colors are stored as allowlisted JSON settings. URL and raster-media validation is enforced server-side; merchant text is rendered as text. Unconfigured or individually reset header/footer retain their original storefront rendering. Mobile header rendering across `StorefrontLayout`, `AppearanceNav`, and `AdminLayout` enforces responsive truncation/wrapping without horizontal overflow. Campaign landing pages remain independent.

---

## 2. Business & Operational Model

### 2.1 Single-Tenant Core Architecture (Non-SaaS)
* **One Client = One Instance:** Every client gets a dedicated deployment with its own `.env` configuration, database, and asset storage.
* **Zero Cross-Tenant Risk:** No shared database tables, preventing accidental data leaks between competing merchants.
* **Customizability:** Allows per-installation customizations (custom courier APIs, bespoke checkout hooks, unique payment gateways) without branching core code destructively.
* **Self-Hostable on Standard Infrastructure:** Must run smoothly on self-hosted environments (cPanel/LiteSpeed, standard VPS with Nginx, or Docker), provided the target environment satisfies PHP >= 8.3 and all required extensions. Target hosting compatibility must be individually verified per client deployment; do not claim that every package or hosting provider is compatible without verification.
* **Environment Architecture & Workspaces:**
  * *Documented Local Workspace:* Local development workspace is documented as `I:\coding_world\laragon\www\landing-commerce` (using Laragon on Windows with PHP 8.3.33 CLI, MySQL 8.4.3, Node.js 24.19.0 / npm 11.17.0, Composer 2.10.2). Do not move files or create directories without explicit authorization.
  * *Production Hosting Distinction:* Production requires PHP 8.3+ and verified extensions. Production assets must be pre-compiled into static bundles (`npm run build`); production must not depend on a persistent Node.js process merely to serve those assets.
  * *Document Root Isolation:* Placing `.env`, application code, and logs outside the publicly accessible document root is mandatory wherever possible. An `.htaccess` rewrite defense is an extra defense-in-depth layer and not an acceptable substitute for physical directory isolation.

### 2.2 Target Market Specifics (Bangladesh E-Commerce)
* **Primary Payment Method:** Cash on Delivery (COD) accounts for 85%+ of SME e-commerce orders in Bangladesh.
* **Simplified One-Page Checkout:** Frictionless checkout forms directly embedded on the landing page (Name, Mobile Phone, Delivery Address, District/Area selection).
* **Delivery Charge Differentiation:** Distinct rates for "Inside Dhaka" (e.g., ৳60–80), "Sub-Dhaka / Dhaka Suburbs" (e.g., ৳100), and "Outside Dhaka" (e.g., ৳120–150).
* **Fraud & Fake Order Mitigation:** Throttling repeated submissions, phone number formatting (`+8801[3-9]XXXXXXXX`), blacklist management, and order confirmation workflows.
* **Courier Integrations:** Automated delivery booking with leading Bangladeshi couriers: Steadfast Courier, Pathao Courier, RedX, and Paperfly.
* **SMS Gateway Integration:** Order confirmations, delivery updates, and OTPs via local BD SMS gateways (e.g., Greenweb, SSL Wireless, SMSPoh, BulkSMSBD).

---

## 3. Functional Requirements

### 3.1 Product & Inventory Management
* **Single & Multi-Product Support:** Support standalone hero products or product bundles with add-on upsells.
* **Attribute & Variant Matrix:** Manage variants such as Size, Color, Volume, or Material with separate SKU, stock quantity, and pricing.
* **Pricing Engine:** Regular price, promotional/sale price, wholesale/bulk discount tiers, and automated badge calculations (e.g., "Save 25%").
* **Inventory Control & Race-Condition Safety:** Real-time stock decrementing inside database transactions with pessimistic row locks (`lockForUpdate()`) on MySQL, stock reservations during checkout processing, out-of-stock indicators, and backorder toggles.

### 3.2 Landing Page Builder (Visual, Schema-Driven)
* **Unlimited Pages:** No arbitrary cap on the number of landing pages or product campaign funnels created on a single store.
* **Drag-and-Drop Block Architecture:** Merchants can reorder, duplicate, add, and remove pre-approved blocks without touching code.
* **Approved Component Block Library (42 Allowlisted Blocks):**
  1. **Layout & Structure (5):** `ContainerBlock` (nested flex row/column), `GridBlock` (responsive 1–6 col grid), `DividerBlock` (solid/dashed/dotted/gradient divider with optional label, or blank desktop/mobile spacer), `FooterBlock` (editable brand, contact, link groups, copyright & policy links), `HtmlBlock` (strictly sanitized scoped HTML/CSS).
  2. **Basic Content & Typography (6):** `HeadingBlock`, `TextBlock`, `ImageBlock`, `ImageTextBlock` (side-by-side image + copy + safe CTA with mobile stack order), `ImageGalleryBlock` (multi-image static responsive grid with alt text), `ButtonBlock` (solid/gradient/outline variants, icons, optional sub-label, optional product linkup to checkout).
  3. **Hero & Product Showcase (4):** `HeroBlock` (`left`/`right`/`background` image positions with overlay darkness & auto-contrast, secondary CTA, trust micro-note), `VideoBlock` (YouTube, Shorts, Vimeo, `9:16` vertical support, click-to-play poster facade), `ImageCarouselBlock`, `BeforeAfterBlock` (accessible mouse/touch/keyboard comparison slider).
  4. **Commerce & Conversion (8):** `ProductSelectorBlock` (single-product showcase), `ProductsBlock` (multi-product grid with category/manual source, query controls, Load More, and storefront-style quick-select modal), `CodCheckoutBlock` (optional predefined products, full label/copy customization, shared combo helpers in `commerceComboHelpers.ts`), `PriceBoxBlock` (inline/card/stacked sale + regular price + discount badge), `OfferBundleBlock` (multi-package combo cards with Best Value highlight), `StickyBarBlock` (optional offer price strip + Call/WhatsApp quick action), `WhatsAppCallCtaBlock` (sanitized `tel:` + pre-filled `wa.me` helpline bar), `FloatingChatBlock` (floating multi-channel Call/WhatsApp/Messenger/Telegram/Email widget).
  5. **Trust, Proof, Info & Marketing (19):** `AnnouncementBarBlock`, `BenefitsGridBlock` (16 icons, centered/icon-left/minimal, dark-mode themes), `FeatureBadgeListBlock`, `ComparisonTableBlock`, `StepsTimelineBlock` (horizontal/vertical/cards), `GuaranteeBannerBlock` (seal card/banner/trust-strip), `StatsCounterBlock` (cards/strip/minimal), `ReviewsBlock`, `TestimonialBlock`, `ScreenshotReviewCarouselBlock` (editable review screenshots in a fan-style carousel, full-image dialog), `IconListBlock`, `FaqBlock`, `AccordionBlock`, `CountdownTimerBlock` (`fixed` & `evergreen` per-visitor rolling mode, custom themes, Bangla/custom unit labels), `DeliveryPaymentBlock`, `ProductSpecificationsBlock`, `SizeGuideBlock`, `BusinessContactBlock`, `DeliveryReturnPolicyBlock`.
* **Builder UX, Safe Publishing & Presets:**
  * **Draft Revision Isolation:** Saving in the builder creates a draft revision without mutating the live published landing page until explicitly published.
  * **Multi-Product Linking & Sync:** Landing pages support linking multiple products (`product_ids` + primary `product_id`) during creation or via the Funnel/Page Settings modal (`FunnelSettingsModal`), automatically synchronizing selected products into `ProductSelectorBlock` and `CodCheckoutBlock` defaults inside the Builder.
  * **Onboarding, Templates & Live Preview:** Empty-draft onboarding (Template / AI / Blank), business-oriented full-page templates selectable at page creation or inside the builder with an interactive Desktop/Mobile **Live Template Preview** (`TemplateLivePreviewModal`), 10 searchable Ready Section presets, inline canvas text editing, safe CTA destination picker, collapsible `Content` / `Style` / `Advanced` inspector, per-device responsive styling & preview (`desktop`, `tablet`, `mobile`), theme primary color propagation into block defaults, and an actionable pre-publish checklist.
* **AI Design Generator (Multimodal Gemini Integration):**
  * Supports **HTML + CSS** and **Editable Blocks** modes via `AiDesignController`, `AiBlockGenerator`, `AiEditableBlocks`, and `GeminiClient` (automatic working model discovery, IPv4, timeout failover, encrypted API key storage).
  * Supports optional **Reference Design Image** upload, drag-and-drop, or clipboard paste (`Ctrl+V`) in `AiGenerateModal.tsx`; verified in-memory via `finfo_file` (`image/jpeg`, `image/png`, `image/webp` only, max 4 MB, never stored on disk) and forwarded to Gemini as `inlineData`.
* **Security & Sandboxing:**
  * Strict AST (Abstract Syntax Tree) schema validated against `BlockRegistry::APPROVED_BLOCKS` (all 42 allowlisted blocks) and `AiEditableBlocks` (with per-block `anyOf` schema, `key`/`parentKey` nesting, and `INTEGER_PROP_BOUNDS`).
  * **Strict Rejection:** Never render arbitrary merchant-provided JavaScript or unsanitized raw HTML. Raw `<script>`, `<iframe>` (except sanitized YouTube/Vimeo embeds), unrestricted inline HTML, inline event handlers (`onclick`, `onload`, `onerror`), and JavaScript URLs (`javascript:`, `data:`, `vbscript:`) are rejected.
  * **CSS Style Whitelist:** Allowed properties are restricted to safe layout, spacing, typography, color, border, and shadow properties. Prohibit `position: fixed` overlays (except `StickyBarBlock`), `z-index > 50`, `expression()`, and `@import`.
  * Dynamic user-side interactions (timers, swatch selections, COD calculations, before/after slider, click-to-play video facade) are executed exclusively by pre-compiled React/Blade components with sanitized properties, never by merchant-provided script strings.

### 3.3 Checkout & Order Processing
* **One-Step COD Checkout Form:** Form fields limited to essential fields to maximize conversion:
  * Full Name (required)
  * Mobile Phone Number (required; validated against Bangladeshi 11-digit operator prefixes)
  * Full Delivery Address (required)
  * Shipping Region / City (Inside Dhaka / Dhaka Suburbs / Outside Dhaka)
  * Order Notes / Special Instructions (optional)
  * **Configurable Checkout Fields:** Admin-managed custom checkout fields (`/admin/checkout-fields`) with global defaults or per-landing-page overrides.
* **Independent Landing Page Funnels:** Authorized landing-page managers can configure linked products (`product_ids`), global/free/allowlisted shipping, global/COD-only/allowlisted payment, one optional variant-specific order bump, and optional shared Thank You copy via the Gear/Funnel Settings modal (`FunnelSettingsModal`). Defaults retain global checkout behavior; empty custom method lists fail closed. The signed checkout form determines landing-page context; checkout revalidates methods and resolves bump price server-side, locks inventory in the order transaction, and uses idempotency/restock safeguards. Customer-visible merchant copy is sanitized/escaped. Admin list statistics show all order and incomplete-order counts, and revenue excluding cancelled/returned/spam; the leads link opens the overall incomplete-order list.
  * **Verification note:** Feature tests (`LandingPageFunnelFoundationTest`, `LandingPageFunnelCheckoutTest`, `LandingPageFunnelRenderingTest`, `LandingPageFunnelAdminTest`) pass on SQLite `:memory:`. Remaining items before production deployment include running the additive migrations cleanly on MySQL, verifying genuinely concurrent MySQL stock/idempotency locking for order-bump checkouts, and verifying real browser/mobile UX. The public renderer batches bump product lookups, though a bump-only product or first variant-image relationship can still introduce catalog queries.
* **Anti-Duplicate & Idempotency Safeguards:**
  * Client-side form submission debounce and unique client token (UUID `idempotency_key`).
  * Server-side idempotency lock via atomic cache lock (`Cache::lock`) and database `UNIQUE(idempotency_key)` constraint on `orders`, preventing duplicate orders and double stock deductions on network re-transmissions.
* **Order Status Life Cycle & Idempotent Restocking:**
  * `Pending` (New order received, awaiting merchant verification)
  * `Confirmed` (Merchant called customer and confirmed delivery)
  * `Processing` (Order picked and packed)
  * `Handed to Courier` (Consignment created with tracking ID)
  * `In Transit` (Courier delivering)
  * `Delivered` (Cash collected)
  * `Returned / Cancelled` (Return processed; prevent repeated cancellation or duplicate webhook processing from restocking inventory more than once; stock replenished strictly once via an idempotent `is_restocked` audit flag on `order_items` inside a database transaction with row locks)
  * `Fake / Spam` (Flagged and blacklisted)
* **Order Audit Trail:** Immutable log of every status change, timestamp, and user ID.
* **Incomplete Orders (Abandoned Checkout Lead Capture):** Silent debounced + `pagehide` lead capture from both Landing Page COD Checkout and Storefront Unified Checkout (`POST /checkout/incomplete`, rate-limited, honeypot-protected, server-authoritative price estimation, zero stock decrement). Upserts by per-session `draft_token`, automatically marks matching leads as `converted` when a real order succeeds, and provides `/admin/incomplete-orders` (English / বাংলা) with 1-click Call (`tel:`) / WhatsApp (`wa.me`) follow-up, status/notes tracking, and safe **Convert to Order** via `ProcessCodOrderAction`.

### 3.4 Media & Asset Management
* Upload manager supporting WebP, PNG, JPEG, and MP4.
* **Image Upload Security Policy:** Restrict uploads to approved raster formats (WebP, JPEG, PNG) by default. Reject arbitrary SVG uploads; if SVG support is introduced in future revisions, require a maintained, security-reviewed sanitizer (`enshrined/svg-sanitize`).
* Automatic server-side image optimization and multi-resolution generation (thumbnail, medium, full-width) converting all uploaded photos to optimized **WebP** formats using PHP `gd` (or `imagick`).
* Strict server-side MIME type verification using `finfo_file` (never trusting client-supplied `Content-Type`).

### 3.5 Administration, Security, Backup & Updates
* **Admin Dashboard & Bilingual Admin/Builder UI (English / বাংলা):**
  * Dedicated `/admin/dashboard` summarizing store KPIs, today's and total sales/orders, product counts, and recent order activity.
  * Browser-persisted English/Bangla language switcher (`admin_language` unencrypted UI preference cookie, isolated from storefront paths) covering Admin pages, `/login`, Visual Builder UI, and localized admin server validation/flash messages. Merchant-authored content, customer data, URLs, provider-native responses, and familiar CSS technical terms (`Width`, `Height`, `Padding`, `Margin`, `Font Size`, `Border`, `CSS`) remain untranslated.
  * Focus-managed accessible dialogs (`Escape`, focus trap/restore, nested modal safety) across Admin and Builder workflows.
* **Authentication & Rate Limiting:** Multi-guard session-based authentication with aggressive rate-limiting on login endpoints to defeat brute-force dictionary attacks.
* **Server-Side Authorization & 3-Tier RBAC:** Strict gate/policy authorization enforced on all administrative endpoints and sensitive backup operations (never relying on UI-level hiding):
  * `Super Admin`: Complete access to settings, users, catalog, builder, raw logs, and backup exports.
  * `Store Manager`: Catalog, landing pages, and full order processing; no access to system settings or user management.
  * `Order Fulfillment Agent`: View orders, update delivery status (Pending -> Confirmed -> Handed to Courier), print invoices; no permission to modify prices, delete products, access backups, or edit page builder templates.
* **Database Backup & Resilient Restore:**
  * CLI and web-accessible backup tool (`php artisan commerce:backup`).
  * Pure-PHP SQL export and import streaming engine ensuring backups work on shared cPanel hosts where shell commands like `mysqldump` or `exec()` are disabled.
  * **DDL Non-Transactional Recovery Strategy:** Because MySQL DDL statements (`CREATE TABLE`, `DROP TABLE`, `ALTER TABLE`) trigger implicit commits and cannot be rolled back within a database transaction, the restore engine must execute pre-restore syntax validation, verify file checksums, create an automated pre-restore snapshot, and provide structured error reporting with rollback/recovery procedures if a restore fails mid-execution.
* **Update Strategy:**
  * Single-tenant core updateable via standard `git pull` or archive overwrite.
  * Migrations are strictly additive; seeders preserve existing user records, orders, and page revisions.

---

## 4. Non-Functional Requirements & Performance Reality

| Metric | Target | Context / Conditions |
| :--- | :--- | :--- |
| **First Contentful Paint (FCP)** | < 0.8s on 4G | On regional hosting (Singapore/India/BD) or with Cloudflare edge caching enabled |
| **Largest Contentful Paint (LCP)** | < 1.8s | With WebP optimized hero imagery and pre-compressed static assets |
| **Time to Interactive (TTI)** | < 2.0s | Light DOM footprint on low-end mobile devices (< 1200 DOM nodes per landing page) |
| **Checkout API Response Time** | < 200ms | Server execution time under transactional row lock |
| **Database Concurrency** | Zero overselling | Guaranteed by pessimistic locking (`lockForUpdate()`) inside database transaction on MySQL |
| **Framework Baseline** | **Laravel 13.x (PHP ^8.3)** | Tested against PHP 8.3.33; requires verification of PHP version and extensions on target host |
| **Asset Serving** | Pre-compiled static assets | Compiled via `npm run build`; production must not depend on a persistent Node.js process |
| **Security Standards** | OWASP Top 10 Compliant | Protection against SQLi, XSS, CSRF, IDOR, SSRF, and file upload execution |

---

## 5. Exclusions & Constraints

* **No Multi-Tenant SaaS Engine:** The core code will not contain tenant ID resolution, shared database migrations, or cross-tenant billing modules.
* **No Unsandboxed User Code:** Users will not be able to write arbitrary React/Vue code, `<script>` tags, or raw PHP within the visual editor. Never render arbitrary merchant-provided JavaScript or unsanitized raw HTML.
* **No Live API Dependency for Tests:** All courier (Steadfast, Pathao, RedX) and SMS (Greenweb, SSL Wireless) modules must include mock drivers so the starter kit can be developed and automatedly tested 100% offline without live external API keys.
* **Pre-Development Scaffolding Check:** Add a pre-development check for the missing PHP `zip` extension. Instruct the developer to verify the active CLI `php.ini`, enable `extension=zip`, and verify Composer's ability to install dependencies before scaffolding. AI agents must not edit PHP configuration or enable extensions directly.
* **Deployment Verification Mandate:** Target hosting compatibility (PHP version >= 8.3, `pdo_mysql`, `gd`, `fileinfo`, `mbstring`, `zip`, `openssl`, `curl`, document root isolation, scheduled tasks) must be verified via preflight checks before attempting production deployment. Do not claim hosting provider or package compatibility without verification.
* **Self-Contained Updates:** Updates from the upstream repository must be deployable via Git pull without breaking client-specific database states.

---

## 6. Remaining Gaps, Pending Verification & Future Work (As of 2026-12-17)

1. **MySQL Concurrency & Migration Verification:** Re-run the MySQL-only row-lock concurrency tests (`CodConcurrencyMysqlTest`, `OrderFsmTest`) and verify `LandingPageFunnelCheckoutTest` bump locking + recent additive migrations (`product_ids`, `funnel_settings`) directly against MySQL 8.4.3.
2. **Browser E2E & Device Accessibility:** Playwright E2E test suite (`tests/e2e`) is not yet created (frontend tests currently use Node test runner + `jsdom`); full real-device mobile, keyboard, and screen-reader (NVDA/VoiceOver) passes remain manual/pending.
3. **Visual & Polish Backlog:**
   - Enrich predefined landing page visual templates in `landingPageTemplates.ts`.
   - Address 5 pre-existing React Hook `exhaustive-deps` ESLint warnings (`CodCheckoutBlock.tsx`, `Checkout/Show.tsx`) and Vite large-chunk warning (`Editor` ~1 MB).
   - Multi-client software distribution/release packaging workflow remains deferred until visual QA is complete.


