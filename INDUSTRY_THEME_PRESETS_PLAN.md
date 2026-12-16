# Working Procedure: 1-Click Industry Theme Presets System

> **Progress (Phase 1):** The six preset registry and transactional apply/one-level undo actions are implemented, including raw-row snapshots with presence/metadata, safe merges, legacy campaign fallback protection and tests. Phase 2 provides the admin routes and Phase 3 adds the visual gallery. The proposed white text on orange CTAs did not meet 4.5:1; Fashion and Bazaar use dark CTA text, Bazaar announcement uses dark text, and Bazaar CTA hover is lighter so the pair remains accessible. The other documented colors remain unchanged. PHP-WASM syntax, standalone registry/sanitizer/contrast checks and an in-memory action simulation passed; Laravel/Pest, Pint and real browser verification remain unrun because native PHP, Composer and vendor are unavailable. Frontend type-check, build and full bounded JS suite (168/168) passed. Existing npm audit reports 12 vulnerabilities. Phase 4 implementation and available checks are complete; external verification remains outstanding.

> **Handoff Guide for AI Coding Agents**
> Read `AGENTS.md` and `PROJECT_STATUS.md` first, then follow this document step-by-step. Execute one phase at a time, run automated verification at every phase, and never invent test results.

---

## 1. Objective & UI/UX Vision

Build a **1-Click Industry Theme Presets** system (`/admin/appearance/presets`, also accessible as a prominent section/shortcut from `/admin/appearance/theme`) that turns this single-tenant e-commerce starter kit into a **multi-industry storefront engine** with **zero runtime performance bloat** (pure JSON design-token presets applied to the existing dynamic customizers).

When a merchant or agency sets up a store for Fashion, Electronics/Gadgets, Computer/PC Hardware, Grocery/Organic, Cosmetics/Beauty, or General BD COD Shopping, they can preview all **6 designer-crafted industry themes** visually and apply any preset in **1 click**—instantly harmonizing:
1. Brand & Storefront Color Tokens (`STOREFRONT_COLOR_DEFAULTS` + `theme.*`)
2. Typography (`theme.font_family`)
3. Header & Footer Visual Style (`layout_preset`, colors, key elements — without erasing merchant logo/menu/social links!)
4. Product Card & Grid Anatomy (`card_style`, `image_aspect`, `border_radius`, `text_align`, `desktop_columns`, `mobile_columns`, `button_mode`, `button_style`, card/price/badge/button colors)
5. Homepage Section Flow (`sections` order tailored to how customers shop in that industry)
6. Product Detail & Checkout Button Palette (`product_checkout_config` colors)

### Hard Safety & Data Preservation Rules (Critical!)
1. **Zero Data Destruction:** Applying a theme preset must **NEVER** delete or overwrite:
   - Store name, logo URL, favicon URL, support phone, WhatsApp number
   - Custom header `menu_items`, announcement text/URL
   - Footer `columns` content, `social_links`, `bottom_bar.copyright_text`
   - Products, categories, sliders, policy pages, landing pages, orders, or custom checkout fields
   - Merchant-authored button labels / section titles (only update visual/layout/color settings by default!)
2. **1-Click Undo Safety Net:** Before applying a preset, automatically snapshot the merchant's current theme/header/footer/customizer visual settings into `storefront.previous_theme_snapshot` (single level) so the admin UI shows an **"Undo Last Preset (আগের থিমে ফিরে যান)"** button immediately after applying.
3. **Zero Bloat & Full Customization:** All presets are server-side PHP definitions (`IndustryThemePresets.php`) applied through the **existing** `HeaderFooterConfig` and `StorefrontCustomizerConfig` sanitizers. After applying any preset, merchants can still freely tweak any color, header, footer, or product card setting in the existing customizers.
4. **WCAG AA Contrast & Mobile-First Polish:** Every preset palette below is engineered for high readability (dark ink on light surfaces, crisp white/light text on dark surfaces, accessible CTA contrast >= 4.5:1).
5. **Campaign Landing Page Isolation:** Public campaign landing pages (`/p/{slug}`) remain untouched (note: `SettingsService::resolveBuilderPrimaryColor()` naturally picks up the new `theme.primary_color` for *new* builder blocks without altering existing published pages).
6. **Bilingual Admin UI (English / বাংলা) & RBAC:**
   - Authorized strictly via `Gate::authorize('manage-appearance')` (`super_admin`, `store_manager` allowed; `fulfillment_agent`, `customer` forbidden 403).
   - Full English / বাংলা UI (`useAdminLanguage()`) and localized server flash/validation (`AdminValidationLanguage`).
7. **Zero `any` TypeScript Policy, Strict PHP Types (`declare(strict_types=1);`), Windows-Safe JS Tests (`fileURLToPath`).**

---

## 2. The 6 Designer-Crafted Industry Theme Presets (Complete Design System)

Define these 6 presets in `app/Modules/Settings/Support/IndustryThemePresets.php`. Each preset has an `id`, bilingual `name` (`en`, `bn`), bilingual `tagline` (`en`, `bn`), bilingual `best_for` (`en`, `bn`), `swatch_colors` (4 hex colors for preview), and exact configuration maps matching `SettingsService::STOREFRONT_COLOR_DEFAULTS`, `HeaderFooterConfig`, and `StorefrontCustomizerConfig`.

### Preset 1: `velure_fashion` — **Velure Fashion & Apparel** (`ভেলুর ফ্যাশন ও পোশাক`)
- **Best For:** Clothing, Panjabi, Saree, Footwear, Bags, Lifestyle
- **Design Direction:** Editorial luxury warmth—warm ivory canvas, deep forest emerald brand, crisp orange conversion CTA, tall `4:5` fashion portrait cards, centered/clean single-row header.
- **Typography:** `'Hind Siliguri', 'Inter', sans-serif`
- **Core Theme:** `primary_color: #0b3b2e`, `secondary_color: #14532d`, `accent_color: #f96d16`, `background_color: #faf7f2`, `text_color: #1c1917`
- **Storefront Colors:** `page: #faf7f2`, `surface: #ffffff`, `soft: #f3ede4`, `line: #e7e5e4`, `brand: #0b3b2e`, `brand-hover: #082b21`, `heading: #0b3b2e`, `ink: #1c1917`, `body: #57534e`, `muted: #78716c`, `cta: #f96d16`, `cta-hover: #ea580c`, `cta-text: #ffffff`, `highlight: #f96d16`, `price: #ea580c`, `sale: #f96d16`, `header: #ffffff`, `footer: #0b3b2e`, `footer-text: #d1fae5`
- **Header Visuals:** `layout_preset: 'centered_logo'`, `sticky_enabled: true`, `announcement: { bg_color: '#0b3b2e', text_color: '#ffffff' }`, `colors: { bg_color: '#ffffff', text_color: '#1c1917', nav_bg_color: '#ffffff', nav_text_color: '#1c1917', border_color: '#e7e5e4' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#0b3b2e', heading_color: '#ecfdf5', text_color: '#d1fae5', link_hover_color: '#ffffff', border_color: '#2b594b' }`
- **Product Card:** `card_style: 'minimal'`, `image_aspect: '4/5'`, `hover_zoom: true`, `border_radius: 'xl'`, `text_align: 'left'`, `desktop_columns: 4`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: true`, `show_category: false`, `show_wishlist: true`, `button_mode: 'icon_cart'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → categories → new_arrivals → promo_banners → category_sections → other_products → trust_badges`

### Preset 2: `techpulse_gadgets` — **TechPulse Electronics & Gadgets** (`টেকপালস ইলেকট্রনিকস ও গ্যাজেট`)
- **Best For:** Smartwatches, Earbuds, Mobile Accessories, Home Appliances, Water Filters
- **Design Direction:** Clean modern tech—cool slate canvas, electric royal blue primary, vibrant amber/orange Order CTA, crisp `1:1` bordered cards, `classic_two_row` header with prominent search + categories dropdown, dual `both` (`Add to Cart` + `Order Now`) buttons.
- **Typography:** `'Inter', 'Hind Siliguri', sans-serif`
- **Core Theme:** `primary_color: #1d4ed8`, `secondary_color: #0f172a`, `accent_color: #f97316`, `background_color: #f8fafc`, `text_color: #0f172a`
- **Storefront Colors:** `page: #f8fafc`, `surface: #ffffff`, `soft: #f1f5f9`, `line: #e2e8f0`, `brand: #1d4ed8`, `brand-hover: #1e40af`, `heading: #0f172a`, `ink: #0f172a`, `body: #475569`, `muted: #64748b`, `cta: #1d4ed8`, `cta-hover: #1e40af`, `cta-text: #ffffff`, `highlight: #f97316`, `price: #dc2626`, `sale: #dc2626`, `header: #ffffff`, `footer: #0f172a`, `footer-text: #cbd5e1`
- **Header Visuals:** `layout_preset: 'classic_two_row'`, `sticky_enabled: true`, `announcement: { bg_color: '#0f172a', text_color: '#f8fafc' }`, `colors: { bg_color: '#ffffff', text_color: '#0f172a', nav_bg_color: '#1d4ed8', nav_text_color: '#ffffff', border_color: '#e2e8f0' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#0f172a', heading_color: '#ffffff', text_color: '#cbd5e1', link_hover_color: '#38bdf8', border_color: '#1e293b' }`
- **Product Card:** `card_style: 'bordered'`, `image_aspect: '1/1'`, `hover_zoom: true`, `border_radius: 'md'`, `text_align: 'left'`, `desktop_columns: 4`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: true`, `show_category: true`, `show_wishlist: true`, `button_mode: 'both'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → trust_badges → categories → category_sections → new_arrivals → promo_banners → other_products`

### Preset 3: `silicon_pc` — **Silicon Computer & Hardware** (`সিলিকন কম্পিউটার ও হার্ডওয়্যার`)
- **Best For:** Laptops, PC Components, Monitors, Gaming Gear, Networking
- **Design Direction:** Pro hardware catalog (inspired by Star Tech / Ryans)—dark graphite header, crisp white catalog cards, high-density 5-column desktop grid, `1:1` images, sharp `md` radius, clear stock & category badges, bold red/indigo accents.
- **Typography:** `'Inter', 'Hind Siliguri', sans-serif`
- **Core Theme:** `primary_color: #4f46e5`, `secondary_color: #111827`, `accent_color: #ef4444`, `background_color: #f3f4f6`, `text_color: #111827`
- **Storefront Colors:** `page: #f3f4f6`, `surface: #ffffff`, `soft: #e5e7eb`, `line: #d1d5db`, `brand: #111827`, `brand-hover: #030712`, `heading: #111827`, `ink: #111827`, `body: #374151`, `muted: #6b7280`, `cta: #4f46e5`, `cta-hover: #4338ca`, `cta-text: #ffffff`, `highlight: #ef4444`, `price: #dc2626`, `sale: #ef4444`, `header: #111827`, `footer: #030712`, `footer-text: #d1d5db`
- **Header Visuals:** `layout_preset: 'classic_two_row'`, `sticky_enabled: true`, `announcement: { bg_color: '#4f46e5', text_color: '#ffffff' }`, `colors: { bg_color: '#111827', text_color: '#f9fafb', nav_bg_color: '#1f2937', nav_text_color: '#f9fafb', border_color: '#374151' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#030712', heading_color: '#ffffff', text_color: '#9ca3af', link_hover_color: '#ffffff', border_color: '#1f2937' }`
- **Product Card:** `card_style: 'bordered'`, `image_aspect: '1/1'`, `hover_zoom: false`, `border_radius: 'md'`, `text_align: 'left'`, `desktop_columns: 5`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: true`, `show_category: true`, `show_wishlist: false`, `button_mode: 'add_to_cart'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → categories → category_sections → new_arrivals → trust_badges → promo_banners → other_products`

### Preset 4: `freshmart_grocery` — **FreshMart Grocery & Organic** (`ফ্রেশমার্ট গ্রোসারি ও অর্গানিক`)
- **Best For:** Organic Food, Honey, Spices, Grocery, Tea, Dates, Health Products
- **Design Direction:** Fresh, trustworthy, fast-basket shopping—clean white/mint surface, rich emerald green brand, warm amber highlights, `1:1` rounded cards with instant `add_to_cart` buttons, categories & trust badges right at the top.
- **Typography:** `'Hind Siliguri', 'Inter', sans-serif`
- **Core Theme:** `primary_color: #15803d`, `secondary_color: #166534`, `accent_color: #d97706`, `background_color: #f7faf7`, `text_color: #14532d`
- **Storefront Colors:** `page: #f7faf7`, `surface: #ffffff`, `soft: #ecfdf5`, `line: #d1fae5`, `brand: #15803d`, `brand-hover: #166534`, `heading: #14532d`, `ink: #1e293b`, `body: #475569`, `muted: #64748b`, `cta: #15803d`, `cta-hover: #166534`, `cta-text: #ffffff`, `highlight: #d97706`, `price: #15803d`, `sale: #dc2626`, `header: #ffffff`, `footer: #14532d`, `footer-text: #dcfce7`
- **Header Visuals:** `layout_preset: 'classic_two_row'`, `sticky_enabled: true`, `announcement: { bg_color: '#15803d', text_color: '#ffffff' }`, `colors: { bg_color: '#ffffff', text_color: '#14532d', nav_bg_color: '#ecfdf5', nav_text_color: '#14532d', border_color: '#d1fae5' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#14532d', heading_color: '#ffffff', text_color: '#bbf7d0', link_hover_color: '#ffffff', border_color: '#166534' }`
- **Product Card:** `card_style: 'bordered'`, `image_aspect: '1/1'`, `hover_zoom: true`, `border_radius: 'xl'`, `text_align: 'center'`, `desktop_columns: 4`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: true`, `show_category: false`, `show_wishlist: false`, `button_mode: 'add_to_cart'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → categories → trust_badges → new_arrivals → category_sections → promo_banners → other_products`

### Preset 5: `bloom_cosmetics` — **Bloom Cosmetics & Beauty** (`ব্লুম কসমেটিকস ও বিউটি`)
- **Best For:** Skincare, Makeup, Perfume, Personal Care, Jewelry
- **Design Direction:** Soft editorial elegance—blush-tinted porcelain canvas, deep rosewood/plum primary, soft shadow `4:5` cards with `2xl` rounded corners, centered typography, clean single-row header.
- **Typography:** `'Hind Siliguri', 'Inter', sans-serif`
- **Core Theme:** `primary_color: #be185d`, `secondary_color: #831843`, `accent_color: #db2777`, `background_color: #fffbfc`, `text_color: #1f2937`
- **Storefront Colors:** `page: #fffbfc`, `surface: #ffffff`, `soft: #fdf2f8`, `line: #fce7f3`, `brand: #be185d`, `brand-hover: #9d174d`, `heading: #4c0519`, `ink: #1f2937`, `body: #4b5563`, `muted: #6b7280`, `cta: #be185d`, `cta-hover: #9d174d`, `cta-text: #ffffff`, `highlight: #db2777`, `price: #be185d`, `sale: #e11d48`, `header: #ffffff`, `footer: #4c0519`, `footer-text: #fce7f3`
- **Header Visuals:** `layout_preset: 'centered_logo'`, `sticky_enabled: true`, `announcement: { bg_color: '#831843', text_color: '#fdf2f8' }`, `colors: { bg_color: '#ffffff', text_color: '#4c0519', nav_bg_color: '#ffffff', nav_text_color: '#4c0519', border_color: '#fce7f3' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#4c0519', heading_color: '#ffffff', text_color: '#fbcfe8', link_hover_color: '#ffffff', border_color: '#831843' }`
- **Product Card:** `card_style: 'shadow'`, `image_aspect: '4/5'`, `hover_zoom: true`, `border_radius: '2xl'`, `text_align: 'center'`, `desktop_columns: 4`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: false`, `show_category: false`, `show_wishlist: true`, `button_mode: 'order_now'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → categories → new_arrivals → promo_banners → category_sections → trust_badges → other_products`

### Preset 6: `bazaar_cod` — **BazaarPro High-Conversion COD** (`বাজারপ্রো হাই-কনভার্সন শপ`)
- **Best For:** General Multi-Product E-Commerce, Viral BD COD Products, Home & Kitchen, Kids & Toys
- **Design Direction:** Maximum conversion clarity—crisp white cards on light neutral background, energetic coral-orange primary CTA, deep charcoal contrast, `1:1` cards with full-width `order_now` buttons, high-visibility discount badges.
- **Typography:** `'Hind Siliguri', 'Inter', sans-serif`
- **Core Theme:** `primary_color: #ea580c`, `secondary_color: #18181b`, `accent_color: #16a34a`, `background_color: #fafafa`, `text_color: #18181b`
- **Storefront Colors:** `page: #fafafa`, `surface: #ffffff`, `soft: #fff7ed`, `line: #e4e4e7`, `brand: #ea580c`, `brand-hover: #c2410c`, `heading: #18181b`, `ink: #18181b`, `body: #52525b`, `muted: #71717a`, `cta: #ea580c`, `cta-hover: #c2410c`, `cta-text: #ffffff`, `highlight: #16a34a`, `price: #ea580c`, `sale: #dc2626`, `header: #ffffff`, `footer: #18181b`, `footer-text: #e4e4e7`
- **Header Visuals:** `layout_preset: 'classic_two_row'`, `sticky_enabled: true`, `announcement: { bg_color: '#ea580c', text_color: '#ffffff' }`, `colors: { bg_color: '#ffffff', text_color: '#18181b', nav_bg_color: '#18181b', nav_text_color: '#ffffff', border_color: '#e4e4e7' }`
- **Footer Visuals:** `columns_count: 4`, `colors: { bg_color: '#18181b', heading_color: '#ffffff', text_color: '#d4d4d8', link_hover_color: '#fb923c', border_color: '#27272a' }`
- **Product Card:** `card_style: 'shadow'`, `image_aspect: '1/1'`, `hover_zoom: true`, `border_radius: 'xl'`, `text_align: 'left'`, `desktop_columns: 4`, `mobile_columns: 2`, `show_discount_badge: true`, `show_stock_badge: true`, `show_category: false`, `show_wishlist: false`, `button_mode: 'order_now'`, `button_style: 'solid'`
- **Homepage Order:** `hero_slider → trust_badges → new_arrivals → categories → category_sections → promo_banners → other_products`

---

## 3. Existing Files to Inspect First (Minimal Context)
- `app/Modules/Settings/Services/SettingsService.php` (`STOREFRONT_COLOR_DEFAULTS`, `getStorefrontColors()`, `getHeaderConfig()`, `getFooterConfig()`, `getProductCardConfig()`, `getHomepageConfig()`, `getProductCheckoutConfig()`)
- `app/Modules/Settings/Support/HeaderFooterConfig.php`
- `app/Modules/Settings/Support/StorefrontCustomizerConfig.php`
- `app/Modules/Settings/Controllers/AppearanceController.php` & `StorefrontCustomizerController.php`
- `routes/admin.php` & `resources/js/Layouts/AdminLayout.tsx`
- `resources/js/Pages/Admin/Appearance/Theme.tsx`

---

## 4. Step-by-Step Implementation Phases

### Phase 1: Preset Registry & Non-Destructive Apply/Undo Action
1. Create `app/Modules/Settings/Support/IndustryThemePresets.php` (`declare(strict_types=1);`):
   - `all(): array` — returns all 6 presets (`velure_fashion`, `techpulse_gadgets`, `silicon_pc`, `freshmart_grocery`, `bloom_cosmetics`, `bazaar_cod`) with bilingual metadata, swatch colors, and visual/layout payloads.
   - `find(string $id): ?array`
   - `ids(): list<string>`
2. Create `app/Modules/Settings/Actions/ApplyIndustryThemePresetAction.php` (`declare(strict_types=1);`):
   - Runs inside `DB::transaction(...)`.
   - **Step A (Undo Snapshot):** Captures current raw values (and presence flags) of `theme.*`, `storefront.colors`, `storefront.header_config`, `storefront.footer_config`, `storefront.product_card_config`, `storefront.homepage_config`, `storefront.product_checkout_config`, and `storefront.active_theme_preset` into `storefront.previous_theme_snapshot`.
   - **Step B (Non-Destructive Merge):**
     - Updates `theme.primary_color`, `theme.secondary_color`, `theme.accent_color`, `theme.background_color`, `theme.text_color`, `theme.font_family`, and `storefront.colors` (all 19 tokens).
     - Merges header visual fields (`layout_preset`, `sticky_enabled`, `announcement.bg_color`, `announcement.text_color`, `colors`) onto the **existing** header config so `branding.logo_url`, `announcement.text`, `announcement.link_url`, `elements`, and `menu_items` stay intact! Sanitize via `HeaderFooterConfig::sanitizeHeaderConfig()`.
     - Merges footer visual fields (`columns_count`, `colors`) onto the **existing** footer config so `columns`, `social_links`, and `bottom_bar` stay intact! Sanitize via `HeaderFooterConfig::sanitizeFooterConfig()`.
     - Merges product card layout & color fields onto the **existing** product card config so custom merchant labels (`add_to_cart_label`, `order_now_label`, `out_of_stock_label`) stay intact! Sanitize via `StorefrontCustomizerConfig::sanitizeProductCardConfig()`.
     - Reorders `homepage_config.sections` to match the preset's recommended industry order while preserving every section's existing `enabled`, `title`, `subtitle`, `view_all_label`, and `trust_badges`! Sanitize via `StorefrontCustomizerConfig::sanitizeHomepageConfig()`.
     - Merges `product_checkout_config` color fields while preserving merchant labels and toggles! Sanitize via `StorefrontCustomizerConfig::sanitizeProductCheckoutConfig()`.
     - Saves `storefront.active_theme_preset = $presetId`.
3. Create `app/Modules/Settings/Actions/UndoIndustryThemePresetAction.php` (`declare(strict_types=1);`):
   - Restores the exact snapshot from `storefront.previous_theme_snapshot` inside `DB::transaction(...)` (forgetting keys that did not exist before!) and clears `storefront.previous_theme_snapshot`.

### Phase 2: Admin Controller, Routes & Sidebar Entry
1. Create `app/Modules/Settings/Controllers/ThemePresetController.php` (using `AdminValidationLanguage`):
   - `index(): Response` — authorizes `manage-appearance`, renders `Admin/Appearance/Presets` with `presets` (metadata + preview spec), `activePreset` (`string|null`), `canUndo` (`bool`), and `currentStoreName` / `currentLogoUrl` (for realistic mini-previews!).
   - `apply(Request $request, ApplyIndustryThemePresetAction $action): RedirectResponse` — authorizes `manage-appearance`, validates `preset_id` against `IndustryThemePresets::ids()` with bilingual error message, runs `$action->execute($presetId)`, and flashes localized success message.
   - `undo(Request $request, UndoIndustryThemePresetAction $action): RedirectResponse` — authorizes `manage-appearance`, restores previous snapshot, flashes localized success/info message.
2. Add routes in `routes/admin.php`:
   - `GET admin/appearance/presets` (`admin.appearance.presets.index`)
   - `POST admin/appearance/presets/apply` (`admin.appearance.presets.apply`)
   - `POST admin/appearance/presets/undo` (`admin.appearance.presets.undo`)
3. Add **Theme Presets / থিম প্রিসেট** link in `resources/js/Layouts/AdminLayout.tsx` right under **Appearance & Theme** (for `super_admin` and `store_manager`; hidden/403 for `fulfillment_agent`), and add a quick link card/button in `Admin/Appearance/Theme.tsx` pointing to `/admin/appearance/presets`.

**Phase 2 status:** Controller, validated apply/undo routes, authorization, localized feedback, role-restricted sidebar entry and Appearance quick link are implemented. A compact bilingual selector with confirmation and undo avoids a broken route until the full gallery is built in Phase 3; navigation from Appearance warns about unsaved edits. Feature tests for RBAC, validation and apply/undo were added but could not run without PHP/Composer/vendor. PHP-WASM syntax checks, TypeScript, targeted ESLint, frontend build, existing JS suite (168/168) and the new selector interaction test passed. Real Laravel integration and browser E2E remain unverified.

### Phase 3: Premium Visual Theme Presets Gallery UI (`/admin/appearance/presets`)
Build `resources/js/Pages/Admin/Appearance/Presets.tsx` (strict TypeScript, zero `any`, full English / বাংলা support via `useAdminLanguage()`):
1. **Top Header & Undo Banner:**
   - Clear bilingual explanation: *"1-click industry themes update your colors, header/footer style, product cards, and homepage flow—your products, logo, menus, and content stay 100% safe."*
   - When `canUndo` is `true`, show a clean banner with **"Undo Last Preset (আগের থিমে ফিরে যান)"** button.
2. **2-Column / 3-Column Visual Theme Gallery Cards (6 Industry Presets):**
   - Each card renders a **crisp, realistic mini storefront wireframe preview** using that preset's ACTUAL colors, header layout (`centered_logo` vs `classic_two_row` vs dark header), announcement strip, product card grid (`4:5` vs `1:1`, `4` vs `5` cols, bordered vs shadow vs minimal, button style), and footer strip!
   - Shows:
     - Active badge (`Active / সক্রিয়`) if currently applied
     - Preset title, tagline, and "Best for" industry pills (in English or বাংলা)
     - 4-dot color palette strip
     - Quick layout badges (e.g. `4:5 Portrait`, `4 Cols`, `Centered Header`)
     - **"Preview Details"** button (opens accessible modal showing full color palette, layout specs, and what stays untouched) + **"Apply Theme"** button (opens compact confirmation dialog before applying, with `Escape` close & accessible focus).

**Phase 3 status:** The bilingual responsive visual gallery now renders each preset’s actual palette, header, announcement, product-card layout and footer as an illustrative preview, with merchant store name/logo, active indicator, industry and layout badges, detailed palette/layout modal, accessible confirmation and one-level undo. Content and section visibility in the illustration are explicitly illustrative. Selector interaction tests cover all six cards, details, localization, focus, confirmation, errors and apply/undo requests; the targeted test, type-check, ESLint and build passed. The full JS suite passed 169/169 before the final error-placement and confirmation-language refinements; the targeted test was rerun afterward. Laravel/Pest, Pint and real browser/accessibility verification remain unrun in this environment.

### Phase 4: Automated Tests & Full Verification Gates
1. **Backend Pest Tests (`tests/Feature/IndustryThemePresetsTest.php`):**
   - RBAC: `super_admin` & `store_manager` allowed; `fulfillment_agent` & `customer` forbidden (403); guest redirected.
   - Invalid `preset_id` rejected with 422 (both English & বাংলা via `withCredentials()->withUnencryptedCookie('admin_language', 'bn')`).
   - Applying `silicon_pc` updates `theme.*`, `storefront.colors`, header/footer/card/homepage/checkout visual settings AND **strictly preserves** existing `store.name`, `store.logo_url`, custom header `menu_items`, custom footer `social_links` / `copyright_text`, custom product card button labels, and homepage section titles!
   - Undo (`POST /admin/appearance/presets/undo`) cleanly restores the exact pre-apply state (including forgetting keys that were previously unset) and sets `canUndo` back to `false`.
   - Public landing pages (`/p/{slug}`) remain unaffected.
2. **Frontend JS Test (`tests/js/industry-theme-presets.test.mjs`):**
   - Use `fileURLToPath(new URL(..., import.meta.url))` (Windows-safe!).
   - Verify all 6 presets render with swatches & active badge, language switch English ↔ বাংলা updates labels without closing open confirmation modal, `Escape` closes modal, and Apply/Undo invoke the expected routes.
3. **Run Full Verification Gates:**
   - `npm run type-check` (0 errors)
   - `node --test tests/js/industry-theme-presets.test.mjs` (pass)
   - `npm run build` (pass)
   - `php artisan test tests/Feature/IndustryThemePresetsTest.php tests/Feature/StorefrontCustomizerTest.php tests/Feature/HeaderFooterCustomizerTest.php tests/Feature/StorefrontHomeSectionsTest.php`
   - `./vendor/bin/pint --test`
4. **Wrap-Up:** Update `PROJECT_SPEC.md` and `PROJECT_STATUS.md` accurately, and leave `INDUSTRY_THEME_PRESETS_PLAN.md` ready for deletion once the user approves.


**Phase 4 handoff:** Feature and gallery tests were extended, including endpoint preservation/undo and fallback protection for campaigns created between apply and undo. A separate bounded undo-range history protects those new revisions without altering the original setting snapshot. Final TypeScript, targeted ESLint, build and bounded JS suite (169/169) passed. PHP-WASM syntax checks and a mocked undo-range simulation passed, but they do not replace Laravel integration tests. `php artisan test ...` failed to start because `php` is unavailable; `./vendor/bin/pint --test` failed because `vendor/bin/pint` is unavailable. On an environment with PHP/Composer dependencies, run:

```sh
php artisan test tests/Feature/IndustryThemePresetControllerTest.php tests/Feature/IndustryThemePresetActionsTest.php tests/Feature/StorefrontCustomizerTest.php tests/Feature/HeaderFooterCustomizerTest.php tests/Feature/StorefrontHomeSectionsTest.php
./vendor/bin/pint --test
```

Also verify real-browser desktop/mobile, keyboard, screen-reader behavior, and concurrent campaign publication with preset apply/undo on MySQL. The implementation is not fully verified until those checks complete. Keep this plan until the user explicitly approves deletion.
