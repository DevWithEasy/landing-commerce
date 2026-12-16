<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('storefront customizer defaults and independent configured flags are shared', function () {
    $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontProductCardConfigured', false)
        ->where('storefrontHomepageConfigured', false)
        ->where('storefrontProductCheckoutConfigured', false)
        ->where('storefrontProductCard.desktop_columns', 4)
        ->has('storefrontHomepage.sections', 7)
        ->where('storefrontProductCheckout.checkout.page_title', 'Checkout'));

    $settings = app(SettingsService::class);
    $settings->set('storefront.product_card_config', json_encode(['desktop_columns' => 5, 'add_to_cart_label' => '<b>Buy</b>']), 'appearance');
    $settings->set('storefront.product_checkout_config', json_encode(['checkout' => ['submit_button_bg' => 'red']]), 'appearance');
    $this->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontProductCardConfigured', true)
        ->where('storefrontHomepageConfigured', false)
        ->where('storefrontProductCheckoutConfigured', true)
        ->where('storefrontProductCard.desktop_columns', 5)
        ->where('storefrontProductCard.add_to_cart_label', 'Buy')
        ->where('storefrontProductCheckout.checkout.submit_button_bg', '#f96d16'));
    $settings->set('storefront.homepage_config', '{invalid json', 'appearance');
    expect($settings->getHomepageConfig()['sections'])->toHaveCount(7);
});

test('customizer props are not shared on admin routes', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->get('/admin')->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('storefrontProductCard', null)->where('storefrontHomepage', null)->where('storefrontProductCheckout', null)
            ->where('storefrontProductCardConfigured', false)->where('storefrontHomepageConfigured', false)
            ->where('storefrontProductCheckoutConfigured', false));
});

test('unconfigured and reset editor defaults respect legacy homepage switches', function () {
    $settings = app(SettingsService::class);
    $settings->set('homepage.hero_slider_enabled', '0');
    $settings->set('homepage.new_arrivals_enabled', '0');
    $settings->set('homepage.category_sections_enabled', '0');
    $settings->set('homepage.promo_banners.enabled', '0');
    $sections = collect($settings->getHomepageConfig()['sections'])->keyBy('key');
    expect($sections['hero_slider']['enabled'])->toBeFalse()
        ->and($sections['new_arrivals']['enabled'])->toBeFalse()
        ->and($sections['category_sections']['enabled'])->toBeFalse()
        ->and($sections['promo_banners']['enabled'])->toBeFalse()
        ->and($sections['categories']['enabled'])->toBeTrue()
        ->and($sections['hero_slider']['view_all_label'])->toBe('');
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->get('/admin/appearance/storefront')
        ->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('homepageConfig.sections.0.enabled', false)
            ->where('defaultHomepageConfig.sections.0.enabled', false));
    $settings->set('storefront.homepage_config', json_encode(['sections' => [['key' => 'hero_slider', 'enabled' => true]]]), 'appearance');
    $this->post('/admin/appearance/storefront/reset', ['section' => 'homepage'])->assertSessionHasNoErrors();
    expect($settings->getHomepageConfig()['sections'][0]['enabled'])->toBeFalse();
});
