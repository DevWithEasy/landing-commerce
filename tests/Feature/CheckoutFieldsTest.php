<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\BlockRendererService;
use Database\Seeders\BangladeshGeographicSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

uses(RefreshDatabase::class);

function checkoutTestFields(): array
{
    return [...CheckoutFieldDefinitions::defaults(), [
        'id' => 'shirt_size', 'type' => 'select', 'label' => 'Shirt size', 'required' => true, 'options' => ['Small', 'Large'],
    ]];
}

beforeEach(function () {
    $this->seed(BangladeshGeographicSeeder::class);
    $this->admin = User::factory()->create(['role' => 'super_admin']);
    $this->manager = User::factory()->create(['role' => 'store_manager']);
    $this->product = Product::create(['title' => 'Checkout product', 'slug' => 'checkout-fields-product', 'regular_price' => 500, 'sale_price' => 450, 'has_variants' => false, 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'sku' => 'CHECKOUT-FIELD', 'name' => 'Default', 'regular_price' => 500, 'sale_price' => 450, 'stock_quantity' => 20, 'manage_stock' => true]);
    $this->page = LandingPage::create(['product_id' => $this->product->id, 'title' => 'Campaign', 'slug' => 'checkout-fields-campaign', 'status' => 'published']);
});

test('super admin can save global and independent page fields while other roles are forbidden', function () {
    $global = checkoutTestFields();
    $custom = [...CheckoutFieldDefinitions::defaults(), ['id' => 'gift_note', 'type' => 'textarea', 'label' => 'Gift note', 'required' => false]];
    $this->actingAs($this->manager)->get(route('admin.checkout-fields.index'))->assertForbidden();
    $this->actingAs($this->manager)->post(route('admin.checkout-fields.update'), ['scope' => 'global', 'fields' => $global])->assertForbidden();
    $this->actingAs($this->admin)->post(route('admin.checkout-fields.update'), ['scope' => 'global', 'fields' => $global])->assertRedirect();
    expect(app(CheckoutFields::class)->forPage($this->page->fresh()))->toBe($global);
    $this->actingAs($this->admin)->post(route('admin.checkout-fields.update'), ['scope' => 'page', 'landing_page_id' => $this->page->id, 'mode' => 'custom', 'fields' => $custom])->assertRedirect();
    expect(app(CheckoutFields::class)->forPage($this->page->fresh()))->toBe($custom);
    $this->actingAs($this->admin)->post(route('admin.checkout-fields.update'), ['scope' => 'global', 'fields' => CheckoutFieldDefinitions::defaults()])->assertRedirect();
    expect(app(CheckoutFields::class)->forPage($this->page->fresh()))->toBe($custom);
    $this->actingAs($this->admin)->post(route('admin.checkout-fields.update'), ['scope' => 'page', 'landing_page_id' => $this->page->id, 'mode' => 'global'])->assertRedirect();
    expect(app(CheckoutFields::class)->forPage($this->page->fresh()))->toBe(CheckoutFieldDefinitions::defaults());
});

test('checkout validates submitted fields, persists snapshots and exposes them only to authorized staff', function () {
    $fields = checkoutTestFields();
    app(CheckoutFields::class)->saveGlobal($fields);
    $token = CheckoutFormToken::issue($fields, $this->page->id, 'checkout');
    $payload = [
        'customer_name' => 'Customer Name', 'customer_phone' => '01712345678', 'delivery_address' => 'Dhaka address',
        'district' => 'Dhaka', 'idempotency_key' => (string) Str::uuid(), 'checkout_form' => $token,
        'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
    ];
    $this->postJson(route('checkout.cod.store'), $payload)->assertUnprocessable();
    $this->postJson(route('checkout.cod.store'), [...$payload, 'custom_fields' => ['shirt_size' => 'Invalid']])->assertUnprocessable();
    $response = $this->postJson(route('checkout.cod.store'), [...$payload, 'custom_fields' => ['shirt_size' => 'Large']]);
    $response->assertStatus(201)->assertJsonMissingPath('order.checkout_field_snapshot');
    $order = Order::where('idempotency_key', $payload['idempotency_key'])->firstOrFail();
    expect($order->checkout_field_snapshot)->toBe([['id' => 'shirt_size', 'label' => 'Shirt size', 'type' => 'select', 'value' => 'Large']]);
    expect($order->landing_page_id)->toBe($this->page->id);
    $this->actingAs($this->admin)->getJson(route('admin.orders.show', $order))->assertOk()->assertJsonPath('order.checkout_field_snapshot.0.value', 'Large');
});

test('landing checkout renders page fields in configured order with a signed form token', function () {
    $fields = checkoutTestFields();
    $this->page->update(['checkout_fields_mode' => 'custom', 'checkout_fields' => [$fields[3], $fields[0], $fields[1], $fields[2]]]);
    $html = app(BlockRendererService::class)->renderBlock(['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => ['productId' => $this->product->id]], ['landingPage' => $this->page]);
    expect($html)->toContain('name="checkout_form"')->toContain('name="custom_fields[shirt_size]"')->toContain('Shirt size');
    expect(strpos($html, 'Shirt size'))->toBeLessThan(strpos($html, 'name="customer_name"'));
});

test('checkout field admin validation and flash respect the language preference without changing field data', function () {
    $route = route('admin.checkout-fields.update');
    $fields = checkoutTestFields();
    $this->actingAs($this->admin)->withUnencryptedCookie('admin_language', 'bn');

    $this->from('/admin/checkout-fields')->post($route, [])
        ->assertSessionHasErrors(['scope' => 'প্রযোজ্য ক্ষেত্র দেওয়া আবশ্যক।']);
    $this->from('/admin/checkout-fields')->post($route, ['scope' => 'page'])
        ->assertSessionHasErrors(['landing_page_id' => 'ল্যান্ডিং পেজ দেওয়া আবশ্যক।', 'mode' => 'ফিল্ডের উৎস দেওয়া আবশ্যক।']);

    $invalidLabel = $fields;
    $invalidLabel[3]['label'] = '';
    $this->from('/admin/checkout-fields')->post($route, ['scope' => 'global', 'fields' => $invalidLabel])
        ->assertSessionHasErrors(['fields.3.label' => 'ফিল্ডের লেবেল দেওয়া আবশ্যক।']);

    $invalidOptions = $fields;
    $invalidOptions[3]['options'] = [];
    $this->from('/admin/checkout-fields')->post($route, ['scope' => 'global', 'fields' => $invalidOptions])
        ->assertSessionHasErrors(['fields.3.options' => 'ড্রপডাউনে অন্তত একটি বিকল্প থাকতে হবে।']);
    $this->from('/admin/checkout-fields')->post($route, ['scope' => 'page', 'landing_page_id' => $this->page->id, 'mode' => 'custom', 'fields' => $invalidOptions])
        ->assertSessionHasErrors(['fields.3.options' => 'ড্রপডাউনে অন্তত একটি বিকল্প থাকতে হবে।']);
    expect($this->page->fresh()->checkout_fields_mode)->not->toBe('custom');

    $this->from('/admin/checkout-fields')->post($route, ['scope' => 'global', 'fields' => $fields])
        ->assertSessionHas('success', 'চেকআউট ফিল্ড সফলভাবে সংরক্ষণ করা হয়েছে।');
    expect(app(CheckoutFields::class)->global())->toBe($fields);

    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)
            ->from('/admin/checkout-fields')->post($route, ['scope' => 'global', 'fields' => $invalidOptions])
            ->assertSessionHasErrors(['fields.3.options' => 'A dropdown must have at least one option.']);
    }
    $this->withUnencryptedCookie('admin_language', 'en')
        ->from('/admin/checkout-fields')->post($route, ['scope' => 'global', 'fields' => $fields])
        ->assertSessionHas('success', 'Checkout fields saved successfully.');
    $this->actingAs($this->manager)->withUnencryptedCookie('admin_language', 'bn')
        ->post($route, ['scope' => 'global', 'fields' => $fields])->assertForbidden();
});

test('public checkout definition validation does not inherit the admin language cookie', function () {
    $fields = checkoutTestFields();
    $fields[3]['options'] = [];
    request()->cookies->set('admin_language', 'bn');
    try {
        CheckoutFieldDefinitions::validate($fields);
        $this->fail('Invalid definitions must be rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors()['fields.3.options'][0])->toBe('A dropdown must have at least one option.');
    }
});
