# Page Builder Premium Block Upgrade Blueprint (AI Agent Handoff Spec)

> **Purpose:** This document contains a verified Senior UI/UX & Frontend Architecture Audit of the Landing Commerce Page Builder (`resources/js/Builder/`, `app/Modules/PageBuilder/`, `resources/views/builder/blocks/`) and an exact, phase-gated engineering specification. Any AI coding agent reading this file must execute phases sequentially, verify every phase via automated tests + build before moving to the next, and maintain 100% backward compatibility with existing saved AST revisions.

---

## 1. Non-Negotiable Architecture & Security Constraints

1. **Follow `AGENTS.md` Strictly:**
   - Single-tenant architecture only. No `tenant_id` or SaaS multi-tenancy patterns.
   - **Zero raw HTML / arbitrary JS:** Every new prop, variant, or surface option must pass `PageAstValidator.php`. Prohibit `javascript:`, `data:`, `vbscript:`, inline event handlers, `expression()`, `@import`, `position: fixed` overlays (except allowlisted `StickyBarBlock` / `FloatingChatBlock`), and `z-index > 50`.
   - **Strict TypeScript (`zero any` policy):** Update explicit interfaces in `resources/js/types/builder.ts` before using any new prop or variant.
   - **PHP Strict Types & Pint:** Keep `declare(strict_types=1);` in PHP files and verify with `php vendor/bin/pint --test`.
2. **100% Backward Compatibility for Existing Saved Pages:**
   - Existing `landing_page_revisions.ast_content` JSON rows in production databases will NOT have new props (e.g., `designVariant`, `surfaceStyle`, `eyebrowText`).
   - All renderers (both React `.tsx` and Blade `.blade.php`) MUST provide safe defaults when new props are missing or `undefined` so existing merchant pages continue rendering cleanly without errors or broken layouts.
3. **Dual-Renderer Parity (React Canvas === Published Blade HTML):**
   - Editor Canvas renders `resources/js/Builder/blocks/*.tsx`.
   - Public published landing pages render `resources/views/builder/blocks/*.blade.php` via `App\Modules\PageBuilder\Services\BlockRendererService` and `resources/views/landing-page/show.blade.php`.
   - **Every visual change made to a React block MUST be mirrored identically in its matching Blade template** (markup structure, spacing, icons, badges, colors, and responsive breakpoints).
4. **Never Invent Test Results:** Execute every check (`php artisan test`, `node --test`, `npm run type-check`, `npm run build`, `php vendor/bin/pint --test`) after your final edit in each phase.

---

## 2. Verified Code Audit Findings (Root Causes of Plain/Simple Block UI)

| # | Root Cause | Verified Evidence in Codebase | Impact on Merchant UX |
|---|---|---|---|
| **1** | **Flat Visual Monotony ("White Card Grid Everywhere")** | `BenefitsGridBlock.tsx`, `ReviewsBlock.tsx`, `StatsCounterBlock.tsx`, `StepsTimelineBlock.tsx`, `OfferBundleBlock.tsx`, `DeliveryPaymentBlock.tsx`, `DeliveryReturnPolicyBlock.tsx` repeat the exact same `bg-white rounded-2xl border border-slate-200 p-6 shadow-sm` container. | Stacking 4–6 blocks makes the landing page look like plain developer wireframes instead of a curated high-converting storefront. |
| **2** | **Blank / Uninspiring Defaults on Block Insert** | In `BlockRegistry.php`: `HeroBlock` sets `imageUrl => ''` and `showImagePlaceholder => false` (`HeroBlock.tsx` line 19 collapses split media into centered plain text). `DeliveryPaymentBlock`, `ProductSpecificationsBlock`, `SizeGuideBlock`, `BusinessContactBlock`, `FooterBlock`, `ImageGalleryBlock` insert empty fields (`''` / `[]`) showing instructional placeholder hints. `AccordionBlock` uses `'Title'` / `'Accordion Item 1'`; `IconListBlock` uses `'List Item 01'`. | When a merchant drags a block onto the canvas, it immediately looks empty, broken, or overly basic. |
| **3** | **Language & Copy Split Across Default Blocks** | Older blocks (`HeroBlock`, `BenefitsGridBlock`, `ReviewsBlock`, `FaqBlock`, `CountdownTimerBlock`, `HeadingBlock`, `TextBlock`) default to generic English copy, whereas newer blocks (`OfferBundleBlock`, `ComparisonTableBlock`, `StepsTimelineBlock`, `GuaranteeBannerBlock`, `PriceBoxBlock`, `StatsCounterBlock`) default to rich Bangladeshi e-commerce Bengali copy. | Mixing default blocks creates jarring copy, font-weight, and tone mismatch on the same page. |
| **4** | **Dual-Renderer Drift (React vs. Blade)** | `ReviewsBlock.tsx` places stars *above* the heading on white cards (`bg-white border-gray-100`), whereas `reviews.blade.php` places stars *below* the heading on gray cards (`bg-slate-50 border-slate-200/80` inside `bg-white`). `FaqBlock.tsx` shows a `HelpCircle` icon badge above the title, whereas `faq.blade.php` omits the icon badge and forces `bg-slate-50 border-t border-slate-200`. React blocks use container queries (`@min-[640px]:`), while several Blade blocks (`hero.blade.php`, `benefits-grid.blade.php`, `reviews.blade.php`, `offer-bundle.blade.php`) use viewport queries (`sm:`, `md:`, `lg:`). | Live published pages do not faithfully match what the merchant designed in the Builder Canvas (especially at tablet/narrow container widths). |
| **5** | **Disconnected Theme Tokens** | `resources/css/app.css` defines `--color-page`, `--color-surface`, `--color-soft`, `--color-brand`, `--color-cta`, `--font-serif`, `--font-sans`, yet `BlockRegistry.php` hardcodes `#16a34a`, `#0f172a`, `#f8fafc`, `#e2e8f0` across almost all blocks, and `LandingPageBuilderController.php` only forwards a single `$themePrimaryColor`. | Changing the active store theme preset does not naturally harmonize Page Builder blocks. |
| **6** | **Weak Hierarchy, Proportions & Missing Design Variants** | `FaqBlock.tsx` and `faq.blade.php` stretch questions across `max-w-7xl` (1280px!). `ComparisonTableBlock` only renders a standard HTML `<table>`. `PriceBoxBlock` only renders large red text + strikethrough. Almost zero blocks offer modern **Style Presets / Visual Variants** (e.g., *Editorial Split*, *Spotlight Dark*, *Elevated Card*, *Soft Gradient*) in the Inspector. | Merchants cannot easily switch a block's visual aesthetic without manually hacking dozens of CSS margin/border inputs. |

---

## 3. Target Design System for Page Builder Blocks

Apply these consistent senior UI/UX standards across all upgraded blocks:

1. **Typographic Hierarchy (3-Layer Header Pattern):**
   - Optional **Eyebrow Pill / Kicker** (`text-[11px] font-bold uppercase tracking-[0.14em] px-3 py-1 rounded-full`, tinted with `color-mix(in srgb, var(--lc-accent) 12%, transparent)`).
   - **Display Heading** (`text-2xl @min-[640px]:text-3xl @min-[1024px]:text-4xl font-extrabold tracking-tight leading-[1.15]` with responsive scaling; supports optional serif display pairing via `font-serif` when a preset uses editorial tone).
   - **Subtitle / Lead** (`text-sm @min-[640px]:text-base text-slate-600 leading-relaxed max-w-2xl`).
2. **Surface & Depth Rhythm (Break the White-Box Fatigue):**
   - Introduce clean semantic surface presets (`surfaceStyle?: 'light' | 'soft' | 'tinted' | 'dark'`) where safe & appropriate:
     - `light`: clean `#ffffff` canvas with crisp subtle borders (`border-slate-200/80`) and layered ambient shadows.
     - `soft`: warm neutral backdrop (`#faf7f2` / `#f8fafc`) lifting crisp white inner cards.
     - `tinted`: soft `color-mix` radial/linear gradient backdrop tied to block `accentColor`.
     - `dark`: high-contrast luxury slate (`#0f172a` -> `#020617`) with subtle top hairline border (`border-white/10`), crisp white headings, muted `text-slate-300` body, and glowing CTA accent.
3. **Interactive Micro-Polish (CSS-Only, Zero Heavy JS):**
   - Smooth card elevation on hover (`transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg`).
   - Subtle top/left accent indicators, numbered watermarks (`01`, `02`...) on steps, verified buyer avatars/initials pills on reviews, and clean CSS transitions on interactive accordions.
   - Touch-friendly CTA spacing (`min-h-11`), sharp mobile readability, and proper `overflow-hidden` / `break-words` guards so long Bengali words never cause horizontal overflow.
4. **Universal Theme CSS Custom Properties in `show.blade.php` & Canvas Surface:**
   - Inject `:root` tokens on both the Builder Canvas wrapper and `resources/views/landing-page/show.blade.php`:
     `--lc-primary`, `--lc-primary-soft`, `--lc-surface`, `--lc-page-bg`, `--lc-ink`, `--lc-muted`, `--lc-heading-font`, `--lc-body-font`.

---

## 4. Phased Implementation Plan

> **Important:** Execute one phase at a time. Run all checks listed at the end of each phase before starting the next phase.

---

### Phase 1: Design Token Layer, Dual-Renderer Parity Sync & Validator Foundations

**Goal:** Synchronize CSS design tokens, align React vs. Blade structural/breakpoint parity on existing drift points, and establish clean validator support for new additive styling props (`designVariant`, `surfaceStyle`, `eyebrowText`).

1. **Read & Inspect First:**
   - `app/Modules/Settings/Services/SettingsService.php` (around `resolveBuilderPrimaryColor()` and `STOREFRONT_COLOR_DEFAULTS`)
   - `app/Modules/PageBuilder/Controllers/LandingPageBuilderController.php`
   - `app/Modules/PageBuilder/Services/PageAstValidator.php`
   - `resources/views/landing-page/show.blade.php`
   - `resources/js/Builder/components/Canvas.tsx`
2. **Backend & Token Sync:**
   - Extend `SettingsService` / `LandingPageBuilderController` to pass active theme palette tokens (`primaryColor`, `brandColor`, `ctaColor`, `pageBgColor`, `surfaceColor`, `headingFont`) alongside `$themePrimaryColor` into `Editor.tsx` and `show.blade.php` (keeping `BlockRegistry::getAllBlockDefinitions(?string $themePrimaryColor = null)` backward-compatible for any callers/tests passing 1 argument).
   - Print `--lc-*` CSS custom properties in both `resources/views/landing-page/show.blade.php` and the Builder preview surface wrapper in `Canvas.tsx`.
3. **AST Validation (`PageAstValidator.php`):**
   - Explicitly validate optional new UI props across blocks using strict allowlists:
     - `designVariant`: string allowlist per block (safe alphanumeric/hyphen pattern `/^[a-z0-9-]{1,40}$/`).
     - `surfaceStyle`: `in_array($val, ['light', 'soft', 'tinted', 'dark'], true)`.
     - `eyebrowText`: plain safe string (`max 80 chars`, checked via `assertSafeString`).
4. **TypeScript Types (`resources/js/types/builder.ts`):**
   - Add `export type BlockSurfaceStyle = 'light' | 'soft' | 'tinted' | 'dark';` and typed `designVariant` unions + `eyebrowText?: string` + `surfaceStyle?: BlockSurfaceStyle` to the relevant block prop interfaces.
5. **Phase 1 Parity Fix (Close Immediate Known Drifts):**
   - Sync `FaqBlock.tsx` and `resources/views/builder/blocks/faq.blade.php` (same header icon treatment, `max-w-3xl` centered container instead of overly wide `max-w-7xl`, consistent borders/padding).
   - Sync `ReviewsBlock.tsx` and `resources/views/builder/blocks/reviews.blade.php` (consistent star placement, card surface, verified badge, and summary block).
   - Audit container vs viewport classes so Blade templates inside `@container` or responsive wrappers render cleanly across mobile, tablet, and desktop.
6. **Phase 1 Verification:**
   - `php vendor/bin/pint --test` on modified PHP files
   - `php artisan test tests/Feature/AstSecurityTest.php tests/Feature/PageAstValidatorStyleTest.php tests/Feature/BlockComponentLibraryTest.php tests/Feature/BlockRendererResponsiveTest.php`
   - `npm run type-check`

---

### Phase 2: Rich, Cohesive Ready-to-Use Defaults (`BlockRegistry.php` & `sectionPresets.ts`)

**Goal:** Ensure that dropping ANY single block or Section Preset onto the canvas immediately looks like a polished, high-converting Bangladeshi e-commerce section — never an empty box or English developer placeholder.

1. **Upgrade `BlockRegistry::getDefaultProps()` & `getDefaultStyles()`:**
   - **`HeroBlock`:**
     - Set `showImagePlaceholder => true` (and/or use an attractive crisp product-showcase frame with floating badge/trust elements when `imageUrl` is empty instead of collapsing or showing a dull wireframe box).
     - Add default `eyebrowText` / rich Bangladeshi e-commerce copy aligned with the store's language, clear `trustNote => 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি • ৭ দিনের সহজ রিপ্লেসমেন্ট'`, refined `headline` / `subheadline` rhythm, and `designVariant => 'editorial-split'`.
   - **`AccordionBlock` / `IconListBlock` / `HeadingBlock` / `TextBlock` / `FaqBlock` / `BenefitsGridBlock` / `ReviewsBlock`:**
     - Replace generic `'Title'`, `'Accordion Item 1'`, `'List Item 01'`, and stiff starter text with realistic, clean conversion-focused copy + crisp styling defaults (balanced `paddingTop: '56px'`, `paddingBottom: '56px'`, subtle surface contrast so adjacent blocks separate naturally).
   - **Prevent "Empty Skeleton" Look in Commerce Info Blocks:**
     - For `DeliveryPaymentBlock`, `ProductSpecificationsBlock`, `SizeGuideBlock`, `DeliveryReturnPolicyBlock`, ensure editor preview states and sensible default descriptions/specs render cleanly (Wait: verify existing tests in `tests/Feature/SectionPresetsTest.php` or `tests/js/section-presets*.test.mjs`, `delivery-payment-block.test.mjs`, `product-specifications-block.test.mjs`, `size-guide-block.test.mjs`, `delivery-return-policy-block.test.mjs` FIRST so you do NOT break tests that intentionally assert empty defaults or `"no invented product claims"` in `sectionPresets.ts`!).
     - **CRITICAL GUARDRAIL CHECK:** Read `tests/js/section-presets.test.mjs`, `tests/js/delivery-payment-block.test.mjs`, `tests/js/product-specifications-block.test.mjs`, `tests/js/delivery-return-policy-block.test.mjs`, `tests/js/size-guide-block.test.mjs`, and `tests/js/footer-block.test.mjs` before changing defaults for those 6 blocks! For those blocks, improve the **visual presentation/design framing** (cards, icons, typography, accent surfaces, refined editor hint pills) rather than inventing false merchant claims if tests enforce non-fabricated text.
2. **Phase 2 Verification:**
   - `php artisan test tests/Feature/BlockComponentLibraryTest.php tests/Feature/BuilderUiContractTest.php tests/Feature/VisualEditorTest.php`
   - `node --test tests/js/section-presets.test.mjs tests/js/section-presets-sidebar.test.mjs tests/js/delivery-payment-block.test.mjs tests/js/delivery-return-policy-block.test.mjs tests/js/product-specifications-block.test.mjs tests/js/size-guide-block.test.mjs tests/js/footer-block.test.mjs`

---

### Phase 3: Tier-1 High-Impact Conversion Blocks Premium Redesign

**Goal:** Give the top 5 revenue-driving blocks modern visual variants, depth, and clean Inspector controls in both React (`.tsx`) and Blade (`.blade.php`).

1. **`HeroBlock` (`HeroBlock.tsx` + `hero.blade.php` + `ContentAndMediaInspectors.tsx`):**
   - Add `designVariant`:
     - `'editorial-split'` (Default — refined 12-col split, gradient halo/spotlight behind product frame, floating verified badge/trust bar, crisp serif/sans hierarchy, secondary outline CTA).
     - `'spotlight-dark'` (Dark obsidian gradient `#0f172a` -> `#091e1a` with subtle radial glow, glassmorphic eyebrow badge, crisp white display headline, high-contrast orange/emerald CTA glow).
     - `'centered-minimal'` (Clean editorial centered layout with balanced `max-w-3xl`, crisp badge, dual CTAs, trust pill row).
     - `'immersive-banner'` (Full-bleed background image with rich multi-stop scrim gradient so text always passes WCAG AA contrast).
   - **Media Frame Polish:** Replace plain dashed gray placeholder (`border-dashed bg-slate-100`) with a subtle designer studio frame in the editor and clean fallback styling on empty media.
2. **`OfferBundleBlock` (`OfferBundleBlock.tsx` + `offer-bundle.blade.php` + `PremiumCommerceInspectors.tsx`):**
   - Add `designVariant`:
     - `'spotlight-cards'` (Default — highlighted package gets dark/accent header band or soft tinted surface, floating top `"সবচেয়ে জনপ্রিয়"` crown pill overlapping card top border cleanly, crisp savings badge, dashed separator before features, glowing CTA button).
     - `'clean-horizontal'` (Wide stacked selection cards on desktop/mobile — great for 2–3 bundles above COD checkout).
     - `'dark-luxury'` (Rich dark highlighted card against clean light sibling cards).
3. **`PriceBoxBlock` (`PriceBoxBlock.tsx` + `price-box.blade.php` + `PremiumCommerceInspectors.tsx`):**
   - Upgrade `'card'` layout and add `'ticket'` / `'banner'` style variant: tabular numbers (`tabular-nums`), crisp discount percentage pill with subtle pulse/border, urgency delivery pill icon, and clean alignment with surrounding blocks.
4. **`ProductSelectorBlock` & `ButtonBlock`:**
   - Polish `ProductSelectorBlock.tsx` / `product-selector.blade.php` card framing (elevation, cleaner price/discount hierarchy, sharper variant swatch active ring, crisp stock/trust micro-copy).
   - Upgrade `ButtonBlock.tsx` / `button.blade.php` with `'pill-glow'` and `'soft-glass'` visual polish, subtle sheen hover transition, and cleaner subtext rendering.
5. **Phase 3 Verification:**
   - Add/update tests verifying all new `designVariant` options render safely in both React (`node --test`) and Blade (`php artisan test`).
   - Run `npm run type-check`, `npm run build`, `php artisan test`.

---

### Phase 4: Tier-2 Trust, Social Proof, Process & Info Blocks Redesign

**Goal:** Eliminate the repetitive plain-box aesthetic across all remaining content, marketing, and trust blocks, adding distinct layout/visual variants and synced React + Blade styling.

1. **Social Proof Blocks:**
   - **`ReviewsBlock` (`ReviewsBlock.tsx` + `reviews.blade.php`):**
     - Add `designVariant`: `'verified-cards'` (author avatar circle with initials, verified green checkmark pill, subtle quote watermark, balanced shadow), `'quote-wall'` (masonry/editorial quote border highlight), `'compact-strip'`.
   - **`TestimonialBlock` (`TestimonialBlock.tsx` + `testimonial.blade.php`):**
     - Refine spotlight quote framing, smoother active dot indicator (pill width transition on active dot), crisp quote emblem, and surface contrast (`surfaceStyle`).
   - **`ComparisonTableBlock` (`ComparisonTableBlock.tsx` + `comparison-table.blade.php`):**
     - Add `designVariant`: `'elevated-columns'` (Default — "আমাদের প্রোডাক্ট" column visually lifted with `ring-2` / subtle shadow, top rounded crown badge `"সেরা পছন্দ"`, green check pills vs soft muted slate/rose `X` pills) alongside the clean `'classic-table'` option.
   - **`StatsCounterBlock` (`StatsCounterBlock.tsx` + `stats-counter.blade.php`):**
     - Add `surfaceStyle` (`'light' | 'soft' | 'tinted' | 'dark'`), optional icon/top accent bar per metric, and `tabular-nums` oversized display numerals.
2. **Process, Urgency & Trust Blocks:**
   - **`BenefitsGridBlock` (`BenefitsGridBlock.tsx` + `benefits-grid.blade.php`):**
     - Add `'bento-soft'` / `'accent-top'` / `'glass'` feel: softer tinted icon badges (`bg-primary-50 ring-1 ring-primary-200/60`), subtle card hover lift, tighter title/description contrast.
   - **`StepsTimelineBlock` (`StepsTimelineBlock.tsx` + `steps-timeline.blade.php`):**
     - Upgrade horizontal desktop layout with connecting dashed/gradient connector line between step numbers, large subtle watermark number (`01`–`04`) in top-right corner of each card, and sleek vertical timeline connector.
   - **`FaqBlock` (`FaqBlock.tsx` + `faq.blade.php`):**
     - Add `layout?: 'centered' | 'split'`:
       - `'centered'`: Constrained to `max-w-3xl` (no more 1280px stretched accordions!), active item gets soft accent border + subtle tint, rotating chevron inside a round pill.
       - `'split'`: Sticky left column (eyebrow + heading + subtitle + WhatsApp/help card) + right column FAQ list (`grid-cols-1 lg:grid-cols-12`).
   - **`GuaranteeBannerBlock` (`GuaranteeBannerBlock.tsx` + `guarantee-banner.blade.php`):**
     - Add subtle double-ring badge emblem, diagonal/radial soft gradient card background, and crisp divider before guarantee highlights.
   - **`CountdownTimerBlock` (`CountdownTimerBlock.tsx` + `countdown-timer.blade.php`):**
     - Add `designVariant`: `'clean-pill'` / `'flip-cards'` / `'dark-urgency'` (tabular monospace digits, subtle inner top highlight, refined spacing instead of harsh all-pink box).
   - **`WhatsAppCallCtaBlock`, `AnnouncementBarBlock`, `StickyBarBlock`, `FloatingChatBlock`:**
     - Refine icon/badge alignment, modern glassmorphic sticky bar option (`backdrop-blur-md`), and consistent mobile touch targets (`min-h-11`).
3. **Structured Info & Media Blocks:**
   - **`ImageTextBlock`, `DeliveryPaymentBlock`, `ProductSpecificationsBlock`, `DeliveryReturnPolicyBlock`, `SizeGuideBlock`, `FooterBlock`:**
     - Migrate inline `<style>` grids where inconsistent or wrap cleanly in matching polished surfaces: clean section eyebrow/accent rule, icon headers in `DeliveryPaymentBlock` & `DeliveryReturnPolicyBlock`, zebra-striped sleek rounded specs table in `ProductSpecificationsBlock`, refined dark footer columns & bottom legal bar in `FooterBlock`.
     - Replace gray `"Add image"` rectangle in `ImageTextBlock` with a crisp studio placeholder card (icon + subtle grid background + clear action label).
4. **Templates Sync (`resources/js/Builder/templates/landingPageTemplates.ts`):**
   - Update the 5 starter landing page templates (`single-product-cod-funnel`, `fashion-combo-pack`, `cosmetics-beauty-cod`, `electronics-gadget-cod`, `multi-product-catalog`) to use the upgraded `designVariant` & `surfaceStyle` combinations (e.g., `HeroBlock` + alternating `soft`/`light`/`tinted`/`dark` sections) so newly created template pages immediately showcase the premium system!
   - Check `tests/js/template-live-preview.test.mjs` and `tests/js/landing-pages-language.test.mjs` to ensure template tests stay green.
5. **Phase 4 Final Verification:**
   - `php vendor/bin/pint --test` (all modified PHP files)
   - `php artisan test` (full PageBuilder & Storefront test suites)
   - `node --test tests/js/*.test.mjs` (especially `block-inspector`, `section-presets`, `responsive-styles`, `inline-editing`, `template-live-preview`)
   - `npm run type-check`
   - `npm run build`
   - Visual verification in browser on both **Builder Editor Canvas** (Desktop / Tablet / Mobile viewports) AND **Published Live URL** (`/p/{slug}`) across light/dark/soft variants to confirm zero CSS drift and zero mobile horizontal overflow.

---

## 5. Exact Files Reference Map

- **Schema & Validator:**
  - `resources/js/types/builder.ts`
  - `app/Modules/PageBuilder/Services/BlockRegistry.php`
  - `app/Modules/PageBuilder/Services/PageAstValidator.php`
  - `app/Modules/PageBuilder/Services/BlockRendererService.php`
  - `app/Modules/PageBuilder/Controllers/LandingPageBuilderController.php`
  - `resources/views/landing-page/show.blade.php`
- **Builder Core & Templates:**
  - `resources/js/Builder/styleSystem.ts`
  - `resources/js/Builder/presets/sectionPresets.ts`
  - `resources/js/Builder/templates/landingPageTemplates.ts`
  - `resources/js/Builder/components/Canvas.tsx`
  - `resources/js/Builder/components/inspector/*`
- **Block Pairs (React Editor + Public Blade — MUST always stay in sync):**
  - `resources/js/Builder/blocks/<BlockName>.tsx` <-> `resources/views/builder/blocks/<block-name>.blade.php`
- **Critical Test Suites to Keep Green:**
  - Backend: `tests/Feature/AstSecurityTest.php`, `tests/Feature/PageAstValidatorStyleTest.php`, `tests/Feature/BlockComponentLibraryTest.php`, `tests/Feature/BlockRendererResponsiveTest.php`, `tests/Feature/BuilderUiContractTest.php`, `tests/Feature/PublicLandingPageTest.php`, `tests/Feature/NestedContainerRenderingTest.php`
  - Frontend: `tests/js/section-presets.test.mjs`, `tests/js/responsive-styles.test.mjs`, `tests/js/template-live-preview.test.mjs`, `tests/js/delivery-payment-block.test.mjs`, `tests/js/product-specifications-block.test.mjs`, `tests/js/delivery-return-policy-block.test.mjs`, `tests/js/size-guide-block.test.mjs`, `tests/js/footer-block.test.mjs`, `tests/js/image-text-block.test.mjs`

---

## 6. Copy-Paste Prompt for Next AI Coding Agent

```text
Read `AGENTS.md` and `PAGE_BUILDER_UPGRADE_SPEC.md` carefully.
Execute the Page Builder Premium Block Upgrade strictly phase by phase (Phase 1 -> Phase 2 -> Phase 3 -> Phase 4).
Rules:
1. Before editing any block or default props, read the matching existing React `.tsx`, Blade `.blade.php`, Inspector component, `PageAstValidator.php`, and existing `.test.mjs` / Pest tests so zero existing contracts or security checks break.
2. Keep React Editor blocks and public Blade blocks 100% visually synchronized, and keep all new props strictly optional with safe defaults for backward compatibility with saved AST revisions.
3. After completing each phase, run Pint (`BypassSandbox: true`), the relevant Pest (`BypassSandbox: true`) & `node --test` checks (`BypassSandbox: false`), `npm run type-check`, and `npm run build`. Report exact verified terminal results before moving to the next phase.
Start with Phase 1 now.
```
