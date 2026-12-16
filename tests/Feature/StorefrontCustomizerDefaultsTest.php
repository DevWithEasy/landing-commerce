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
