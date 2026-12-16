<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\Order;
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
            ->with(['variants:id,product_id,name,regular_price,sale_price,stock_quantity,manage_stock'])
            ->orderBy('title')
            ->get();

        return Inertia::render('Admin/LandingPages/Index', [
            'landingPages' => $landingPages,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'products' => $products,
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
        $payload = $request->all();
        if (is_array($payload['order_bump'] ?? null) && isset($payload['order_bump']['offer_price']) && is_string($payload['order_bump']['offer_price'])) {
            $trimmedOffer = trim($payload['order_bump']['offer_price']);
            $payload['order_bump']['offer_price'] = $trimmedOffer === '' ? null : $trimmedOffer;
        }
        $validator = Validator::make($payload, [
            'product_id' => ['sometimes', 'nullable', 'integer', Rule::exists('products', 'id')],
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
            'thank_you' => ['required', 'array:custom_title,custom_message,whatsapp_button_text,whatsapp_message_prefix'],
            'thank_you.custom_title' => ['nullable', 'string', 'max:160'],
            'thank_you.custom_message' => ['nullable', 'string', 'max:2000'],
            'thank_you.whatsapp_button_text' => ['nullable', 'string', 'max:120'],
            'thank_you.whatsapp_message_prefix' => ['nullable', 'string', 'max:500'],
        ], $this->adminValidationMessages($request), $bn ? [
            'product_id' => 'সংযুক্ত পণ্য',
            'shipping_mode' => 'Shipping পদ্ধতি', 'shipping_method_ids' => 'Shipping তালিকা', 'shipping_method_ids.*' => 'Shipping পদ্ধতি',
            'payment_mode' => 'Payment পদ্ধতি', 'payment_method_codes' => 'Payment তালিকা', 'payment_method_codes.*' => 'Payment পদ্ধতি',
            'order_bump.product_id' => 'Order Bump পণ্য', 'order_bump.variant_id' => 'Order Bump ভ্যারিয়েন্ট',
            'order_bump.offer_price' => 'Offer Price', 'order_bump.highlight_color' => 'Highlight Color',
            'thank_you.custom_title' => 'শিরোনাম', 'thank_you.custom_message' => 'বার্তা',
        ] : []);
        $validator->after(function ($validator) use ($request, $payload, $bumpEnabled, $bn): void {
            if (! $bumpEnabled || $validator->errors()->has('order_bump.product_id') || $validator->errors()->has('order_bump.variant_id')) {
                return;
            }
            $variant = ProductVariant::query()->with('product')->whereKey((int) $request->input('order_bump.variant_id'))->first();
            if (! $variant || (int) $variant->product_id !== (int) $request->input('order_bump.product_id') || ! $variant->product || $variant->product->status !== 'active') {
                $validator->errors()->add('order_bump.variant_id', $bn ? 'সক্রিয় পণ্যের সঠিক ভ্যারিয়েন্ট নির্বাচন করুন।' : 'Choose a variant belonging to the selected active product.');
                return;
            }
            $price = $payload['order_bump']['offer_price'] ?? null;
            if ($price !== null && $price !== '' && ! $validator->errors()->has('order_bump.offer_price')) {
                $toCents = static function (string $amount): int {
                    [$whole, $fraction] = array_pad(explode('.', $amount, 2), 2, '');
                    return (int) $whole * 100 + (int) str_pad($fraction, 2, '0');
                };
                if ($toCents((string) $price) > $toCents((string) ($variant->sale_price ?? $variant->regular_price))) {
                    $validator->errors()->add('order_bump.offer_price', $bn ? 'Offer Price বর্তমান বিক্রয়মূল্যের বেশি হতে পারবে না।' : 'Offer price cannot exceed the current variant price.');
                }
            }
        });
        $validated = $validator->validate();
        $hasProductField = array_key_exists('product_id', $validated);
        $oldProductId = $landingPage->product_id ? (int) $landingPage->product_id : null;
        $newProductId = $hasProductField && ! empty($validated['product_id']) ? (int) $validated['product_id'] : null;

        DB::transaction(function () use ($landingPage, $validated, $hasProductField, $oldProductId, $newProductId): void {
            $updates = ['funnel_settings' => LandingPageFunnelConfig::sanitize($validated)];
            if ($hasProductField) {
                $updates['product_id'] = $newProductId;
            }
            $landingPage->update($updates);

            if ($hasProductField && $oldProductId !== $newProductId) {
                $latestRevision = $landingPage->revisions()->orderByDesc('revision_number')->first();
                if ($latestRevision && is_array($latestRevision->ast_content) && is_array($latestRevision->ast_content['blocks'] ?? null)) {
                    $astContent = $latestRevision->ast_content;
                    $changed = false;
                    $astContent['blocks'] = $this->syncPageProductInBlocks($astContent['blocks'], $oldProductId, $newProductId, $changed);
                    if ($changed) {
                        $latestRevision->update(['ast_content' => $astContent]);
                    }
                }
            }
        });

        $message = $bn ? 'ফানেল সেটিংস সংরক্ষিত হয়েছে।' : 'Funnel settings saved.';

        return $request->expectsJson()
            ? response()->json(['message' => $message, 'product_id' => $landingPage->product_id, 'funnel_settings' => $landingPage->funnel_settings])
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

            if ($isDefault) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage = LandingPage::create([
                'product_id' => $validated['product_id'] ?? null,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? 'draft',
                'meta_seo' => $validated['meta_seo'] ?? null,
            ]);

            // Generate initial default AST document
            $settings = $validated['settings'] ?? [];
            $initialAst = BlockRegistry::generateDefaultAst(
                $landingPage->product_id ? (int) $landingPage->product_id : null,
                $settings
            );

            // Drafts start empty so the builder can offer an explicit choice of
            // template, AI design, or blank canvas. Published-on-create pages
            // retain the existing starter design instead of becoming blank live pages.
            if ($landingPage->status !== 'published') {
                $initialAst['blocks'] = [];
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
     * Update the specified landing page details.
     */
    public function update(LandingPage $landingPage, UpdateLandingPageRequest $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $validated = $request->validated();
        $isDefault = (bool) ($validated['is_default'] ?? false);
        $oldProductId = $landingPage->product_id ? (int) $landingPage->product_id : null;
        $newProductId = ! empty($validated['product_id']) ? (int) $validated['product_id'] : null;

        DB::transaction(function () use ($landingPage, $validated, $isDefault, $oldProductId, $newProductId): void {
            if ($isDefault && ! $landingPage->is_default) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage->update([
                'product_id' => $newProductId,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? $landingPage->status,
                'meta_seo' => $validated['meta_seo'] ?? $landingPage->meta_seo,
            ]);

            if ($oldProductId !== $newProductId) {
                $latestRevision = $landingPage->revisions()->orderByDesc('revision_number')->first();
                if ($latestRevision && is_array($latestRevision->ast_content) && is_array($latestRevision->ast_content['blocks'] ?? null)) {
                    $astContent = $latestRevision->ast_content;
                    $changed = false;
                    $astContent['blocks'] = $this->syncPageProductInBlocks($astContent['blocks'], $oldProductId, $newProductId, $changed);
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
     * Synchronize landing page linked product updates onto empty or previously-synced commerce blocks.
     *
     * @param  list<array<string, mixed>>  $blocks
     * @return list<array<string, mixed>>
     */
    private function syncPageProductInBlocks(array $blocks, ?int $oldProductId, ?int $newProductId, bool &$changed): array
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
                    || ($oldProductId !== null && $existingIds === [$oldProductId]);

                if ($usePredefined && $fallbackAllowed && $isEmptyOrWasSynced) {
                    $props['productId'] = $newProductId ?? 0;
                    $props['productIds'] = $newProductId !== null ? [$newProductId] : [];
                    $blocks[$index]['props'] = $props;
                    $changed = true;
                }
            }

            if (! empty($block['children']) && is_array($block['children'])) {
                $blocks[$index]['children'] = $this->syncPageProductInBlocks($block['children'], $oldProductId, $newProductId, $changed);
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
            $productId = PrimaryProductFromAst::extract($ast['blocks'] ?? []);
            if ($productId !== null) {
                $updates['product_id'] = $productId;
            }
            $page->update($updates);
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
