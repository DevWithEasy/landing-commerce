<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('storefront shares safe default configurations and sanitizes stored values', function () {
    $settings = app(SettingsService::class);
    $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontHeader.layout_preset', 'clean_single_row')
        ->where('storefrontHeader.sticky_enabled', true)
        ->where('storefrontFooter.columns_count', 4)
    );
    $settings->set('storefront.header_config', json_encode(['announcement' => ['text' => '<b>Hello</b>', 'link_url' => 'javascript:alert(1)']]), 'appearance');
    $settings->set('storefront.footer_config', json_encode(['social_links' => ['facebook' => '//evil.example']]), 'appearance');
    $this->get('/shop')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontHeader.announcement.text', 'Hello')
        ->where('storefrontHeader.announcement.link_url', '')
        ->where('storefrontFooter.social_links.facebook', '')
    );
    $settings->set('storefront.header_config', '{invalid json', 'appearance');
    expect($settings->getHeaderConfig()['layout_preset'])->toBe('clean_single_row');
});

test('header and footer settings are not shared on admin pages', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);
    $this->actingAs($admin)->get('/admin')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('storefrontHeader', null)
        ->where('storefrontFooter', null)
    );
});
