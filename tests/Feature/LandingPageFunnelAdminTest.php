<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->page = LandingPage::create(['title' => 'Campaign', 'slug' => 'funnel-admin', 'status' => 'draft']);
    $this->shipping = ShippingMethod::create(['name' => 'Delivery', 'code' => 'funnel-ship', 'rate' => '60.00', 'is_active' => true]);
    $this->payment = PaymentMethod::create(['name' => 'Cash', 'code' => 'cod', 'is_active' => true]);
    $this->product = Product::create(['title' => 'Filter', 'slug' => 'admin-funnel-filter', 'status' => 'active', 'regular_price' => '100.00']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'sku' => 'ADM-FUN-1', 'name' => 'One', 'regular_price' => '100.00', 'sale_price' => '80.00', 'stock_quantity' => 2, 'manage_stock' => true]);
    $this->config = LandingPageFunnelConfig::defaults();
    $this->config['shipping_mode'] = 'custom_methods';
    $this->config['shipping_method_ids'] = [$this->shipping->id];
    $this->config['payment_mode'] = 'custom_methods';
    $this->config['payment_method_codes'] = ['cod'];
    $this->config['order_bump'] = [...$this->config['order_bump'], 'enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id, 'offer_price' => '45.25', 'headline' => '<b>Extra</b>'];
});

test('funnel settings are restricted to landing page managers and saved sanitized', function () {
    $url = '/admin/landing-pages/'.$this->page->id.'/funnel';
    $this->patch($url, $this->config)->assertRedirect('/login');
    foreach (['fulfillment_agent', 'customer'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]))->patch($url, $this->config)->assertForbidden();
    }
    foreach (['super_admin', 'store_manager'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]))->withUnencryptedCookie('admin_language', 'bn')->from('/admin/landing-pages')
            ->patch($url, $this->config)->assertRedirect('/admin/landing-pages')->assertSessionHasNoErrors()->assertSessionHas('success', 'ফানেল সেটিংস সংরক্ষিত হয়েছে।');
        expect($this->page->fresh()->funnel_settings['order_bump']['headline'])->toBe('Extra')
            ->and($this->page->fresh()->funnel_settings['order_bump']['offer_price'])->toBe('45.25');
    }
});

test('invalid custom method lists, cross-product variants and excessive prices are rejected', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withCredentials()->withUnencryptedCookie('admin_language', 'bn');
    $url = '/admin/landing-pages/'.$this->page->id.'/funnel';
    $bad = $this->config;
    $bad['shipping_method_ids'] = [];
    $bad['payment_method_codes'] = [];
    $this->patchJson($url, $bad)->assertUnprocessable()->assertJsonValidationErrors(['shipping_method_ids', 'payment_method_codes']);
    $bad = $this->config;
    $bad['order_bump']['product_id'] = 999999;
    $response = $this->patchJson($url, $bad)->assertUnprocessable()->assertJsonValidationErrors('order_bump.variant_id');
    expect($response->json('errors')['order_bump.variant_id'][0])->toBe('সক্রিয় পণ্যের সঠিক ভ্যারিয়েন্ট নির্বাচন করুন।');
    $bad = $this->config;
    $bad['order_bump']['offer_price'] = '80.01';
    $response = $this->patchJson($url, $bad)->assertUnprocessable()->assertJsonValidationErrors('order_bump.offer_price');
    expect($response->json('errors')['order_bump.offer_price'][0])->toBe('Offer Price বর্তমান বিক্রয়মূল্যের বেশি হতে পারবে না।');
    $this->shipping->update(['is_active' => false]);
    $this->patchJson($url, $this->config)->assertUnprocessable()->assertJsonValidationErrors(['shipping_method_ids.0']);
    expect($this->page->fresh()->funnel_settings)->toBeNull();
});

test('admin landing page index reports funnel counts and revenue excluding cancelled returned and spam', function () {
    foreach (['pending' => '10.25', 'delivered' => '20.25', 'cancelled' => '30.00', 'returned' => '40.00', 'spam' => '50.00'] as $status => $total) {
        Order::create(['order_number' => 'ORD-'.$status, 'idempotency_key' => 'F-'.$status, 'landing_page_id' => $this->page->id, 'customer_name' => 'Test', 'customer_phone' => '01700000000', 'delivery_address' => 'Dhaka', 'district' => 'Dhaka', 'subtotal' => $total, 'shipping_fee' => '0.00', 'discount' => '0.00', 'total' => $total, 'status' => $status]);
    }
    IncompleteOrder::create(['draft_token' => 'funnel-lead-1', 'source' => 'landing_page', 'landing_page_id' => $this->page->id]);
    IncompleteOrder::create(['draft_token' => 'funnel-lead-2', 'source' => 'landing_page', 'landing_page_id' => $this->page->id]);
    $this->actingAs(User::factory()->create(['role' => 'store_manager']))->get('/admin/landing-pages')->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/LandingPages/Index')->where('landingPages.data.0.orders_count', 5)
            ->where('landingPages.data.0.incomplete_orders_count', 2)->where('landingPages.data.0.orders_revenue', fn ($value) => (string) $value === '30.5' || (string) $value === '30.50')
            ->has('products.0.variants', 1)->has('shippingMethods', 1)->has('paymentMethods', 1)->has('funnelDefaults'));
});

test('funnel settings return English validation and JSON confirmation', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withUnencryptedCookie('admin_language', 'en');
    $url = '/admin/landing-pages/'.$this->page->id.'/funnel';
    $bad = $this->config;
    $bad['order_bump']['offer_price'] = '80.01';
    $response = $this->patchJson($url, $bad)->assertUnprocessable()->assertJsonValidationErrors('order_bump.offer_price');
    expect($response->json('errors')['order_bump.offer_price'][0])->toBe('Offer price cannot exceed the current variant price.');
    $this->patchJson($url, $this->config)->assertOk()->assertJsonPath('message', 'Funnel settings saved.')
        ->assertJsonPath('funnel_settings.order_bump.headline', 'Extra');

    $trimmed = $this->config;
    $trimmed['order_bump']['offer_price'] = ' 35.50 ';
    $this->patchJson($url, $trimmed)->assertOk()
        ->assertJsonPath('funnel_settings.order_bump.offer_price', '35.50');

    $disabledBump = $this->config;
    $disabledBump['order_bump']['enabled'] = false;
    $disabledBump['order_bump']['offer_price'] = 'not-a-price';
    $this->patchJson($url, $disabledBump)->assertOk();
});

test('funnel settings modal can also update and sync multiple landing page linked products', function () {
    $secondProduct = Product::create(['title' => 'Extra Pack', 'slug' => 'admin-funnel-extra', 'status' => 'active', 'regular_price' => '150.00']);
    $revision = LandingPageRevision::create([
        'landing_page_id' => $this->page->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'blocks' => [
                ['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => ['productId' => 0, 'productIds' => []]],
            ],
        ],
    ]);

    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withUnencryptedCookie('admin_language', 'en');
    $url = '/admin/landing-pages/'.$this->page->id.'/funnel';

    $payload = $this->config;
    $payload['product_id'] = $this->product->id;
    $payload['product_ids'] = [$this->product->id, $secondProduct->id];
    $this->patchJson($url, $payload)
        ->assertOk()
        ->assertJsonPath('product_id', $this->product->id)
        ->assertJsonPath('product_ids', [$this->product->id, $secondProduct->id]);

    expect($this->page->fresh()->product_id)->toBe($this->product->id)
        ->and($this->page->fresh()->product_ids)->toBe([$this->product->id, $secondProduct->id])
        ->and($revision->fresh()->ast_content['blocks'][0]['props']['productIds'])->toBe([$this->product->id, $secondProduct->id]);

    $clearPayload = $this->config;
    $clearPayload['product_id'] = null;
    $clearPayload['product_ids'] = [];
    $this->patchJson($url, $clearPayload)
        ->assertOk()
        ->assertJsonPath('product_id', null)
        ->assertJsonPath('product_ids', []);

    expect($this->page->fresh()->product_id)->toBeNull()
        ->and($this->page->fresh()->product_ids)->toBe([])
        ->and($revision->fresh()->ast_content['blocks'][0]['props']['productIds'])->toBe([]);
});

test('funnel settings save and validate checkout product source and selection mode', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withUnencryptedCookie('admin_language', 'en');
    $url = '/admin/landing-pages/'.$this->page->id.'/funnel';

    $invalid = $this->config;
    $invalid['checkout_product_source'] = 'invalid_source';
    $invalid['product_selection_mode'] = 'invalid_mode';
    $this->patchJson($url, $invalid)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['checkout_product_source', 'product_selection_mode']);

    $valid = $this->config;
    $valid['checkout_product_source'] = 'widgets';
    $valid['product_selection_mode'] = 'multiple';

    $this->patchJson($url, $valid)
        ->assertOk()
        ->assertJsonPath('funnel_settings.checkout_product_source', 'widgets')
        ->assertJsonPath('funnel_settings.product_selection_mode', 'multiple');

    $saved = $this->page->fresh()->funnel_settings;
    expect($saved['checkout_product_source'])->toBe('widgets')
        ->and($saved['product_selection_mode'])->toBe('multiple');
});
