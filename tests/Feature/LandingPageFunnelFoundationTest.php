<?php

declare(strict_types=1);

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig as Funnel;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

test('defaults are safe and sanitizer rejects malformed money and strips tags', function () {
    expect(Funnel::sanitize([]))->toBe(Funnel::defaults());
    $config = Funnel::sanitize([
        'shipping_mode' => 'free', 'shipping_method_ids' => [1, '2', '2', 0, -1, '2.5', true, '9999999999999999999999'],
        'payment_mode' => 'custom_methods', 'payment_method_codes' => ['cod', 'bkash', 'cod', 'bad code', '<script>'],
        'order_bump' => ['enabled' => '1', 'product_id' => '12', 'variant_id' => '13', 'offer_price' => '9999999999.99', 'headline' => '<b>Offer</b>', 'highlight_color' => '#AABBCC'],
        'thank_you' => ['custom_message' => '<script>alert(1)</script>thanks'],
        'ignored' => 'unsafe',
    ]);
    expect($config['shipping_method_ids'])->toBe([1, 2])->and($config['payment_method_codes'])->toBe(['cod', 'bkash'])
        ->and($config['order_bump']['offer_price'])->toBe('9999999999.99')->and($config['order_bump']['headline'])->toBe('Offer')
        ->and($config['order_bump']['highlight_color'])->toBe('#aabbcc')->and($config['thank_you']['custom_message'])->toBe('alert(1)thanks')
        ->and($config)->not->toHaveKey('ignored');
    foreach (['-1', '10000000000', '1.001', '1e3', 'NaN', [], true] as $invalid) {
        expect(Funnel::sanitize(['order_bump' => ['offer_price' => $invalid]])['order_bump']['offer_price'])->toBeNull();
    }
    expect(Funnel::sanitize(['order_bump' => ['offer_price' => 0]])['order_bump']['offer_price'])->toBe('0.00')
        ->and(Funnel::sanitize(['order_bump' => ['offer_price' => '12.3']])['order_bump']['offer_price'])->toBe('12.30')
        ->and(Funnel::sanitize(['shipping_mode' => 'bad', 'payment_mode' => 'bad'])['shipping_mode'])->toBe('global');
});

test('landing pages persist funnel settings and expose order relations', function () {
    $page = LandingPage::create(['title' => 'Funnel', 'slug' => 'funnel', 'status' => 'draft', 'funnel_settings' => ['shipping_mode' => 'free']]);
    expect($page->fresh()->funnel_settings)->toBe(['shipping_mode' => 'free'])
        ->and($page->orders()->getForeignKeyName())->toBe('landing_page_id')
        ->and($page->incompleteOrders()->getForeignKeyName())->toBe('landing_page_id');
    $empty = LandingPage::create(['title' => 'Default', 'slug' => 'default', 'status' => 'draft']);
    expect($empty->fresh()->funnel_settings)->toBeNull();
});

test('shipping resolution honors active methods and fails closed for empty custom lists', function () {
    $a = ShippingMethod::create(['name' => 'A', 'code' => 'a', 'rate' => 60, 'is_active' => true]);
    $b = ShippingMethod::create(['name' => 'B', 'code' => 'b', 'rate' => 100, 'is_active' => true]);
    $inactive = ShippingMethod::create(['name' => 'C', 'code' => 'c', 'rate' => 50, 'is_active' => false]);
    $page = new LandingPage(['funnel_settings' => ['shipping_mode' => 'custom_methods', 'shipping_method_ids' => [$b->id, $inactive->id]]]);
    DB::enableQueryLog();
    DB::flushQueryLog();
    $resolved = Funnel::resolveShippingMethods($page, collect([$a, $b, $inactive]));
    expect($resolved['methods']->pluck('id')->all())->toBe([$b->id])->and(DB::getQueryLog())->toBeEmpty();
    $page->funnel_settings = ['shipping_mode' => 'custom_methods', 'shipping_method_ids' => []];
    expect(Funnel::resolveShippingMethods($page)['methods'])->toHaveCount(0);
    $page->funnel_settings = ['shipping_mode' => 'free', 'free_shipping_label' => ''];
    DB::flushQueryLog();
    $free = Funnel::resolveShippingMethods($page);
    expect($free['methods'])->toHaveCount(0)->and($free['free_label'])->toBe('Free Delivery')->and(DB::getQueryLog())->toBeEmpty();
    DB::disableQueryLog();
});

test('order bump needs matching active product and in stock variant with bounded server price', function () {
    $product = Product::create(['title' => 'Filter', 'slug' => 'filter', 'regular_price' => '120.00', 'status' => 'active']);
    $variant = ProductVariant::create(['product_id' => $product->id, 'name' => 'One', 'sku' => 'filter-1', 'regular_price' => '120.00', 'sale_price' => '100.00', 'manage_stock' => true, 'stock_quantity' => 1]);
    $page = new LandingPage(['funnel_settings' => ['order_bump' => ['enabled' => true, 'product_id' => $product->id, 'variant_id' => $variant->id, 'offer_price' => '80.00']]]);
    $result = Funnel::resolveOrderBump($page);
    expect($result['regular_price'])->toBe('120.00')->and($result['offer_price'])->toBe('80.00');
    $page->funnel_settings = ['order_bump' => ['enabled' => true, 'product_id' => $product->id, 'variant_id' => $variant->id, 'offer_price' => '110.00']];
    expect(Funnel::resolveOrderBump($page)['offer_price'])->toBe('100.00');
    $variant->update(['stock_quantity' => 0]);
    expect(Funnel::resolveOrderBump($page))->toBeNull();
    $variant->update(['manage_stock' => false]);
    expect(Funnel::resolveOrderBump($page))->not->toBeNull();
    $product->update(['status' => 'draft']);
    expect(Funnel::resolveOrderBump($page))->toBeNull();
    $page->funnel_settings = ['order_bump' => ['enabled' => false]];
    DB::enableQueryLog();
    DB::flushQueryLog();
    expect(Funnel::resolveOrderBump($page))->toBeNull()->and(DB::getQueryLog())->toBeEmpty();
    DB::disableQueryLog();
});
