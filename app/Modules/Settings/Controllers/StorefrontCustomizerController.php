<?php

declare(strict_types=1);

namespace App\Modules\Settings\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Category;
use App\Modules\Settings\Requests\UpdateStorefrontCustomizerRequest;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\StorefrontCustomizerConfig;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class StorefrontCustomizerController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(private readonly SettingsService $settings) {}

    public function edit(): Response
    {
        Gate::authorize('manage-appearance');

        return Inertia::render('Admin/Appearance/StorefrontCustomizer', [
            'productCardConfig' => $this->settings->getProductCardConfig(),
            'homepageConfig' => $this->settings->getHomepageConfig(),
            'productCheckoutConfig' => $this->settings->getProductCheckoutConfig(),
            'categoryOptions' => Category::query()->active()->orderBy('name')->get(['id', 'name'])->map->only(['id', 'name'])->all(),
            'defaultProductCardConfig' => StorefrontCustomizerConfig::defaultProductCardConfig($this->settings),
            'defaultHomepageConfig' => $this->settings->getDefaultHomepageConfig(),
            'defaultProductCheckoutConfig' => StorefrontCustomizerConfig::defaultProductCheckoutConfig($this->settings),
        ]);
    }

    public function update(UpdateStorefrontCustomizerRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $section = $validated['section'];
        DB::transaction(function () use ($section, $validated): void {
            if (in_array($section, ['product_card', 'all'], true)) {
                $config = StorefrontCustomizerConfig::sanitizeProductCardConfig($validated['productCardConfig'], $this->settings);
                $this->settings->set('storefront.product_card_config', json_encode($config, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'appearance');
            }
            if (in_array($section, ['homepage', 'all'], true)) {
                $config = StorefrontCustomizerConfig::sanitizeHomepageConfig($validated['homepageConfig']);
                $this->settings->set('storefront.homepage_config', json_encode($config, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'appearance');
            }
            if (in_array($section, ['product_checkout', 'all'], true)) {
                $config = StorefrontCustomizerConfig::sanitizeProductCheckoutConfig($validated['productCheckoutConfig'], $this->settings);
                $this->settings->set('storefront.product_checkout_config', json_encode($config, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'appearance');
            }
        });

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? 'স্টোরফ্রন্টের সেটিংস সংরক্ষিত হয়েছে।' : 'Storefront settings saved.');
    }

    public function reset(Request $request): RedirectResponse
    {
        Gate::authorize('manage-appearance');
        $validated = $request->validate(['section' => ['required', 'in:product_card,homepage,product_checkout,all']], $this->adminValidationMessages($request), $this->usesBengaliAdminLanguage($request) ? ['section' => 'বিভাগ'] : []);
        $section = $validated['section'];
        DB::transaction(function () use ($section): void {
            foreach (['product_card', 'homepage', 'product_checkout'] as $key) {
                if ($section === 'all' || $section === $key) {
                    $this->settings->forget('storefront.'.$key.'_config');
                }
            }
        });

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? 'নির্বাচিত স্টোরফ্রন্ট সেটিংস ডিফল্টে ফিরিয়ে আনা হয়েছে।' : 'Selected storefront settings reset to defaults.');
    }
}
