<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductImage;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Support\ProductPricing;
use App\Modules\Checkout\Actions\ProcessCodOrderAction;
use App\Modules\Couriers\Drivers\PathaoCourierDriver;
use App\Modules\Couriers\Drivers\RedXCourierDriver;
use App\Modules\Couriers\Drivers\SteadfastCourierDriver;
use App\Modules\Orders\Actions\ConvertIncompleteOrderAction;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\Shipping\Models\District;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function safetyVariant(array $product = [], array $variant = []): ProductVariant
{
    $model = Product::create([
        'title' => 'Mango '.Str::random(6),
        'slug' => 'mango-'.Str::lower(Str::random(8)),
        'regular_price' => 100,
        'has_variants' => true,
        'status' => 'active',
        ...$product,
    ]);

    return ProductVariant::create([
        'product_id' => $model->id,
        'sku' => 'SKU-'.Str::random(8),
        'name' => '1 kg',
        'regular_price' => 100,
        'stock_quantity' => 50,
        'manage_stock' => true,
        ...$variant,
    ]);
}

function safetyPayload(ProductVariant $variant, array $overrides = []): array
{
    return [
        'customer_name' => 'Rahim Uddin',
        'customer_phone' => '01711223344',
        'delivery_address' => 'House 1, Road 2',
        'district' => 'Dhaka',
        'idempotency_key' => (string) Str::uuid(),
        'items' => [['variant_id' => $variant->id, 'quantity' => 1]],
        ...$overrides,
    ];
}

beforeEach(function (): void {
    $this->manager = User::factory()->create(['role' => 'store_manager']);
    $this->agent = User::factory()->create(['role' => 'fulfillment_agent']);

    foreach ([['inside_dhaka', 'Inside Dhaka', 70, 'Dhaka'], ['outside_dhaka', 'Outside Dhaka', 130, 'Chattogram']] as [$code, $name, $rate, $district]) {
        $zone = ShippingZone::create(['name' => $name, 'code' => $code, 'rate' => $rate, 'is_active' => true]);
        District::create(['name' => $district, 'bn_name' => $district, 'shipping_zone_id' => $zone->id]);
        $this->methods[$code] = ShippingMethod::create([
            'name' => $name, 'code' => $code, 'shipping_zone_id' => $zone->id, 'zone_code' => $code, 'rate' => $rate, 'is_active' => true,
        ]);
    }
});

test('a variant with its own regular price never inherits the product sale price', function (): void {
    $large = safetyVariant(['sale_price' => 75], ['name' => '5 kg', 'regular_price' => 400]);
    $base = ProductVariant::create(['product_id' => $large->product_id, 'sku' => 'BASE-1', 'name' => '1 kg', 'regular_price' => 100, 'stock_quantity' => 5]);

    expect(ProductPricing::resolve($large->product, $large)['effective'])->toBe(400.0)
        ->and(ProductPricing::resolve($large->product, $base)['effective'])->toBe(75.0);

    $this->postJson('/checkout/cod', safetyPayload($large))->assertCreated()->assertJsonPath('order.subtotal', '400.00');
});

test('a delivery method of another zone is refused for a real district but allowed for the zone label', function (): void {
    $variant = safetyVariant();
    $cheap = $this->methods['inside_dhaka']->id;

    $this->postJson('/checkout/cod', safetyPayload($variant, ['district' => 'Chattogram', 'shipping_method_id' => $cheap]))
        ->assertStatus(422);
    expect(Order::count())->toBe(0)->and($variant->fresh()->stock_quantity)->toBe(50);

    // The storefront form has no district field: the district is derived from the chosen method.
    $payload = safetyPayload($variant, ['shipping_method_id' => $this->methods['outside_dhaka']->id]);
    unset($payload['district']);
    $this->postJson('/checkout/cod', $payload)->assertCreated()->assertJsonPath('order.shipping_fee', '130.00');
});

test('staff can switch a lead to another delivery zone when converting it', function (): void {
    $variant = safetyVariant();
    $lead = IncompleteOrder::create([
        'draft_token' => 'lead_zone_switch', 'status' => 'new', 'source' => 'landing_page',
        'customer_name' => 'Karim', 'customer_phone' => '01811223344', 'delivery_address' => 'Agrabad',
        'district' => 'Dhaka', 'shipping_method_id' => $this->methods['inside_dhaka']->id,
        'items_snapshot' => [['variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    $order = app(ConvertIncompleteOrderAction::class)->execute($lead, ['shipping_method_id' => $this->methods['outside_dhaka']->id]);

    expect((float) $order->shipping_fee)->toBe(130.0)->and($order->district)->toBe('Outside Dhaka');
});

test('draft and archived products cannot be ordered', function (string $status): void {
    $variant = safetyVariant(['status' => $status]);

    $this->postJson('/checkout/cod', safetyPayload($variant))->assertStatus(422);

    expect(Order::count())->toBe(0)->and($variant->fresh()->stock_quantity)->toBe(50);
})->with(['draft', 'archived']);

test('unexpected checkout errors are not shown to customers', function (): void {
    $this->mock(ProcessCodOrderAction::class)->shouldReceive('execute')->andThrow(new RuntimeException('SQLSTATE secret detail'));

    $response = $this->postJson('/checkout/cod', safetyPayload(safetyVariant()))->assertStatus(500);

    expect($response->getContent())->not->toContain('SQLSTATE');
});

test('saving a stale product form keeps the stock sold in the meantime', function (): void {
    $variant = safetyVariant();
    $variant->update(['stock_quantity' => 47]); // 3 sold after the form was opened with 50 in stock

    $save = fn (int $stock) => $this->actingAs($this->manager)->put(route('admin.products.update', $variant->product_id), [
        'title' => 'Mango', 'regular_price' => 100, 'has_variants' => true,
        'variants' => [['id' => $variant->id, 'name' => '1 kg', 'stock_quantity' => $stock, 'original_stock_quantity' => 50]],
    ])->assertRedirect()->assertSessionHasNoErrors();

    $save(50);
    expect($variant->fresh()->stock_quantity)->toBe(47);

    $save(60);
    expect($variant->fresh()->stock_quantity)->toBe(57);
});

test('removed variants are deleted with their images unless they were ordered', function (): void {
    $kept = safetyVariant();
    $gone = ProductVariant::create(['product_id' => $kept->product_id, 'sku' => 'GONE-1', 'name' => '5 kg', 'regular_price' => 400, 'stock_quantity' => 5]);
    ProductImage::create(['product_id' => $kept->product_id, 'variant_id' => $gone->id, 'file_path' => 'products/gone.webp', 'sort_order' => 0, 'is_primary' => false]);

    $remove = fn (array $ids) => $this->actingAs($this->manager)->put(route('admin.products.update', $kept->product_id), [
        'title' => 'Mango', 'regular_price' => 100, 'has_variants' => true, 'removed_variant_ids' => $ids,
    ]);

    $remove([$gone->id])->assertSessionHasNoErrors();
    expect(ProductVariant::find($gone->id))->toBeNull()->and(ProductImage::count())->toBe(0);

    $remove([$kept->id])->assertSessionHasErrors('removed_variant_ids');

    $spare = ProductVariant::create(['product_id' => $kept->product_id, 'sku' => 'SPARE-1', 'name' => '2 kg', 'regular_price' => 190, 'stock_quantity' => 5]);
    $this->postJson('/checkout/cod', safetyPayload($kept))->assertCreated();
    $remove([$kept->id])->assertSessionHasErrors('removed_variant_ids');
    expect(ProductVariant::find($kept->id))->not->toBeNull()->and($spare->fresh())->not->toBeNull();

    // A variant of another product is never touched.
    $foreign = safetyVariant();
    $remove([$foreign->id])->assertSessionHasNoErrors();
    expect($foreign->fresh())->not->toBeNull();
});

test('deleting a product with orders archives it instead of failing', function (): void {
    $variant = safetyVariant();
    $this->postJson('/checkout/cod', safetyPayload($variant))->assertCreated();

    $this->actingAs($this->manager)->delete(route('admin.products.destroy', $variant->product_id))
        ->assertRedirect(route('admin.products.index'))->assertSessionHas('success');

    expect($variant->product->fresh()->status)->toBe('archived');
});

test('only managers can delete orders or record payments', function (): void {
    $this->postJson('/checkout/cod', safetyPayload(safetyVariant()))->assertCreated();
    $order = Order::firstOrFail();

    $this->actingAs($this->agent)->delete("/admin/orders/{$order->id}")->assertForbidden();
    $this->actingAs($this->agent)->post('/admin/orders/bulk-delete', ['order_ids' => [$order->id]])->assertForbidden();
    $this->actingAs($this->agent)->post("/admin/orders/{$order->id}/payment-status", ['payment_status' => 'paid'])->assertForbidden();
    $this->actingAs($this->agent)->get('/admin/orders')
        ->assertInertia(fn (Assert $page) => $page->where('permissions', ['delete' => false, 'updatePayment' => false]));
    expect($order->fresh()->payment_status)->toBe('unpaid');

    $this->actingAs($this->manager)->post("/admin/orders/{$order->id}/payment-status", ['payment_status' => 'refunded'])->assertSessionHasErrors('payment_status');
    $this->actingAs($this->manager)->post("/admin/orders/{$order->id}/payment-status", ['payment_status' => 'paid'])->assertSessionHas('success');

    expect($order->fresh()->payment_status)->toBe('paid')
        ->and($order->histories()->where('user_id', $this->manager->id)->value('comment'))->toContain('unpaid to paid');
});

test('couriers collect nothing for paid orders and honour the entered amount otherwise', function (): void {
    config(['courier.drivers.steadfast.api_key' => 'k', 'courier.drivers.steadfast.secret_key' => 's']);
    Http::fake(['*' => Http::response(['status' => 200, 'consignment' => ['consignment_id' => 1, 'tracking_code' => 'T1']])]);
    $this->postJson('/checkout/cod', safetyPayload(safetyVariant()))->assertCreated();
    $order = Order::firstOrFail();
    $total = (float) $order->total;

    expect($order->amountToCollect())->toBe($total)
        ->and($order->amountToCollect(['cod_amount' => 40.0]))->toBe(40.0);

    $order->payment_status = 'paid';
    expect($order->amountToCollect())->toBe(0.0)
        ->and($order->amountToCollect(['cod_amount' => $total]))->toBe(0.0);

    foreach ([SteadfastCourierDriver::class, PathaoCourierDriver::class, RedXCourierDriver::class] as $driver) {
        $source = (string) file_get_contents((new ReflectionClass($driver))->getFileName());
        expect($source)->toContain('$order->amountToCollect($options)');
    }
});

test('popular sort ranks products by units really sold', function (): void {
    $old = safetyVariant(['title' => 'Old']);
    $best = safetyVariant(['title' => 'Best']);
    $cancelled = safetyVariant(['title' => 'Cancelled']);
    foreach ([[$old, 1, '01711223341'], [$best, 3, '01711223342'], [$cancelled, 9, '01711223343']] as [$variant, $quantity, $phone]) {
        $this->postJson('/checkout/cod', safetyPayload($variant, ['customer_phone' => $phone, 'items' => [['variant_id' => $variant->id, 'quantity' => $quantity]]]))->assertCreated();
    }
    Order::where('customer_phone', '01711223343')->update(['status' => 'cancelled']);

    $this->get('/shop?sort=popular')->assertInertia(fn (Assert $page) => $page
        ->where('products.data.0.title', 'Best')
        ->where('products.data.1.title', 'Old')
        ->where('products.data.2.title', 'Cancelled'));
});

test('landing page blocks show the price that checkout charges', function (): void {
    $renderer = app(BlockRendererService::class);
    $first = safetyVariant(['title' => 'Mango box', 'sale_price' => 75], ['name' => '5 kg', 'regular_price' => 400]);
    ProductVariant::create(['product_id' => $first->product_id, 'sku' => 'BASE-2', 'name' => '1 kg', 'regular_price' => 100, 'stock_quantity' => 5]);
    $second = safetyVariant(['title' => 'Litchi']);
    $products = Product::with(['variants.images', 'images', 'primaryImage'])->orderBy('id')->get();

    $render = fn (string $type, array $props): string => $renderer->renderBlock(
        ['id' => 'price-check', 'type' => $type, 'props' => $props, 'styles' => []],
        ['products' => $products, 'product' => $products->first()],
    );

    $single = $render('ProductSelectorBlock', ['productId' => $first->product_id, 'productIds' => [$first->product_id]]);
    $multiple = $render('ProductSelectorBlock', ['productIds' => [$first->product_id, $second->product_id]]);
    $checkout = $render('CodCheckoutBlock', ['productId' => $first->product_id, 'productIds' => [$first->product_id]]);

    foreach ([$single, $multiple] as $html) {
        expect($html)->toMatch('/"name":"5 kg".*?"price":400/')->toMatch('/"name":"1 kg".*?"price":75/');
    }
    expect($checkout)->toContain('data-price="400"');
});
