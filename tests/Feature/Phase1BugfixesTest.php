<?php

declare(strict_types=1);

use App\Modules\Cart\Models\Cart;
use App\Modules\Cart\Models\CartItem;
use App\Modules\Catalog\Actions\UpdateProductAction;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Support\ProductPricing;
use App\Modules\Checkout\Actions\ProcessCodOrderAction;
use App\Modules\Checkout\Services\OrderRateLimiter;
use App\Modules\PageBuilder\Models\PolicyPage;
use Database\Seeders\BangladeshGeographicSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(BangladeshGeographicSeeder::class);
    RateLimiter::clear(app(OrderRateLimiter::class)->ipKey('127.0.0.1'));
});

test('checkout resolves active /pages/* policy URLs instead of broken /page/terms-conditions', function () {
    PolicyPage::updateOrCreate(
        ['slug' => 'terms'],
        ['title' => 'Terms', 'content' => '<p>Terms body</p>', 'is_published' => true, 'is_protected' => true]
    );
    PolicyPage::updateOrCreate(
        ['slug' => 'privacy-policy'],
        ['title' => 'Privacy', 'content' => '<p>Privacy body</p>', 'is_published' => true, 'is_protected' => true]
    );

    $product = Product::create([
        'title' => 'Policy Link Product',
        'slug' => 'policy-link-product',
        'regular_price' => 1000,
        'sale_price' => 900,
        'has_variants' => false,
        'status' => 'active',
    ]);
    ProductVariant::create([
        'product_id' => $product->id,
        'sku' => 'POL-1',
        'name' => 'Default',
        'regular_price' => 1000,
        'sale_price' => 900,
        'stock_quantity' => 5,
        'manage_stock' => true,
    ]);

    $this->get(route('checkout.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('policyLinks.terms_url', '/pages/terms')
            ->where('policyLinks.privacy_url', '/pages/privacy-policy')
        );
});

test('cart, pricing helper, and checkout honor product sale price when variant sale price is null and combo image fallback', function () {
    $product = Product::create([
        'title' => 'Mido Watch Test',
        'slug' => 'mido-watch-test',
        'regular_price' => 5000.00,
        'sale_price' => 4500.00,
        'has_variants' => true,
        'combo_pack_size' => 1,
        'combo_colors' => [['name' => 'Black', 'image_url' => '/storage/watch.webp']],
        'status' => 'active',
    ]);

    $variant = ProductVariant::create([
        'product_id' => $product->id,
        'sku' => 'WATCH-BM',
        'name' => 'Black / M',
        'attributes' => ['Color' => 'Black', 'Size' => 'M'],
        'regular_price' => 5000.00,
        'sale_price' => null,
        'stock_quantity' => 10,
        'manage_stock' => true,
    ]);

    $cart = Cart::create(['token' => (string) Str::uuid()]);
    CartItem::create([
        'cart_id' => $cart->id,
        'product_id' => $product->id,
        'variant_id' => $variant->id,
        'quantity' => 1,
    ]);

    $summary = $cart->fresh()->toSummaryArray();

    expect($summary['subtotal'])->toBe(4500.0)
        ->and($summary['items'][0]['unit_price'])->toBe(4500.0)
        ->and($summary['items'][0]['regular_price'])->toBe(5000.0)
        ->and($summary['items'][0]['variant_name'])->toBe('Black / M')
        ->and($summary['items'][0]['image_url'])->toBe('/storage/watch.webp');

    $order = app(ProcessCodOrderAction::class)->execute([
        'customer_name' => 'Tariqul Islam',
        'customer_phone' => '01712345679',
        'delivery_address' => 'Banani',
        'district' => 'Dhaka',
        'idempotency_key' => (string) Str::uuid(),
        'items' => [['variant_id' => $variant->id, 'quantity' => 1]],
    ], '127.0.0.1');

    expect((float) $order->subtotal)->toBe(4500.0);
});

test('combo and non-variant products keep product price authoritative across card, cart, and order', function () {
    $combo = Product::create([
        'title' => 'Nike Pant 4 Pcs Combo',
        'slug' => 'nike-pant-4-pcs',
        'regular_price' => 3600.00,
        'sale_price' => 3200.00,
        'has_variants' => false,
        'combo_pack_size' => 4,
        'status' => 'active',
    ]);

    $staleVariant = ProductVariant::create([
        'product_id' => $combo->id,
        'sku' => 'NIKE-4',
        'name' => 'Default',
        'regular_price' => 1650.00,
        'sale_price' => 1450.00,
        'stock_quantity' => 10,
        'manage_stock' => true,
    ]);

    $pricing = ProductPricing::resolve($combo, $staleVariant);
    expect($pricing['regular'])->toBe(3600.0)
        ->and($pricing['sale'])->toBe(3200.0)
        ->and($pricing['effective'])->toBe(3200.0);

    // Updating product price does not let stale variants[0] overwrite Default variant
    app(UpdateProductAction::class)->execute($combo, [
        'regular_price' => 3800.00,
        'sale_price' => 3400.00,
        'combo_pack_size' => 4,
        'variants' => [
            ['id' => $staleVariant->id, 'regular_price' => 1650.00, 'sale_price' => 1450.00],
        ],
    ]);

    $staleVariant->refresh();
    expect((float) $staleVariant->regular_price)->toBe(3800.0)
        ->and((float) $staleVariant->sale_price)->toBe(3400.0);
});
