<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

use App\Modules\Catalog\Models\Product;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Support\CheckoutTheme;
use App\Modules\PageBuilder\Support\EmptyBlock;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Promotions\Models\Coupon;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\View;
use Illuminate\Support\Str;

class BlockRendererService
{
    /**
     * Map block type to Blade view name.
     *
     * @var array<string, string>
     */
    public const BLOCK_VIEW_MAP = [
        'HeroBlock' => 'builder.blocks.hero',
        'ProductSelectorBlock' => 'builder.blocks.product-selector',
        'ProductsBlock' => 'builder.blocks.products',
        'CodCheckoutBlock' => 'builder.blocks.cod-checkout',
        'BenefitsGridBlock' => 'builder.blocks.benefits-grid',
        'ReviewsBlock' => 'builder.blocks.reviews',
        'VideoBlock' => 'builder.blocks.video',
        'FaqBlock' => 'builder.blocks.faq',
        'AccordionBlock' => 'builder.blocks.accordion',
        'CountdownTimerBlock' => 'builder.blocks.countdown-timer',
        'StickyBarBlock' => 'builder.blocks.sticky-bar',
        'HtmlBlock' => 'builder.blocks.html',
        'ContainerBlock' => 'builder.blocks.container',
        'GridBlock' => 'builder.blocks.grid',
        'HeadingBlock' => 'builder.blocks.heading',
        'TextBlock' => 'builder.blocks.text',
        'ImageBlock' => 'builder.blocks.image',
        'ImageTextBlock' => 'builder.blocks.image-text',
        'DeliveryPaymentBlock' => 'builder.blocks.delivery-payment',
        'ProductSpecificationsBlock' => 'builder.blocks.product-specifications',
        'SizeGuideBlock' => 'builder.blocks.size-guide',
        'BusinessContactBlock' => 'builder.blocks.business-contact',
        'FooterBlock' => 'builder.blocks.footer',
        'ImageGalleryBlock' => 'builder.blocks.image-gallery',
        'DeliveryReturnPolicyBlock' => 'builder.blocks.delivery-return-policy',
        'ButtonBlock' => 'builder.blocks.button',
        'IconListBlock' => 'builder.blocks.icon-list',
        'ImageCarouselBlock' => 'builder.blocks.image-carousel',
        'TestimonialBlock' => 'builder.blocks.testimonial',
        'ScreenshotReviewCarouselBlock' => 'builder.blocks.screenshot-review-carousel',
        'PriceBoxBlock' => 'builder.blocks.price-box',
        'FeatureBadgeListBlock' => 'builder.blocks.feature-badge-list',
        'ComparisonTableBlock' => 'builder.blocks.comparison-table',
        'AnnouncementBarBlock' => 'builder.blocks.announcement-bar',
        'DividerBlock' => 'builder.blocks.divider',
        'StepsTimelineBlock' => 'builder.blocks.steps-timeline',
        'GuaranteeBannerBlock' => 'builder.blocks.guarantee-banner',
        'WhatsAppCallCtaBlock' => 'builder.blocks.whats-app-call-cta',
        'StatsCounterBlock' => 'builder.blocks.stats-counter',
        'BeforeAfterBlock' => 'builder.blocks.before-after',
        'OfferBundleBlock' => 'builder.blocks.offer-bundle',
        'FloatingChatBlock' => 'builder.blocks.floating-chat',
    ];

    /**
     * Render an entire AST of blocks into safe HTML.
     *
     * @param  array{version?: int, settings?: array<string, mixed>, blocks?: list<array{id?: string, type: string, props?: array<string, mixed>, styles?: array<string, mixed>}>}  $ast
     * @param  array<string, mixed>  $context
     */
    public function renderAst(array $ast, array $context = []): string
    {
        $blocks = $ast['blocks'] ?? [];

        // Collect all product IDs referenced anywhere in the AST (ProductSelector, Products, Button, CodCheckout)
        // so CodCheckoutBlock can dynamically accept products from Order buttons even when no
        // predefined product is preloaded on the checkout block itself.
        $referencedProductIds = $this->collectReferencedProductIds($blocks);
        if (! empty($context['products']) && $context['products'] instanceof Collection) {
            foreach ($context['products'] as $ctxProd) {
                if ($ctxProd instanceof Product) {
                    $referencedProductIds[] = (int) $ctxProd->id;
                }
            }
        }
        if (! empty($context['product']) && $context['product'] instanceof Product) {
            $referencedProductIds[] = (int) $context['product']->id;
        }
        $funnelPage = ($context['landingPage'] ?? null) instanceof LandingPage ? $context['landingPage'] : null;
        if ($funnelPage) {
            foreach ($funnelPage->resolvedProductIds() as $linkedId) {
                $referencedProductIds[] = $linkedId;
            }
        }
        $hasCheckout = $this->hasCheckoutBlock($blocks);
        $funnel = LandingPageFunnelConfig::sanitize(is_array($funnelPage?->funnel_settings) ? $funnelPage->funnel_settings : []);
        $context['funnelConfig'] = $funnel;
        if ($hasCheckout && $funnel['order_bump']['enabled'] && $funnel['order_bump']['product_id']) {
            // Batch the bump with products already loaded by the page, not a separate lookup.
            $referencedProductIds[] = $funnel['order_bump']['product_id'];
        }
        if ($hasCheckout && $funnel['payment_mode'] === 'custom_methods') {
            // One combined query replaces the existing shipping query; no extra public query
            // is needed merely to display explicitly selected active payment methods.
            [$context['funnelShippingMethods'], $context['funnelPayments']] = $this->loadFunnelMethods($funnel['payment_method_codes']);
        }
        $referencedProductIds = array_values(array_unique(array_filter($referencedProductIds)));

        if (! isset($context['pageProducts'])) {
            $context['pageProducts'] = $referencedProductIds !== []
                ? Product::with(['variants.images', 'images', 'primaryImage'])
                    ->whereIn('id', $referencedProductIds)
                    ->get()
                    ->keyBy('id')
                : collect();
        }

        if (! isset($context['themePrimaryColor'])) {
            $settingsService = app(SettingsService::class);
            $astSettings = is_array($ast['settings'] ?? null) ? $ast['settings'] : [];
            $context['themePrimaryColor'] = $settingsService->resolveExplicitAstPrimaryColor($astSettings)
                ?? $settingsService->resolveBuilderPrimaryColor();
        }

        $html = '';

        foreach ($blocks as $block) {
            $html .= $this->renderBlock($block, $context);
        }

        return $html;
    }

    /** @param list<string> $paymentCodes */
    private function loadFunnelMethods(array $paymentCodes): array
    {
        $shipping = ShippingMethod::query()->active()->whereNull('deleted_at')->select([
            'id', 'name', 'code', 'is_active', 'sort_order', 'rate', 'delivery_time', 'zone_code', 'shipping_zone_id',
        ])->selectRaw("NULL as account_number, NULL as instructions, NULL as requires_transaction_id, 'shipping' as method_kind");
        $payment = PaymentMethod::query()->forCheckout()->reorder()->whereNull('deleted_at')->whereIn('code', $paymentCodes)
            ->select(['id', 'name', 'code', 'is_active', 'sort_order'])
            ->selectRaw("NULL as rate, NULL as delivery_time, NULL as zone_code, NULL as shipping_zone_id, account_number, instructions, requires_transaction_id, 'payment' as method_kind");
        $rows = DB::query()->fromSub($shipping->unionAll($payment), 'funnel_methods')->get();
        $shippingRows = $rows->where('method_kind', 'shipping')->map(fn ($row): array => (array) $row)->all();
        $paymentRows = $rows->where('method_kind', 'payment')->map(fn ($row): array => (array) $row)->all();
        $methods = ShippingMethod::hydrate($shippingRows)->sortBy([['sort_order', 'asc'], ['id', 'asc']])->values();
        $methods->load('zone');
        $payments = PaymentMethod::hydrate($paymentRows)->sortBy([
            fn (PaymentMethod $a, PaymentMethod $b): int => ($a->code === 'cod' ? 0 : 1) <=> ($b->code === 'cod' ? 0 : 1),
            ['sort_order', 'asc'], ['id', 'asc'],
        ])->values();

        return [$methods, $payments];
    }

    /** @param array<int, mixed> $blocks */
    private function hasCheckoutBlock(array $blocks): bool
    {
        foreach ($blocks as $block) {
            if (is_array($block) && (($block['type'] ?? null) === 'CodCheckoutBlock'
                || (is_array($block['children'] ?? null) && $this->hasCheckoutBlock($block['children'])))) {
                return true;
            }
        }

        return false;
    }

    /**
     * Recursively collect all product IDs referenced by blocks in the AST.
     *
     * @param  array<int, mixed>  $blocks
     * @return list<int>
     */
    private function collectReferencedProductIds(array $blocks): array
    {
        $ids = [];

        foreach ($blocks as $block) {
            if (! is_array($block)) {
                continue;
            }

            $props = is_array($block['props'] ?? null) ? $block['props'] : [];

            if (! empty($props['productId'])) {
                $pid = (int) $props['productId'];
                if ($pid > 0) {
                    $ids[] = $pid;
                }
            }

            if (! empty($props['productIds']) && is_array($props['productIds'])) {
                foreach ($props['productIds'] as $rawId) {
                    $pid = (int) $rawId;
                    if ($pid > 0) {
                        $ids[] = $pid;
                    }
                }
            }

            if (($block['type'] ?? '') === 'ProductsBlock') {
                $matchedIds = $this->resolveProductsBlockQuery($props)->pluck('id')->map(fn ($id) => (int) $id)->all();
                $ids = array_merge($ids, $matchedIds);
            }

            if (($block['type'] ?? '') === 'HtmlBlock' && ! empty($props['html']) && is_string($props['html'])) {
                if (preg_match_all('/\bdata-lc-order-product-id\s*=\s*(?:"(\d+)"|\'(\d+)\'|(\d+))/i', $props['html'], $htmlMatches)) {
                    foreach ([1, 2, 3] as $groupIdx) {
                        foreach ($htmlMatches[$groupIdx] as $rawHtmlPid) {
                            $pid = (int) $rawHtmlPid;
                            if ($pid > 0) {
                                $ids[] = $pid;
                            }
                        }
                    }
                }
            }

            if (! empty($block['children']) && is_array($block['children'])) {
                $ids = array_merge($ids, $this->collectReferencedProductIds($block['children']));
            }
        }

        return $ids;
    }

    /**
     * Resolve active products matching a ProductsBlock source & query configuration.
     *
     * @param  array<string, mixed>  $props
     * @return Collection<int, Product>
     */
    public function resolveProductsBlockQuery(array $props): Collection
    {
        $source = in_array($props['source'] ?? '', ['all', 'categories', 'manual', 'on_sale', 'latest'], true)
            ? (string) $props['source']
            : 'all';
        $orderBy = in_array($props['orderBy'] ?? '', ['name', 'date', 'price', 'id'], true)
            ? (string) $props['orderBy']
            : 'name';
        $order = strtolower((string) ($props['order'] ?? 'asc')) === 'desc' ? 'desc' : 'asc';

        $query = Product::query()
            ->where('status', 'active')
            ->with(['variants.images', 'images', 'primaryImage', 'categories:id,name,slug']);

        // Parse optional manual IDs / slugs override
        $rawManual = trim((string) ($props['manualQuery'] ?? ''));
        $manualIds = [];
        $manualSlugs = [];
        if ($rawManual !== '') {
            foreach (explode(',', $rawManual) as $token) {
                $clean = trim($token);
                if ($clean === '') {
                    continue;
                }
                if (ctype_digit($clean)) {
                    $manualIds[] = (int) $clean;
                } else {
                    $manualSlugs[] = $clean;
                }
            }
        }

        $selectedIds = ! empty($props['productIds']) && is_array($props['productIds'])
            ? array_values(array_filter(array_map('intval', $props['productIds'])))
            : [];

        if ($manualIds !== [] || $manualSlugs !== []) {
            $query->where(function ($q) use ($manualIds, $manualSlugs) {
                if ($manualIds !== []) {
                    $q->whereIn('id', $manualIds);
                }
                if ($manualSlugs !== []) {
                    $method = $manualIds !== [] ? 'orWhereIn' : 'whereIn';
                    $q->{$method}('slug', $manualSlugs);
                }
            });
        } elseif ($source === 'categories') {
            $categoryIds = ! empty($props['categoryIds']) && is_array($props['categoryIds'])
                ? array_values(array_filter(array_map('intval', $props['categoryIds'])))
                : [];
            if ($categoryIds === []) {
                return collect();
            }
            $query->whereHas('categories', function ($q) use ($categoryIds) {
                $q->whereIn('categories.id', $categoryIds);
            });
        } elseif ($source === 'manual') {
            if ($selectedIds === []) {
                return collect();
            }
            $query->whereIn('id', $selectedIds);
        } elseif ($source === 'on_sale') {
            $query->whereNotNull('sale_price')
                ->whereColumn('sale_price', '<', 'regular_price');
        }

        if ($source === 'latest' && empty($props['orderBy'])) {
            $query->orderBy('created_at', 'desc');
        } else {
            match ($orderBy) {
                'date' => $query->orderBy('created_at', $order),
                'price' => $query->orderByRaw('COALESCE(sale_price, regular_price) '.($order === 'desc' ? 'DESC' : 'ASC')),
                'id' => $query->orderBy('id', $order),
                default => $query->orderBy('title', $order),
            };
        }

        return $query->get();
    }

    /**
     * Render a single AST block into safe HTML.
     *
     * @param  array{id?: string, type: string, props?: array<string, mixed>, styles?: array<string, mixed>}  $block
     * @param  array<string, mixed>  $context
     */
    public function renderBlock(array $block, array $context = []): string
    {
        $type = $block['type'] ?? '';

        if (! BlockRegistry::isApproved($type)) {
            return '';
        }

        $viewName = self::BLOCK_VIEW_MAP[$type] ?? null;

        if (! $viewName || ! View::exists($viewName)) {
            return '';
        }

        $themePrimaryColor = is_string($context['themePrimaryColor'] ?? null)
            ? (string) $context['themePrimaryColor']
            : null;
        $defaultProps = BlockRegistry::getDefaultProps($type, $themePrimaryColor);
        $blockProps = $block['props'] ?? [];

        // Legacy testimonial ASTs stored a single quote/author on the block
        // itself. The registry now defaults to a multi-item array, so remove
        // that default when a legacy block has no explicit items. Without this
        // guard the defaults would silently replace the saved testimonial.
        if (
            $type === 'TestimonialBlock'
            && ! array_key_exists('items', $blockProps)
            && (array_key_exists('quote', $blockProps) || array_key_exists('authorName', $blockProps))
        ) {
            unset($defaultProps['items']);
        }

        // Phase 3 design-variant guards: ASTs saved before the variant system
        // never stored `designVariant` (or the Hero `eyebrowText` pill copy).
        // Drop those registry defaults so legacy pages keep their exact
        // pre-variant rendering; blocks saved with an explicit variant keep it.
        if (in_array($type, ['HeroBlock', 'OfferBundleBlock', 'PriceBoxBlock', 'ReviewsBlock', 'ComparisonTableBlock', 'BenefitsGridBlock', 'CountdownTimerBlock'], true)) {
            if (! array_key_exists('designVariant', $blockProps)) {
                unset($defaultProps['designVariant']);
            }

            if ($type === 'HeroBlock' && ! array_key_exists('eyebrowText', $blockProps)) {
                unset($defaultProps['eyebrowText']);
            }
        }

        $props = array_merge($defaultProps, $blockProps);
        if ($type === 'CodCheckoutBlock') {
            $props = CheckoutTheme::follow($props);
        }

        // Customers never see an unfinished block; the preview still shows it.
        if (($context['isPreview'] ?? true) === false && EmptyBlock::check($type, $props)) {
            return '';
        }

        $funnelConfig = is_array($context['funnelConfig'] ?? null) ? $context['funnelConfig'] : null;
        if ($funnelConfig !== null) {
            $funnelSource = $funnelConfig['checkout_product_source'] ?? 'block_default';
            $funnelSelection = $funnelConfig['product_selection_mode'] ?? 'block_default';
            if ($type === 'CodCheckoutBlock') {
                if ($funnelSource === 'linked') {
                    $props['usePredefinedProducts'] = true;
                } elseif ($funnelSource === 'widgets') {
                    $props['usePredefinedProducts'] = false;
                }
                if (in_array($funnelSelection, ['single', 'multiple'], true)) {
                    $props['selectionMode'] = $funnelSelection;
                }
            } elseif ($type === 'ProductSelectorBlock' && in_array($funnelSelection, ['single', 'multiple'], true)) {
                $props['selectionMode'] = $funnelSelection;
            }
        }

        $styles = $block['styles'] ?? [];

        // For ContainerBlock, merge safe flex layout props into styles
        if ($type === 'ContainerBlock') {
            $layoutStyles = [
                'display' => 'flex',
                'flex-direction' => ($props['direction'] ?? 'column') === 'row' ? 'row' : 'column',
            ];

            if (! empty($props['wrap']) && in_array($props['wrap'], ['nowrap', 'wrap', 'wrap-reverse'], true)) {
                $layoutStyles['flex-wrap'] = $props['wrap'];
            }

            $allowedJustify = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'];
            if (! empty($props['justifyContent']) && in_array($props['justifyContent'], $allowedJustify, true)) {
                $layoutStyles['justify-content'] = $props['justifyContent'];
            }

            $allowedAlign = ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'];
            if (! empty($props['alignItems']) && in_array($props['alignItems'], $allowedAlign, true)) {
                $layoutStyles['align-items'] = $props['alignItems'];
            }

            if (! empty($props['gap'])) {
                $safeGap = trim((string) preg_replace('/[^0-9a-zA-Z\s\.\-%]/', '', (string) $props['gap']));
                if ($safeGap !== '') {
                    $layoutStyles['gap'] = $safeGap;
                }
            }

            $styles = array_merge($layoutStyles, $styles);
        }

        $styleAttribute = $this->convertStylesToCssAttribute($this->withoutRootOnlyStyles($styles, $type));
        $blockId = (string) ($block['id'] ?? Str::uuid()->toString());
        $scopeClass = $this->buildBlockScopeClass($blockId);
        $wrapperStyleAttribute = $this->convertStylesToCssAttribute(
            $this->buildWrapperStyles($styles)
        );
        $scopedCss = $this->buildScopedCss($scopeClass, $styles, $type);

        // Recursively render child blocks if present
        $childrenHtml = '';
        if (! empty($block['children']) && is_array($block['children'])) {
            foreach ($block['children'] as $childBlock) {
                if (is_array($childBlock)) {
                    $childrenHtml .= $this->renderBlock($childBlock, $context);
                }
            }
        }

        // Preload product(s) for product-dependent blocks if needed
        $product = null;
        $products = collect();
        $usePredefinedProducts = $type !== 'CodCheckoutBlock' || (bool) ($props['usePredefinedProducts'] ?? true);

        if ($type === 'ProductsBlock') {
            $products = $this->resolveProductsBlockQuery($props);
            $product = $products->first();
        } elseif (in_array($type, ['ProductSelectorBlock', 'CodCheckoutBlock'], true) && $usePredefinedProducts) {
            $rawProductIds = ! empty($props['productIds']) && is_array($props['productIds'])
                ? $props['productIds']
                : (! empty($props['productId']) ? [$props['productId']] : []);

            $productIds = array_values(array_filter(array_map('intval', $rawProductIds)));

            if (! empty($productIds)) {
                $products = Product::with(['variants.images', 'images', 'primaryImage'])
                    ->whereIn('id', $productIds)
                    ->get()
                    ->sortBy(function ($p) use ($productIds) {
                        return array_search($p->id, $productIds, true);
                    })
                    ->values();

                $product = $products->first();
            } elseif (($props['usePageProductFallback'] ?? true) !== false) {
                if (! empty($context['products']) && $context['products'] instanceof Collection && $context['products']->isNotEmpty()) {
                    $products = $context['products']->each(static function (Product $item): void {
                        $item->loadMissing(['variants.images', 'images', 'primaryImage']);
                    })->values();
                    $product = $products->first();
                } elseif (! empty($context['product']) && $context['product'] instanceof Product) {
                    $product = $context['product']->loadMissing(['variants.images', 'images', 'primaryImage']);
                    $products = collect([$product]);
                }
            }
        }

        $shippingMethods = collect();
        if ($type === 'CodCheckoutBlock') {
            try {
                $shippingMethods = $context['funnelShippingMethods'] ?? ShippingMethod::with('zone')
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->get();
            } catch (\Throwable) {
                $shippingMethods = collect();
            }
        }

        $funnelShipping = ['mode' => 'global', 'methods' => $shippingMethods, 'free_label' => 'Free Delivery'];
        $funnelPayments = collect();
        $funnelPaymentMode = 'global';
        $funnelOrderBump = null;
        $landingPage = ($context['landingPage'] ?? null) instanceof LandingPage ? $context['landingPage'] : null;
        if ($type === 'CodCheckoutBlock' && $landingPage) {
            $config = LandingPageFunnelConfig::sanitize(is_array($landingPage->funnel_settings) ? $landingPage->funnel_settings : []);
            $funnelShipping = LandingPageFunnelConfig::resolveShippingMethods($landingPage, $shippingMethods);
            $funnelPaymentMode = $config['payment_mode'];
            if ($funnelPaymentMode === 'custom_methods') {
                $funnelPayments = $context['funnelPayments'] ?? PaymentMethod::query()->forCheckout()->whereIn('code', $config['payment_method_codes'])->get()
                    ->sortBy(fn (PaymentMethod $method): int => $method->code === 'cod' ? 0 : 1)->values();
            }
            if ($config['order_bump']['enabled'] && $config['order_bump']['product_id'] && $config['order_bump']['variant_id']) {
                $bumpProduct = ($context['pageProducts'] ?? collect())->get($config['order_bump']['product_id']);
                $bumpVariant = $bumpProduct?->variants?->firstWhere('id', $config['order_bump']['variant_id']);
                if ($bumpVariant) {
                    $bumpVariant->setRelation('product', $bumpProduct);
                    $funnelOrderBump = LandingPageFunnelConfig::resolveOrderBump($landingPage, $bumpVariant);
                } elseif (! isset($context['pageProducts'])) {
                    // Direct renderBlock callers do not have renderAst's batched catalog.
                    $funnelOrderBump = LandingPageFunnelConfig::resolveOrderBump($landingPage);
                }
            }
        }

        $checkoutFieldService = app(CheckoutFields::class);
        $checkoutFields = $type === 'CodCheckoutBlock' ? $checkoutFieldService->forPage($context['landingPage'] ?? null) : [];
        if ($type === 'CodCheckoutBlock' && $checkoutFieldService->usesBlockDefaults($context['landingPage'] ?? null)) {
            $checkoutFields = $checkoutFieldService->withBlockDefaults($checkoutFields, $props);
        }
        $checkoutToken = $type === 'CodCheckoutBlock'
            ? CheckoutFormToken::issue($checkoutFields, isset($context['landingPage']) ? (int) $context['landingPage']->id : null, isset($context['landingPage']) ? hash('sha256', $blockId) : null)
            : null;

        $renderedBlock = View::make($viewName, [
            'id' => $blockId,
            'props' => $props,
            'styles' => $styles,
            'styleAttribute' => $styleAttribute,
            'children' => $block['children'] ?? [],
            'childrenHtml' => $childrenHtml,
            'product' => $product,
            'products' => $products,
            'pageProducts' => $context['pageProducts'] ?? collect(),
            'selectionMode' => $props['selectionMode'] ?? 'single',
            'shippingMethods' => $shippingMethods,
            'funnelShipping' => $funnelShipping,
            'funnelPayments' => $funnelPayments,
            'funnelPaymentMode' => $funnelPaymentMode,
            'funnelOrderBump' => $funnelOrderBump,
            'checkoutFields' => $checkoutFields,
            'checkoutToken' => $checkoutToken,
            'hasCoupons' => $type === 'CodCheckoutBlock' && $landingPage instanceof LandingPage && Coupon::query()->usable((int) $landingPage->id)->exists(),
            'isPreview' => (bool) ($context['isPreview'] ?? false),
            'context' => $context,
            'renderer' => $this,
        ])->render();

        $rawAnchor = $styles['anchorId'] ?? $styles['anchorid'] ?? null;
        $anchorId = is_string($rawAnchor)
            ? trim($rawAnchor)
            : '';
        if (
            $anchorId === ''
            || preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/', $anchorId) !== 1
            || in_array(strtolower($anchorId), ['cod-checkout', 'landing-cod-form'], true)
        ) {
            $anchorId = '';
        }

        $styleTag = $scopedCss !== '' ? '<style>'.$scopedCss.'</style>' : '';

        return $styleTag
            .'<div'.($anchorId !== '' ? ' id="'.e($anchorId).'"' : '')
            .' class="lc-block-scope '.e($scopeClass).'"'
            .' data-lc-block-scope="'.e($scopeClass).'"'
            .' data-lc-block-id="'.e($blockId).'"'
            .($wrapperStyleAttribute !== '' ? ' '.$wrapperStyleAttribute : '')
            .'>'.$renderedBlock.'</div>';
    }

    /**
     * Remove structural keys that belong to the wrapper/scoped CSS system
     * rather than the block root inline style.
     *
     * @param  array<string, mixed>  $styles
     * @return array<string, mixed>
     */
    private function withoutStructuralStyles(array $styles): array
    {
        unset(
            $styles['responsive'],
            $styles['elements'],
            $styles['selfAlign'],
            $styles['selfalign'],
            $styles['anchorId'],
            $styles['anchorid'],
            $styles['backgroundImageUrl'],
            $styles['backgroundimageurl'],
            $styles['backgroundOverlayColor'],
            $styles['backgroundoverlaycolor'],
            $styles['backgroundOverlayOpacity'],
            $styles['backgroundoverlayopacity'],
            $styles['hoverBackgroundColor'],
            $styles['hoverbackgroundcolor'],
            $styles['hoverColor'],
            $styles['hovercolor'],
            $styles['hoverBorderColor'],
            $styles['hoverbordercolor'],
            $styles['hoverBoxShadow'],
            $styles['hoverboxshadow'],
            $styles['hoverTransform'],
            $styles['hovertransform'],
            $styles['transitionDuration'],
            $styles['transitionduration'],
            $styles['entranceAnimation'],
            $styles['entranceanimation'],
            $styles['animationDuration'],
            $styles['animationduration'],
            $styles['animationDelay'],
            $styles['animationdelay']
        );

        return $styles;
    }

    /**
     * Root width belongs to the alignment wrapper, not to the block root.
     * For CodCheckoutBlock, padding and border/shadow tokens are delegated to
     * its inner container/card elements so they do not duplicate on <section>.
     *
     * @param  array<string, mixed>  $styles
     * @return array<string, mixed>
     */
    private function withoutRootOnlyStyles(array $styles, string $type = ''): array
    {
        $styles = $this->withoutStructuralStyles($styles);
        unset($styles['width']);

        // The image template puts the width on the picture, so alignment has room to work.
        if ($type === 'ImageBlock') {
            unset($styles['maxWidth'], $styles['max-width'], $styles['maxwidth']);
        }

        if ($type === 'CodCheckoutBlock') {
            unset(
                $styles['padding'],
                $styles['paddingTop'],
                $styles['paddingRight'],
                $styles['paddingBottom'],
                $styles['paddingLeft'],
                $styles['padding-top'],
                $styles['padding-right'],
                $styles['padding-bottom'],
                $styles['padding-left'],
                $styles['borderColor'],
                $styles['borderWidth'],
                $styles['borderStyle'],
                $styles['borderRadius'],
                $styles['boxShadow'],
                $styles['border-color'],
                $styles['border-width'],
                $styles['border-style'],
                $styles['border-radius'],
                $styles['box-shadow']
            );
        }

        return $styles;
    }

    /**
     * @param  array<string, mixed>  $styles
     * @return array<string, string>
     */
    private function buildWrapperStyles(array $styles): array
    {
        $wrapper = [];
        $width = $this->sanitizeCssValue($styles['width'] ?? null);

        if ($width !== null) {
            $wrapper['width'] = $width;
        }

        $alignment = $styles['selfAlign'] ?? $styles['selfalign'] ?? null;

        if ($alignment === 'left') {
            $wrapper['margin-left'] = '0';
            $wrapper['margin-right'] = 'auto';
        } elseif ($alignment === 'center') {
            $wrapper['margin-left'] = 'auto';
            $wrapper['margin-right'] = 'auto';
        } elseif ($alignment === 'right') {
            $wrapper['margin-left'] = 'auto';
            $wrapper['margin-right'] = '0';
        }

        return $wrapper;
    }

    private function buildBlockScopeClass(string $blockId): string
    {
        return 'lc-scope-'.preg_replace('/[^a-zA-Z0-9_-]/', '_', $blockId);
    }

    /**
     * Build responsive root and per-element CSS for the published page.
     *
     * Inline styles win over normal stylesheet declarations, so scoped
     * overrides are emitted with !important. Values still pass the same
     * allowlist and injection checks as inline styles.
     *
     * @param  array<string, mixed>  $styles
     */
    /**
     * Sanitize a relative (/storage/...) or HTTP(S) image URL for scoped CSS background-image emission.
     */
    private function sanitizeSafeMediaUrl(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '' || ! preg_match('/^(?:\/(?!\/)|https?:\/\/)[^\s"\'()<>{};\\\\]+$/i', $trimmed)) {
            return null;
        }

        if (preg_match('/^(?:javascript|data|vbscript|file|about)\s*:/i', $trimmed)) {
            return null;
        }

        return $trimmed;
    }

    private function overlayColorWithOpacity(mixed $color, mixed $opacityValue): ?string
    {
        $safeColor = $this->sanitizeCssValue($color);
        if ($safeColor === null) {
            return null;
        }

        $rawOpacity = ($opacityValue === null || $opacityValue === '') ? 0.45 : (float) $opacityValue;
        if ($rawOpacity <= 0) {
            return null;
        }

        $alpha = round(min(1.0, max(0.0, $rawOpacity)), 2);

        if (preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $safeColor, $hexMatch)) {
            $hex = strlen($hexMatch[1]) === 3
                ? implode('', array_map(static fn (string $c): string => $c.$c, str_split($hexMatch[1])))
                : $hexMatch[1];

            $r = hexdec(substr($hex, 0, 2));
            $g = hexdec(substr($hex, 2, 2));
            $b = hexdec(substr($hex, 4, 2));

            return "rgba({$r}, {$g}, {$b}, {$alpha})";
        }

        if (preg_match('/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i', $safeColor, $rgbMatch)) {
            return "rgba({$rgbMatch[1]}, {$rgbMatch[2]}, {$rgbMatch[3]}, {$alpha})";
        }

        return $safeColor;
    }

    /**
     * @param  array<string, mixed>  $styles
     * @return list<string>
     */
    private function buildBackgroundImageDeclarations(array $styles): array
    {
        $imageUrl = $this->sanitizeSafeMediaUrl($styles['backgroundImageUrl'] ?? $styles['backgroundimageurl'] ?? null);
        if ($imageUrl === null) {
            return [];
        }

        $overlay = $this->overlayColorWithOpacity(
            $styles['backgroundOverlayColor'] ?? $styles['backgroundoverlaycolor'] ?? null,
            $styles['backgroundOverlayOpacity'] ?? $styles['backgroundoverlayopacity'] ?? null
        );
        $backgroundImage = $overlay !== null
            ? "linear-gradient({$overlay}, {$overlay}), url(\"{$imageUrl}\")"
            : "url(\"{$imageUrl}\")";

        $size = $this->sanitizeCssValue($styles['backgroundSize'] ?? $styles['backgroundsize'] ?? null) ?? 'cover';
        $position = $this->sanitizeCssValue($styles['backgroundPosition'] ?? $styles['backgroundposition'] ?? null) ?? 'center center';
        $repeat = $this->sanitizeCssValue($styles['backgroundRepeat'] ?? $styles['backgroundrepeat'] ?? null) ?? 'no-repeat';

        return [
            "background-image: {$backgroundImage}",
            "background-size: {$size}",
            "background-position: {$position}",
            "background-repeat: {$repeat}",
        ];
    }

    /**
     * @param  array<string, mixed>  $styles
     * @return list<string>
     */
    private function buildHoverDeclarations(array $styles): array
    {
        $declarations = [];
        $bg = $this->sanitizeCssValue($styles['hoverBackgroundColor'] ?? $styles['hoverbackgroundcolor'] ?? null);
        $color = $this->sanitizeCssValue($styles['hoverColor'] ?? $styles['hovercolor'] ?? null);
        $border = $this->sanitizeCssValue($styles['hoverBorderColor'] ?? $styles['hoverbordercolor'] ?? null);
        $shadow = $this->sanitizeCssValue($styles['hoverBoxShadow'] ?? $styles['hoverboxshadow'] ?? null);
        $transform = $this->sanitizeCssValue($styles['hoverTransform'] ?? $styles['hovertransform'] ?? null);

        if ($bg !== null) {
            $declarations[] = "background-color: {$bg}";
            if ($this->sanitizeSafeMediaUrl($styles['backgroundImageUrl'] ?? $styles['backgroundimageurl'] ?? null) === null) {
                $declarations[] = 'background-image: none';
            }
        }
        if ($color !== null) {
            $declarations[] = "color: {$color}";
        }
        if ($border !== null) {
            $declarations[] = "border-color: {$border}";
        }
        if ($shadow !== null) {
            $declarations[] = "box-shadow: {$shadow}";
        }
        if ($transform !== null) {
            $declarations[] = "transform: {$transform}";
        }

        return $declarations;
    }

    /**
     * @param  array<string, mixed>  $styles
     * @return list<string>
     */
    private function buildTransitionDeclarations(array $styles, bool $hasHover): array
    {
        if ($this->sanitizeCssValue($styles['transition'] ?? null) !== null) {
            return [];
        }

        $rawDuration = $this->sanitizeCssValue($styles['transitionDuration'] ?? $styles['transitionduration'] ?? null);
        if (! $hasHover && $rawDuration === null) {
            return [];
        }

        $duration = ($rawDuration !== null && preg_match('/^(?:\d+(?:\.\d+)?)(?:ms|s)$/i', $rawDuration))
            ? $rawDuration
            : '200ms';

        return [
            "transition: background-color {$duration} ease, color {$duration} ease, border-color {$duration} ease, box-shadow {$duration} ease, transform {$duration} ease",
        ];
    }

    /**
     * Emit allowlisted CSS keyframes and animation rule for block entrance presets.
     *
     * @param  array<string, mixed>  $styles
     * @return list<string>
     */
    private function buildEntranceAnimationCss(string $selector, array $styles): array
    {
        $preset = $styles['entranceAnimation'] ?? $styles['entranceanimation'] ?? null;
        if (! is_string($preset) || ! in_array($preset, ['fade-in', 'fade-up', 'zoom-soft', 'slide-left', 'slide-right'], true)) {
            return [];
        }

        $rawDuration = $this->sanitizeCssValue($styles['animationDuration'] ?? $styles['animationduration'] ?? null);
        $rawDelay = $this->sanitizeCssValue($styles['animationDelay'] ?? $styles['animationdelay'] ?? null);
        $duration = ($rawDuration !== null && preg_match('/^(?:\d+(?:\.\d+)?)(?:ms|s)$/i', $rawDuration)) ? $rawDuration : '550ms';
        $delay = ($rawDelay !== null && preg_match('/^(?:\d+(?:\.\d+)?)(?:ms|s)$/i', $rawDelay)) ? $rawDelay : '0ms';

        $keyframes = match ($preset) {
            'fade-in' => '@keyframes lc-anim-fade-in { from { opacity: 0; } to { opacity: 1; } }',
            'fade-up' => '@keyframes lc-anim-fade-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }',
            'zoom-soft' => '@keyframes lc-anim-zoom-soft { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }',
            'slide-left' => '@keyframes lc-anim-slide-left { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }',
            'slide-right' => '@keyframes lc-anim-slide-right { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }',
        };

        return [
            $keyframes,
            $selector.' { animation: lc-anim-'.$preset.' '.$duration.' cubic-bezier(0.16, 1, 0.3, 1) '.$delay.' both !important; }',
        ];
    }

    private function buildScopedCss(string $scopeClass, array $styles, string $type = ''): string
    {
        $scopeSelector = '[data-lc-block-scope="'.e($scopeClass).'"]';
        // Heading and text have a layout wrapper around their actual root.
        $rootSelector = in_array($type, ['HeadingBlock', 'TextBlock'], true)
            ? $scopeSelector.' > div > .lc-block-root'
            : $scopeSelector.' > .lc-block-root';
        $rules = $this->buildEntranceAnimationCss($rootSelector, $styles);

        $baseRootHover = $this->buildHoverDeclarations($styles);
        $baseRootExtras = array_merge(
            $this->buildBackgroundImageDeclarations($styles),
            $this->buildTransitionDeclarations($styles, $baseRootHover !== [])
        );

        if ($baseRootExtras !== []) {
            $rules[] = $rootSelector.' { '
                .implode(' ', $this->importantDeclarations($baseRootExtras))
                .' }';
        }

        if ($baseRootHover !== []) {
            $rules[] = $rootSelector.':hover { '
                .implode(' ', $this->importantDeclarations($baseRootHover))
                .' }';
        }

        $elements = $styles['elements'] ?? [];

        if (is_array($elements)) {
            foreach ($elements as $elementKey => $elementStyles) {
                if (
                    ! is_string($elementKey)
                    || ! preg_match('/^[a-z][a-z0-9-]{0,39}$/', $elementKey)
                    || ! is_array($elementStyles)
                ) {
                    continue;
                }

                $elementSelector = $scopeSelector.' [data-lc-el="'.$elementKey.'"]';
                $elementHover = $this->buildHoverDeclarations($elementStyles);
                $baseDeclarations = array_merge(
                    $this->convertStylesToCssDeclarations($this->withoutStructuralStyles($elementStyles)),
                    $this->buildBackgroundImageDeclarations($elementStyles),
                    $this->buildTransitionDeclarations($elementStyles, $elementHover !== [])
                );

                if ($baseDeclarations !== []) {
                    $rules[] = $elementSelector.' { '
                        .implode(' ', $this->importantDeclarations($baseDeclarations))
                        .' }';
                }

                if ($elementHover !== []) {
                    $rules[] = $elementSelector.':hover { '
                        .implode(' ', $this->importantDeclarations($elementHover))
                        .' }';
                }

                $elementResponsive = $elementStyles['responsive'] ?? [];

                if (is_array($elementResponsive)) {
                    foreach (['tablet' => 1024, 'mobile' => 767] as $device => $maxWidth) {
                        $deviceStyles = $elementResponsive[$device] ?? null;

                        if (! is_array($deviceStyles)) {
                            continue;
                        }

                        $deviceHover = $this->buildHoverDeclarations($deviceStyles);
                        $declarations = array_merge(
                            $this->convertStylesToCssDeclarations($this->withoutStructuralStyles($deviceStyles)),
                            $this->buildBackgroundImageDeclarations($deviceStyles),
                            $this->buildTransitionDeclarations($deviceStyles, $deviceHover !== [])
                        );

                        if ($declarations !== []) {
                            $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                                .$elementSelector.' { '
                                .implode(' ', $this->importantDeclarations($declarations))
                                .' } }';
                        }

                        if ($deviceHover !== []) {
                            $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                                .$elementSelector.':hover { '
                                .implode(' ', $this->importantDeclarations($deviceHover))
                                .' } }';
                        }
                    }
                }
            }
        }

        $responsive = $styles['responsive'] ?? [];

        if (is_array($responsive)) {
            foreach (['tablet' => 1024, 'mobile' => 767] as $device => $maxWidth) {
                $deviceStyles = $responsive[$device] ?? null;

                if (! is_array($deviceStyles)) {
                    continue;
                }

                $deviceHover = $this->buildHoverDeclarations($deviceStyles);
                $rootDeclarations = array_merge(
                    $this->convertStylesToCssDeclarations($this->withoutRootOnlyStyles($deviceStyles, $type)),
                    $this->buildBackgroundImageDeclarations($deviceStyles),
                    $this->buildTransitionDeclarations($deviceStyles, $deviceHover !== [])
                );
                $wrapperDeclarations = $this->convertStylesToCssDeclarations(
                    $this->buildWrapperStyles($deviceStyles)
                );

                if ($type === 'ImageBlock') {
                    $frameDeclarations = $this->convertStylesToCssDeclarations(array_intersect_key($deviceStyles, ['maxWidth' => true]));
                    if ($frameDeclarations !== []) {
                        $rules[] = '@media (max-width: '.$maxWidth.'px) { '.$scopeSelector.' .lc-image-frame { '
                            .implode(' ', $this->importantDeclarations($frameDeclarations)).' } }';
                    }
                }

                if ($rootDeclarations !== []) {
                    $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                        .$rootSelector.' { '
                        .implode(' ', $this->importantDeclarations($rootDeclarations))
                        .' } }';
                }

                if ($deviceHover !== []) {
                    $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                        .$rootSelector.':hover { '
                        .implode(' ', $this->importantDeclarations($deviceHover))
                        .' } }';
                }

                if ($wrapperDeclarations !== []) {
                    $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                        .$scopeSelector.' { '
                        .implode(' ', $this->importantDeclarations($wrapperDeclarations))
                        .' } }';
                }

                if ($type === 'CodCheckoutBlock') {
                    $containerStyles = array_intersect_key($deviceStyles, array_flip([
                        'padding',
                        'paddingTop',
                        'paddingRight',
                        'paddingBottom',
                        'paddingLeft',
                        'padding-top',
                        'padding-right',
                        'padding-bottom',
                        'padding-left',
                    ]));
                    $containerDeclarations = $this->convertStylesToCssDeclarations($containerStyles);

                    if ($containerDeclarations !== []) {
                        $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                            .$scopeSelector.' [data-lc-el="container"] { '
                            .implode(' ', $this->importantDeclarations($containerDeclarations))
                            .' } }';
                    }

                    $cardStyles = array_intersect_key($deviceStyles, array_flip([
                        'borderColor',
                        'borderWidth',
                        'borderStyle',
                        'borderRadius',
                        'boxShadow',
                        'border-color',
                        'border-width',
                        'border-style',
                        'border-radius',
                        'box-shadow',
                    ]));
                    $cardDeclarations = $this->convertStylesToCssDeclarations($cardStyles);

                    if ($cardDeclarations !== []) {
                        $rules[] = '@media (max-width: '.$maxWidth.'px) { '
                            .$scopeSelector.' [data-lc-el="card"] { '
                            .implode(' ', $this->importantDeclarations($cardDeclarations))
                            .' } }';
                    }
                }
            }
        }

        return implode("\n", $rules);
    }

    /**
     * @param  list<string>  $declarations
     * @return list<string>
     */
    private function importantDeclarations(array $declarations): array
    {
        return array_map(
            static fn (string $declaration): string => $declaration.' !important;',
            $declarations
        );
    }

    private function sanitizeCssValue(mixed $value): ?string
    {
        if ($value === null || $value === '' || is_array($value) || is_object($value)) {
            return null;
        }

        $stringValue = trim((string) $value);

        if (
            $stringValue === ''
            || preg_match('/(?:url\s*\(|expression\s*\(|javascript\s*:|@import|behavior\s*:|-moz-binding|[;{}<>\\\\])/i', $stringValue)
        ) {
            return null;
        }

        return $stringValue;
    }

    /**
     * Convert AST style dictionaries into sanitized CSS declarations.
     *
     * @param  array<string, mixed>  $styles
     * @return list<string>
     */
    public function convertStylesToCssDeclarations(array $styles): array
    {
        $cssDeclarations = [];

        foreach ($styles as $property => $value) {
            if ($value === null || $value === '' || is_array($value) || is_object($value)) {
                continue;
            }

            // Convert camelCase to kebab-case
            $kebabProperty = strtolower((string) preg_replace('/(?<!^)[A-Z]/', '-$0', (string) $property));
            $normalizedProperty = str_replace(['-', '_'], '', $kebabProperty);

            // Strictly check allowlisted property names
            if (! in_array($normalizedProperty, PageAstValidator::ALLOWED_CSS_PROPERTIES, true)) {
                continue;
            }

            $safeValue = $this->sanitizeCssValue($value);

            if ($safeValue === null) {
                continue;
            }

            // The renderer must not depend on the save-time validator alone.
            // Never emit overlay positioning or high z-index values from AST data.
            if (
                $normalizedProperty === 'position'
                && in_array(strtolower(trim($safeValue)), ['fixed', 'sticky', 'absolute'], true)
            ) {
                continue;
            }

            if ($normalizedProperty === 'zindex' && (int) $safeValue > PageAstValidator::MAX_Z_INDEX) {
                continue;
            }

            $cssDeclarations[] = "{$kebabProperty}: {$safeValue}";
        }

        return $cssDeclarations;
    }

    /**
     * Convert AST styles dictionary to a sanitized inline CSS style attribute string.
     *
     * @param  array<string, mixed>  $styles
     */
    public function convertStylesToCssAttribute(array $styles): string
    {
        $cssDeclarations = array_map(
            static function (string $declaration): string {
                [$property, $value] = explode(':', $declaration, 2);

                return $property.': '.htmlspecialchars(trim($value), ENT_QUOTES, 'UTF-8');
            },
            $this->convertStylesToCssDeclarations($styles)
        );

        if (empty($cssDeclarations)) {
            return '';
        }

        return 'style="'.implode('; ', $cssDeclarations).'"';
    }

    /**
     * Sanitize and format video embed URLs for YouTube/Vimeo.
     */
    public static function formatVideoEmbedUrl(string $rawUrl): string
    {
        $trimmed = trim($rawUrl);
        if ($trimmed === '') {
            return '';
        }

        // YouTube (standard, youtu.be, embed, v, shorts, live)
        if (preg_match('/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/', $trimmed, $matches)) {
            return "https://www.youtube-nocookie.com/embed/{$matches[1]}?rel=0";
        }

        // Vimeo
        if (preg_match('/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/', $trimmed, $matches)) {
            return "https://player.vimeo.com/video/{$matches[1]}";
        }

        return self::sanitizeUrl($trimmed);
    }

    /**
     * Extract YouTube video ID when available (used for lightweight poster facades).
     */
    public static function extractYoutubeId(string $rawUrl): ?string
    {
        if (preg_match('/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/', trim($rawUrl), $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Sanitize and escape URL to prevent JavaScript execution and dangerous URI schemes.
     */
    public static function sanitizeUrl(?string $rawUrl): string
    {
        if (empty($rawUrl)) {
            return '';
        }

        $trimmed = trim($rawUrl);

        // Internal anchor hashes (#cod-checkout) or relative paths (/checkout) are safe
        if (str_starts_with($trimmed, '#') || str_starts_with($trimmed, '/')) {
            return htmlspecialchars($trimmed, ENT_QUOTES, 'UTF-8');
        }

        // Scheme validation
        if (preg_match('/^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/s', $trimmed, $matches)) {
            $scheme = strtolower($matches[1]);
            if (! in_array($scheme, ['http', 'https', 'tel', 'mailto'], true)) {
                return '#';
            }
        }

        return htmlspecialchars($trimmed, ENT_QUOTES, 'UTF-8');
    }
}
