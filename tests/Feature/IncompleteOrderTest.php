<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Shipping\Models\District;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Shipping\Models\ShippingZone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->superAdmin = User::factory()->create(['role' => 'super_admin']);
    $this->storeManager = User::factory()->create(['role' => 'store_manager']);
    $this->fulfillmentAgent = User::factory()->create(['role' => 'fulfillment_agent']);
    $this->customer = User::factory()->create(['role' => 'customer']);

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

    $this->shippingMethod = ShippingMethod::create([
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

    $this->product = Product::create([
        'title' => 'Premium Water Filter',
        'slug' => 'premium-water-filter',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'has_variants' => false,
        'status' => 'active',
    ]);

    $this->variant = ProductVariant::create([
        'product_id' => $this->product->id,
        'sku' => 'WF-20-JUMBO',
        'name' => 'Standard 20 Inch',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'stock_quantity' => 15,
        'manage_stock' => true,
    ]);

    $this->landingPage = LandingPage::create([
        'title' => 'Water Filter Campaign',
        'slug' => 'water-filter-campaign',
        'product_id' => $this->product->id,
        'status' => 'published',
    ]);
});

test('public capture upserts by draft_token, computes server-side prices, and never decrements stock', function (): void {
    $token = 'lp_test_draft_12345';

    $first = $this->postJson('/checkout/incomplete', [
        'draft_token' => $token,
        'source' => 'landing_page',
        'landing_page_id' => $this->landingPage->id,
        'customer_name' => 'Rahim Uddin',
        'customer_phone' => '+8801711-223344',
        'items' => [
            ['variant_id' => $this->variant->id, 'quantity' => 2],
        ],
        'shipping_method_id' => $this->shippingMethod->id,
    ]);

    $first->assertOk()->assertJson(['captured' => true]);

    expect(IncompleteOrder::count())->toBe(1);
    $lead = IncompleteOrder::firstOrFail();
    expect($lead->customer_phone)->toBe('01711223344')
        ->and((float) $lead->estimated_subtotal)->toBe(7000.0)
        ->and((float) $lead->estimated_shipping_fee)->toBe(70.0)
        ->and((float) $lead->estimated_total)->toBe(7070.0)
        ->and($lead->status)->toBe(IncompleteOrderStatus::NEW)
        ->and($this->variant->fresh()->stock_quantity)->toBe(15);

    // Second update with same draft_token must upsert, not duplicate
    $second = $this->postJson('/checkout/incomplete', [
        'draft_token' => $token,
        'source' => 'landing_page',
        'landing_page_id' => $this->landingPage->id,
        'customer_name' => 'Rahim Uddin',
        'customer_phone' => '01711223344',
        'delivery_address' => 'House 12, Dhanmondi, Dhaka',
        'items' => [
            ['variant_id' => $this->variant->id, 'quantity' => 1],
        ],
        'shipping_method_id' => $this->shippingMethod->id,
    ]);

    $second->assertOk()->assertJson(['captured' => true]);
    expect(IncompleteOrder::count())->toBe(1);
    expect($lead->fresh()->delivery_address)->toBe('House 12, Dhanmondi, Dhaka')
        ->and((float) $lead->fresh()->estimated_total)->toBe(3570.0)
        ->and($this->variant->fresh()->stock_quantity)->toBe(15);
});

test('public capture ignores empty forms and honeypot submissions', function (): void {
    $this->postJson('/checkout/incomplete', [
        'draft_token' => 'lp_empty_123456',
        'customer_name' => 'A',
        'customer_phone' => '017',
    ])->assertOk()->assertJson(['captured' => false]);

    $this->postJson('/checkout/incomplete', [
        'draft_token' => 'lp_bot_123456',
        'customer_name' => 'Bot User',
        'customer_phone' => '01711223344',
        '_hp_trap' => 'spam-bot-value',
    ])->assertOk()->assertJson(['captured' => false]);

    expect(IncompleteOrder::count())->toBe(0);
});

test('placing a real COD order automatically marks matching incomplete order as converted', function (): void {
    $token = 'lp_autoconvert_999';

    $this->postJson('/checkout/incomplete', [
        'draft_token' => $token,
        'source' => 'landing_page',
        'landing_page_id' => $this->landingPage->id,
        'customer_name' => 'Karim Mia',
        'customer_phone' => '01812345678',
        'delivery_address' => 'Mirpur 10, Dhaka',
        'items' => [
            ['variant_id' => $this->variant->id, 'quantity' => 1],
        ],
    ])->assertOk()->assertJson(['captured' => true]);

    $orderResponse = $this->postJson('/checkout/cod', [
        'customer_name' => 'Karim Mia',
        'customer_phone' => '01812345678',
        'delivery_address' => 'Mirpur 10, Dhaka',
        'district' => 'Dhaka',
        'shipping_method_id' => $this->shippingMethod->id,
        'idempotency_key' => Str::uuid()->toString(),
        'draft_token' => $token,
        'items' => [
            ['variant_id' => $this->variant->id, 'quantity' => 1],
        ],
    ]);

    $orderResponse->assertCreated();
    $orderId = $orderResponse->json('order.id');

    $lead = IncompleteOrder::where('draft_token', $token)->firstOrFail();
    expect($lead->status)->toBe(IncompleteOrderStatus::CONVERTED)
        ->and($lead->converted_order_id)->toBe($orderId)
        ->and($this->variant->fresh()->stock_quantity)->toBe(14);
});

test('incomplete order admin routes enforce RBAC for order roles only', function (): void {
    $this->get('/admin/incomplete-orders')->assertRedirect('/login');

    $this->actingAs($this->customer)->get('/admin/incomplete-orders')->assertForbidden();
    $this->actingAs($this->superAdmin)->get('/admin/incomplete-orders')->assertOk();
    $this->actingAs($this->storeManager)->get('/admin/incomplete-orders')->assertOk();
    $this->actingAs($this->fulfillmentAgent)->get('/admin/incomplete-orders')->assertOk();
});

test('admin can update status, convert incomplete order to real COD order, and delete with bilingual messages', function (): void {
    $lead = IncompleteOrder::create([
        'draft_token' => 'lp_convert_admin_1',
        'status' => IncompleteOrderStatus::NEW,
        'source' => IncompleteOrder::SOURCE_LANDING_PAGE,
        'landing_page_id' => $this->landingPage->id,
        'customer_name' => 'Salma Akter',
        'customer_phone' => '01911223344',
        'delivery_address' => 'Uttara Sector 7, Dhaka',
        'district' => 'Dhaka',
        'shipping_method_id' => $this->shippingMethod->id,
        'items_snapshot' => [[
            'product_id' => $this->product->id,
            'variant_id' => $this->variant->id,
            'product_title' => $this->product->title,
            'variant_name' => $this->variant->name,
            'sku' => $this->variant->sku,
            'quantity' => 2,
            'unit_price' => 3500.0,
            'line_total' => 7000.0,
            'combo_summary' => null,
        ]],
        'estimated_subtotal' => 7000.00,
        'estimated_shipping_fee' => 70.00,
        'estimated_total' => 7070.00,
        'last_activity_at' => now(),
    ]);

    // Update status & notes in Bengali
    $this->actingAs($this->fulfillmentAgent)->withCredentials()->withUnencryptedCookie('admin_language', 'bn')
        ->patchJson("/admin/incomplete-orders/{$lead->id}", [
            'status' => IncompleteOrderStatus::CONTACTED,
            'admin_notes' => 'Customer asked to call at 5 PM',
        ])
        ->assertOk()
        ->assertJsonPath('message', 'অসম্পূর্ণ অর্ডার সফলভাবে আপডেট হয়েছে।');

    expect($lead->fresh()->status)->toBe(IncompleteOrderStatus::CONTACTED)
        ->and($lead->fresh()->admin_notes)->toBe('Customer asked to call at 5 PM');

    // Convert to real COD order
    $convertRes = $this->actingAs($this->fulfillmentAgent)->withCredentials()->withUnencryptedCookie('admin_language', 'bn')
        ->postJson("/admin/incomplete-orders/{$lead->id}/convert", [
            'customer_name' => 'Salma Akter',
            'customer_phone' => '01911223344',
            'delivery_address' => 'Uttara Sector 7, Dhaka',
            'shipping_method_id' => $this->shippingMethod->id,
        ]);

    $convertRes->assertCreated();
    $createdOrder = Order::findOrFail($convertRes->json('order.id'));
    expect($convertRes->json('message'))->toContain($createdOrder->order_number)
        ->and($lead->fresh()->status)->toBe(IncompleteOrderStatus::CONVERTED)
        ->and($lead->fresh()->converted_order_id)->toBe($createdOrder->id)
        ->and($this->variant->fresh()->stock_quantity)->toBe(13);

    // Delete in English
    $this->actingAs($this->superAdmin)->withCredentials()->withUnencryptedCookie('admin_language', 'en')
        ->deleteJson("/admin/incomplete-orders/{$lead->id}")
        ->assertOk()
        ->assertJsonPath('message', 'Incomplete order deleted successfully.');

    expect(IncompleteOrder::find($lead->id))->toBeNull();
});
