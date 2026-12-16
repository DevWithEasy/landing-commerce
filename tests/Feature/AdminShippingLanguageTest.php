<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('shipping method validation uses the admin language for create and update', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $method = ShippingMethod::create(['name' => 'Original', 'code' => 'original', 'zone_code' => 'all', 'rate' => 70, 'is_active' => true, 'is_default' => false]);
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn');
    $this->from('/admin/shipping-methods')->post('/admin/shipping-methods', ['name' => '', 'rate' => -1, 'zone_code' => 'bad'])
        ->assertSessionHasErrors(['name' => 'নাম দেওয়া আবশ্যক।', 'rate' => 'ডেলিভারি ফি কমপক্ষে 0 হতে হবে।', 'zone_code' => 'নির্বাচিত ডেলিভারি এলাকা বৈধ নয়।']);
    $this->from('/admin/shipping-methods')->put('/admin/shipping-methods/'.$method->id, ['name' => '', 'rate' => 'invalid'])
        ->assertSessionHasErrors(['name' => 'নাম দেওয়া আবশ্যক।', 'rate' => 'ডেলিভারি ফি অবশ্যই সংখ্যা হতে হবে।']);
    expect($method->fresh()->name)->toBe('Original')->and($method->fresh()->rate)->toBe('70.00');

    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->from('/admin/shipping-methods')
            ->post('/admin/shipping-methods', ['name' => '', 'rate' => 20])
            ->assertSessionHasErrors(['name' => 'The name field is required.']);
    }
});

test('shipping method flash messages follow preference while data and authorization remain intact', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $agent = User::factory()->create(['role' => 'fulfillment_agent']);
    $payload = ['name' => 'Merchant Delivery', 'code' => 'merchant-delivery', 'zone_code' => 'all', 'rate' => 95, 'delivery_time' => 'Custom time', 'is_active' => true, 'is_default' => false];
    $this->actingAs($agent)->withUnencryptedCookie('admin_language', 'bn')
        ->post('/admin/shipping-methods', $payload)->assertForbidden();
    $this->actingAs($admin)->from('/admin/shipping-methods')->post('/admin/shipping-methods', $payload)
        ->assertSessionHas('success', 'ডেলিভারি পদ্ধতি সফলভাবে তৈরি করা হয়েছে।');
    $method = ShippingMethod::where('code', 'merchant-delivery')->firstOrFail();
    expect($method->name)->toBe('Merchant Delivery')->and($method->delivery_time)->toBe('Custom time');
    $this->from('/admin/shipping-methods')->put('/admin/shipping-methods/'.$method->id, [...$payload, 'name' => 'Updated Delivery'])
        ->assertSessionHas('success', 'ডেলিভারি পদ্ধতি সফলভাবে আপডেট করা হয়েছে।');
    $this->from('/admin/shipping-methods')->post('/admin/shipping-methods/'.$method->id.'/toggle')
        ->assertSessionHas('success', 'ডেলিভারি পদ্ধতির অবস্থা সফলভাবে আপডেট করা হয়েছে।');
    expect($method->fresh()->is_active)->toBeFalse();
    $this->from('/admin/shipping-methods')->delete('/admin/shipping-methods/'.$method->id)
        ->assertSessionHas('success', 'ডেলিভারি পদ্ধতি সফলভাবে মুছে ফেলা হয়েছে।');
    expect(ShippingMethod::withTrashed()->findOrFail($method->id)->trashed())->toBeTrue();

    $another = ShippingMethod::create(['name' => 'English', 'code' => 'english', 'rate' => 10, 'is_active' => true, 'is_default' => false]);
    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->from('/admin/shipping-methods')
            ->post('/admin/shipping-methods/'.$another->id.'/toggle')
            ->assertSessionHas('success', 'Shipping method status updated successfully.');
    }
});
