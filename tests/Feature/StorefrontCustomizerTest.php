<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Services\SettingsService;
use Database\Seeders\BangladeshGeographicSeeder;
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

test('configured props reach product and checkout while the campaign blade stays independent', function () {
    $this->seed(BangladeshGeographicSeeder::class);
    $settings = app(SettingsService::class);
    $settings->set('storefront.product_card_config', json_encode(['add_to_cart_label' => 'Unique card marker']), 'appearance');
    $settings->set('storefront.homepage_config', json_encode(['sections' => [['key' => 'hero_slider', 'title' => 'Unique homepage marker']]]), 'appearance');
    $settings->set('storefront.product_checkout_config', json_encode(['checkout' => ['page_title' => 'Unique checkout marker']]), 'appearance');
    $product = Product::create(['title' => 'Sample product', 'slug' => 'sample-product', 'regular_price' => 1000, 'status' => 'active']);
    ProductVariant::create(['product_id' => $product->id, 'sku' => 'SAMPLE-1', 'name' => 'Default', 'regular_price' => 1000, 'stock_quantity' => 5, 'manage_stock' => true]);
    foreach (['/', '/shop', '/product/sample-product', '/checkout/sample-product', '/checkout'] as $url) {
        $this->get($url)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('storefrontProductCardConfigured', true)->where('storefrontHomepageConfigured', true)
            ->where('storefrontProductCheckoutConfigured', true)->where('storefrontProductCard.add_to_cart_label', 'Unique card marker')
            ->where('storefrontHomepage.sections.0.title', 'Unique homepage marker')
            ->where('storefrontProductCheckout.checkout.page_title', 'Unique checkout marker'));
    }
    $landing = LandingPage::create(['title' => 'Campaign', 'slug' => 'independent-campaign', 'status' => 'published']);
    $revision = LandingPageRevision::create(['landing_page_id' => $landing->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'settings' => [], 'blocks' => []]]);
    $landing->update(['published_revision_id' => $revision->id]);
    $this->get('/p/independent-campaign')->assertOk()->assertDontSee('Unique card marker')->assertDontSee('Unique homepage marker')->assertDontSee('Unique checkout marker');
});

test('all individual tabs can be saved and reset independently with localized success', function () {
    $this->actingAs(storefrontCustomizerUser('store_manager'));
    $payload = storefrontCustomizerPayload();
    $tabs = ['product_card' => 'productCardConfig', 'homepage' => 'homepageConfig', 'product_checkout' => 'productCheckoutConfig'];
    foreach ($tabs as $section => $key) {
        $this->withUnencryptedCookie('admin_language', 'en')->post('/admin/appearance/storefront', ['section' => $section, $key => $payload[$key]])
            ->assertSessionHasNoErrors()->assertSessionHas('success', 'Storefront settings saved.');
    }
    $settings = app(SettingsService::class);
    foreach (array_keys($tabs) as $index => $section) {
        expect($settings->has('storefront.'.$section.'_config'))->toBeTrue();
        $this->withUnencryptedCookie('admin_language', 'bn')->post('/admin/appearance/storefront/reset', ['section' => $section])
            ->assertSessionHasNoErrors()->assertSessionHas('success', 'নির্বাচিত স্টোরফ্রন্ট সেটিংস ডিফল্টে ফিরিয়ে আনা হয়েছে।');
        foreach (array_keys($tabs) as $otherIndex => $other) {
            expect($settings->has('storefront.'.$other.'_config'))->toBe($otherIndex > $index);
        }
    }
});

test('layout choices save per tab and flow into storefront shared props', function () {
    $this->actingAs(storefrontCustomizerUser('super_admin'));
    $payload = storefrontCustomizerPayload();
    $payload['productCardConfig']['card_variant'] = 'tech_spec';
    $payload['homepageConfig']['hero_layout'] = 'bento_split';
    $payload['homepageConfig']['category_layout'] = 'circle_story';
    $payload['homepageConfig']['promo_layout'] = 'full_strip';
    $payload['homepageConfig']['section_heading_style'] = 'accent_bar';
    $payload['productCheckoutConfig']['shop'] = ['shop_layout' => 'compact_catalog', 'shop_hero_style' => 'compact_breadcrumb', 'default_view' => 'list'];
    $payload['productCheckoutConfig']['product_detail']['detail_layout'] = 'editorial_stacked';
    $payload['productCheckoutConfig']['product_detail']['tabs_style'] = 'stacked_cards';
    $payload['productCheckoutConfig']['checkout']['checkout_layout'] = 'compact_boxed';
    foreach (['product_card' => 'productCardConfig', 'homepage' => 'homepageConfig', 'product_checkout' => 'productCheckoutConfig'] as $section => $key) {
        $this->post('/admin/appearance/storefront', ['section' => $section, $key => $payload[$key]])->assertSessionHasNoErrors();
    }
    $settings = app(SettingsService::class);
    expect($settings->getProductCardConfig()['card_variant'])->toBe('tech_spec')
        ->and($settings->getHomepageConfig()['hero_layout'])->toBe('bento_split')
        ->and($settings->getHomepageConfig()['category_layout'])->toBe('circle_story')
        ->and($settings->getHomepageConfig()['promo_layout'])->toBe('full_strip')
        ->and($settings->getHomepageConfig()['section_heading_style'])->toBe('accent_bar')
        ->and($settings->getProductCheckoutConfig()['shop'])->toBe($payload['productCheckoutConfig']['shop'])
        ->and($settings->getProductCheckoutConfig()['product_detail']['detail_layout'])->toBe('editorial_stacked')
        ->and($settings->getProductCheckoutConfig()['product_detail']['tabs_style'])->toBe('stacked_cards')
        ->and($settings->getProductCheckoutConfig()['checkout']['checkout_layout'])->toBe('compact_boxed');
    foreach (['/', '/shop'] as $url) {
        $this->get($url)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('storefrontProductCard.card_variant', 'tech_spec')->where('storefrontHomepage.hero_layout', 'bento_split')
            ->where('storefrontProductCheckout.shop.default_view', 'list')->where('storefrontProductCheckout.product_detail.tabs_style', 'stacked_cards')
            ->where('storefrontProductCheckout.checkout.checkout_layout', 'compact_boxed'));
    }
});

test('invalid layout choices are rejected with English and Bengali feedback without persisting', function () {
    $this->actingAs(storefrontCustomizerUser('super_admin'));
    $payload = storefrontCustomizerPayload();
    $payload['productCardConfig']['card_variant'] = 'unsafe';
    $payload['homepageConfig']['hero_layout'] = 'unsafe';
    $payload['productCheckoutConfig']['shop']['shop_layout'] = 'unsafe';
    $payload['productCheckoutConfig']['product_detail']['tabs_style'] = 'unsafe';
    $payload['productCheckoutConfig']['checkout']['checkout_layout'] = 'unsafe';
    foreach (['en', 'bn'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->post('/admin/appearance/storefront', $payload)
            ->assertSessionHasErrors(['productCardConfig.card_variant', 'homepageConfig.hero_layout', 'productCheckoutConfig.shop.shop_layout', 'productCheckoutConfig.product_detail.tabs_style', 'productCheckoutConfig.checkout.checkout_layout']);
        $error = session('errors')->first('homepageConfig.hero_layout');
        expect($error)->toContain($language === 'bn' ? 'নির্বাচিত' : 'selected');
    }
    $settings = app(SettingsService::class);
    expect($settings->has('storefront.product_card_config'))->toBeFalse()
        ->and($settings->has('storefront.homepage_config'))->toBeFalse()->and($settings->has('storefront.product_checkout_config'))->toBeFalse();
});
