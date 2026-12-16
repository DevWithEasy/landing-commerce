<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function storefrontCustomizerUser(string $role): User
{
    return User::factory()->create(['role' => $role]);
}

function storefrontCustomizerPayload(): array
{
    $settings = app(SettingsService::class);

    return [
        'section' => 'all', 'productCardConfig' => $settings->getProductCardConfig(),
        'homepageConfig' => $settings->getHomepageConfig(), 'productCheckoutConfig' => $settings->getProductCheckoutConfig(),
    ];
}

test('only appearance managers can access and modify the storefront customizer', function () {
    $payload = storefrontCustomizerPayload();
    $this->get('/admin/appearance/storefront')->assertRedirect('/login');
    $this->post('/admin/appearance/storefront', $payload)->assertRedirect('/login');
    $this->post('/admin/appearance/storefront/reset', ['section' => 'all'])->assertRedirect('/login');
    foreach (['super_admin', 'store_manager'] as $role) {
        $this->actingAs(storefrontCustomizerUser($role))->get('/admin/appearance/storefront')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Appearance/StorefrontCustomizer')
                ->has('productCardConfig')->has('homepageConfig')->has('productCheckoutConfig')
                ->has('defaultProductCardConfig')->has('defaultHomepageConfig')->has('defaultProductCheckoutConfig'));
    }
    foreach (['fulfillment_agent', 'customer'] as $role) {
        $this->actingAs(storefrontCustomizerUser($role))->get('/admin/appearance/storefront')->assertForbidden();
        $this->post('/admin/appearance/storefront', $payload)->assertForbidden();
        $this->post('/admin/appearance/storefront/reset', ['section' => 'all'])->assertForbidden();
    }
});

test('settings save independently and reset without modifying other sections', function () {
    $this->actingAs(storefrontCustomizerUser('super_admin'));
    $payload = storefrontCustomizerPayload();
    $payload['productCardConfig']['add_to_cart_label'] = '<b>কিনুন</b>';
    $payload['homepageConfig']['sections'][0]['title'] = '<i>Offer</i>';
    $payload['productCheckoutConfig']['checkout']['page_title'] = 'Checkout today';
    $this->withUnencryptedCookie('admin_language', 'bn')->post('/admin/appearance/storefront', $payload)
        ->assertSessionHasNoErrors()->assertSessionHas('success', 'স্টোরফ্রন্টের সেটিংস সংরক্ষিত হয়েছে।');
    $settings = app(SettingsService::class);
    expect($settings->getProductCardConfig()['add_to_cart_label'])->toBe('কিনুন')
        ->and($settings->getHomepageConfig()['sections'][0]['title'])->toBe('Offer')
        ->and($settings->getProductCheckoutConfig()['checkout']['page_title'])->toBe('Checkout today');
    $payload['section'] = 'product_card';
    $payload['productCardConfig']['add_to_cart_label'] = '';
    $payload['homepageConfig']['sections'][0]['title'] = 'Not saved';
    $this->post('/admin/appearance/storefront', $payload)->assertSessionHasNoErrors();
    expect($settings->getProductCardConfig()['add_to_cart_label'])->toBe('')
        ->and($settings->getHomepageConfig()['sections'][0]['title'])->toBe('Offer');
    $this->post('/admin/appearance/storefront/reset', ['section' => 'homepage'])->assertSessionHasNoErrors();
    expect($settings->has('storefront.homepage_config'))->toBeFalse()->and($settings->has('storefront.product_card_config'))->toBeTrue()
        ->and($settings->has('storefront.product_checkout_config'))->toBeTrue();
    $this->post('/admin/appearance/storefront/reset', ['section' => 'all'])->assertSessionHasNoErrors();
    expect($settings->has('storefront.product_card_config'))->toBeFalse()->and($settings->has('storefront.product_checkout_config'))->toBeFalse();
});

test('invalid data is rejected in both languages without saving partial updates', function () {
    $this->actingAs(storefrontCustomizerUser('store_manager'));
    $payload = storefrontCustomizerPayload();
    $payload['productCardConfig']['desktop_columns'] = 6;
    $payload['productCardConfig']['colors']['button_bg'] = 'red';
    $payload['productCardConfig']['unexpected'] = 'bad';
    $payload['homepageConfig']['sections'][1]['key'] = $payload['homepageConfig']['sections'][0]['key'];
    $payload['productCheckoutConfig']['checkout']['submit_button_bg'] = '#zzzzzz';
    $this->withUnencryptedCookie('admin_language', 'bn')->post('/admin/appearance/storefront', $payload)
        ->assertSessionHasErrors(['productCardConfig', 'productCardConfig.desktop_columns', 'productCardConfig.colors.button_bg', 'homepageConfig.sections.0.key', 'productCheckoutConfig.checkout.submit_button_bg']);
    expect(app(SettingsService::class)->has('storefront.product_card_config'))->toBeFalse()
        ->and(app(SettingsService::class)->has('storefront.homepage_config'))->toBeFalse();
    $this->withUnencryptedCookie('admin_language', 'en')->post('/admin/appearance/storefront', ['section' => 'unknown'])
        ->assertSessionHasErrors('section');
    $this->withUnencryptedCookie('admin_language', 'bn')->post('/admin/appearance/storefront/reset', ['section' => 'unknown'])
        ->assertSessionHasErrors(['section' => 'নির্বাচিত বিভাগ বৈধ নয়।']);
});
