<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('the store favicon is present on storefront admin and campaign html and changes on replacement', function () {
    $settings = app(SettingsService::class);
    $settings->set('store.favicon_url', '/storage/branding/first.webp', 'branding');
    $page = LandingPage::create(['title' => 'Campaign', 'slug' => 'favicon-campaign', 'status' => 'published']);
    $revision = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'settings' => [], 'blocks' => []]]);
    $page->update(['published_revision_id' => $revision->id]);

    foreach (['/', '/shop', '/p/favicon-campaign'] as $url) {
        $this->get($url)->assertOk()->assertSee('<link rel="icon" href="/storage/branding/first.webp">', false);
    }
    $this->actingAs(User::factory()->create(['role' => 'super_admin']))->get('/admin/appearance/theme')
        ->assertOk()->assertSee('<link rel="icon" href="/storage/branding/first.webp">', false);

    $settings->set('store.favicon_url', '/storage/branding/second.webp', 'branding');
    $this->get('/')->assertOk()->assertSee('<link rel="icon" href="/storage/branding/second.webp">', false)
        ->assertDontSee('/storage/branding/first.webp', false);
});

test('missing and unsafe favicon urls are not rendered', function () {
    $settings = app(SettingsService::class);
    $this->get('/')->assertOk()->assertDontSee('<link rel="icon"', false);
    foreach (['javascript:alert(1)', '//evil.example/icon.png', 'data:image/png;base64,AAAA', 'https://evil.example/" onload="alert(1)'] as $url) {
        $settings->set('store.favicon_url', $url, 'branding');
        $this->get('/')->assertOk()->assertDontSee('<link rel="icon"', false);
    }
});
