# Working Procedure: Storefront Header & Footer Customizer

> **Handoff Guide for AI Coding Agents**
> Read `AGENTS.md` and `PROJECT_STATUS.md` first, then follow this document step-by-step. Execute one phase at a time, run automated verification at every phase, and never invent test results.

---

## 1. Objective & Product Philosophy

Build a **WordPress/Shopify-style Structured Header & Footer Customizer** for the **main storefront** (`StorefrontLayout.tsx`) so non-technical Bangladeshi e-commerce merchants (and multi-client deployments of this single-tenant starter kit) can customize their store's Header and Footer in minutes—without writing code and without risking broken mobile layouts.

### Hard Constraints (Must Follow)
1. **Single-Tenant Integrity:** Store config in the existing `settings` table (JSON keys via `SettingsService`). No multi-tenant patterns.
2. **Security First (Zero XSS / Unsafe URLs / Raw HTML):**
   - Never allow arbitrary HTML, `<script>`, inline event handlers, `javascript:`, `data:`, or `vbscript:` URLs in menu items, announcement links, social links, or footer text.
   - Allow only safe URLs: internal paths (`/shop`, `/category/...`, `/p/...`, `/pages/...`, `#...`), `https://`, `http://`, `tel:`, `mailto:`.
   - Images (logo, payment/trust banner) must use the existing Media Library picker (`MediaPickerModal`) or verified raster paths (WebP/PNG/JPEG) rendered via `SafeImage`.
3. **Zero-Setup Backward Compatibility:** If no custom header/footer config is saved yet in `settings`, `StorefrontLayout.tsx` must fall back seamlessly to clean defaults matching the current storefront experience.
4. **Landing Page Conversion Isolation:** Public campaign landing pages (`/p/{slug}`) remain distraction-free by default and are NOT altered by this task.
5. **Bilingual Admin UI (English / বাংলা):** All Admin Customizer labels, tabs, buttons, hints, and server validation/flash messages must follow `useAdminLanguage()` / `AdminValidationLanguage`. Never auto-translate merchant-entered menu labels, store names, copyright text, or URLs. Keep familiar CSS/UI terms (`Width`, `Height`, `Sticky`, `URL`, `CSS`) clear and natural.
6. **Zero `any` TypeScript Policy & Strict PHP Types (`declare(strict_types=1);`).**
7. **Windows Verification Environment:**
   - Run `npm run type-check`, `node --test`, and `npm run build` in standard sandbox.
   - Run `php artisan test` and `./vendor/bin/pint --test` outside AppContainer sandbox on Windows.
   - Never run `migrate:fresh` or touch `.env` / production DB.

---

## 2. Target Architecture & Data Schema

Store two structured JSON settings in `settings` via `SettingsService`:
- `storefront.header_config` (group: `appearance`)
- `storefront.footer_config` (group: `appearance`)

### 2.1 `header_config` Schema (PHP + TypeScript)
```ts
export type HeaderLayoutPreset = 'classic_two_row' | 'clean_single_row' | 'centered_logo';
export type LogoSize = 'sm' | 'md' | 'lg';

export interface HeaderMenuItem {
    id: string;
    label: string;
    link_type: 'custom' | 'shop' | 'track_order' | 'category' | 'landing_page' | 'policy_page';
    url: string;           // sanitized final href
    ref_id?: number | null; // optional category/page ID for picker convenience
    open_in_new_tab: boolean;
    visible: boolean;
}

export interface StorefrontHeaderConfig {
    layout_preset: HeaderLayoutPreset;
    sticky_enabled: boolean;
    announcement: {
        enabled: boolean;
        text: string;
        link_url: string;
        bg_color: string;
        text_color: string;
    };
    branding: {
        logo_url: string;       // falls back to store.logo_url if empty
        logo_size: LogoSize;
        show_store_name: boolean;
    };
    elements: {
        show_categories_dropdown: boolean;
        show_search: boolean;
        show_hotline: boolean;
        show_wishlist: boolean;
        show_account: boolean;
        show_cart: boolean;
        show_mobile_bottom_bar: boolean;
    };
    colors: {
        bg_color: string;
        text_color: string;
        nav_bg_color: string;
        nav_text_color: string;
        border_color: string;
    };
    menu_items: HeaderMenuItem[]; // max 12 items
}
```

### 2.2 `footer_config` Schema (PHP + TypeScript)
```ts
export type FooterColumnType = 'about' | 'links' | 'contact' | 'image_banner';

export interface FooterLinkItem {
    id: string;
    label: string;
    url: string;
    open_in_new_tab: boolean;
}

export interface FooterColumn {
    id: string;
    type: FooterColumnType;
    title: string;
    visible: boolean;
    // For 'about'
    show_logo?: boolean;
    description?: string;
    show_social_links?: boolean;
    // For 'links'
    links?: FooterLinkItem[]; // max 10 per column
    // For 'contact'
    address?: string;
    phone?: string;
    email?: string;
    hours?: string;
    // For 'image_banner' (e.g., Payment / Trust / Courier badges)
    image_url?: string;
    image_alt?: string;
    image_link_url?: string;
    caption?: string;
}

export interface StorefrontFooterConfig {
    columns_count: 2 | 3 | 4;
    columns: FooterColumn[]; // 2 to 4 columns
    social_links: {
        facebook: string;
        instagram: string;
        youtube: string;
        tiktok: string;
        whatsapp: string;
    };
    bottom_bar: {
        copyright_text: string;
        show_policy_links: boolean;
    };
    colors: {
        bg_color: string;
        heading_color: string;
        text_color: string;
        link_hover_color: string;
        border_color: string;
    };
}
```

---

## 3. Existing Files to Inspect First (Minimal Context)
- `app/Modules/Settings/Services/SettingsService.php` (pattern for `getStorefrontColors()` & defaults)
- `app/Modules/Settings/Controllers/AppearanceController.php` (RBAC: `Gate::authorize('manage-appearance')`)
- `app/Http/Middleware/HandleInertiaRequests.php` (shares `storefrontTheme` on non-admin routes)
- `routes/admin.php` (appearance routes under `admin.appearance.*`)
- `resources/js/Layouts/AdminLayout.tsx` (navigation items under `user?.role !== 'fulfillment_agent'`)
- `resources/js/Layouts/StorefrontLayout.tsx` (current storefront header, mobile drawer, sticky bottom bar, and footer)
- `resources/js/types/storefront.ts` & `resources/js/types/index.ts`
- `resources/js/Shared/MediaPickerModal.tsx` (reuse existing media picker for logo & footer payment banner image!)

---

## 4. Step-by-Step Implementation Phases

**Current progress (Phases 1–3):** Header/footer defaults, sanitizer, settings readers, Inertia shared props, authorized edit/update/reset endpoints, bilingual navigation and a structured bilingual admin editor with simplified desktop/mobile preview are implemented. Menu and footer column controls, smart destinations, media picker, reset confirmation and save validation are available. The preview is illustrative: saved configuration is **not yet applied to storefront rendering** until Phase 4. Phase 3 jsdom test covers language/state, menu destinations/reordering, footer order/visibility, unsafe URLs and reset focus. Type-check, targeted ESLint, the new JS test and build passed. Full JS suite: 150/154 passed; four existing builder tests failed because `builder-language` was absent. PHP-WASM syntax and standalone Phase 1 sanitizer checks passed; Laravel/Composer/Pint are unavailable, so PHP feature tests have not run. Browser/device/screen reader verification remains outstanding.

### Phase 1: Backend Schema, Sanitizer & Defaults Service
1. Create `app/Modules/Settings/Support/HeaderFooterConfig.php` (`declare(strict_types=1);`):
   - `defaultHeaderConfig(SettingsService $settings): array`
   - `defaultFooterConfig(SettingsService $settings): array`
   - `sanitizeHeaderConfig(array $input, SettingsService $settings): array`
   - `sanitizeFooterConfig(array $input, SettingsService $settings): array`
   - Strict URL sanitizer (`sanitizeSafeUrl(?string $url): string`): allows `/relative`, `#anchor`, `https://`, `http://`, `tel:`, `mailto:`; rejects `javascript:`, `data:`, `vbscript:`, control chars, or `//evil.com` protocol-relative bypasses.
   - Strict hex color validator (`#RGB` or `#RRGGBB` fallback to defaults).
   - Strip HTML tags from all text fields and cap item counts (`menu_items <= 12`, `columns <= 4`, `links <= 10`).
2. Add helper methods on `SettingsService`:
   - `getHeaderConfig(): array`
   - `getFooterConfig(): array`
3. Share `storefrontHeader` and `storefrontFooter` in `HandleInertiaRequests.php` **only on non-admin routes** (`if ($request->is('admin*')) return null;`), wrapped in `try/catch` for installer safety.

### Phase 2: Admin Controller, Validation & Routes
1. Create `app/Modules/Settings/Controllers/HeaderFooterController.php` (using `AdminValidationLanguage`):
   - `edit(Request $request): Response` — authorizes `manage-appearance`, renders `Admin/Appearance/HeaderFooter` with:
     - `headerConfig`, `footerConfig`, `defaultHeaderConfig`, `defaultFooterConfig`
     - Link-picker datasets: active `categories` (`id, name, slug`), published `landingPages` (`id, title, slug`), published `policyPages` (`id, title, slug`)
   - `update(Request $request): RedirectResponse` — authorizes `manage-appearance`, validates structure & rejects malicious URLs with bilingual English/বাংলা messages, sanitizes via `HeaderFooterConfig`, saves via `SettingsService::set(...)`, and redirects back with localized flash message.
   - `reset(Request $request): RedirectResponse` — authorizes `manage-appearance`, resets `header`, `footer`, or `both` back to defaults by forgetting the setting keys.
2. Register routes in `routes/admin.php`:
   - `GET admin/appearance/header-footer` (`admin.appearance.header-footer.edit`)
   - `POST admin/appearance/header-footer` (`admin.appearance.header-footer.update`)
   - `POST admin/appearance/header-footer/reset` (`admin.appearance.header-footer.reset`)
3. Add **Header & Footer / হেডার ও ফুটার** link in `resources/js/Layouts/AdminLayout.tsx` right below **Appearance & Theme** (for `super_admin` and `store_manager`; hidden/403 for `fulfillment_agent`).

### Phase 3: Bilingual Admin Customizer UI (`/admin/appearance/header-footer`)
1. Add strict TypeScript interfaces in `resources/js/types/storefront.ts` and attach `storefrontHeader?: StorefrontHeaderConfig | null` and `storefrontFooter?: StorefrontFooterConfig | null` to `SharedProps` in `resources/js/types/index.ts`.
2. Build `resources/js/Pages/Admin/Appearance/HeaderFooter.tsx` (modularize subcomponents into `resources/js/Pages/Admin/Appearance/components/` if large):
   - **Two main tabs:** `Header (হেডার)` and `Footer (ফুটার)` + **Reset to Defaults** confirmation button + **Save Changes** button.
   - **Live Mini Preview Bar** (Desktop / Mobile preview toggle at top or side) so non-technical users immediately see header style, announcement bar, logo size, colors, and footer columns before saving!
   - **Header Tab Controls:**
     - Layout Preset cards (`Classic 2-Row`, `Clean 1-Row`, `Centered Logo`)
     - Announcement Bar toggle, text, link URL, bg/text colors
     - Logo picker (via `MediaPickerModal`), Logo size (`Small / Medium / Large`), Show store name toggle
     - **Smart Menu Builder:** Add link, reorder Up/Down, toggle visibility, delete; dropdown to pick link destination (*Shop*, *Track Order*, *Category*, *Landing Page*, *Policy Page*, or *Custom URL*) so merchants never need to memorize URLs
     - Element toggles (Categories dropdown, Search, Hotline, Wishlist, Account, Cart, Sticky Header, Mobile Bottom Bar)
     - Header Color pickers
   - **Footer Tab Controls:**
     - Column count selector (`2`, `3`, `4`)
     - Per-column editor (reorder Up/Down, visibility toggle, column type selector: `About`, `Links`, `Contact`, `Image / Payment Banner` with `MediaPickerModal`)
     - Social Media links (Facebook, Instagram, YouTube, TikTok, WhatsApp)
     - Bottom Bar copyright text & Show Policy Links toggle
     - Footer Color pickers
   - Accessible dialogs (`role="dialog"`, `aria-modal="true"`, `Escape` close) and full English/বাংলা switcher support via `useAdminLanguage()`.

### Phase 4: Storefront Rendering Integration (`StorefrontLayout.tsx`)
1. Read `storefrontHeader` and `storefrontFooter` from `usePage<SharedProps>().props` in `resources/js/Layouts/StorefrontLayout.tsx` with safe defaults matching existing behavior.
2. Implement all 3 header layout presets (`classic_two_row`, `clean_single_row`, `centered_logo`), announcement bar, dynamic logo size, element visibility toggles, custom `menu_items`, sticky toggle, custom colors, and mobile bottom bar toggle—keeping mobile drawer, cart badge, search, and account dropdown 100% functional.
3. Render the dynamic 2/3/4-column footer (`about`, `links`, `contact`, `image_banner`), social links, copyright bar, and custom colors responsively across mobile, tablet, and desktop.

### Phase 5: Automated Tests, Verification & Docs
1. **Backend Pest Tests (`tests/Feature/HeaderFooterCustomizerTest.php`):**
   - RBAC: `super_admin` & `store_manager` allowed; `fulfillment_agent` & `customer` forbidden (403); guest redirected.
   - Saves & persists `header_config` and `footer_config`, returns them via Inertia shared props on `/` and `/shop`, and omits them on `/admin/*`.
   - Security: rejects/strips `javascript:`, `data:`, `<script>`, protocol-relative `//evil.com`, and invalid hex colors.
   - Reset to defaults works cleanly.
   - Bilingual English/বাংলা flash & validation messages (`withCredentials()->withUnencryptedCookie('admin_language', 'bn')`).
   - Public landing pages (`/p/{slug}`) remain unaffected.
2. **Frontend JS Test (`tests/js/header-footer-customizer.test.mjs`):**
   - Use `fileURLToPath(new URL(..., import.meta.url))` (Windows-safe!).
   - Verify switching English ↔ বাংলা preserves unsaved header/footer edits, adding/reordering/toggling menu items & footer columns works, and unsafe links are guarded.
3. **Run Full Verification Gates:**
   - `npm run type-check` (0 errors)
   - `node --test tests/js/header-footer-customizer.test.mjs` (pass)
   - `npm run build` (pass)
   - `php artisan test tests/Feature/HeaderFooterCustomizerTest.php` + regression tests (`StorefrontHomeSectionsTest`, `StorefrontShopTest`, `PublicLandingPageTest`)
   - `./vendor/bin/pint --test`
4. **Wrap-Up:** Update `PROJECT_SPEC.md` and `PROJECT_STATUS.md` with the completed feature, then remove `HEADER_FOOTER_CUSTOMIZER_PLAN.md` once all phases are done and approved.
