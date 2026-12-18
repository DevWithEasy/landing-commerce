<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Models\PhoneBlacklist;
use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Checkout\Services\OrderRateLimiter;
use App\Modules\Orders\Models\Order;
use App\Modules\Settings\Services\SettingsService;
use Database\Seeders\BangladeshGeographicSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(BangladeshGeographicSeeder::class);

    $this->admin = User::factory()->create(['role' => 'super_admin']);
    $this->settings = app(SettingsService::class);
    $this->fraudShield = app(FraudShieldService::class);
    $this->rateLimiter = app(OrderRateLimiter::class);

    RateLimiter::clear($this->rateLimiter->ipKey('127.0.0.1'));
    RateLimiter::clear($this->rateLimiter->ipKey('103.205.1.77'));

    $this->product = Product::create([
        'title' => 'Fraud Shield Test Product',
        'slug' => 'fraud-shield-test-product',
        'regular_price' => 1200.00,
        'has_variants' => false,
        'status' => 'active',
    ]);

    $this->variant = ProductVariant::create([
        'product_id' => $this->product->id,
        'sku' => 'SHIELD-1',
        'name' => 'Default',
        'regular_price' => 1200.00,
        'stock_quantity' => 50,
        'manage_stock' => true,
    ]);
});

test('admin can configure fraud shield rules and sync blocked phones with phone_blacklists', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.settings.update'), [
            'fraud_phone_validation_enabled' => '1',
            'fraud_phone_validation_mode' => 'international',
            'fraud_block_phones_enabled' => '1',
            'fraud_blocked_phones' => "01711223344\n+8801811223344",
            'fraud_block_emails_enabled' => '1',
            'fraud_blocked_emails' => 'Spammer@Example.com, scam@mail.com',
            'fraud_block_ips_enabled' => '1',
            'fraud_blocked_ips' => "103.205.1.*\n192.168.99.5",
            'fraud_restrict_multiple_orders' => '1',
            'fraud_multiple_orders_hours' => 24,
            'fraud_multiple_orders_limit' => 2,
            'fraud_error_contact_phone' => '01700000000',
        ])
        ->assertRedirect(route('admin.settings.index'));

    $this->settings->flushMemoryCache();

    expect($this->fraudShield->phoneValidationMode())->toBe('international')
        ->and(PhoneBlacklist::where('phone', '01711223344')->exists())->toBeTrue()
        ->and(PhoneBlacklist::where('phone', '01811223344')->exists())->toBeTrue()
        ->and($this->fraudShield->isEmailBlocked('spammer@example.com'))->toBeTrue()
        ->and($this->fraudShield->isIpBlocked('103.205.1.77'))->toBeTrue()
        ->and($this->fraudShield->isIpBlocked('103.205.2.10'))->toBeFalse()
        ->and($this->fraudShield->getErrorContactPhone())->toBe('01700000000');

    // UI props reflect saved settings
    $this->actingAs($this->admin)
        ->get(route('admin.settings.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.fraud_phone_validation_mode', 'international')
            ->where('settings.fraud_multiple_orders_hours', '24')
            ->where('settings.fraud_multiple_orders_limit', '2')
            ->where('settings.fraud_error_contact_phone', '01700000000')
        );
});

test('international phone mode accepts foreign numbers while wildcard IP and email blocks reject with contact help', function () {
    $this->settings->set('fraud.phone_validation_enabled', '1', 'fraud');
    $this->settings->set('fraud.phone_validation_mode', 'international', 'fraud');
    $this->settings->set('fraud.block_ips_enabled', '1', 'fraud');
    $this->settings->set('fraud.blocked_ips', '103.205.1.*', 'fraud');
    $this->settings->set('fraud.block_emails_enabled', '1', 'fraud');
    $this->settings->set('fraud.blocked_emails', 'fraud@evil.test', 'fraud');
    $this->settings->set('fraud.error_contact_phone', '01700000000', 'fraud');
    $this->settings->set('fraud.restrict_multiple_orders', '0', 'fraud');

    // Blocked IP rejected with contact phone help
    $blockedIpRes = $this->withServerVariables(['REMOTE_ADDR' => '103.205.1.77'])
        ->postJson(route('checkout.cod.store'), [
            'name' => 'Global Buyer',
            'phone' => '+14155550199',
            'address' => '123 Market St',
            'district' => 'Dhaka',
            'idempotency_key' => (string) Str::uuid(),
            'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        ]);

    $blockedIpRes->assertStatus(422)
        ->assertJsonValidationErrors(['ip_address']);
    expect($blockedIpRes->json('errors.ip_address.0'))->toContain('01700000000');

    // Blocked email rejected with contact phone help
    $blockedEmailRes = $this->withServerVariables(['REMOTE_ADDR' => '103.205.2.10'])
        ->postJson(route('checkout.cod.store'), [
            'name' => 'Email Blocked Buyer',
            'phone' => '+14155550199',
            'email' => 'FRAUD@evil.test',
            'address' => '123 Market St',
            'district' => 'Dhaka',
            'idempotency_key' => (string) Str::uuid(),
            'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        ]);

    $blockedEmailRes->assertStatus(422)
        ->assertJsonValidationErrors(['email']);
    expect($blockedEmailRes->json('errors.email.0'))->toContain('01700000000');

    // Valid international phone from clean IP & email succeeds
    $okRes = $this->withServerVariables(['REMOTE_ADDR' => '103.205.2.10'])
        ->postJson(route('checkout.cod.store'), [
            'name' => 'Foreign Buyer',
            'phone' => '+14155550199',
            'email' => 'clean@buyer.test',
            'address' => '123 Market St',
            'district' => 'Dhaka',
            'idempotency_key' => (string) Str::uuid(),
            'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        ]);

    $okRes->assertStatus(201);
});

test('customizable multiple order limit enforces configured hours and order count and shows contact phone', function () {
    $this->settings->set('fraud.restrict_multiple_orders', '1', 'fraud');
    $this->settings->set('fraud.multiple_orders_hours', '24', 'fraud');
    $this->settings->set('fraud.multiple_orders_limit', '2', 'fraud');
    $this->settings->set('fraud.error_contact_phone', '01911223344', 'fraud');

    $phone = '01755667788';
    $this->rateLimiter->clear('10.10.10.10', $phone);

    for ($i = 1; $i <= 2; $i++) {
        $this->withServerVariables(['REMOTE_ADDR' => '10.10.10.10'])
            ->postJson(route('checkout.cod.store'), [
                'name' => "Repeat Buyer {$i}",
                'phone' => $phone,
                'address' => 'Banani, Dhaka',
                'district' => 'Dhaka',
                'idempotency_key' => (string) Str::uuid(),
                'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
            ])
            ->assertStatus(201);
    }

    $third = $this->withServerVariables(['REMOTE_ADDR' => '10.10.10.10'])
        ->postJson(route('checkout.cod.store'), [
            'name' => 'Repeat Buyer 3',
            'phone' => $phone,
            'address' => 'Banani, Dhaka',
            'district' => 'Dhaka',
            'idempotency_key' => (string) Str::uuid(),
            'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        ]);

    $third->assertStatus(429)
        ->assertJsonPath('error', 'rate_limit_exceeded')
        ->assertJsonPath('contact_phone', '01911223344');
    expect($third->json('message'))->toContain('01911223344');
});

test('admin can 1-click block and unblock customer phone and IP directly from orders', function () {
    $order = Order::create([
        'order_number' => 'ORD-FRAUD-9001',
        'idempotency_key' => (string) Str::uuid(),
        'customer_name' => 'Suspicious Buyer',
        'customer_phone' => '01744556677',
        'delivery_address' => 'Mirpur 10',
        'district' => 'Dhaka',
        'subtotal' => 1200,
        'shipping_fee' => 70,
        'discount' => 0,
        'total' => 1270,
        'payment_method' => 'cod',
        'status' => 'pending',
        'ip_address' => '103.99.88.77',
    ]);

    // Block phone from order
    $this->actingAs($this->admin)
        ->postJson(route('admin.orders.fraud.phone', $order))
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('is_phone_blocked', true);

    expect(PhoneBlacklist::where('phone', '01744556677')->exists())->toBeTrue();

    // Block IP from order
    $this->actingAs($this->admin)
        ->postJson(route('admin.orders.fraud.ip', $order))
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('is_ip_blocked', true);

    $this->settings->flushMemoryCache();
    expect($this->fraudShield->isIpBlocked('103.99.88.77'))->toBeTrue();

    // Orders index & detail show blocked flags
    $this->actingAs($this->admin)
        ->getJson(route('admin.orders.show', $order))
        ->assertOk()
        ->assertJsonPath('order.is_phone_blocked', true)
        ->assertJsonPath('order.is_ip_blocked', true);

    // Toggle again unblocks both
    $this->actingAs($this->admin)
        ->postJson(route('admin.orders.fraud.phone', $order))
        ->assertOk()
        ->assertJsonPath('is_phone_blocked', false);

    $this->actingAs($this->admin)
        ->postJson(route('admin.orders.fraud.ip', $order))
        ->assertOk()
        ->assertJsonPath('is_ip_blocked', false);

    $this->settings->flushMemoryCache();
    expect(PhoneBlacklist::where('phone', '01744556677')->exists())->toBeFalse()
        ->and($this->fraudShield->isIpBlocked('103.99.88.77'))->toBeFalse();
});
