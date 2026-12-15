<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Payments\Models\PaymentMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('payment method validation follows the admin language without changing uniqueness rules', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $method = PaymentMethod::create(['name' => 'Original wallet', 'code' => 'wallet', 'is_active' => true, 'is_online' => false, 'requires_transaction_id' => true]);
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn');
    $this->from('/admin/payment-methods')->post('/admin/payment-methods', ['name' => '', 'code' => 'bad code'])
        ->assertSessionHasErrors(['name' => 'নাম দেওয়া আবশ্যক।', 'code' => 'কোড-এ শুধু অক্ষর, সংখ্যা, ড্যাশ ও আন্ডারস্কোর ব্যবহার করুন।']);
    $this->from('/admin/payment-methods')->post('/admin/payment-methods', ['name' => 'Duplicate', 'code' => 'wallet'])
        ->assertSessionHasErrors(['code' => 'কোড ইতিমধ্যে ব্যবহৃত হয়েছে।']);
    $this->from('/admin/payment-methods')->put('/admin/payment-methods/'.$method->id, ['name' => '', 'code' => 'wallet'])
        ->assertSessionHasErrors(['name' => 'নাম দেওয়া আবশ্যক।']);
    expect($method->fresh()->name)->toBe('Original wallet');
    $this->from('/admin/payment-methods')->put('/admin/payment-methods/'.$method->id, ['name' => 'Updated wallet', 'code' => 'wallet'])
        ->assertSessionHasNoErrors()->assertSessionHas('success', 'পেমেন্ট পদ্ধতি সফলভাবে আপডেট করা হয়েছে।');
    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->from('/admin/payment-methods')
            ->post('/admin/payment-methods', ['name' => '', 'code' => 'unique-code'])
            ->assertSessionHasErrors(['name' => 'The name field is required.']);
    }
});

test('payment flash language does not alter merchant data, COD protection or permissions', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $agent = User::factory()->create(['role' => 'fulfillment_agent']);
    $cod = PaymentMethod::create(['name' => 'Cash on Delivery', 'code' => 'cod', 'is_active' => true, 'is_online' => false, 'requires_transaction_id' => false]);
    $payload = ['name' => 'Merchant Wallet', 'code' => 'merchant-wallet', 'account_number' => '01711122233', 'instructions' => 'Merchant instructions', 'description' => 'Original description', 'is_active' => true, 'is_online' => false, 'requires_transaction_id' => true];
    $this->actingAs($agent)->withUnencryptedCookie('admin_language', 'bn')->post('/admin/payment-methods', $payload)->assertForbidden();
    $this->actingAs($admin)->from('/admin/payment-methods')->post('/admin/payment-methods', $payload)
        ->assertSessionHas('success', 'পেমেন্ট পদ্ধতি সফলভাবে তৈরি করা হয়েছে।');
    $method = PaymentMethod::where('code', 'merchant-wallet')->firstOrFail();
    expect($method->account_number)->toBe('01711122233')->and($method->instructions)->toBe('Merchant instructions');
    $this->from('/admin/payment-methods')->put('/admin/payment-methods/'.$method->id, [...$payload, 'name' => 'Updated Wallet'])
        ->assertSessionHas('success', 'পেমেন্ট পদ্ধতি সফলভাবে আপডেট করা হয়েছে।');
    $this->from('/admin/payment-methods')->post('/admin/payment-methods/'.$method->id.'/toggle')
        ->assertSessionHas('success', 'পেমেন্ট পদ্ধতির অবস্থা সফলভাবে আপডেট করা হয়েছে।');
    expect($method->fresh()->is_active)->toBeFalse();
    $this->from('/admin/payment-methods')->delete('/admin/payment-methods/'.$cod->id)
        ->assertSessionHas('error', 'প্রধান ক্যাশ অন ডেলিভারি পদ্ধতি মুছে ফেলা যায় না।');
    expect(PaymentMethod::find($cod->id))->not->toBeNull();
    $this->from('/admin/payment-methods')->delete('/admin/payment-methods/'.$method->id)
        ->assertSessionHas('success', 'পেমেন্ট পদ্ধতি সফলভাবে মুছে ফেলা হয়েছে।');
    expect(PaymentMethod::withTrashed()->findOrFail($method->id)->trashed())->toBeTrue();
    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->from('/admin/payment-methods')
            ->delete('/admin/payment-methods/'.$cod->id)
            ->assertSessionHas('error', 'The primary Cash on Delivery method cannot be deleted.');
    }
});
