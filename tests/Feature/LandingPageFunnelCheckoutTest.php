<?php

declare(strict_types=1);

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Actions\ProcessCodOrderAction;
use App\Modules\Checkout\Exceptions\InsufficientStockException;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderStatus;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->product = Product::create(['title' => 'Main', 'slug' => 'funnel-main', 'regular_price' => '100.00', 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'name' => 'Main', 'sku' => 'FUN-MAIN', 'regular_price' => '100.00', 'manage_stock' => true, 'stock_quantity' => 10]);
    $this->addon = Product::create(['title' => 'Add-on', 'slug' => 'funnel-addon', 'regular_price' => '80.00', 'status' => 'active']);
    $this->bump = ProductVariant::create(['product_id' => $this->addon->id, 'name' => 'Extra', 'sku' => 'FUN-ADD', 'regular_price' => '80.00', 'sale_price' => '60.00', 'manage_stock' => true, 'stock_quantity' => 2]);
    $this->page = LandingPage::create(['title' => 'Campaign', 'slug' => 'funnel-campaign', 'status' => 'published', 'funnel_settings' => [
        'shipping_mode' => 'free', 'free_shipping_label' => 'Free Delivery', 'payment_mode' => 'cod_only',
        'order_bump' => ['enabled' => true, 'product_id' => $this->addon->id, 'variant_id' => $this->bump->id, 'offer_price' => '35.25'],
    ]]);
    $this->paid = ShippingMethod::create(['name' => 'Paid', 'code' => 'paid-funnel', 'rate' => '75.50', 'is_active' => true]);
    $this->payload = ['customer_name' => 'Customer', 'customer_phone' => '01712345678', 'delivery_address' => 'Dhaka', 'district' => 'Dhaka', 'idempotency_key' => (string) Str::uuid(), 'landing_page_id' => $this->page->id, 'shipping_method_id' => $this->paid->id, 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]]];
});

test('signed landing page free shipping and bump price are authoritative and stock can be restored', function () {
    $payload = ['name' => 'Customer', 'phone' => '01712345678', 'address' => 'Dhaka', 'district' => 'Dhaka', 'idempotency_key' => (string) Str::uuid(), 'landing_page_id' => 99999, 'shipping_method_id' => $this->paid->id, 'discount' => 9999, 'order_bump_price' => 0, 'accept_order_bump' => true, 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]], 'checkout_form' => CheckoutFormToken::issue(CheckoutFieldDefinitions::defaults(), $this->page->id, 'block')];
    $response = $this->postJson(route('checkout.cod.store'), $payload)->assertCreated()->assertJsonPath('order.shipping_fee', '0.00')->assertJsonPath('order.discount', '0.00')->assertJsonPath('order.subtotal', '135.25')->assertJsonPath('order.landing_page_id', $this->page->id);
    $order = Order::with('items')->findOrFail($response->json('order.id'));
    expect($order->items)->toHaveCount(2)->and($this->bump->fresh()->stock_quantity)->toBe(1);
    $this->postJson(route('checkout.cod.store'), $payload)->assertOk();
    expect($this->bump->fresh()->stock_quantity)->toBe(1);
    app(OrderStateMachine::class)->transition($order, OrderStatus::CANCELLED);
    expect($this->bump->fresh()->stock_quantity)->toBe(2);
});

test('unsigned or tampered page identifiers never grant free shipping or a bump', function () {
    $payload = ['name' => 'Customer', 'phone' => '01712345678', 'address' => 'Dhaka', 'district' => 'Dhaka', 'idempotency_key' => (string) Str::uuid(), 'landing_page_id' => $this->page->id, 'shipping_method_id' => $this->paid->id, 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]]];
    $this->postJson(route('checkout.cod.store'), $payload)->assertCreated()->assertJsonPath('order.landing_page_id', null)->assertJsonPath('order.shipping_fee', '75.50');
    $payload['idempotency_key'] = (string) Str::uuid();
    $payload['checkout_form'] = 'forged';
    $this->postJson(route('checkout.cod.store'), $payload)->assertUnprocessable()->assertJsonValidationErrors('checkout_form');
});

test('custom shipping and payment restrict choices and empty allowlists fail closed', function () {
    PaymentMethod::create(['name' => 'COD', 'code' => 'cod', 'is_active' => true]);
    PaymentMethod::create(['name' => 'Nagad', 'code' => 'nagad', 'is_active' => true]);
    $other = ShippingMethod::create(['name' => 'Other', 'code' => 'other-funnel', 'rate' => '20.00', 'is_active' => true]);
    $this->page->update(['funnel_settings' => ['shipping_mode' => 'custom_methods', 'shipping_method_ids' => [$this->paid->id], 'payment_mode' => 'custom_methods', 'payment_method_codes' => ['cod']]]);
    $action = app(ProcessCodOrderAction::class);
    $invalid = $this->payload;
    $invalid['shipping_method_id'] = $other->id;
    expect(fn () => $action->execute($invalid))->toThrow(InvalidArgumentException::class);
    $invalid = $this->payload;
    $invalid['payment_method'] = 'nagad';
    expect(fn () => $action->execute($invalid))->toThrow(InvalidArgumentException::class);
    $valid = $this->payload;
    $valid['shipping_method_id'] = null;
    expect($action->execute($valid)->shipping_fee)->toBe('75.50');
    $this->page->update(['funnel_settings' => ['shipping_mode' => 'custom_methods', 'shipping_method_ids' => []]]);
    $valid['idempotency_key'] = (string) Str::uuid();
    expect(fn () => $action->execute($valid))->toThrow(InvalidArgumentException::class);
});

test('a bump sharing the main variant cannot bypass stock checks and rolls back atomically', function () {
    $this->variant->update(['stock_quantity' => 1]);
    $this->page->update(['funnel_settings' => ['order_bump' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id, 'offer_price' => '1.00']]]);
    $payload = $this->payload;
    $payload['accept_order_bump'] = true;
    expect(fn () => app(ProcessCodOrderAction::class)->execute($payload))->toThrow(InsufficientStockException::class);
    expect($this->variant->fresh()->stock_quantity)->toBe(1)->and(Order::count())->toBe(0);
});

test('thank you override is sanitized and private funnel settings are not exposed', function () {
    $this->page->update(['funnel_settings' => ['thank_you' => ['custom_title' => '<b>Thank you</b>', 'custom_message' => 'Ready', 'whatsapp_button_text' => 'Confirm', 'whatsapp_message_prefix' => 'Hello']]]);
    $order = app(ProcessCodOrderAction::class)->execute($this->payload);
    $this->get('/checkout/thank-you/'.$order->order_number)->assertOk()->assertInertia(fn (Assert $page) => $page->component('Checkout/ThankYou')
        ->where('thankYouOverride.custom_title', 'Thank you')->where('thankYouOverride.custom_message', 'Ready')->missing('order.landing_page'));
    $this->page->update(['funnel_settings' => null]);
    $this->get('/checkout/thank-you/'.$order->order_number)->assertInertia(fn (Assert $page) => $page->where('thankYouOverride', null));
});

test('a signed global page cannot be changed into another pages free shipping funnel', function () {
    $global = LandingPage::create(['title' => 'Global', 'slug' => 'funnel-global', 'status' => 'published']);
    $payload = [
        'name' => 'Customer', 'phone' => '01712345678', 'address' => 'Dhaka', 'district' => 'Dhaka',
        'idempotency_key' => (string) Str::uuid(), 'landing_page_id' => $this->page->id,
        'shipping_method_id' => $this->paid->id, 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        'checkout_form' => CheckoutFormToken::issue(CheckoutFieldDefinitions::defaults(), $global->id, 'block'),
    ];
    $this->postJson(route('checkout.cod.store'), $payload)->assertCreated()
        ->assertJsonPath('order.landing_page_id', $global->id)->assertJsonPath('order.shipping_fee', '75.50');
});

test('checkout validates required customer fields across aliases and replays idempotent orders after method deactivation', function () {
    $this->postJson(route('checkout.cod.store'), [
        'district' => 'Dhaka',
        'idempotency_key' => (string) Str::uuid(),
        'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
    ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'phone', 'address']);

    PaymentMethod::create(['name' => 'Cash Counter', 'code' => 'cash', 'is_active' => true, 'requires_transaction_id' => false]);
    $key = (string) Str::uuid();
    $payload = [
        'customer_name' => 'Customer',
        'customer_phone' => '01712345678',
        'delivery_address' => 'Dhaka',
        'district' => 'Dhaka',
        'idempotency_key' => $key,
        'payment_method' => 'cash',
        'shipping_method_id' => $this->paid->id,
        'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
    ];

    $created = $this->postJson(route('checkout.cod.store'), $payload)->assertCreated();
    $order = Order::with('histories')->findOrFail($created->json('order.id'));
    expect($order->histories->first()?->comment)->toBe('Order placed via Cash Counter.');

    $this->paid->update(['is_active' => false]);
    PaymentMethod::where('code', 'cash')->update(['is_active' => false]);
    $this->postJson(route('checkout.cod.store'), $payload)->assertOk()
        ->assertJsonPath('order.id', $order->id);
});
