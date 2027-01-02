<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Actions\DuplicateLandingPageAction;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Requests\StoreLandingPageRequest;
use App\Modules\PageBuilder\Requests\UpdateLandingPageRequest;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\PageBuilder\Services\PrimaryProductFromAst;
use App\Modules\PageBuilder\Support\AdminAstValidation;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    use AdminValidationLanguage;

    /**
     * Display a listing of all landing pages.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('manage-landing-pages');

        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));

        $query = LandingPage::query()
            ->with(['product:id,title,slug,regular_price,sale_price'])
            ->withCount(['revisions', 'orders', 'incompleteOrders'])
            ->withSum(['orders as orders_revenue' => fn ($q) => $q->whereNotIn('status', ['cancelled', 'returned', 'spam'])], 'total')
            ->orderByDesc('updated_at');

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (in_array($status, ['published', 'draft', 'archived'], true)) {
            $query->where('status', $status);
        }

        $landingPages = $query->paginate(15)->withQueryString();

        $products = Product::where('status', 'active')
            ->select(['id', 'title', 'slug', 'regular_price', 'sale_price'])
            ->with([
                'variants:id,product_id,name,regular_price,sale_price,stock_quantity,manage_stock',
                'primaryImage',
                'images',
            ])
            ->orderBy('title')
            ->get();

        $settingsService = app(SettingsService::class);

        return Inertia::render('Admin/LandingPages/Index', [
            'landingPages' => $landingPages,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'products' => $products,
            'blockDefinitions' => BlockRegistry::getAllBlockDefinitions($settingsService->resolveBuilderPrimaryColor()),
            'shippingMethods' => ShippingMethod::active()->select(['id', 'name', 'rate'])->orderBy('sort_order')->orderBy('id')->get(),
            'paymentMethods' => PaymentMethod::forCheckout()->select(['id', 'code', 'name'])->get(),
            'funnelDefaults' => LandingPageFunnelConfig::defaults(),
        ]);
    }

    /** Save only validated, server-sanitized funnel configuration. */
    public function updateFunnel(LandingPage $landingPage, Request $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        $bn = $this->usesBengaliAdminLanguage($request);
        $customShipping = $request->input('shipping_mode') === 'custom_methods';
        $customPayment = $request->input('payment_mode') === 'custom_methods';
        $bumpEnabled = $request->boolean('order_bump.enabled');
        $upsellEnabled = $request->boolean('upsell.enabled');
        $payload = $request->all();
        foreach (['order_bump', 'upsell'] as $offer) {
            if (is_array($payload[$offer] ?? null) && is_string($payload[$offer]['offer_price'] ?? null)) {
                $trimmedOffer = trim($payload[$offer]['offer_price']);
                $payload[$offer]['offer_price'] = $trimmedOffer === '' ? null : $trimmedOffer;
            }
        }
        $validator = Validator::make($payload, [
            'product_id' => ['sometimes', 'nullable', 'integer', Rule::exists('products', 'id')],
            'product_ids' => ['sometimes', 'nullable', 'array', 'max:100'],
            'product_ids.*' => ['integer', 'min:1', 'distinct', Rule::exists('products', 'id')],
            'checkout_product_source' => ['sometimes', 'nullable', Rule::in(['block_default', 'linked', 'widgets'])],
            'product_selection_mode' => ['sometimes', 'nullable', Rule::in(['block_default', 'single', 'multiple'])],
            'shipping_mode' => ['required', Rule::in(['global', 'free', 'custom_methods'])],
            'free_shipping_label' => ['nullable', 'string', 'max:120'],
            'shipping_method_ids' => [$customShipping ? 'required' : 'present', 'array', 'max:100', ...($customShipping ? ['min:1'] : [])],
            'shipping_method_ids.*' => ['integer', 'min:1', 'distinct', ...($customShipping ? [Rule::exists('shipping_methods', 'id')->where('is_active', true)->whereNull('deleted_at')] : [])],
            'payment_mode' => ['required', Rule::in(['global', 'cod_only', 'custom_methods'])],
            'payment_method_codes' => [$customPayment ? 'required' : 'present', 'array', 'max:100', ...($customPayment ? ['min:1'] : [])],
            'payment_method_codes.*' => ['string', 'max:50', 'regex:/\A[a-z0-9][a-z0-9_-]*\z/', 'distinct', ...($customPayment ? [Rule::exists('payment_methods', 'code')->where('is_active', true)->whereNull('deleted_at')] : [])],
            'order_bump' => ['required', 'array:enabled,product_id,variant_id,badge_text,headline,description,offer_price,highlight_color'],
            'order_bump.enabled' => ['required', 'boolean'],
            'order_bump.product_id' => [$bumpEnabled ? 'required' : 'nullable', 'integer', 'min:1'],
            'order_bump.variant_id' => [$bumpEnabled ? 'required' : 'nullable', 'integer', 'min:1'],
            'order_bump.badge_text' => ['nullable', 'string', 'max:80'],
            'order_bump.headline' => ['nullable', 'string', 'max:160'],
            'order_bump.description' => ['nullable', 'string', 'max:500'],
            'order_bump.offer_price' => $bumpEnabled
                ? ['nullable', 'regex:/\A(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?\z/']
                : ['nullable', 'string', 'max:32'],
            'order_bump.highlight_color' => ['required', 'string', 'regex:/\A#[a-f0-9]{6}\z/i'],
            'upsell' => ['sometimes', 'array:enabled,product_id,variant_id,headline,description,offer_price'],
            'upsell.enabled' => ['required_with:upsell', 'boolean'],
            'upsell.product_id' => [$upsellEnabled ? 'required' : 'nullable', 'integer', 'min:1'],
            'upsell.variant_id' => [$upsellEnabled ? 'required' : 'nullable', 'integer', 'min:1'],
            'upsell.headline' => ['nullable', 'string', 'max:160'],
            'upsell.description' => ['nullable', 'string', 'max:500'],
            'upsell.offer_price' => $upsellEnabled
                ? ['nullable', 'regex:/\A(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?\z/']
                : ['nullable', 'string', 'max:32'],
            'thank_you' => ['required', 'array:custom_title,custom_message,whatsapp_button_text,whatsapp_message_prefix'],
            'thank_you.custom_title' => ['nullable', 'string', 'max:160'],
            'thank_you.custom_message' => ['nullable', 'string', 'max:2000'],
            'thank_you.whatsapp_button_text' => ['nullable', 'string', 'max:120'],
            'thank_you.whatsapp_message_prefix' => ['nullable', 'string', 'max:500'],
        ], $this->adminValidationMessages($request), $bn ? [
            'product_id' => 'সংযুক্ত পণ্য', 'product_ids' => 'সংযুক্ত পণ্যসমূহ', 'product_ids.*' => 'সংযুক্ত পণ্য',
            'shipping_mode' => 'Shipping পদ্ধতি', 'shipping_method_ids' => 'Shipping তালিকা', 'shipping_method_ids.*' => 'Shipping পদ্ধতি',
            'payment_mode' => 'Payment পদ্ধতি', 'payment_method_codes' => 'Payment তালিকা', 'payment_method_codes.*' => 'Payment পদ্ধতি',
            'order_bump.product_id' => 'Order Bump পণ্য', 'order_bump.variant_id' => 'Order Bump ভ্যারিয়েন্ট',
            'order_bump.offer_price' => 'Offer Price', 'order_bump.highlight_color' => 'Highlight Color',
            'upsell.product_id' => 'Upsell পণ্য', 'upsell.variant_id' => 'Upsell ভ্যারিয়েন্ট', 'upsell.offer_price' => 'Upsell-এর অফার মূল্য',
            'thank_you.custom_title' => 'শিরোনাম', 'thank_you.custom_message' => 'বার্তা',
        ] : []);
        $checkOffer = function ($validator, string $offer, bool $enabled) use ($request, $payload, $bn): void {
            if (! $enabled || $validator->errors()->has("{$offer}.product_id") || $validator->errors()->has("{$offer}.variant_id")) {
                return;
            }
            $variant = ProductVariant::query()->with('product')->whereKey((int) $request->input("{$offer}.variant_id"))->first();
            if (! $variant || (int) $variant->product_id !== (int) $request->input("{$offer}.product_id") || ! $variant->product || $variant->product->status !== 'active') {
                $validator->errors()->add("{$offer}.variant_id", $bn ? 'সক্রিয় পণ্যের সঠিক ভ্যারিয়েন্ট নির্বাচন করুন।' : 'Choose a variant belonging to the selected active product.');

                return;
            }
            $price = $payload[$offer]['offer_price'] ?? null;
            if ($price !== null && $price !== '' && ! $validator->errors()->has("{$offer}.offer_price")) {
                $toCents = static function (string $amount): int {
                    [$whole, $fraction] = array_pad(explode('.', $amount, 2), 2, '');

                    return (int) $whole * 100 + (int) str_pad($fraction, 2, '0');
                };
                if ($toCents((string) $price) > $toCents((string) ($variant->sale_price ?? $variant->regular_price))) {
                    $validator->errors()->add("{$offer}.offer_price", $bn ? 'Offer Price বর্তমান বিক্রয়মূল্যের বেশি হতে পারবে না।' : 'Offer price cannot exceed the current variant price.');
                }
            }
        };
        $validator->after(function ($validator) use ($checkOffer, $bumpEnabled, $upsellEnabled): void {
            $checkOffer($validator, 'order_bump', $bumpEnabled);
            $checkOffer($validator, 'upsell', $upsellEnabled);
        });
        $validated = $validator->validate();
        // Callers that do not know about the upsell keep the saved one.
        $validated += ['upsell' => $landingPage->funnel_settings['upsell'] ?? []];
        $hasProductField = array_key_exists('product_ids', $validated) || array_key_exists('product_id', $validated);
        $oldProductIds = $landingPage->resolvedProductIds();
        $newProductIds = $hasProductField ? $this->normalizeLinkedProductIds($validated) : $oldProductIds;
        $newPrimaryProductId = $newProductIds[0] ?? null;

        DB::transaction(function () use ($landingPage, $validated, $hasProductField, $oldProductIds, $newProductIds, $newPrimaryProductId): void {
            $updates = ['funnel_settings' => LandingPageFunnelConfig::sanitize($validated)];
            if ($hasProductField) {
                $updates['product_id'] = $newPrimaryProductId;
                $updates['product_ids'] = $newProductIds;
            }
            $landingPage->update($updates);

            if ($hasProductField && $oldProductIds !== $newProductIds) {
                $latestRevision = $landingPage->revisions()->orderByDesc('revision_number')->first();
                if ($latestRevision && is_array($latestRevision->ast_content) && is_array($latestRevision->ast_content['blocks'] ?? null)) {
                    $astContent = $latestRevision->ast_content;
                    $changed = false;
                    $astContent['blocks'] = $this->syncPageProductInBlocks($astContent['blocks'], $oldProductIds, $newProductIds, $changed);
                    if ($changed) {
                        $latestRevision->update(['ast_content' => $astContent]);
                    }
                }
            }
        });

        $message = $bn ? 'ফানেল সেটিংস সংরক্ষিত হয়েছে।' : 'Funnel settings saved.';

        return $request->expectsJson()
            ? response()->json([
                'message' => $message,
                'product_id' => $landingPage->product_id,
                'product_ids' => $landingPage->resolvedProductIds(),
                'funnel_settings' => $landingPage->funnel_settings,
            ])
            : back()->with('success', $message);
    }

    /**
     * Store a newly created landing page with initial compatible AST revision.
     */
    public function store(StoreLandingPageRequest $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $validated = $request->validated();

        $landingPage = DB::transaction(function () use ($validated, $request): LandingPage {
            $isDefault = (bool) ($validated['is_default'] ?? false);
            $productIds = $this->normalizeLinkedProductIds($validated);
            $primaryProductId = $productIds[0] ?? null;

            if ($isDefault) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage = LandingPage::create([
                'product_id' => $primaryProductId,
                'product_ids' => $productIds,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? 'draft',
                'meta_seo' => $validated['meta_seo'] ?? null,
            ]);

            // Generate initial AST document: validate pre-selected template blocks when supplied,
            // otherwise keep drafts empty so Builder offers Template / AI / Blank choices.
            $settings = $validated['settings'] ?? [];
            $hasExplicitPrimary = is_string($settings['primaryColor'] ?? null) && trim((string) $settings['primaryColor']) !== '';
            $templateBlocks = $validated['template_blocks'] ?? null;
            if (is_array($templateBlocks) && $templateBlocks !== []) {
                $candidateAst = [
                    'version' => 1,
                    'settings' => array_merge([
                        'primaryColor' => app(SettingsService::class)->resolveBuilderPrimaryColor(),
                        'primaryColorSource' => $hasExplicitPrimary ? 'custom' : 'theme',
                        'fontFamily' => '',
                        'containerMaxWidth' => '1200px',
                    ], $settings),
                    'blocks' => array_values($templateBlocks),
                ];
                $initialAst = AdminAstValidation::validate(
                    app(PageAstValidator::class),
                    $candidateAst,
                    $this->usesBengaliAdminLanguage($request)
                );
            } else {
                $initialAst = BlockRegistry::generateDefaultAst(
                    $primaryProductId,
                    $settings,
                    null,
                    $productIds
                );

                // Drafts start empty so the builder can offer an explicit choice of
                // template, AI design, or blank canvas. Published-on-create pages
                // retain the existing starter design instead of becoming blank live pages.
                if ($landingPage->status !== 'published') {
                    $initialAst['blocks'] = [];
                }
            }

            $revision = LandingPageRevision::create([
                'landing_page_id' => $landingPage->id,
                'revision_number' => 1,
                'ast_content' => $initialAst,
                'created_by' => $request->user()?->name ?? 'Admin',
            ]);

            if ($landingPage->status === 'published') {
                $landingPage->update(['published_revision_id' => $revision->id]);
            }

            return $landingPage;
        });

        if ($request->boolean('open_builder', false)) {
            return redirect()->route('admin.landing-pages.builder', $landingPage)
                ->with('success', $this->usesBengaliAdminLanguage($request) ? 'ল্যান্ডিং পেজ তৈরি হয়েছে! এবার ব্লক ডিজাইন শুরু করুন।' : 'Landing page created! Start designing your blocks.');
        }

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' সফলভাবে তৈরি হয়েছে।" : "Landing page '{$landingPage->title}' created successfully.");
    }

    /**
     * Copy a landing page and its latest draft into a new unpublished page.
     */
    public function duplicate(LandingPage $landingPage, Request $request, DuplicateLandingPageAction $action): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');
        $bn = $this->usesBengaliAdminLanguage($request);
        $copy = $action->execute($landingPage, $bn ? ' (কপি)' : ' (copy)', $request->user()?->name);

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $bn ? "'{$copy->title}' খসড়া হিসেবে তৈরি হয়েছে: /p/{$copy->slug}।" : "'{$copy->title}' was created as a draft at /p/{$copy->slug}.");
    }

    /**
     * Update the specified landing page details.
     */
    public function update(LandingPage $landingPage, UpdateLandingPageRequest $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $validated = $request->validated();
        $isDefault = (bool) ($validated['is_default'] ?? false);
        $oldProductIds = $landingPage->resolvedProductIds();
        $hasExplicitProductIds = array_key_exists('product_ids', $validated);
        $submittedPrimaryId = ! empty($validated['product_id']) ? (int) $validated['product_id'] : null;
        $legacyPrimaryUnchanged = ! $hasExplicitProductIds && $submittedPrimaryId === ($oldProductIds[0] ?? null);
        $newProductIds = $legacyPrimaryUnchanged
            ? $oldProductIds
            : $this->normalizeLinkedProductIds($validated);
        $newPrimaryProductId = $newProductIds[0] ?? null;

        DB::transaction(function () use ($landingPage, $request, $validated, $isDefault, $oldProductIds, $newProductIds, $newPrimaryProductId): void {
            if ($isDefault && ! $landingPage->is_default) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage->update([
                'product_id' => $newPrimaryProductId,
                'product_ids' => $newProductIds,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? $landingPage->status,
                'meta_seo' => $validated['meta_seo'] ?? $landingPage->meta_seo,
                ...$request->schedule(),
            ]);

            if ($oldProductIds !== $newProductIds) {
                $latestRevision = $landingPage->revisions()->orderByDesc('revision_number')->first();
                if ($latestRevision && is_array($latestRevision->ast_content) && is_array($latestRevision->ast_content['blocks'] ?? null)) {
                    $astContent = $latestRevision->ast_content;
                    $changed = false;
                    $astContent['blocks'] = $this->syncPageProductInBlocks($astContent['blocks'], $oldProductIds, $newProductIds, $changed);
                    if ($changed) {
                        $latestRevision->update(['ast_content' => $astContent]);
                    }
                }
            }

            // If updated to published and published_revision_id is missing, link latest revision
            if ($landingPage->status === 'published' && ! $landingPage->published_revision_id) {
                $latestRevision = $landingPage->revisions()->first();
                if ($latestRevision) {
                    $landingPage->update(['published_revision_id' => $latestRevision->id]);
                }
            }
        });

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' সফলভাবে আপডেট হয়েছে।" : "Landing page '{$landingPage->title}' updated successfully.");
    }

    /**
     * Normalize single `product_id` and multi `product_ids` payload keys into ordered unique positive IDs.
     *
     * @param  array<string, mixed>  $validated
     * @return list<int>
     */
    private function normalizeLinkedProductIds(array $validated): array
    {
        if (array_key_exists('product_ids', $validated) && is_array($validated['product_ids'])) {
            return array_values(array_unique(array_filter(array_map('intval', $validated['product_ids']), static fn (int $id): bool => $id > 0)));
        }

        $single = ! empty($validated['product_id']) ? (int) $validated['product_id'] : 0;

        return $single > 0 ? [$single] : [];
    }

    /**
     * Synchronize landing page linked products onto empty or previously-synced commerce blocks.
     *
     * @param  list<array<string, mixed>>  $blocks
     * @param  list<int>  $oldProductIds
     * @param  list<int>  $newProductIds
     * @return list<array<string, mixed>>
     */
    private function syncPageProductInBlocks(array $blocks, array $oldProductIds, array $newProductIds, bool &$changed): array
    {
        foreach ($blocks as $index => $block) {
            if (! is_array($block)) {
                continue;
            }

            $type = $block['type'] ?? '';
            if (in_array($type, ['ProductSelectorBlock', 'CodCheckoutBlock'], true)) {
                $props = is_array($block['props'] ?? null) ? $block['props'] : [];
                $usePredefined = $type !== 'CodCheckoutBlock' || (($props['usePredefinedProducts'] ?? true) !== false);
                $fallbackAllowed = ($props['usePageProductFallback'] ?? true) !== false;

                $rawIds = ! empty($props['productIds']) && is_array($props['productIds'])
                    ? $props['productIds']
                    : (! empty($props['productId']) ? [$props['productId']] : []);
                $existingIds = array_values(array_filter(array_map('intval', $rawIds), static fn (int $id): bool => $id > 0));

                $isEmptyOrWasSynced = $existingIds === []
                    || ($oldProductIds !== [] && $existingIds === $oldProductIds);

                if ($usePredefined && $fallbackAllowed && $isEmptyOrWasSynced) {
                    $props['productId'] = $newProductIds[0] ?? 0;
                    $props['productIds'] = $newProductIds;
                    $blocks[$index]['props'] = $props;
                    $changed = true;
                }
            }

            if (! empty($block['children']) && is_array($block['children'])) {
                $blocks[$index]['children'] = $this->syncPageProductInBlocks($block['children'], $oldProductIds, $newProductIds, $changed);
            }
        }

        return $blocks;
    }

    /**
     * Publish the landing page after verifying valid AST revision content.
     */
    public function publish(LandingPage $landingPage, Request $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        $request->validate(['revision_id' => ['sometimes', 'required', 'integer', 'min:1']], $this->adminValidationMessages($request), $this->usesBengaliAdminLanguage($request) ? ['revision_id' => 'সংরক্ষিত সংস্করণ'] : []);
        $revision = DB::transaction(function () use ($landingPage, $request) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->expectsJson() && ! $request->has('revision_id')) {
                abort(422, $this->usesBengaliAdminLanguage($request) ? 'প্রকাশের জন্য সংরক্ষিত সংস্করণ নির্বাচন করুন।' : 'Choose the saved revision to publish.');
            }
            if ($request->has('revision_id') && (int) $request->input('revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, $this->usesBengaliAdminLanguage($request) ? 'আরও নতুন খসড়া আছে। প্রকাশের আগে আবার লোড করে যাচাই করুন।' : 'A newer draft exists. Reload and review it before publishing.');
            }
            if (! $latest || ! is_array($latest->ast_content)) {
                abort(422, $this->usesBengaliAdminLanguage($request) ? 'প্রকাশের আগে বৈধ সংস্করণ সংরক্ষণ করুন।' : 'Save a valid revision before publishing.');
            }
            $ast = AdminAstValidation::validate(app(PageAstValidator::class), $latest->ast_content, $this->usesBengaliAdminLanguage($request));
            $updates = ['status' => 'published', 'published_revision_id' => $latest->id];
            $productIds = PrimaryProductFromAst::extractAll($ast['blocks'] ?? []);
            if ($productIds !== []) {
                $updates['product_id'] = $productIds[0];
                $updates['product_ids'] = $productIds;
            }
            $page->update($updates);
            if ($latest->is_autosave) {
                $latest->update(['is_autosave' => false]);
            }

            return $latest;
        });

        if ($request->expectsJson()) {
            return response()->json(['success' => true, 'message' => $this->usesBengaliAdminLanguage($request) ? "সংস্করণ #{$revision->revision_number} প্রকাশিত হয়েছে।" : "Revision #{$revision->revision_number} published.", 'published_revision_id' => $revision->id, 'status' => 'published']);
        }

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' প্রকাশিত হয়েছে: /p/{$landingPage->slug}।" : "Landing page '{$landingPage->title}' is now published and live at /p/{$landingPage->slug}.");
    }

    /**
     * Unpublish the landing page (revert to draft).
     */
    public function unpublish(LandingPage $landingPage, Request $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $landingPage->update([
            'status' => 'draft',
        ]);

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}'-এর প্রকাশনা বন্ধ করে খসড়া করা হয়েছে।" : "Landing page '{$landingPage->title}' unpublished and set to draft.");
    }

    /**
     * Remove the specified landing page and cascade its revisions safely.
     */
    public function destroy(LandingPage $landingPage, Request $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $title = $landingPage->title;

        DB::transaction(function () use ($landingPage): void {
            // Nullify any orders associated with this specific landing page
            Order::where('landing_page_id', $landingPage->id)
                ->update(['landing_page_id' => null]);

            // Database cascade deletes landing_page_revisions for this page only
            $landingPage->delete();
        });

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$title}' ও এর সংস্করণের ইতিহাস মুছে ফেলা হয়েছে।" : "Landing page '{$title}' and its revision history were deleted.");
    }
}
