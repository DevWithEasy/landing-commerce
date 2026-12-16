<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Shipping\Models\District;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->admin = User::factory()->create(['role' => 'super_admin']);

    $this->zone = ShippingZone::create([
        'name' => 'Inside Dhaka',
        'code' => 'inside_dhaka',
        'rate' => 70.00,
        'delivery_time' => '24-48 hours',
        'is_active' => true,
    ]);

    District::create([
        'name' => 'Dhaka',
        'bn_name' => 'ঢাকা',
        'shipping_zone_id' => $this->zone->id,
    ]);

    $this->paidShipping = ShippingMethod::create([
        'name' => 'Inside Dhaka Standard',
        'code' => 'inside_dhaka_std',
        'shipping_zone_id' => $this->zone->id,
        'zone_code' => 'inside_dhaka',
        'rate' => 70.00,
        'delivery_time' => '24-48 hours',
        'is_active' => true,
        'is_default' => true,
        'sort_order' => 1,
    ]);
});

test('admin can create and update a product with is_free_shipping enabled', function (): void {
    $this->actingAs($this->admin)->post('/admin/products', [
        'title' => 'Free Ship Smart Watch',
        'regular_price' => 2500,
        'sale_price' => 1990,
        'has_variants' => false,
        'is_free_shipping' => true,
        'stock_quantity' => 10,
        'status' => 'active',
    ])->assertRedirect();

    $product = Product::where('title', 'Free Ship Smart Watch')->firstOrFail();
    expect($product->is_free_shipping)->toBeTrue();

    $this->actingAs($this->admin)->put("/admin/products/{$product->id}", [
        'title' => 'Free Ship Smart Watch',
        'regular_price' => 2500,
        'is_free_shipping' => false,
        'status' => 'active',
    ])->assertRedirect();

    expect($product->fresh()->is_free_shipping)->toBeFalse();
});

test('ordering a free-shipping product enforces 0 shipping fee server-side while normal products still charge shipping', function (): void {
    $freeProduct = Product::create([
        'title' => 'Jumbo Filter Free Delivery',
        'slug' => 'jumbo-filter-free-delivery',
        'regular_price' => 3500.00,
        'has_variants' => false,
        'is_free_shipping' => true,
        'status' => 'active',
    ]);
    $freeVariant = ProductVariant::create([
        'product_id' => $freeProduct->id,
        'sku' => 'JF-FREE-1',
        'name' => 'Default',
        'regular_price' => 3500.00,
        'stock_quantity' => 10,
        'manage_stock' => true,
    ]);

    $normalProduct = Product::create([
        'title' => 'Standard Cotton Tee',
        'slug' => 'standard-cotton-tee',
        'regular_price' => 800.00,
        'has_variants' => false,
        'is_free_shipping' => false,
        'status' => 'active',
    ]);
    $normalVariant = ProductVariant::create([
        'product_id' => $normalProduct->id,
        'sku' => 'TEE-STD-1',
        'name' => 'Default',
        'regular_price' => 800.00,
        'stock_quantity' => 10,
        'manage_stock' => true,
    ]);

    // 1. Free-shipping product order -> shipping_fee forced to 0.00 even if paid shipping_method_id is sent
    $freeOrderRes = $this->postJson('/checkout/cod', [
        'customer_name' => 'Tariq Hasan',
        'customer_phone' => '01711223344',
        'delivery_address' => 'Banani, Dhaka',
        'district' => 'Dhaka',
        'shipping_method_id' => $this->paidShipping->id,
        'idempotency_key' => Str::uuid()->toString(),
        'items' => [
            ['variant_id' => $freeVariant->id, 'quantity' => 1],
        ],
    ])->assertCreated();

    expect((float) $freeOrderRes->json('order.shipping_fee'))->toBe(0.0)
        ->and((float) $freeOrderRes->json('order.total'))->toBe(3500.0)
        ->and($freeOrderRes->json('order.shipping_method_name'))->toBe('Free Delivery');

    // 2. Mixed order (1 free-shipping + 1 normal) -> shipping_fee is 0.00
    $mixedOrderRes = $this->postJson('/checkout/cod', [
        'customer_name' => 'Nadia Akter',
        'customer_phone' => '01811223344',
        'delivery_address' => 'Dhanmondi, Dhaka',
        'district' => 'Dhaka',
        'shipping_method_id' => $this->paidShipping->id,
        'idempotency_key' => Str::uuid()->toString(),
        'items' => [
            ['variant_id' => $freeVariant->id, 'quantity' => 1],
            ['variant_id' => $normalVariant->id, 'quantity' => 1],
        ],
    ])->assertCreated();

    expect((float) $mixedOrderRes->json('order.shipping_fee'))->toBe(0.0)
        ->and((float) $mixedOrderRes->json('order.total'))->toBe(4300.0);

    // 3. Normal-only order -> regular 70.00 shipping charged
    $paidOrderRes = $this->postJson('/checkout/cod', [
        'customer_name' => 'Kamal Uddin',
        'customer_phone' => '01911223344',
        'delivery_address' => 'Mirpur, Dhaka',
        'district' => 'Dhaka',
        'shipping_method_id' => $this->paidShipping->id,
        'idempotency_key' => Str::uuid()->toString(),
        'items' => [
            ['variant_id' => $normalVariant->id, 'quantity' => 1],
        ],
    ])->assertCreated();

    expect((float) $paidOrderRes->json('order.shipping_fee'))->toBe(70.0)
        ->and((float) $paidOrderRes->json('order.total'))->toBe(870.0);
});
