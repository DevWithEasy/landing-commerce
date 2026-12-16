# Multi-Layout Storefront System — Phased Working Procedure (`MULTI_LAYOUT_SYSTEM_PLAN.md`)

> **Purpose:** Upgrade the Storefront Customizer & 6 Industry Theme Presets so each client store does **not** merely swap colors/fonts on a single fixed page skeleton, but switches between **genuinely distinct, conversion-focused layout architectures** across Home, Product Card, Shop, Product Detail, and Checkout—while keeping one shared data/security layer, fast performance, and zero code bloat.
>
> **How an AI Coding Agent MUST Execute This Plan:**
> - **Work strictly one Phase at a time.** Never start Phase N+1 until Phase N passes all verification commands and human approval/checkpoint.
> - **Preserve existing defaults.** All newly introduced layout fields must default to the current production layout (`classic` / `boxed_slider` / `left_sidebar` / `split_gallery` / `two_column_classic`) so unconfigured stores and existing tests remain 100% intact.
> - **Follow `AGENTS.md` strictly:** `declare(strict_types=1);` on PHP classes, zero `any` in TypeScript, allowlisted enum validation in `StorefrontCustomizerConfig`, XSS-safe merchant text rendering (no raw HTML/scripts), `lockForUpdate()` & server-authoritative pricing/stock preserved on Checkout, bilingual (`en` + `bn`) Admin UI labels.

---

## Target Architecture: 6 Industry Design Identities

Instead of 6 identical skeletons with different hex codes, each Industry Preset combines a cohesive layout system + design language:

| Preset ID | Industry Identity | Hero Layout | Category Strip | Promo Layout | Card Variant | Shop Layout | Product Detail | Checkout Layout |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `velure_fashion` | Luxury Editorial Boutique | `boxed_slider` | `circle_story` | `dual_split` | `editorial_minimal` | `top_filter_bar` | `editorial_stacked` | `two_column_classic` |
| `techpulse_gadgets` | Modern Electronics & Bento | `bento_split` | `icon_pills` | `three_column_mini` | `tech_spec` | `left_sidebar` | `spec_first_wide` | `two_column_classic` |
| `silicon_pc` | Pro PC & Hardware Hub | `bento_split` | `icon_pills` | `full_strip` | `tech_spec` | `compact_catalog` | `spec_first_wide` | `compact_boxed` |
| `freshmart_grocery` | Daily Grocery & Mart | `sidebar_mega_hero` | `grid_cards` | `asymmetric_showcase` | `grocery_quick_qty` | `left_sidebar` | `split_gallery` | `two_column_classic` |
| `bloom_cosmetics` | Soft Beauty & Skincare | `boxed_slider` | `circle_story` | `asymmetric_showcase` | `editorial_minimal` | `top_filter_bar` | `editorial_stacked` | `express_single_column` |
| `bazaar_cod` | High-Conversion Express COD | `compact_flash_hero` | `icon_pills` | `full_strip` | `bazaar_express` | `top_filter_bar` | `split_gallery` | `express_single_column` |

*Every merchant can still override any individual layout dropdown inside **Admin → Appearance → Storefront Customizer** (`সিঙ্গেল-ক্লিক প্রিসেট` অথবা ম্যানুয়াল কাস্টমাইজেশন).*

---

## Phase 1: Backend Schema, Sanitization, TypeScript Contracts & Baseline Tests

### Scope
Define allowlisted layout keys in backend config, Inertia shared props, and TypeScript interfaces without altering any UI yet.

### Files to Modify
1. `app/Modules/Settings/Support/StorefrontCustomizerConfig.php`
   - Extend `defaultHomepageConfig()` with top-level layout fields (all defaulting to current look):
     - `'hero_layout' => 'boxed_slider'` (`boxed_slider | bento_split | sidebar_mega_hero | compact_flash_hero`)
     - `'category_layout' => 'grid_cards'` (`grid_cards | circle_story | icon_pills | tall_lookbook`)
     - `'promo_layout' => 'dual_split'` (`dual_split | full_strip | three_column_mini | asymmetric_showcase`)
     - `'section_heading_style' => 'classic'` (`classic | centered | accent_bar`)
   - Extend `defaultProductCardConfig()`:
     - `'card_variant' => 'classic'` (`classic | editorial_minimal | tech_spec | grocery_quick_qty | bazaar_express`)
   - Extend `defaultProductCheckoutConfig()`:
     - Under `'shop'` (new sub-section sanitized cleanly alongside `'product_detail'` and `'checkout'`):
       - `'shop_layout' => 'left_sidebar'` (`left_sidebar | top_filter_bar | compact_catalog`)
       - `'shop_hero_style' => 'brand_banner'` (`brand_banner | clean_minimal_header | compact_breadcrumb`)
       - `'default_view' => 'grid'` (`grid | list`)
     - Under `'product_detail'`:
       - `'detail_layout' => 'split_gallery'` (`split_gallery | editorial_stacked | spec_first_wide`)
       - `'tabs_style' => 'accordion'` (`accordion | tabs | stacked_cards`)
     - Under `'checkout'`:
       - `'checkout_layout' => 'two_column_classic'` (`two_column_classic | express_single_column | compact_boxed`)
   - Sanitize all new enums via `self::choice(...)` inside `sanitizeHomepageConfig()`, `sanitizeProductCardConfig()`, and `sanitizeProductCheckoutConfig()`. Reject/fallback any unknown string safely.
2. `app/Modules/Settings/Requests/UpdateStorefrontCustomizerRequest.php`
   - Allow and validate the new keys cleanly using `Rule::in([...])` and bilingual validation messages.
3. `app/Http/Middleware/HandleInertiaRequests.php`
   - Confirm `storefrontProductCard`, `storefrontHomepage`, `storefrontProductCheckout` pass through the sanitized keys cleanly on public storefront routes without extra DB queries.
4. `resources/js/types/storefront.ts`
   - Add explicit union types (`HeroLayoutVariant`, `CategoryStripVariant`, `PromoBannerLayoutVariant`, `SectionHeadingStyle`, `ProductCardVariant`, `ShopLayoutVariant`, `ShopHeroStyle`, `ProductDetailLayoutVariant`, `ProductTabsStyle`, `CheckoutLayoutVariant`) — zero `any`.

### Phase 1 Gate & Verification
- Add/update tests in `tests/Unit/StorefrontCustomizerConfigTest.php` and `tests/Feature/StorefrontCustomizerTest.php` verifying:
  - Defaults match existing production values.
  - Unknown/tampered layout enum values sanitize safely back to defaults.
  - Saving valid layout variants persists cleanly per tab (`product_card`, `homepage`, `product_checkout`).
- Run:
  - `npm run type-check`
  - `php artisan test --filter=StorefrontCustomizer`
- **STOP after Phase 1 verification passes before starting Phase 2.**

**Phase 1 status:** Added centralized enum allowlists, production-preserving defaults and defensive sanitization, bilingual request validation, and strict TypeScript contracts. Shared Inertia props already call the sanitized settings getters; no new settings queries or storefront UI changes were introduced. Unit/feature tests were added for defaults, all choices, invalid values, independent tab persistence, bilingual validation and shared props. TypeScript, build, full JS suite (174/174), full ESLint (0 errors, 5 existing warnings), PHP-WASM syntax and a standalone 92-assertion sanitizer check passed. **Verification gate incomplete:** native PHP and `vendor` are absent, so both `php artisan test --filter=StorefrontCustomizer` and the full Laravel suite could not start (`php: command not found`); Pint is unavailable. Run those tests on a PHP 8.3+ environment with Composer dependencies before treating Phase 1 as fully verified or starting Phase 2. No migration was run.

---

## Phase 2: Homepage Multi-Layout System (`HeroSlider`, Categories, Promo Banners & Section Headings)

### Scope
Make the Homepage visually transform based on `hero_layout`, `category_layout`, `promo_layout`, and `section_heading_style`. Expose controls in Admin Customizer (`HomepageControls`).

### Files to Modify
1. `resources/js/Shared/HeroSlider.tsx`
   - Accept optional `layout?: HeroLayoutVariant` and `categories?: Category[]`.
   - Implement 4 clean, mobile-responsive layout variants:
     - `boxed_slider`: Current full-width rounded container (`default`).
     - `bento_split`: Desktop `lg:grid-cols-12` — 8-col main slider + 4-col stacked 2 promo/featured highlight cards (using `promoBanners` or fallback store highlights, safe links/images, high contrast).
     - `sidebar_mega_hero`: Desktop left 3-col quick Category vertical menu (`categories.slice(0, 8)` with link & child indicator) + right 9-col slider; gracefully collapses on mobile.
     - `compact_flash_hero`: Shorter streamlined hero (`min-h-[220px] sm:min-h-[260px]`) paired with an inline CTA/deal strip—great for high-conversion COD stores.
2. `resources/js/Pages/Storefront/Home.tsx`
   - **Category strip (`category_layout`):**
     - `grid_cards`: Current 10-col compact tile grid (`default`).
     - `circle_story`: Clean circular avatar thumbnails + centered labels (editorial fashion/beauty look).
     - `icon_pills`: Horizontal scrollable rounded pill strip with small thumbnail + category name (ideal for gadgets & fast browsing).
     - `tall_lookbook`: 3:4 portrait image overlay cards (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-6`) with category name bottom gradient.
   - **Promo banners (`promo_layout`):**
     - `dual_split`: Current 50/50 split (`default`).
     - `full_strip`: Full-width horizontal highlight strip on `bg-brand text-brand-text` + compact secondary pill banner underneath.
     - `three_column_mini`: 3 compact promotional highlight cards (Seasonal Sale + Combo Deals + Fast COD / Trust spotlight).
     - `asymmetric_showcase`: Desktop `lg:grid-cols-12` (7-col feature promo + 5-col combo offer card).
   - **Section headings (`section_heading_style`):**
     - `classic` (`default`), `centered` (centered serif heading + subtitle above divider), `accent_bar` (left vertical `bg-highlight` indicator bar + bold heading).
3. `resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls.tsx` & `StorefrontCustomizerPreview.tsx`
   - Add bilingual selectors (`Hero Layout`, `Category Strip Style`, `Promo Banner Layout`, `Section Heading Style`) in `HomepageControls` + update `HomepagePreview` schematic preview.

### Phase 2 Gate & Verification
- Update/add JS tests in `tests/js/` verifying `Home.tsx` renders each layout variant cleanly, preserves lazy category IntersectionObserver, handles empty sliders/categories safely, and honors contrast tokens (`text-brand-text`, `bg-brand`, `bg-surface`).
- Run:
  - `npm run type-check`
  - `node --test tests/js/*.test.mjs`
  - `npm run build`
- **STOP after Phase 2 verification passes before starting Phase 3.**

**Phase 2 status:** With user approval to defer unavailable Phase 1 PHP verification, implemented homepage hero, category, promo and heading variants, bilingual controls and schematic preview while retaining the default structure. New JS tests cover the layout families, fallback/empty data, carousel navigation, safe new-layout links, colors, language control and lazy category observer. TypeScript, production build, targeted lint and 176/176 full bounded JS tests passed (the targeted test was rerun after the final carousel assertion); full ESLint has 0 errors and 5 existing warnings. Real mobile/browser and screen-reader checks are not yet performed. Phase 1 Laravel/Pest verification remains outstanding because native PHP/vendor are absent. Continue only after user approval.

---

## Phase 3: Rich Product Card Variants (`ProductCard.tsx`)

### Scope
Upgrade `ProductCard.tsx` from a single card structure into 5 distinct card architectures (`card_variant`) while keeping all cart/wishlist/variant/combo modal logic shared in one hook/component.

### Files to Modify
1. `resources/js/Shared/ProductCard.tsx`
   - Extract shared pricing, stock, wishlist, quick-add, and combo/variant modal state cleanly so **no business logic is duplicated** across variants.
   - Implement `card_variant`:
     - `classic`: Current design (`default`).
     - `editorial_minimal`: Clean frameless image, subtle bottom/hover quick-action pills on desktop (accessible visible button on mobile), refined serif/minimal title & price alignment, secondary image swap on hover when available.
     - `tech_spec`: Structured badge header (stock pill + discount percentage), crisp specs/category eyebrow, clear variant indicator chip, structured footer divider with button(s).
     - `grocery_quick_qty`: Compact card with inline `- [qty] +` stepper alongside one-click `+ Add` (respects `requiresSelection` by opening `ProductQuickSelectModal` when needed).
     - `bazaar_express`: High-contrast discount badge (`Save ৳X`), prominent bold price (`text-price`), full-width primary `"অর্ডার করুন / Order Now"` CTA with `bg-cta`/`bg-brand` tokens and optional secondary add-to-cart icon.
2. `resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls.tsx` & `StorefrontCustomizerPreview.tsx`
   - Add `Card Design Variant` (`card_variant`) selector in `ProductCardControls` with bilingual labels (`ক্লাসিক`, `এডিটোরিয়াল মিনিমাল`, `টেক ও স্পেক`, `গ্রোসারি কুইক-অ্যাড`, `এক্সপ্রেস সিওডি`) and update `CardPreview`.

### Phase 3 Gate & Verification
- Add JS tests in `tests/js/` verifying all 5 `card_variant` modes:
  - Render prices, discount badges, and out-of-stock states accurately.
  - Trigger `/cart/add` for simple products and open `ProductQuickSelectModal` for multi-variant/combo products.
  - Direct order navigates properly to `/checkout/{slug}`.
- Run:
  - `npm run type-check`
  - `node --test tests/js/*.test.mjs`
  - `npm run build`
- **STOP after Phase 3 verification passes before starting Phase 4.**

**Phase 3 status:** Added editorial, tech, grocery quantity and express-COD card designs while preserving the classic card and shared cart/checkout/selection logic. Grocery quantities carry into the real variant/combo selector, and selected-variant stock is checked before submission; server-side validation remains authoritative. Admin offers bilingual selection and illustrative previews. Tests exercise five variants, stock, discount, zero-price, real variant/combo cart selection and checkout navigation; this repository uses the existing `/cart/items` endpoint rather than the plan's `/cart/add`. TypeScript, build and 178/178 bounded JS tests passed; targeted interaction tests, lint and final build passed after a final style change. Full ESLint had 0 errors and 5 existing warnings. Browser/mobile/screen-reader checks and Phase 1 Laravel/Pest verification remain outstanding. Continue after user approval.

---

## Phase 4: Shop Catalog Multi-Layout System (`Shop.tsx`)

### Scope
Give the Shop & Category pages 3 distinct browsing architectures and 3 header banner styles so Fashion, Tech, and Express COD stores feel completely different while using the exact same backend pagination & filtering.

### Files to Modify
1. `resources/js/Pages/Storefront/Shop.tsx`
   - Read `storefrontProductCheckout?.shop` (`shop_layout`, `shop_hero_style`, `default_view`) safely with defaults matching current behavior.
   - **Hero Header (`shop_hero_style`):**
     - `brand_banner`: Current `bg-brand text-brand-text` split hero (`default`).
     - `clean_minimal_header`: Light `bg-surface` / `bg-page` border-bottom editorial page header with breadcrumb + centered or left-aligned title.
     - `compact_breadcrumb`: Ultra-compact 1-row breadcrumb + title strip (`py-3`) that puts products immediately above the fold.
   - **Catalog Layout (`shop_layout`):**
     - `left_sidebar`: Current 2-column desktop layout (260px sticky filter sidebar + product grid) (`default`).
     - `top_filter_bar`: Full-width product grid (`col-span-full`) with a horizontal filter bar above the grid (Category pill bar / dropdown, Price popover or inline inputs, In-Stock toggle chip, Sort dropdown, Active filter reset chips).
     - `compact_catalog`: Quick horizontal category tabs at top + compact left mini-filter + dense SKU grid + initialized `viewMode` (`default_view`: `grid` or `list`), with specs/category/stock clearly visible in list view.
2. `resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls.tsx` & `StorefrontCustomizerPreview.tsx`
   - Add **Shop Page Layout** section inside `ProductCheckoutControls` (bilingual controls for `Shop Layout`, `Shop Header Style`, `Default View Mode`) + live schematic preview in `ProductCheckoutPreview`.

### Phase 4 Gate & Verification
- Add/update JS tests in `tests/js/` covering `left_sidebar`, `top_filter_bar`, and `compact_catalog` + `clean_minimal_header` / `compact_breadcrumb`:
  - Category, price range, in-stock, and sort filters emit valid router/query params identically across all layouts.
  - Empty product states and pagination continue working across all layouts.
- Run:
  - `npm run type-check`
  - `node --test tests/js/*.test.mjs`
  - `npm run build`
- **STOP after Phase 4 verification passes before starting Phase 5.**

**Phase 4 status:** Implemented left-sidebar, top-filter and compact-catalog Shop layouts, three header treatments, default grid/list mode for compact catalog and a bilingual admin schematic preview. Category links now retain applied search, sort, stock and price filters; the top bar uses the same backend query parameters, and mobile filter dialog supports Escape/focus restoration. JS tests cover all layouts, header variants, filtering, empty states, pagination, compact SKU/stock details, defaults, controls and dialog Escape. TypeScript, production build and 180/180 bounded JS tests passed; targeted JS/lint/build passed after final accessibility attributes. Full ESLint reported 0 errors and 5 existing warnings. Real mobile/browser and screen-reader verification and Phase 1 Laravel/Pest remain outstanding. Continue after user approval.

---

## Phase 5: Product Detail & Checkout Multi-Layout System (`ProductDetail.tsx` & `Checkout/Show.tsx`)

### Scope
Provide distinct, tailored Product Detail and Checkout page layouts so Luxury Boutique, Tech/Hardware, and Express COD stores each offer the optimal buying flow.

### Files to Modify
1. `resources/js/Pages/Storefront/ProductDetail.tsx`
   - Read `detail_layout` and `tabs_style` safely (defaulting to `'split_gallery'` and `'accordion'`).
   - **Product Detail Layouts (`detail_layout`):**
     - `split_gallery`: Current 12-col split (6-col main image + thumbnails + 6-col details) (`default`).
     - `editorial_stacked`: Desktop left 7-col displays a **2-column stacked lookbook grid** of product images (clickable for lightbox), paired with a right 5-col `lg:sticky lg:top-24` purchase card (ideal for apparel/fashion/cosmetics).
     - `spec_first_wide`: Gallery + right compact summary card featuring a highlighted **"Quick Specs / Highlights"** grid (warranty/authentic/delivery/free-shipping callouts) above variant selector & dual large CTA buttons.
   - **Information Tabs (`tabs_style`):**
     - `accordion` (current collapsible card), `tabs` (horizontal tab switcher: Description / Specs / Delivery & Return), `stacked_cards` (separate clean section cards).
   - Ensure combo slot selector, variant matrix, wishlist (`/customer/wishlist`), WhatsApp button, and mobile sticky CTA remain 100% shared across all layouts.
2. `resources/js/Pages/Checkout/Show.tsx`
   - Read `checkout_layout` safely (defaulting to `'two_column_classic'`).
   - **Checkout Layouts (`checkout_layout`):**
     - `two_column_classic`: Current 8-col form + 4-col sticky order summary (`default`).
     - `express_single_column`: Distraction-free centered single-column (`max-w-2xl mx-auto`) card with compact collapsible item summary pill at top, billing fields, delivery/payment options, and high-visibility full-width COD submit button below.
     - `compact_boxed`: Dense 2-column split (`lg:grid-cols-12` 7/5) with compact 2-column billing fields and tight summary spacing.
   - Verify all form names, keyboard `role="radio"` navigation, free-shipping override, TrxID handling, custom checkout fields, `idempotency_key`, and `/checkout/incomplete` auto-capture stay completely identical across all 3 checkout layouts.
3. `resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls.tsx` & `StorefrontCustomizerPreview.tsx`
   - Add bilingual selectors for `Product Detail Layout`, `Product Info Display`, and `Checkout Page Layout`.

### Phase 5 Gate & Verification
- Add JS regression tests in `tests/js/` confirming `ProductDetail` renders `split_gallery`, `editorial_stacked`, `spec_first_wide` and `Checkout/Show` submits complete orders & captures incomplete leads across all 3 `checkout_layout` values.
- Run:
  - `npm run type-check`
  - `node --test tests/js/*.test.mjs`
  - `npm run build`
- **STOP after Phase 5 verification passes before starting Phase 6.**

**Phase 5 status:** Implemented three detail layouts and information presentations, three checkout layouts and bilingual admin controls with schematic preview. Product purchase controls and checkout submission/capture remain shared; unconfigured product pages retain their original tabs. Product description HTML is sanitized with DOMPurify and an explicit allowlist. Tests exercise each product layout and checkout layout, including lead capture, retry idempotency, successful submit, TrxID and custom fields. Type-check, build, full bounded JS suite (182/182) and ESLint passed (5 pre-existing warnings); targeted tests and build passed after final compatibility adjustment. Laravel/Pest/Pint, real browser/mobile and screen-reader verification remain outstanding. Continue only after user approval.

---

## Phase 6: Preset Integration, Enhanced Visual Previews & Full Regression Verification

### Scope
Connect each of the 6 Industry Theme Presets (`IndustryThemePresets.php`) to its signature layout system, enhance the live miniature preview in `Presets.tsx`, verify 1-click Undo restores both colors and layouts, and run full end-to-end verification.

### Files to Modify
1. `app/Modules/Settings/Support/IndustryThemePresets.php`
   - Add explicit layout keys to each preset (`homepage`, `product_card.card_variant`, `product_checkout.shop`, `product_checkout.product_detail`, `product_checkout.checkout`) matching the Target Architecture matrix above.
   - Ensure `clean_single_row`, `centered_logo`, and `classic_two_row` header presets are thoughtfully distributed across presets.
2. `app/Modules/Settings/Actions/ApplyIndustryThemePresetAction.php` & `UndoIndustryThemePresetAction.php`
   - Merge new `homepage` layout keys (`hero_layout`, `category_layout`, `promo_layout`, `section_heading_style`), `product_card.card_variant`, and `product_checkout.shop` / `detail_layout` / `checkout_layout` cleanly while **preserving** merchant-authored titles, subtitles, `view_all_label`, trust badge texts, button labels, menus, and logos.
   - Verify Undo Snapshot (`SNAPSHOT_KEYS` already snapshots `storefront.homepage_config`, `storefront.product_card_config`, `storefront.product_checkout_config`, `storefront.header_config`, `storefront.footer_config`, `storefront.colors`, `theme.*`) restores all layout variants back cleanly on Undo.
3. `resources/js/Pages/Admin/Appearance/Presets.tsx`
   - Upgrade `StorefrontPreview` miniature mockup so it visually depicts each preset's actual hero architecture (`bento_split` mini boxes, `sidebar_mega_hero` left category rail, `compact_flash_hero` short strip, `editorial_minimal` vs `bazaar_express` cards) instead of showing an identical diagram for all 6 presets!
   - Update `Layout details` dialog to list Hero Layout, Card Variant, Shop Layout, Product Layout, and Checkout Layout in bilingual English + বাংলা.

### Phase 6 Gate & Full Verification
- Update `tests/Feature/IndustryThemePresetActionsTest.php` and `tests/Feature/IndustryThemePresetControllerTest.php` to verify:
  - Applying each of the 6 presets writes its distinct layout variants alongside colors.
  - Merchant custom texts (homepage titles, checkout labels, menus, trust badges) are NOT overwritten.
  - Undoing restores previous layout variants cleanly.
- Run ALL checks after final edit:
  - `npm run type-check`
  - `node --test tests/js/*.test.mjs`
  - `npm run build`
  - `php artisan test`
  - `php artisan optimize:clear`
- **Delete `MULTI_LAYOUT_SYSTEM_PLAN.md` only after all 6 phases are verified and approved by the user.**

**Phase 6 status:** Implemented the six target layout identities, presentation-only merges and layout-aware preset illustrations/details. Existing snapshot-based undo includes all modified settings; additional Laravel feature tests cover each preset, preserved text and restoration, but could not be executed here. Type-check, bounded JS suite (182/182), production build and ESLint (0 errors, 5 existing warnings) passed. PHP-WASM syntax checks, 66 enum checks and standalone sanitizer checks for all six layouts passed; these do not replace Laravel/Pest, database-backed apply/undo, or Pint. `php artisan test` and `php artisan optimize:clear` could not start because native PHP and vendor dependencies are absent. Real browser/mobile/screen-reader checks are also outstanding. Do not delete this plan until all gates are actually verified and the user approves.
