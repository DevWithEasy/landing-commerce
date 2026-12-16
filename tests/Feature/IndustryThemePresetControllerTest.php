<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\IndustryThemePresets;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('only appearance managers can view apply or undo industry themes', function () {
    $this->get('/admin/appearance/presets')->assertRedirect('/login');
    $this->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc'])->assertRedirect('/login');
    foreach (['super_admin', 'store_manager'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]))->get('/admin/appearance/presets')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Appearance/Presets')->has('presets', 6)->where('activePreset', null)->where('canUndo', false));
    }
    foreach (['fulfillment_agent', 'customer'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]));
        $this->get('/admin/appearance/presets')->assertForbidden();
        $this->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc'])->assertForbidden();
        $this->post('/admin/appearance/presets/undo')->assertForbidden();
    }
});

test('invalid and missing preset ids return localized validation errors without changing settings', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']));
    $this->withUnencryptedCookie('admin_language', 'en')->postJson('/admin/appearance/presets/apply', ['preset_id' => 'invalid'])
        ->assertUnprocessable()->assertJsonValidationErrors(['preset_id'])->assertJsonPath('errors.preset_id.0', 'The selected theme preset is invalid.');
    $this->withUnencryptedCookie('admin_language', 'bn')->postJson('/admin/appearance/presets/apply', ['preset_id' => 'invalid'])
        ->assertUnprocessable()->assertJsonPath('errors.preset_id.0', 'নির্বাচিত থিম প্রিসেট বৈধ নয়।');
    $this->postJson('/admin/appearance/presets/apply', [])->assertUnprocessable()->assertJsonValidationErrors(['preset_id']);
    expect(app(SettingsService::class)->has('storefront.previous_theme_snapshot'))->toBeFalse();
});

test('apply and undo routes update index props and return localized feedback', function () {
    $settings = app(SettingsService::class);
    $settings->set('store.name', 'Merchant');
    $settings->set('store.logo_url', '/storage/branding/store.webp');
    $settings->set('theme.primary_color', '#123456');
    $this->actingAs(User::factory()->create(['role' => 'store_manager']))->withUnencryptedCookie('admin_language', 'bn')
        ->from('/admin/appearance/presets')->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc'])
        ->assertRedirect('/admin/appearance/presets')->assertSessionHasNoErrors()
        ->assertSessionHas('success', 'থিম প্রিসেট প্রয়োগ করা হয়েছে। চাইলে আগের থিমে ফিরে যেতে পারবেন।');
    $this->get('/admin/appearance/presets')->assertInertia(fn (Assert $page) => $page->component('Admin/Appearance/Presets')
        ->where('activePreset', 'silicon_pc')->where('canUndo', true)->where('currentStoreName', 'Merchant')
        ->where('currentLogoUrl', '/storage/branding/store.webp')->has('presets', count(IndustryThemePresets::ids())));
    $this->withUnencryptedCookie('admin_language', 'en')->post('/admin/appearance/presets/undo')
        ->assertSessionHas('success', 'Previous theme restored.');
    expect($settings->get('theme.primary_color'))->toBe('#123456')->and($settings->has('storefront.active_theme_preset'))->toBeFalse();
    $this->get('/admin/appearance/presets')->assertInertia(fn (Assert $page) => $page->where('activePreset', null)->where('canUndo', false));
    $this->post('/admin/appearance/presets/undo')->assertSessionHas('success', 'There is no previous theme to restore.');
});
