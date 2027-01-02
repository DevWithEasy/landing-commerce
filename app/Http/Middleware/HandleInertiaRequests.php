<?php

namespace App\Http\Middleware;

use App\Modules\Cart\Services\CartManagerService;
use App\Modules\Catalog\Models\Category;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\Settings\Middleware\PreviewThemePresetMiddleware;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Throwable;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user('web') ? [
                    'id' => $request->user('web')->id,
                    'name' => $request->user('web')->name,
                    'email' => $request->user('web')->email,
                    'role' => $request->user('web')->role,
                ] : null,
                'customer' => $request->user('customer') ? [
                    'id' => $request->user('customer')->id,
                    'name' => $request->user('customer')->name,
                    'email' => $request->user('customer')->email,
                    'phone' => $request->user('customer')->phone,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'themePreview' => fn (): ?string => $request->attributes->get(PreviewThemePresetMiddleware::QUERY_KEY),
            'incompleteOrdersNewCount' => function () use ($request): int {
                if (! $request->is('admin*') || ! $request->user('web')?->canManageOrders()) {
                    return 0;
                }
                try {
                    return IncompleteOrder::where('status', IncompleteOrderStatus::NEW)->count();
                } catch (Throwable) {
                    return 0;
                }
            },
            'cart' => function () use ($request) {
                /** @var CartManagerService $manager */
                $manager = app(CartManagerService::class);
                $cart = $manager->getCart($request);

                return $cart ? $cart->toSummaryArray() : [
                    'id' => null,
                    'total_items' => 0,
                    'subtotal' => 0,
                    'formatted_subtotal' => '৳0',
                    'items' => [],
                    'is_empty' => true,
                ];
            },
            'navCategories' => function () use ($request) {
                if ($request->is('admin*')) {
                    return [];
                }
                try {
                    return Category::toTree(true);
                } catch (Throwable) {
                    return [];
                }
            },
            'storefrontHeaderConfigured' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return app(SettingsService::class)->has('storefront.header_config');
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontFooterConfigured' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return app(SettingsService::class)->has('storefront.footer_config');
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontHeader' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    return app(SettingsService::class)->getHeaderConfig();
                } catch (Throwable) {
                    return null;
                }
            },
            'storefrontFooter' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    return app(SettingsService::class)->getFooterConfig();
                } catch (Throwable) {
                    return null;
                }
            },
            'storefrontProductCardConfigured' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return app(SettingsService::class)->has('storefront.product_card_config');
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontProductCard' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    return app(SettingsService::class)->getProductCardConfig();
                } catch (Throwable) {
                    return null;
                }
            },
            'storefrontHomepageConfigured' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return app(SettingsService::class)->has('storefront.homepage_config');
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontHomepage' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    return app(SettingsService::class)->getHomepageConfig();
                } catch (Throwable) {
                    return null;
                }
            },
            'storefrontProductCheckoutConfigured' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return app(SettingsService::class)->has('storefront.product_checkout_config');
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontProductCheckout' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    return app(SettingsService::class)->getProductCheckoutConfig();
                } catch (Throwable) {
                    return null;
                }
            },
            'storefrontLanguageSwitcher' => function () use ($request): bool {
                if ($request->is('admin*')) {
                    return false;
                }
                try {
                    return filter_var(
                        app(SettingsService::class)->get('store.language_switcher', false),
                        FILTER_VALIDATE_BOOLEAN
                    );
                } catch (Throwable) {
                    return false;
                }
            },
            'storefrontLanguage' => function () use ($request): string {
                if ($request->is('admin*')) {
                    return 'en';
                }
                try {
                    /** @var SettingsService $settings */
                    $settings = app(SettingsService::class);
                    $switcherEnabled = filter_var(
                        $settings->get('store.language_switcher', false),
                        FILTER_VALIDATE_BOOLEAN
                    );
                    if ($switcherEnabled) {
                        $cookieLang = $request->cookie('storefront_language');
                        if (in_array($cookieLang, ['en', 'bn'], true)) {
                            return $cookieLang;
                        }
                    }

                    return $settings->get('store.language', 'en') === 'bn' ? 'bn' : 'en';
                } catch (Throwable) {
                    return 'en';
                }
            },
            'storefrontTheme' => function () use ($request) {
                if ($request->is('admin*')) {
                    return null;
                }
                try {
                    /** @var SettingsService $settings */
                    $settings = app(SettingsService::class);

                    return [
                        'store_name' => (string) $settings->get('store.name', config('app.name', 'Landing Commerce')),
                        'store_phone' => (string) $settings->get('store.phone', ''),
                        'store_whatsapp' => (string) $settings->get('store.whatsapp', ''),
                        'logo_url' => (string) $settings->get('store.logo_url', ''),
                        'favicon_url' => (string) $settings->get('store.favicon_url', ''),
                        'primary_color' => (string) $settings->get('theme.primary_color', '#4f46e5'),
                        'secondary_color' => (string) $settings->get('theme.secondary_color', '#06b6d4'),
                        'accent_color' => (string) $settings->get('theme.accent_color', '#f59e0b'),
                        'font_family' => (string) $settings->get('theme.font_family', 'Hind Siliguri, Inter, sans-serif'),
                        'custom_css' => (string) $settings->get('theme.custom_css', ''),
                    ];
                } catch (Throwable) {
                    return null;
                }
            },
        ];
    }
}
