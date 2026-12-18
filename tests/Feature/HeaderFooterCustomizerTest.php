<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Media\Models\MediaAsset;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function headerFooterUser(string $role): User
{
    return User::factory()->create(['role' => $role]);
}

function headerFooterPayload(): array
{
    $settings = app(SettingsService::class);

    return ['headerConfig' => $settings->getHeaderConfig(), 'footerConfig' => $settings->getFooterConfig()];
}

test('only appearance managers can view or modify header footer settings', function () {
    $this->get('/admin/appearance/header-footer')->assertRedirect('/login');
    foreach (['super_admin', 'store_manager'] as $role) {
        $this->actingAs(headerFooterUser($role))->get('/admin/appearance/header-footer')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Appearance/HeaderFooter')->has('categories')->has('landingPages')->has('policyPages'));
    }
    $agent = headerFooterUser('fulfillment_agent');
    $this->actingAs($agent)->get('/admin/appearance/header-footer')->assertForbidden();
    $this->actingAs($agent)->post('/admin/appearance/header-footer', headerFooterPayload())->assertForbidden();
    $this->actingAs($agent)->post('/admin/appearance/header-footer/reset', ['target' => 'both'])->assertForbidden();
});

test('settings save safely, appear on storefront and reset independently', function () {
    $admin = headerFooterUser('super_admin');
    $payload = headerFooterPayload();
    $payload['headerConfig']['announcement']['text'] = '<b>Offer</b>';
    $payload['headerConfig']['announcement']['link_url'] = '/shop';
    $payload['footerConfig']['bottom_bar']['copyright_text'] = 'My shop';
    $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn')
        ->post('/admin/appearance/header-footer', $payload)->assertSessionHasNoErrors()
        ->assertSessionHas('success', 'হেডার ও ফুটারের সেটিংস সংরক্ষিত হয়েছে।');
    $this->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontHeader.announcement.text', 'Offer')
        ->where('storefrontFooter.bottom_bar.copyright_text', 'My shop'));
    $this->actingAs($admin)->post('/admin/appearance/header-footer/reset', ['target' => 'header'])->assertSessionHasNoErrors();
    $settings = app(SettingsService::class);
    expect($settings->getHeaderConfig()['announcement']['text'])->toBe('Free Delivery Over ৳2,000')
        ->and($settings->getFooterConfig()['bottom_bar']['copyright_text'])->toBe('My shop');
    $this->actingAs($admin)->post('/admin/appearance/header-footer/reset', ['target' => 'both'])->assertSessionHasNoErrors();
    expect($settings->has('storefront.footer_config'))->toBeFalse();
});

test('malicious URLs, colors, unknown fields and unverified images are rejected without saving', function () {
    $admin = headerFooterUser('super_admin');
    foreach (['javascript:alert(1)', 'data:text/html,x', '//evil.example', '/%2fevil.example'] as $url) {
        $payload = headerFooterPayload();
        $payload['headerConfig']['announcement']['link_url'] = $url;
        $this->actingAs($admin)->withUnencryptedCookie('admin_language', 'bn')->post('/admin/appearance/header-footer', $payload)
            ->assertSessionHasErrors(['headerConfig.announcement.link_url' => 'নিরাপদ ও বৈধ URL দিন।']);
    }
    $payload = headerFooterPayload();
    $payload['headerConfig']['colors']['bg_color'] = 'red';
    $payload['footerConfig']['social_links']['facebook'] = 'javascript:alert(1)';
    $payload['headerConfig']['branding']['logo_url'] = 'https://evil.example/logo.png';
    $this->actingAs($admin)->post('/admin/appearance/header-footer', $payload)
        ->assertSessionHasErrors(['headerConfig.colors.bg_color', 'headerConfig.branding.logo_url', 'footerConfig.social_links.facebook']);
    expect(app(SettingsService::class)->has('storefront.header_config'))->toBeFalse();
});

test('referenced raster media can be used as a header logo', function () {
    Storage::fake('public');
    $path = 'media/test.png';
    Storage::disk('public')->put($path, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/o1sAAAAASUVORK5CYII='));
    MediaAsset::create(['file_path' => $path, 'original_name' => 'test.png', 'mime_type' => 'image/png', 'size_bytes' => 68, 'width' => 1, 'height' => 1]);
    $payload = headerFooterPayload();
    $payload['headerConfig']['branding']['logo_url'] = Storage::disk('public')->url($path);
    $this->actingAs(headerFooterUser('store_manager'))->post('/admin/appearance/header-footer', $payload)->assertSessionHasNoErrors();
    expect(app(SettingsService::class)->getHeaderConfig()['branding']['logo_url'])->toBe(Storage::disk('public')->url($path));
});

test('saving one side leaves the other unconfigured and preserves legacy rendering', function () {
    $payload = headerFooterPayload();
    $payload['headerConfig']['announcement']['text'] = 'Header only';
    $payload['saveHeader'] = true;
    $payload['saveFooter'] = false;
    $this->actingAs(headerFooterUser('super_admin'))->post('/admin/appearance/header-footer', $payload)->assertSessionHasNoErrors();
    expect(app(SettingsService::class)->has('storefront.header_config'))->toBeTrue()
        ->and(app(SettingsService::class)->has('storefront.footer_config'))->toBeFalse();
    $this->get('/shop')->assertInertia(fn (Assert $page) => $page
        ->where('storefrontHeaderConfigured', true)
        ->where('storefrontFooterConfigured', false));
});

test('customer and guest cannot modify appearance settings', function () {
    $payload = headerFooterPayload();
    $this->post('/admin/appearance/header-footer', $payload)->assertRedirect('/login');
    $this->actingAs(headerFooterUser('customer'))->get('/admin/appearance/header-footer')->assertForbidden();
    $this->actingAs(headerFooterUser('customer'))->post('/admin/appearance/header-footer', $payload)->assertForbidden();
});

test('invalid fields and excessive collections are rejected with english feedback', function () {
    $payload = headerFooterPayload();
    $payload['headerConfig']['unexpected_html'] = '<script>alert(1)</script>';
    $payload['headerConfig']['menu_items'] = array_fill(0, 13, ['id' => 'id', 'label' => 'Link', 'link_type' => 'custom', 'url' => '/shop', 'ref_id' => null, 'visible' => true, 'open_in_new_tab' => false]);
    $payload['footerConfig']['columns'][0]['links'] = array_fill(0, 11, ['id' => 'id', 'label' => 'Link', 'url' => '/shop', 'open_in_new_tab' => false]);
    $this->actingAs(headerFooterUser('super_admin'))->withUnencryptedCookie('admin_language', 'en')
        ->post('/admin/appearance/header-footer', $payload)
        ->assertSessionHasErrors(['headerConfig', 'headerConfig.menu_items', 'footerConfig.columns.0.links']);
    $payload = headerFooterPayload();
    $payload['headerConfig']['announcement']['link_url'] = 'javascript:alert(1)';
    $this->actingAs(headerFooterUser('super_admin'))->withUnencryptedCookie('admin_language', 'en')
        ->post('/admin/appearance/header-footer', $payload)
        ->assertSessionHasErrors(['headerConfig.announcement.link_url' => 'Enter a safe, valid URL.']);
});

test('custom header and footer do not appear in campaign landing pages', function () {
    $settings = app(SettingsService::class);
    $settings->set('storefront.header_config', json_encode(['announcement' => ['text' => 'Unique storefront header marker']]), 'appearance');
    $settings->set('storefront.footer_config', json_encode(['bottom_bar' => ['copyright_text' => 'Unique storefront footer marker']]), 'appearance');
    $page = LandingPage::create(['title' => 'Campaign', 'slug' => 'campaign-example', 'status' => 'published']);
    $revision = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'settings' => [], 'blocks' => []]]);
    $page->update(['published_revision_id' => $revision->id]);
    $this->get('/p/campaign-example')->assertOk()->assertDontSee('Unique storefront header marker')->assertDontSee('Unique storefront footer marker');
});

test('duplicate header and footer item identifiers are deduplicated safely on save', function () {
    $payload = headerFooterPayload();
    $payload['headerConfig']['menu_items'] = [
        ['id' => 'dup', 'label' => 'Shop', 'link_type' => 'shop', 'url' => '/shop', 'ref_id' => null, 'visible' => true, 'open_in_new_tab' => false],
        ['id' => 'dup', 'label' => 'Track', 'link_type' => 'track_order', 'url' => '/track-order', 'ref_id' => null, 'visible' => true, 'open_in_new_tab' => false],
    ];
    $payload['footerConfig']['columns'][0]['links'] = [
        ['id' => 'same-link', 'label' => 'One', 'url' => '/shop', 'open_in_new_tab' => false],
        ['id' => 'same-link', 'label' => 'Two', 'url' => '/track-order', 'open_in_new_tab' => false],
    ];
    $this->actingAs(headerFooterUser('super_admin'))->post('/admin/appearance/header-footer', $payload)->assertSessionHasNoErrors();

    $settings = app(SettingsService::class);
    $menuIds = array_column($settings->getHeaderConfig()['menu_items'], 'id');
    $linkIds = array_column($settings->getFooterConfig()['columns'][0]['links'], 'id');
    expect(array_unique($menuIds))->toHaveCount(2)
        ->and(array_unique($linkIds))->toHaveCount(2);
});

test('default footer shop column provides curated links and storefront language settings share via inertia', function () {
    $settings = app(SettingsService::class);
    $shopCol = collect($settings->getFooterConfig()['columns'])->firstWhere('id', 'shop');

    expect($shopCol)->not->toBeNull()
        ->and($shopCol['links'])->not->toBeEmpty();

    $this->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontLanguage', 'en')
        ->where('storefrontLanguageSwitcher', false));

    $admin = headerFooterUser('super_admin');
    $this->actingAs($admin)->post('/admin/settings', [
        'store_language' => 'bn',
        'store_language_switcher' => true,
    ])->assertSessionHasNoErrors();

    $this->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontLanguage', 'bn')
        ->where('storefrontLanguageSwitcher', true));

    $this->withUnencryptedCookie('storefront_language', 'en')
        ->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontLanguage', 'en'));
});
