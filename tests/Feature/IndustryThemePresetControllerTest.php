<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Models\Setting;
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
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Appearance/Presets')->has('presets', 12)->has('currentColors.brand')->where('samples.products', [])->where('samples.pages.product', null)->where('activePreset', null)->where('canUndo', false));
    }
    foreach (['fulfillment_agent', 'customer'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]));
        $this->get('/admin/appearance/presets')->assertForbidden();
        $this->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc'])->assertForbidden();
        $this->post('/admin/appearance/presets/undo')->assertForbidden();
    }
});

test('invalid and missing preset ids return localized validation errors without changing settings', function () {
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->withCredentials();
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

test('the apply and undo endpoints preserve merchant content while changing all preset visual areas', function () {
    $settings = app(SettingsService::class);
    $settings->set('store.name', 'Example merchant');
    $settings->set('store.logo_url', '/storage/logo.png');
    $header = $settings->getHeaderConfig();
    $header['menu_items'][0]['label'] = 'Special menu';
    $settings->set('storefront.header_config', json_encode($header), 'appearance');
    $footer = $settings->getFooterConfig();
    $footer['social_links']['facebook'] = 'https://example.com/shop';
    $footer['bottom_bar']['copyright_text'] = 'My copyright';
    $settings->set('storefront.footer_config', json_encode($footer), 'appearance');
    $card = $settings->getProductCardConfig();
    $card['add_to_cart_label'] = 'My cart';
    $settings->set('storefront.product_card_config', json_encode($card), 'appearance');
    $home = $settings->getHomepageConfig();
    $home['sections'][0]['title'] = 'My title';
    $settings->set('storefront.homepage_config', json_encode($home), 'appearance');
    $before = Setting::query()->whereIn('key', ApplyIndustryThemePresetAction::SNAPSHOT_KEYS)->get()->keyBy('key')->map(fn ($row) => $row->only(['value', 'group', 'is_encrypted', 'description']))->all();
    $preset = IndustryThemePresets::find('silicon_pc');

    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc'])->assertSessionHasNoErrors();
    expect($settings->get('theme.primary_color'))->toBe($preset['theme']['primary_color'])
        ->and($settings->getStorefrontColors())->toBe($preset['storefront_colors'])
        ->and($settings->getHeaderConfig()['layout_preset'])->toBe($preset['header']['layout_preset'])
        ->and($settings->getFooterConfig()['colors']['bg_color'])->toBe($preset['footer']['colors']['bg_color'])
        ->and($settings->getProductCardConfig()['desktop_columns'])->toBe(5)
        ->and($settings->getProductCardConfig()['card_variant'])->toBe('tech_spec')
        ->and($settings->getHomepageConfig()['hero_layout'])->toBe('compact_flash_hero')
        ->and($settings->getProductCheckoutConfig()['shop']['shop_layout'])->toBe('compact_catalog')
        ->and($settings->getProductCheckoutConfig()['product_detail']['detail_layout'])->toBe('spec_first_wide')
        ->and($settings->getProductCheckoutConfig()['checkout']['checkout_layout'])->toBe('compact_boxed')
        ->and(collect($settings->getHomepageConfig()['sections'])->whereNull('id')->pluck('key')->all())->toBe($preset['homepage_order'])
        ->and($settings->getProductCheckoutConfig()['checkout']['submit_button_bg'])->toBe($preset['product_checkout']['checkout']['submit_button_bg'])
        ->and($settings->get('store.name'))->toBe('Example merchant')
        ->and($settings->get('store.logo_url'))->toBe('/storage/logo.png')
        ->and($settings->getHeaderConfig()['menu_items'][0]['label'])->toBe('Special menu')
        ->and($settings->getFooterConfig()['social_links']['facebook'])->toBe('https://example.com/shop')
        ->and($settings->getFooterConfig()['bottom_bar']['copyright_text'])->toBe('My copyright')
        ->and($settings->getProductCardConfig()['add_to_cart_label'])->toBe('My cart')
        ->and(collect($settings->getHomepageConfig()['sections'])->firstWhere('key', 'hero_slider')['title'])->toBe('My title');
    $this->post('/admin/appearance/presets/undo')->assertSessionHasNoErrors();
    $after = Setting::query()->whereIn('key', ApplyIndustryThemePresetAction::SNAPSHOT_KEYS)->get()->keyBy('key')->map(fn ($row) => $row->only(['value', 'group', 'is_encrypted', 'description']))->all();
    expect($after)->toEqual($before);
    $this->get('/admin/appearance/presets')->assertInertia(fn (Assert $page) => $page->where('canUndo', false));
});

test('appearance managers can preview a preset on the real storefront without saving it', function () {
    $settings = app(SettingsService::class);
    $settings->set('storefront.active_theme_preset', 'velure_fashion', 'appearance');
    $preset = IndustryThemePresets::find('noir_jewelry');
    $before = Setting::query()->orderBy('key')->get(['key', 'value'])->toArray();
    $this->actingAs(User::factory()->create(['role' => 'store_manager']));

    $response = $this->get('/?theme_preview=noir_jewelry')->assertOk()
        ->assertSee('--color-brand:'.$preset['storefront_colors']['brand'], false)
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertInertia(fn (Assert $page) => $page->where('themePreview', 'noir_jewelry')
            ->where('storefrontHomepage.hero_layout', 'gallery_frame')->where('storefrontHeader.colors.bg_color', '#14110f'));
    expect($response->headers->get('Cache-Control'))->toContain('no-store')
        ->and(Setting::query()->orderBy('key')->get(['key', 'value'])->toArray())->toBe($before);

    $this->get('/')->assertOk()->assertDontSee('--color-brand:'.$preset['storefront_colors']['brand'], false)
        ->assertInertia(fn (Assert $page) => $page->where('themePreview', null)->whereNot('storefrontHomepage.hero_layout', 'gallery_frame'));
    $this->get('/?theme_preview=unknown')->assertOk()->assertInertia(fn (Assert $page) => $page->where('themePreview', null));
});

test('visitors and staff without appearance access cannot preview presets', function () {
    $this->get('/?theme_preview=noir_jewelry')->assertOk()->assertInertia(fn (Assert $page) => $page->where('themePreview', null));
    foreach (['fulfillment_agent', 'customer'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]))->get('/?theme_preview=noir_jewelry')
            ->assertOk()->assertInertia(fn (Assert $page) => $page->where('themePreview', null));
    }
});
