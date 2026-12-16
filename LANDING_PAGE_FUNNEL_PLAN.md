# Working Procedure: Independent Landing Page Funnel (Per-Page Shipping, Payment, Order Bump, Optional Thank You Note & Funnel Stats)

> **Handoff Guide for AI Coding Agents**
> Read `AGENTS.md` and `PROJECT_STATUS.md` first, then follow this document step-by-step. Execute one phase at a time, run automated verification at every phase, and never invent test results.

---

## 1. Objective & Product Philosophy

Upgrade the landing page system so **each landing page (`/p/{slug}`)** can operate as an **independent, high-converting BD COD funnel** (CartFlows-style single-page checkout funnel) with **zero performance bloat** and **zero extra setup** when defaults are desired:

1. **Per-Landing-Page Shipping Override (`shipping_mode`):**
   - `global` (default — uses active store shipping methods)
   - `free` (100% Free Delivery nationwide — `৳0` shipping fee enforced server-side!)
   - `custom_methods` (merchant picks specific active `shipping_method_ids` allowed only on this landing page)
2. **Per-Landing-Page Payment Override (`payment_mode`):**
   - `global` (default — COD / active methods)
   - `cod_only` (Cash on Delivery only)
   - `custom_methods` (merchant picks specific active `payment_method_codes` allowed on this landing page, e.g. `cod`, `bkash`, `nagad`)
3. **1-Click Checkout Order Bump (`order_bump`):**
   - Optional add-on product/variant highlighted inside the landing page's `CodCheckoutBlock` with a 1-click checkbox (e.g., *"☑ Add 2 Extra Cartridges for only ৳450 — Save 25%!"*).
   - Checking the box live-updates the order summary subtotal/total and submits the bump item cleanly to `POST /checkout/cod`.
   - **Server-Authoritative Pricing & Stock Safety:** The server validates the bump `variant_id` against the landing page's saved `funnel_settings.order_bump`, applies the configured bump discount/price **server-side** (never trusting client prices!), and decrements bump variant inventory inside the same MySQL `lockForUpdate()` transaction in `ProcessCodOrderAction`.
4. **Single Shared Thank You Page with Optional Per-Page Note (`thank_you`):**
   - Keep the **single shared Thank You page** (`/checkout/thank-you/{order_number}`) showing the order number & itemized summary.
   - If the order came from a landing page with `funnel_settings.thank_you` configured, display that page's optional custom title, custom instruction message, and optional custom WhatsApp confirmation button text (never raw HTML; plain escaped text only).
5. **Per-Landing-Page Funnel Stats (Admin Only):**
   - On `/admin/landing-pages`, show each page's **Orders count**, **Incomplete Orders count**, and **Total Revenue (৳)** using efficient aggregated `withCount` / `withSum` queries (zero impact on public `/p/{slug}` page speed!).

### Hard Security, Concurrency & Performance Rules (Must Follow)
1. **Zero Public Performance Overhead:** Store all per-page funnel settings in **one nullable JSON column `funnel_settings`** on `landing_pages` (additive migration only — never `migrate:fresh`). No extra public SQL queries per page load; Order Bump HTML renders **0 bytes** on pages where it is disabled; Funnel Stats run **only** on `/admin/landing-pages`.
2. **Server-Authoritative Money & Inventory:**
   - All monetary values use `decimal(12, 2)`.
   - Never trust client-submitted `shipping_fee`, `order_bump_price`, or `discount`. Always resolve shipping fee and Order Bump pricing on the server from `LandingPage::funnel_settings` + `ProductVariant` inside `ProcessCodOrderAction::execute()` with pessimistic row locks (`lockForUpdate()`).
   - Maintain idempotency (`idempotency_key` + `Cache::lock`) and `is_restocked` semantics unchanged (including restocking bump items on cancellation/return!).
3. **Single-Tenant Integrity & XSS Prevention:**
   - Render all merchant-entered Order Bump titles, descriptions, badges, and Thank You notes strictly as escaped text (`{{ }}` in Blade, text nodes in React — never `{!! !!}` or `dangerouslySetInnerHTML`).
   - Validate `landing_page_id` from the signed `CheckoutFormToken` (`checkout_form` hidden input) on `POST /checkout/cod` so a malicious client cannot forge another landing page's free shipping or bump discount!
4. **Bilingual Admin UI (English / বাংলা) & RBAC:**
   - Authorized via `Gate::authorize('manage-landing-pages')` (`super_admin`, `store_manager` allowed; `fulfillment_agent`, `customer` forbidden 403).
   - Full English / বাংলা UI (`useAdminLanguage()`) and localized server validation/flash messages (`AdminValidationLanguage`).
5. **Zero `any` TypeScript Policy, Strict PHP Types (`declare(strict_types=1);`), Windows-Safe JS Tests (`fileURLToPath`).**

---

## 2. `funnel_settings` JSON Schema (on `landing_pages`)

```ts
export interface LandingPageFunnelSettings {
    shipping_mode: 'global' | 'free' | 'custom_methods';
    free_shipping_label: string;        // e.g. 'Free Delivery (ফ্রি ডেলিভারি)'
    shipping_method_ids: number[];      // used when shipping_mode === 'custom_methods'

    payment_mode: 'global' | 'cod_only' | 'custom_methods';
    payment_method_codes: string[];     // e.g. ['cod', 'bkash']

    order_bump: {
        enabled: boolean;
        product_id: number | null;
        variant_id: number | null;
        badge_text: string;             // e.g. 'SPECIAL ONE-TIME OFFER'
        headline: string;               // e.g. 'Add Extra Filter Cartridge'
        description: string;            // short plain text
        offer_price: number | null;     // optional server-enforced override price (must be >= 0 and <= variant price); null = use variant sale/regular price
        highlight_color: string;        // hex color, default '#f59e0b'
    };

    thank_you: {
        custom_title: string;           // optional override headline on shared ThankYou page
        custom_message: string;         // optional plain-text instructions
        whatsapp_button_text: string;   // optional custom WhatsApp CTA text
        whatsapp_message_prefix: string;// optional custom pre-filled WhatsApp text
    };
}
```

---

## 3. Existing Files to Inspect First (Minimal Context)
- `app/Modules/PageBuilder/Models/LandingPage.php`
- `app/Modules/PageBuilder/Controllers/LandingPageController.php`
- `app/Modules/Checkout/Support/CheckoutFormToken.php` (already signs `landing_page_id` into `checkout_form`!)
- `app/Modules/Checkout/Requests/StoreCodOrderRequest.php`
- `app/Modules/Checkout/Actions/ProcessCodOrderAction.php`
- `app/Modules/Checkout/Controllers/CheckoutPageController.php` (`thankYou`)
- `app/Modules/PageBuilder/Services/BlockRendererService.php` (passes `$landingPage` / shipping methods into `cod-checkout.blade.php`)
- `resources/views/builder/blocks/cod-checkout.blade.php`
- `resources/js/Pages/Checkout/ThankYou.tsx`
- `resources/js/Pages/Admin/LandingPages/Index.tsx`

---

## 4. Step-by-Step Implementation Phases

### Phase 1: Migration, Support Sanitizer & Model Relationships
1. Create additive migration `database/migrations/2026_12_16_000002_add_funnel_settings_to_landing_pages_table.php`:
   - Add nullable JSON column `funnel_settings` after `checkout_fields` on `landing_pages`.
2. Update `App\Modules\PageBuilder\Models\LandingPage`:
   - Add `'funnel_settings'` to `$fillable` and `'funnel_settings' => 'array'` to `casts()`.
   - Add relationships:
     - `orders(): HasMany` (`Order::class`, `'landing_page_id'`)
     - `incompleteOrders(): HasMany` (`IncompleteOrder::class`, `'landing_page_id'`)
3. Create `app/Modules/PageBuilder/Support/LandingPageFunnelConfig.php` (`declare(strict_types=1);`):
   - `defaults(): array`
   - `sanitize(array $input): array` (allowlists enums, filters integer `shipping_method_ids` & string `payment_method_codes`, validates hex `highlight_color`, strips HTML tags & enforces length caps, ensures `offer_price` is `null` or non-negative numeric `decimal(12,2)`).
   - `resolveShippingMethods(LandingPage $page): array` (returns `['mode' => ..., 'methods' => ..., 'free_label' => ...]`).
   - `resolveOrderBump(LandingPage $page): ?array` (loads active product + variant + image + regular price + effective bump offer price; returns `null` if disabled, product inactive, or variant out of stock).

**Phase 1 status:** Additive nullable migration, model cast/relationships, defensive sanitizer, shipping resolution and preview-only order-bump resolution are implemented. Prices are canonical decimal strings (rather than floats) so decimal(12,2) values retain exact precision; checkout must revalidate and lock/reprice inside its transaction. Custom shipping with an empty allowlist fails closed. Resolution accepts already-loaded shipping methods and variant data; Phase 3 must reuse/batch existing public-page queries to meet the zero-extra-query constraint, and disabled bumps make no lookup. Foundation feature tests were added but cannot be run here: native PHP, Composer and vendor are unavailable. PHP-WASM syntax and standalone sanitizer checks, frontend type-check/build and JS suite (169/169) passed. MySQL migration, integration and concurrent inventory checks remain outstanding. Continue with Phase 2 after approval.

### Phase 2: Server-Authoritative Checkout & Shared Thank You Integration
1. **Tamper-Proof `landing_page_id` Resolution (`StoreCodOrderRequest.php`):**
   - Ensure `toOrderPayload()` includes the cryptographically verified `landing_page_id` from `CheckoutFormToken` (never trusting an unsigned client `landing_page_id` for free shipping or bump pricing!) and optional boolean `accept_order_bump` (default `false`).
2. **Server-Authoritative Shipping, Payment & Order Bump (`ProcessCodOrderAction.php`):**
   - When `landing_page_id` is present, load `LandingPage` and read sanitized `funnel_settings`:
     - **Shipping:** If `shipping_mode === 'free'`, force `$shippingFee = 0.00`, `$shippingMethodId = null`, `$shippingMethodName = $funnel['free_shipping_label'] ?: 'Free Delivery'`. If `shipping_mode === 'custom_methods'` and `shipping_method_ids` is non-empty, ensure the submitted `shipping_method_id` is in the allowed list (or fall back to the first allowed active method).
     - **Payment:** If `payment_mode === 'cod_only'`, enforce `cod`; if `payment_mode === 'custom_methods'`, validate submitted payment code is allowed on this landing page.
     - **Order Bump:** If `accept_order_bump === true` and `LandingPageFunnelConfig::resolveOrderBump($landingPage)` returns an active bump variant:
       - Lock that bump `ProductVariant` with `lockForUpdate()` inside the same DB transaction, verify stock (`>= 1`), decrement stock, and compute its unit price server-side (`offer_price !== null ? min($offerPrice, $variantRegularOrSalePrice) : $variantRegularOrSalePrice`).
       - Append it as an `OrderItem` (with `is_restocked = false`, so cancellation/return restocks it automatically!) and add to `$subtotal`.
3. **Shared Thank You Page (`CheckoutPageController::thankYou` & `resources/js/Pages/Checkout/ThankYou.tsx`):**
   - Eager-load `landingPage:id,title,slug,funnel_settings` on `$order`.
   - Pass sanitized `thankYouOverride` (`custom_title`, `custom_message`, `whatsapp_button_text`, `whatsapp_message_prefix`) to `Checkout/ThankYou.tsx` (or `null` when unconfigured).
   - Render custom headline/message/WhatsApp CTA cleanly as escaped text when present, falling back 100% to existing Thank You UI when unset.

**Phase 2 status:** Verified checkout tokens determine the page context; unsigned page IDs are ignored and deleted token contexts are rejected. The transactional checkout enforces page shipping/payment restrictions, locks variants in ID order, adds the server-priced bump as a restockable order item, uses integer cents and ignores client discounts. Empty custom allowlists fail closed; a disallowed method is rejected and an omitted shipping method uses the first allowed active one. Shared Thank You receives only sanitized page copy. No public checkout controls have yet been added; Phase 3 must render matching options and submit the signed token. Added feature tests cover token tampering, free/custom shipping, payment restrictions, bump price/stock/replay/rollback/restock and thank-you props, but native PHP/vendor are unavailable so Laravel tests and Pint remain unrun. PHP-WASM syntax and standalone money checks, TypeScript, targeted ESLint, build and JS suite (170/170) passed; final Thank You adjustment was followed by a targeted rerun. MySQL concurrency and real browser testing remain outstanding. Continue to Phase 3 after approval.

### Phase 3: Public Landing Page Checkout Rendering (`cod-checkout.blade.php`)
1. Pass resolved `funnelShipping`, `funnelPayments`, and `funnelOrderBump` from `BlockRendererService` when rendering `CodCheckoutBlock` for a `$landingPage`.
2. In `resources/views/builder/blocks/cod-checkout.blade.php`:
   - **Free Shipping Mode:** Display a clean green "Free Delivery (৳0)" badge row instead of paid shipping radios and set shipping fee calculation to `0`.
   - **Custom Shipping Mode:** Show only the landing page's allowed active shipping methods.
   - **Payment Methods (when custom/non-COD enabled):** Show clean payment option radios (defaulting to COD when `global` or `cod_only`).
   - **Order Bump Card (0 bytes rendered when disabled):** Render a crisp, dashed-border highlight card above the submit button with product thumbnail, badge, headline, description, regular vs offer price, and checkbox `name="accept_order_bump" value="1"`. Toggling it live-updates the order summary subtotal & total in vanilla JS!

**Phase 3 status:** Public checkout now renders free or allowlisted shipping, active custom payment choices with required transaction ID controls, and an optional escaped order bump with live two-decimal totals. Disabled bumps produce no card or checkbox markup; signed checkout tokens are submitted with the form. The existing incomplete-order token parser call referred to a nonexistent method; it now verifies signed tokens and ignores unsigned page IDs whenever a token is supplied. Payment and shipping rows are combined in a single query on custom-payment pages; bump products are included in the existing batched product lookup. **Query-count boundary:** If a bump is the only referenced product, or adds the first variant requiring an eager image query, enabling it may still cause catalog queries that a page without a bump would not perform. This is not a verified absolute zero-extra-query guarantee. Feature tests for renderer, allowlists, escaping, active stock, query batching and signed incomplete capture were added but cannot run without native PHP/vendor. PHP-WASM syntax, TypeScript, build and 173/173 JS tests (including FormData, totals, controls and fail-closed states) passed. Blade/Laravel runtime, actual SQL portability and query counts, browser/mobile, and MySQL concurrency remain unverified. Continue to Phase 4 after approval.

### Phase 4: Admin Funnel Settings Modal & Per-Page Funnel Stats (`/admin/landing-pages`)
1. Update `LandingPageController::index()`:
   - Add efficient aggregated stats to the paginated `LandingPage` query:
     - `withCount(['revisions', 'orders', 'incompleteOrders'])`
     - `withSum(['orders as orders_revenue' => fn ($q) => $q->whereNotIn('status', ['cancelled', 'returned', 'spam'])], 'total')`
   - Pass active `shippingMethods` (`id, name, rate`), active `paymentMethods` (`id, code, name`), and active `products` with `variants` (`id, product_id, name, regular_price, sale_price, stock_quantity`) for the Funnel Settings modal.
2. Add endpoint `PATCH /admin/landing-pages/{landing_page}/funnel` (`admin.landing-pages.funnel.update`) in `routes/admin.php` + `LandingPageController::updateFunnel()`:
   - Authorizes `manage-landing-pages`, validates inputs with bilingual English/বাংলা errors, sanitizes via `LandingPageFunnelConfig::sanitize()`, persists `funnel_settings`, and returns localized flash/JSON response.
3. Update `resources/js/Pages/Admin/LandingPages/Index.tsx` (strict TypeScript, bilingual English / বাংলা):
   - Show compact **Funnel Stats** pills on each landing page row: Orders count, Incomplete Leads count (linking to `/admin/incomplete-orders`), and Revenue (`৳`).
   - Add a **"Funnel / Checkout" (ফানেল সেটিংস)** button per landing page opening an accessible, compact modal (`Escape` close, focus-managed) with 4 collapsible sections:
     1. Shipping (`Global` / `Free Delivery` / `Specific Methods`)
     2. Payment (`Global` / `COD Only` / `Specific Methods`)
     3. 1-Click Order Bump (toggle, product/variant picker, offer price, badge/headline/description, highlight color)
     4. Optional Thank You Note (custom title, custom message, custom WhatsApp button text)

**Phase 4 status:** Admin landing-page rows now display order and incomplete-lead counts and revenue excluding cancelled, returned and spam orders. The incomplete-orders link opens the overall list (not a page-filtered list). An authorized bilingual Funnel / Checkout modal edits shipping, payment, order bump and shared Thank You copy, preserving edits on language switch and supporting Escape/focus handling. The PATCH endpoint validates active methods and product/variant ownership, caps the bump price to current variant price, sanitizes and saves the configuration. A composite order index migration supports the aggregate query; migrations were not run here. Added admin feature and JS interaction tests. TypeScript, targeted ESLint, build, PHP-WASM syntax and 174/174 bounded JS tests passed; the JS interaction test was rerun after final label changes. Native PHP/vendor are absent, so Laravel/Pest, Pint, database migrations and actual query plans remain unverified. Real browser/accessibility verification remains outstanding. Continue with Phase 5 after approval.

### Phase 5: Automated Tests, Verification & Documentation
1. **Backend Pest Tests (`tests/Feature/LandingPageFunnelTest.php`):**
   - RBAC: `super_admin` & `store_manager` can update funnel settings; `fulfillment_agent` & `customer` get 403; guest redirected.
   - Free Shipping override sets `shipping_fee = 0.00` server-side even if client posts a different shipping method, while another landing page with `global` shipping still charges normal shipping.
   - Custom Shipping & Payment overrides restrict allowed methods on that page.
   - Order Bump: renders on `/p/{slug}` when enabled (and 0 bump markup when disabled); submitting `accept_order_bump = true` adds the bump item at the server-authoritative `offer_price`, decrements bump variant stock under transaction, and restocks it on order cancellation!
   - Tamper resistance: client cannot spoof `offer_price` or forge another page's free shipping without a valid signed `checkout_form` token.
   - Shared Thank You page renders custom title/message/WhatsApp text when configured and default UI when unset.
   - `/admin/landing-pages` returns accurate `orders_count`, `incomplete_orders_count`, and `orders_revenue` excluding cancelled/returned/spam orders.
   - Bilingual English/বাংলা validation & flash messages (`withCredentials()->withUnencryptedCookie('admin_language', 'bn')`).
2. **Frontend JS Test (`tests/js/landing-page-funnel-admin.test.mjs`):**
   - Use `fileURLToPath(new URL(..., import.meta.url))` (Windows-safe!).
   - Verify Funnel Settings modal opens, toggles shipping/payment/order bump options, preserves unsaved form edits across English ↔ বাংলা language switches, and closes on `Escape`.
3. **Run Full Verification Gates:**
   - `npm run type-check` (0 errors)
   - `node --test tests/js/landing-page-funnel-admin.test.mjs` (pass)
   - `npm run build` (pass)
   - `php artisan test tests/Feature/LandingPageFunnelTest.php tests/Feature/MultipleLandingPagesTest.php tests/Feature/CodCheckoutTest.php tests/Feature/IncompleteOrderTest.php tests/Feature/PublicLandingPageTest.php`
   - `./vendor/bin/pint --test`
4. **Wrap-Up:** Update `PROJECT_SPEC.md` and `PROJECT_STATUS.md` accurately, and leave `LANDING_PAGE_FUNNEL_PLAN.md` ready for deletion once the user approves.


**Phase 5 status — implementation and available checks:** The planned backend coverage is organized by foundation, checkout, rendering and admin rather than a single `LandingPageFunnelTest.php`. Added explicit signed-global-page spoofing, published `/p/{slug}` bump on/off and English JSON validation/confirmation cases; the modal JS test covers bilingual switching, selection, saving, errors, Escape and focus restoration. Fixed dotted-key JSON validation assertions to match Laravel's error structure. TypeScript, full JS suite (174/174), dedicated modal test, production build and full ESLint (0 errors, 4 existing hook warnings) passed. PHP-WASM syntax passed for the edited tests; `php artisan test` returned `php: command not found`, and `./vendor/bin/pint --test` returned `No such file or directory`. These are not Laravel/Pint test passes. Neither migration was run. The plan's absolute zero-extra-public-query criterion remains unmet/unverified in the bump-only/first variant-image cases noted above; runtime SQL/query counts, MySQL concurrent stock and idempotency, and real browser/mobile/screen-reader behavior also remain outstanding. Preserve this plan until the user approves removal after reviewing these gaps.

**Verification handoff (on an isolated PHP 8.3+ environment with Composer dependencies):**
1. Run `php artisan test tests/Feature/LandingPageFunnelFoundationTest.php tests/Feature/LandingPageFunnelCheckoutTest.php tests/Feature/LandingPageFunnelRenderingTest.php tests/Feature/LandingPageFunnelAdminTest.php tests/Feature/MultipleLandingPagesTest.php tests/Feature/CodCheckoutTest.php tests/Feature/IncompleteOrderTest.php tests/Feature/PublicLandingPageTest.php` and `./vendor/bin/pint --test`.
2. Verify actual SQLite/MySQL query execution and compare public query counts across no-bump, bump-only and first-variant-image pages; address the zero-extra-query acceptance gap before declaring it satisfied.
3. Use genuinely parallel MySQL requests to verify same-variant and bump stock contention, idempotent replay and cancellation restock; run real desktop/mobile keyboard and screen-reader checks.
4. After backup and deployment preflight, apply normal additive migrations (`2026_12_16_000002` and `2026_12_16_000003`); no destructive reset was performed here.
