<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Support\ProductPricing;
use App\Modules\PageBuilder\Actions\RecordLandingPageVisitAction;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\PageBuilder\Services\LandingPageExperiment;
use App\Modules\PageBuilder\Services\PrimaryProductFromAst;
use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Actions\UndoIndustryThemePresetAction;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Tracking\Services\TrackingService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;

class PublicLandingPageController extends Controller
{
    /**
     * Reserved routes and prefixes that cannot be matched as public landing page slugs.
     *
     * @var list<string>
     */
    public const RESERVED_SLUGS = [
        'admin',
        'checkout',
        'login',
        'system-update',
        'api',
        'storage',
        'build',
        'up',
        'telescope',
        'horizon',
        '_debugbar',
        'sanctum',
        '.env',
        '.git',
        'pages',
        'cart',
        'shop',
        'product',
        'categories',
        'category',
        'backups',
        'backup',
        'snapshots',
    ];

    /**
     * Display a published landing page by its slug.
     */
    public function show(string $slug, BlockRendererService $renderer, Request $request): View
    {
        // 1. Check reserved slugs and prevent dotfiles
        $normalizedSlug = strtolower(trim($slug));
        if (str_starts_with($normalizedSlug, '.') || in_array($normalizedSlug, self::RESERVED_SLUGS, true)) {
            abort(404, 'Reserved path cannot be used as landing page.');
        }

        // 2. Query landing page (allow draft preview for authenticated staff)
        $isPreview = $request->boolean('preview') && auth()->check() && in_array(auth()->user()->role, ['super_admin', 'store_manager'], true);

        $query = LandingPage::where('slug', $normalizedSlug)
            ->with(['product.variants.images', 'product.images', 'product.primaryImage', 'publishedRevision']);

        if (! $isPreview) {
            $query->live();
        }

        $landingPage = $query->first();

        if (! $landingPage) {
            abort(404, 'Landing page not found or unpublished.');
        }

        $variant = '';
        if (! $isPreview) {
            [$landingPage, $variant] = app(LandingPageExperiment::class)->choose($landingPage, $request);
        }

        // 3. Resolve revision AST (prefer latest revision in preview mode)
        $revision = $isPreview
            ? ($landingPage->revisions()->orderByDesc('revision_number')->first() ?? $landingPage->publishedRevision)
            : $landingPage->publishedRevision;

        if (! $revision || $revision->landing_page_id !== $landingPage->id || empty($revision->ast_content) || ! is_array($revision->ast_content)) {
            abort(404, 'No revision content available.');
        }

        $ast = $revision->ast_content;
        $linkedProducts = $landingPage->resolvedProducts();
        if ($isPreview) {
            $previewProductIds = PrimaryProductFromAst::extractAll($ast['blocks'] ?? []);
            if ($previewProductIds !== [] && $previewProductIds !== $landingPage->resolvedProductIds()) {
                $linkedProducts = Product::with(['variants.images', 'images', 'primaryImage'])
                    ->whereIn('id', $previewProductIds)
                    ->get()
                    ->sortBy(static fn (Product $p): int => (int) array_search((int) $p->id, $previewProductIds, true))
                    ->values();
                $landingPage->setRelation('product', $linkedProducts->first());
            }
        }

        // 4. Render blocks through BlockRendererService
        $context = [
            'landingPage' => $landingPage,
            'product' => $linkedProducts->first() ?? $landingPage->product,
            'products' => $linkedProducts,
            'isPreview' => $isPreview,
        ];

        // A previously published revision without an explicit color used the store CTA as a
        // fallback. Presets must not silently recolor existing *live* campaign revisions,
        // while Admin Preview (?preview=1) always mirrors the live Builder Canvas tokens.
        $settingsService = app(SettingsService::class);
        $astPrimary = $settingsService->resolveExplicitAstPrimaryColor(
            is_array($ast['settings'] ?? null) ? $ast['settings'] : []
        );
        $legacyFont = null;
        if (! $isPreview) {
            $undoRaw = $settingsService->get(UndoIndustryThemePresetAction::CAMPAIGN_UNDO_FALLBACK_KEY);
            $undoRanges = is_string($undoRaw) ? json_decode($undoRaw, true) : null;
            if (is_array($undoRanges) && array_is_list($undoRanges)) {
                foreach ($undoRanges as $range) {
                    if (is_array($range) && is_int($range['from'] ?? null) && is_int($range['until'] ?? null) && $revision->id >= $range['from'] && $revision->id <= $range['until'] && is_string($range['color'] ?? null) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $range['color'])) {
                        if ($astPrimary === null) {
                            $context['themePrimaryColor'] = strtolower($range['color']);
                        }
                        if (is_string($range['font'] ?? null) && trim($range['font']) !== '') {
                            $legacyFont = trim($range['font']);
                        }
                        break;
                    }
                }
            }
            $raw = $settingsService->get(ApplyIndustryThemePresetAction::LEGACY_CAMPAIGN_KEY);
            $history = is_string($raw) ? json_decode($raw, true) : null;
            if (is_array($history) && array_is_list($history)) {
                foreach ($history as $entry) {
                    if (is_array($entry) && is_int($entry['until'] ?? null) && $revision->id <= $entry['until'] && is_string($entry['color'] ?? null) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $entry['color'])) {
                        if (! isset($context['themePrimaryColor']) && $astPrimary === null) {
                            $context['themePrimaryColor'] = strtolower($entry['color']);
                        }
                        if ($legacyFont === null && is_string($entry['font'] ?? null) && trim($entry['font']) !== '') {
                            $legacyFont = trim($entry['font']);
                        }
                        break;
                    }
                }
            }
        }

        if (! isset($context['themePrimaryColor']) && $astPrimary === null) {
            $context['themePrimaryColor'] = $settingsService->resolveBuilderPrimaryColor();
        }

        $renderedBlocksHtml = $renderer->renderAst($ast, $context);
        $settings = $ast['settings'] ?? [];
        $metaSeo = $landingPage->meta_seo ?? [];

        // Universal `--lc-*` theme tokens for the published page shell. Only the
        // page-stable primary pair crosses into the shell: legacy campaign colors
        // win over the AST value so preset recoloring stays isolated. The remaining
        // tokens are composed in `show.blade.php` from the revision's own AST
        // settings with this shell's historical literal fallbacks, keeping published
        // campaigns visually immune to global theme/preset changes
        // (IndustryThemePresetActionsTest).
        $tokenPrimary = is_string($context['themePrimaryColor'] ?? null)
            ? $context['themePrimaryColor']
            : (is_string($astPrimary) ? $astPrimary : null);
        $resolvedTokens = app(SettingsService::class)->resolveBuilderThemeTokens($tokenPrimary);
        $bodyFont = $legacyFont ?? $resolvedTokens['bodyFont'];
        $themeTokens = [
            'primaryColor' => $resolvedTokens['primaryColor'],
            'primarySoft' => $resolvedTokens['primarySoft'],
            'headingFont' => $bodyFont,
            'bodyFont' => $bodyFont,
        ];

        $trackingService = app(TrackingService::class);
        $resolvedTracking = $trackingService->getResolvedSettings($landingPage);

        // Checkout and Purchase report variant ids, so the view must use the same id to be matched.
        $contextVariant = $landingPage->product?->variants->first();
        $contextPrice = $landingPage->product ? ProductPricing::resolve($landingPage->product, $contextVariant) : null;
        $contextProduct = $landingPage->product ? [
            'id' => $contextVariant->id ?? $landingPage->product->id,
            'title' => $landingPage->product->title,
            'regular_price' => $contextPrice['regular'],
            'sale_price' => $contextPrice['sale'],
        ] : null;

        // Staff previews must never count as visits, even when the page is live.
        $trackingHead = $isPreview ? '' : $trackingService->renderHeadScripts($resolvedTracking, [
            'event' => 'ViewContent',
            'product' => $contextProduct,
            'landingPage' => [
                'id' => $landingPage->id,
                'title' => $landingPage->title,
            ],
        ]);

        $trackingBody = $isPreview ? '' : $trackingService->renderBodyScripts($resolvedTracking);

        if (! $isPreview) {
            app(RecordLandingPageVisitAction::class)->execute($landingPage, $request, $variant);
        }

        return view('landing-page.show', [
            'landingPage' => $landingPage,
            'revision' => $revision,
            'renderedBlocksHtml' => $renderedBlocksHtml,
            'settings' => $settings,
            'themeTokens' => $themeTokens,
            'metaSeo' => $metaSeo,
            'trackingHead' => $trackingHead,
            'trackingBody' => $trackingBody,
            'isPreview' => $isPreview,
            'storeName' => (string) $settingsService->get('store.name', config('app.name', 'Landing Commerce')),
        ]);
    }
}
