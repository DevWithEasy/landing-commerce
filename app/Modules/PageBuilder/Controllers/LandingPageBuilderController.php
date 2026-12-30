<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\Settings\Services\SettingsService;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageBuilderController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(
        protected SettingsService $settingsService
    ) {}

    /**
     * Show the visual drag-and-drop page builder editor.
     */
    public function edit(LandingPage $landingPage, Request $request): Response
    {
        if (! $request->user()?->canManageLandingPages()) {
            abort(403, $this->usesBengaliAdminLanguage($request) ? 'ভিজ্যুয়াল পেজ বিল্ডার ব্যবহারের অনুমতি নেই।' : 'Unauthorized to access visual page builder.');
        }

        $landingPage->load([
            'product.variants',
            'product.images',
            'revisions' => function ($query) {
                $query->select(['id', 'landing_page_id', 'revision_number', 'is_autosave', 'ast_content', 'created_by', 'created_at'])
                    ->orderByDesc('revision_number')
                    ->limit(50);
            },
        ]);

        $themePrimaryColor = $this->settingsService->resolveBuilderPrimaryColor();
        $themeTokens = $this->settingsService->resolveBuilderThemeTokens();
        $latestRevision = $landingPage->revisions->first();
        $initialAst = $latestRevision?->ast_content ?? BlockRegistry::generateDefaultAst($landingPage->product_id, [], $themePrimaryColor);

        $products = Product::where('status', 'active')
            ->select([
                'id',
                'title',
                'slug',
                'description',
                'regular_price',
                'sale_price',
                'has_variants',
                'combo_pack_size',
                'combo_colors',
                'combo_sizes',
                'created_at',
            ])
            ->with([
                'variants:id,product_id,name,sku,regular_price,sale_price,stock_quantity',
                'variants.images',
                'primaryImage',
                'images',
                'categories:id,name,slug',
            ])
            ->get();

        $categories = Category::query()
            ->where('is_active', true)
            ->withCount(['products' => function ($query) {
                $query->where('status', 'active');
            }])
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        return Inertia::render('Admin/Builder/Editor', [
            'checkoutFields' => app(CheckoutFields::class)->forPage($landingPage),
            'checkoutUsesBlockDefaults' => app(CheckoutFields::class)->usesBlockDefaults($landingPage),
            'landingPage' => $landingPage,
            'initialAst' => $initialAst,
            'blockDefinitions' => BlockRegistry::getAllBlockDefinitions($themePrimaryColor),
            'themeTokens' => $themeTokens,
            'products' => $products,
            'categories' => $categories,
            'ai' => [
                'configured' => $this->settingsService->has('ai.gemini.api_key'),
                'enabled' => filter_var(
                    $this->settingsService->get('ai.gemini.enabled', true),
                    FILTER_VALIDATE_BOOLEAN
                ),
                'model' => null,
            ],
        ]);
    }
}
