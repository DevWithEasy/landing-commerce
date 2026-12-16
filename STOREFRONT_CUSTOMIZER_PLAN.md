# Working Procedure: Storefront Customizer (Product Cards, Homepage Sections, Product Detail & Checkout)

> **Progress (Phases 1–3):** Backend defaults, sanitizers, non-admin Inertia props with configured flags, authorized routes and independent save/reset are implemented. The bilingual compact three-tab editor and illustrative previews are available; saving and resetting operate on the selected tab only, while unsaved edits in other tabs remain. Storefront rendering is **not connected yet** and Phase 4 must consult configured flags to preserve current behavior, including existing homepage settings. PHP-WASM syntax and standalone request-rule/sanitizer checks passed in earlier phases; Laravel/Pest and Pint remain unverified because PHP CLI, Composer and vendor dependencies are unavailable. Type-check, targeted ESLint, build and the full JavaScript suite (159/159 with bounded concurrency) passed. Phases 4–5 remain pending; real browser/mobile/screen-reader testing is outstanding.

> **Handoff Guide for AI Coding Agents**
> Read `AGENTS.md` and `PROJECT_STATUS.md` first, then follow this document step-by-step. Execute one phase at a time, run automated verification at every phase, and never invent test results.

---

## 1. Objective & Product Philosophy

Build a **compact, zero-code Storefront Customizer** at `/admin/appearance/storefront` (mirroring the clean UX and security architecture of `/admin/appearance/header-footer`) so non-technical e-commerce merchants and multi-client installations can customize **3 core storefront areas** from Admin without touching code:

1. **Tab 1 — Product Cards & Grid (`product_card_config`):** Card style, image aspect ratio, hover zoom, border radius, text alignment, desktop/mobile grid columns, element visibility toggles (discount badge, stock badge, category label, wishlist icon, button mode), button text & colors, and price/badge colors—with a **live illustrative card preview**.
2. **Tab 2 — Homepage Sections (`homepage_config`):** Show/hide toggles, Up/Down ordering, and custom section titles, subtitles, and "View All" button labels for each homepage section (`hero_slider`, `trust_badges`, `categories`, `new_arrivals`, `promo_banners`, `category_sections`, `other_products`), plus editable Trust Badge items (title + subtitle).
3. **Tab 3 — Product Detail & Storefront Checkout (`product_checkout_config`):** Customizable button texts & colors (`Order Now`, `Add to Cart`, `WhatsApp Order`), visibility toggles (WhatsApp direct order button, delivery charge info box, return policy badge, related products section, wishlist button), and storefront checkout page heading/subtitle/submit button label & color.

### Hard Constraints (Must Follow)
1. **Single-Tenant Integrity:** Store all 3 configs as allowlisted JSON keys in the existing `settings` table via `SettingsService` (no new database migration needed).
2. **Security First (Zero XSS / Unsafe URLs / Raw HTML):**
   - Render all merchant-authored labels, headings, subtitles, and button texts strictly as escaped React text (never `dangerouslySetInnerHTML`).
   - Validate all hex colors (`#RGB` / `#RRGGBB` fallback to defaults) and strip HTML tags/control chars server-side.
   - Any URL or phone/WhatsApp link must use safe sanitization (`HeaderFooterConfig::sanitizeSafeUrl` or digits-only `wa.me`).
3. **Zero-Setup Backward Compatibility:** If any of the 3 configs is unconfigured or independently reset, the storefront (`ProductCard.tsx`, `Home.tsx`, `Shop.tsx`, `ProductDetail.tsx`, `Checkout/Show.tsx`) must fall back seamlessly to its existing default appearance and behavior.
4. **Campaign Landing Page Isolation:** Public campaign landing pages (`/p/{slug}`) are independent and must NOT be modified by this task.
5. **Preserve Existing Commerce Flows:** Quick-select variation/combo modal (`ProductQuickSelectModal`), server-authoritative cart (`/cart/items`), unified checkout (`ProcessCodOrderAction`), and lazy-loaded category sections (`IntersectionObserver` on `Home.tsx`) must remain 100% intact.
6. **Bilingual Admin UI (English / বাংলা) & Compact UX:**
   - Follow `useAdminLanguage()` and `AdminValidationLanguage` for all admin labels, tabs, buttons, hints, validation, and flash messages.
   - Never auto-translate merchant-entered storefront text (button labels, section titles, trust badges).
   - Use compact collapsible sections, a sticky Save/Reset action bar, and a sticky side-by-side illustrative preview on wide screens (matching `Admin/Appearance/HeaderFooter.tsx`).
7. **Zero `any` TypeScript Policy & Strict PHP Types (`declare(strict_types=1);`).**
8. **Windows Verification Environment:**
   - Use `fileURLToPath(new URL(..., import.meta.url))` in any `.test.mjs` file (never `.pathname`).
   - Run `npm run type-check`, `node --test`, and `npm run build` in standard sandbox; run `php artisan test` and `./vendor/bin/pint --test` outside AppContainer sandbox on Windows.
   - Never run `migrate:fresh` or touch `.env` / production DB.

---

## 2. Data Schemas (Stored in `settings`, group: `appearance`)

Settings keys:
- `storefront.product_card_config`
- `storefront.homepage_config`
- `storefront.product_checkout_config`

### 2.1 `StorefrontProductCardConfig`
```ts
export type ProductCardStyle = 'bordered' | 'shadow' | 'minimal';
export type ProductCardAspect = '1/1' | '4/5' | '4/3';
export type ProductCardRadius = 'none' | 'md' | 'xl' | '2xl';
export type ProductCardAlign = 'left' | 'center';
export type ProductCardButtonMode = 'icon_cart' | 'add_to_cart' | 'order_now' | 'both' | 'none';
export type ProductCardButtonStyle = 'solid' | 'outline';

export interface StorefrontProductCardConfig {
    card_style: ProductCardStyle;
    image_aspect: ProductCardAspect;
    hover_zoom: boolean;
    border_radius: ProductCardRadius;
    text_align: ProductCardAlign;
    desktop_columns: 3 | 4 | 5;
    mobile_columns: 1 | 2;
    show_discount_badge: boolean;
    show_stock_badge: boolean;
    show_category: boolean;
    show_wishlist: boolean;
    button_mode: ProductCardButtonMode;
    button_style: ProductCardButtonStyle;
    add_to_cart_label: string;   // e.g. 'Add to Cart' or 'কার্টে যোগ করুন'
    order_now_label: string;     // e.g. 'Order Now' or 'অর্ডার করুন'
    out_of_stock_label: string;  // e.g. 'Out of Stock' or 'স্টক শেষ'
    colors: {
        card_bg: string;
        card_border: string;
        title_color: string;
        sale_price_color: string;
        regular_price_color: string;
        badge_bg: string;
        badge_text: string;
        button_bg: string;
        button_text: string;
        secondary_button_bg: string;
        secondary_button_text: string;
    };
}
```

### 2.2 `StorefrontHomepageConfig`
```ts
export type HomepageSectionKey =
    | 'hero_slider'
    | 'trust_badges'
    | 'categories'
    | 'new_arrivals'
    | 'promo_banners'
    | 'category_sections'
    | 'other_products';

export interface HomepageSectionItem {
    key: HomepageSectionKey;
    enabled: boolean;
    title: string;
    subtitle: string;
    view_all_label: string;
}

export interface HomepageTrustBadge {
    id: string;
    icon: 'truck' | 'shield' | 'refresh' | 'headphones';
    title: string;
    subtitle: string;
    visible: boolean;
}

export interface StorefrontHomepageConfig {
    sections: HomepageSectionItem[]; // ordered list of all 7 known keys
    trust_badges: HomepageTrustBadge[]; // max 4 items
}
```

### 2.3 `StorefrontProductCheckoutConfig`
```ts
export interface StorefrontProductCheckoutConfig {
    product_detail: {
        show_delivery_box: boolean;
        show_return_policy: boolean;
        show_wishlist_button: boolean;
        show_whatsapp_order: boolean;
        show_related_products: boolean;
        add_to_cart_label: string;
        order_now_label: string;
        whatsapp_order_label: string;
        related_title: string;
        colors: {
            primary_btn_bg: string;
            primary_btn_text: string;
            secondary_btn_bg: string;
            secondary_btn_text: string;
            whatsapp_btn_bg: string;
            whatsapp_btn_text: string;
        };
    };
    checkout: {
        page_title: string;
        page_subtitle: string;
        submit_button_label: string;
        submit_button_bg: string;
        submit_button_text: string;
        show_trust_note: boolean;
        trust_note_text: string;
    };
}
```

---

## 3. Existing Files to Inspect First (Minimal Context)
- `app/Modules/Settings/Support/HeaderFooterConfig.php` (reuse style/sanitization conventions)
- `app/Modules/Settings/Controllers/HeaderFooterController.php` (mirror RBAC, validation, independent save/reset pattern)
- `app/Modules/Settings/Services/SettingsService.php`
- `app/Http/Middleware/HandleInertiaRequests.php` (share non-admin storefront configs safely)
- `routes/admin.php` & `resources/js/Layouts/AdminLayout.tsx`
- `resources/js/Pages/Admin/Appearance/HeaderFooter.tsx` (match compact collapsible + sticky preview UX)
- `resources/js/Shared/ProductCard.tsx`
- `resources/js/Pages/Storefront/Home.tsx` & `resources/js/Pages/Storefront/Shop.tsx`
- `resources/js/Pages/Storefront/ProductDetail.tsx` & `resources/js/Pages/Checkout/Show.tsx`
- `resources/js/types/storefront.ts` & `resources/js/types/index.ts`

---

## 4. Step-by-Step Implementation Phases

### Phase 1: Backend Config Support, Sanitizer & Inertia Sharing
1. Create `app/Modules/Settings/Support/StorefrontCustomizerConfig.php` (`declare(strict_types=1);`):
   - `defaultProductCardConfig(SettingsService $settings): array`
   - `defaultHomepageConfig(): array`
   - `defaultProductCheckoutConfig(SettingsService $settings): array`
   - `sanitizeProductCardConfig(array $input, SettingsService $settings): array`
   - `sanitizeHomepageConfig(array $input): array`
   - `sanitizeProductCheckoutConfig(array $input, SettingsService $settings): array`
   - Enforce allowlisted enums, integer bounds (`desktop_columns` in `[3,4,5]`, `mobile_columns` in `[1,2]`), valid hex colors, stripped text length caps, and complete canonical ordering for all 7 `HomepageSectionKey` entries (preserving any missing key with defaults so old/partial configs never drop sections).
2. Add helpers on `SettingsService`:
   - `getProductCardConfig(): array`
   - `getHomepageConfig(): array`
   - `getProductCheckoutConfig(): array`
   - Track whether each key is explicitly configured (`has(...)`) or return defaults cleanly when unset.
3. Share `storefrontProductCard`, `storefrontHomepage`, and `storefrontProductCheckout` in `HandleInertiaRequests.php` **only on non-admin routes** (`if ($request->is('admin*')) return null;`), wrapped in `try/catch`.

### Phase 2: Admin Controller, Validation, Routes & Sidebar Entry
1. Create `app/Modules/Settings/Controllers/StorefrontCustomizerController.php` (using `AdminValidationLanguage`):
   - `edit(): Response` — authorizes `manage-appearance`, renders `Admin/Appearance/StorefrontCustomizer` with current configs + defaults.
   - `update(Request $request): RedirectResponse` — authorizes `manage-appearance`, supports saving `section` (`product_card`, `homepage`, `product_checkout`, or `all`), validates colors/enums/lengths with bilingual English/বাংলা messages, sanitizes via `StorefrontCustomizerConfig`, persists via `SettingsService::set(...)`, and returns localized flash success.
   - `reset(Request $request): RedirectResponse` — authorizes `manage-appearance`, resets a single tab (`product_card`, `homepage`, `product_checkout`) or `all` independently by forgetting only those setting keys.
2. Add routes in `routes/admin.php` under `admin.appearance.*`:
   - `GET admin/appearance/storefront` (`admin.appearance.storefront.edit`)
   - `POST admin/appearance/storefront` (`admin.appearance.storefront.update`)
   - `POST admin/appearance/storefront/reset` (`admin.appearance.storefront.reset`)
3. Add **Storefront Customizer / স্টোরফ্রন্ট কাস্টমাইজার** link in `resources/js/Layouts/AdminLayout.tsx` right below **Header & Footer** (for `super_admin` and `store_manager`; hidden/403 for `fulfillment_agent`).

### Phase 3: Bilingual Admin Customizer UI (`/admin/appearance/storefront`)
1. Add strict TypeScript interfaces in `resources/js/types/storefront.ts` and attach `storefrontProductCard?`, `storefrontHomepage?`, and `storefrontProductCheckout?` to `SharedProps` in `resources/js/types/index.ts`.
2. Build `resources/js/Pages/Admin/Appearance/StorefrontCustomizer.tsx` (split cleanly into modular subcomponents under `resources/js/Pages/Admin/Appearance/components/`):
   - Sticky top action bar with 3 tabs (`Product Cards`, `Homepage Sections`, `Product & Checkout`), **Reset Current Tab** confirmation dialog, and **Save Changes** button.
   - Compact collapsible control groups on the left, sticky side-by-side illustrative preview on wide screens (below controls on smaller screens):
     - **Tab 1 Preview:** Live sample product card reflecting card style, aspect ratio, radius, alignment, badges, button mode/text/colors, and price colors.
     - **Tab 2 Preview:** Compact ordered visual stack of enabled homepage sections with their live titles & trust badges.
     - **Tab 3 Preview:** Compact product CTA bar + checkout header/submit preview reflecting labels, toggles, and colors.
   - Full English / বাংলা UI switching via `useAdminLanguage()` preserving all unsaved edits across language switches.

### Phase 4: Storefront Rendering Integration
1. **`resources/js/Shared/ProductCard.tsx`:**
   - Read `storefrontProductCard` from `usePage<SharedProps>().props` (with safe fallback to current defaults).
   - Apply `card_style`, `image_aspect`, `hover_zoom`, `border_radius`, `text_align`, badge/wishlist/category toggles, `button_mode` (`icon_cart`, `add_to_cart`, `order_now`, `both`, `none`), custom button labels, and colors—preserving `ProductQuickSelectModal` for multi-variant and combo products!
   - When `order_now` button is clicked: if product requires variant/combo selection, open `ProductQuickSelectModal`; otherwise route directly to `/checkout/{slug}?variant={id}&quantity=1`.
2. **`resources/js/Pages/Storefront/Home.tsx` & `Shop.tsx`:**
   - Apply `desktop_columns` (`lg:grid-cols-3` / `4` / `5`) and `mobile_columns` (`grid-cols-1` / `2`) cleanly to product grids.
   - On `Home.tsx`, render the 7 homepage sections in the configured `storefrontHomepage.sections` order, respecting `enabled`, custom `title`, `subtitle`, `view_all_label`, and custom `trust_badges`—preserving `IntersectionObserver` lazy-loading for `category_sections`.
3. **`resources/js/Pages/Storefront/ProductDetail.tsx` & `resources/js/Pages/Checkout/Show.tsx`:**
   - Apply `storefrontProductCheckout.product_detail` (custom button labels & colors, visibility toggles for delivery box, return policy, wishlist, related products, and optional 1-click WhatsApp order link using `theme.store_whatsapp` with pre-filled product title & price).
   - Apply `storefrontProductCheckout.checkout` (custom heading, subtitle, submit button label & colors, optional trust note) while keeping `ProcessCodOrderAction` submission, `draft_token` incomplete-order capture, and idempotency 100% untouched.

### Phase 5: Automated Tests, Full Verification & Documentation
1. **Backend Pest Tests (`tests/Feature/StorefrontCustomizerTest.php`):**
   - RBAC: `super_admin` & `store_manager` allowed; `fulfillment_agent` & `customer` forbidden (403); guest redirected.
   - Save & persist all 3 configs independently; verify Inertia shared props on `/`, `/shop`, `/product/{slug}`, `/checkout` and omitted on `/admin/*`.
   - Security: rejects/sanitizes invalid hex colors, HTML tags/script strings, and out-of-range grid column counts.
   - Independent reset (`product_card`, `homepage`, `product_checkout`) leaves other tabs untouched.
   - Bilingual English/বাংলা validation & flash responses (`withCredentials()->withUnencryptedCookie('admin_language', 'bn')`).
   - Public landing pages (`/p/{slug}`) remain unaffected.
2. **Frontend JS Test (`tests/js/storefront-customizer.test.mjs`):**
   - Use `fileURLToPath(new URL(..., import.meta.url))` (Windows-safe!).
   - Verify switching English ↔ বাংলা retains unsaved edits, reordering homepage sections works, toggling card options updates preview, and resetting a single tab requests only that tab.
3. **Run Full Verification Gates:**
   - `npm run type-check` (0 errors)
   - `node --test tests/js/storefront-customizer.test.mjs` (pass)
   - `npm run build` (pass)
   - `php artisan test tests/Feature/StorefrontCustomizerTest.php tests/Feature/StorefrontHomeSectionsTest.php tests/Feature/StorefrontShopTest.php tests/Feature/StorefrontProductDetailTest.php tests/Feature/UnifiedCheckoutTest.php tests/Feature/PublicLandingPageTest.php`
   - `./vendor/bin/pint --test`
4. **Wrap-Up:** Update `PROJECT_SPEC.md` and `PROJECT_STATUS.md` accurately, and leave `STOREFRONT_CUSTOMIZER_PLAN.md` ready for deletion once the user approves.
