<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Actions\UndoIndustryThemePresetAction;
use App\Modules\Settings\Models\Setting;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\IndustryThemePresets;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('all presets provide valid sanitized design options and accessible button contrast', function () {
    expect(IndustryThemePresets::ids())->toBe(['velure_fashion', 'techpulse_gadgets', 'silicon_pc', 'freshmart_grocery', 'bloom_cosmetics', 'bazaar_cod', 'noir_jewelry', 'nordic_home', 'playbox_kids', 'bookhaven_stationery', 'medicare_health', 'apex_sports'])
        ->and(IndustryThemePresets::find('not-a-theme'))->toBeNull();
    $settings = app(SettingsService::class);
    $luminance = static function (string $hex): float {
        $channels = array_map(static function (int $offset) use ($hex): float {
            $value = hexdec(substr($hex, $offset, 2)) / 255;

            return $value <= 0.04045 ? $value / 12.92 : (($value + 0.055) / 1.055) ** 2.4;
        }, [1, 3, 5]);

        return $channels[0] * 0.2126 + $channels[1] * 0.7152 + $channels[2] * 0.0722;
    };
    foreach (IndustryThemePresets::all() as $preset) {
        foreach (['cta', 'cta-hover'] as $key) {
            $a = $luminance($preset['storefront_colors'][$key]);
            $b = $luminance($preset['storefront_colors']['cta-text']);
            expect((max($a, $b) + 0.05) / (min($a, $b) + 0.05))->toBeGreaterThanOrEqual(4.5);
        }
        $c = $preset['storefront_colors'];
        $header = $preset['header'];
        $footer = $preset['footer']['colors'];
        foreach ([
            [$c['ink'], $c['surface']], [$c['body'], $c['page']], [$c['heading'], $c['page']],
            [$header['colors']['text_color'], $header['colors']['bg_color']],
            [$header['colors']['nav_text_color'], $header['colors']['nav_bg_color']],
            [$header['announcement']['text_color'], $header['announcement']['bg_color']],
            [$footer['text_color'], $footer['bg_color']],
        ] as [$text, $background]) {
            $a = $luminance($text);
            $b = $luminance($background);
            expect((max($a, $b) + 0.05) / (min($a, $b) + 0.05))->toBeGreaterThanOrEqual(4.5, "{$preset['id']}: {$text} on {$background}");
        }
        expect($preset['name'])->toHaveKeys(['en', 'bn'])->and($preset['best_for']['en'])->not->toBeEmpty()
            ->and($preset['product_card']['button_mode'])->toBe('both')
            ->and(array_keys($preset['storefront_colors']))->toBe(array_keys(SettingsService::STOREFRONT_COLOR_DEFAULTS))
            ->and($preset['homepage_order'])->toHaveCount(7);
        app(ApplyIndustryThemePresetAction::class)->execute($preset['id']);
        expect($settings->getHeaderConfig()['layout_preset'])->toBe($preset['header']['layout_preset'])
            ->and($settings->getProductCardConfig()['card_style'])->toBe($preset['product_card']['card_style'])
            ->and($settings->getProductCardConfig()['button_mode'])->toBe($preset['product_card']['button_mode'])
            ->and(collect($settings->getHomepageConfig()['sections'])->whereNull('id')->pluck('key')->all())->toBe($preset['homepage_order']);
        expect(app(UndoIndustryThemePresetAction::class)->execute())->toBeTrue();
    }
});

test('apply preserves merchant content and undo restores exact raw rows including empty and missing values', function () {
    $settings = app(SettingsService::class);
    $settings->set('store.name', 'Merchant name');
    $settings->set('store.logo_url', '/storage/my-logo.webp');
    $settings->set('theme.primary_color', '#123456', 'custom-group', false, 'Original description');
    $header = $settings->getHeaderConfig();
    $header['announcement']['text'] = 'Merchant announcement';
    $header['announcement']['link_url'] = '/shop';
    $header['menu_items'][0]['label'] = 'Merchant menu';
    $settings->set('storefront.header_config', json_encode($header), 'appearance');
    $footer = $settings->getFooterConfig();
    $footer['social_links']['facebook'] = 'https://example.com/myshop';
    $footer['bottom_bar']['copyright_text'] = 'Merchant copyright';
    $settings->set('storefront.footer_config', json_encode($footer), 'appearance');
    $card = $settings->getProductCardConfig();
    $card['add_to_cart_label'] = 'My cart label';
    $settings->set('storefront.product_card_config', json_encode($card), 'appearance');
    $home = $settings->getHomepageConfig();
    $home['sections'][0]['title'] = 'My hero title';
    $home['sections'][0]['enabled'] = false;
    $settings->set('storefront.homepage_config', json_encode($home), 'appearance');
    $checkout = $settings->getProductCheckoutConfig();
    $checkout['checkout']['submit_button_label'] = 'My order label';
    $settings->set('storefront.product_checkout_config', json_encode($checkout), 'appearance');
    // set() normalizes empty values, so insert an empty raw row explicitly.
    Setting::query()->create(['key' => 'theme.font_family', 'group' => 'custom', 'value' => '', 'is_encrypted' => false]);
    $before = Setting::query()->whereIn('key', ApplyIndustryThemePresetAction::SNAPSHOT_KEYS)->get()->keyBy('key')->map(fn ($row) => $row->only(['value', 'group', 'is_encrypted', 'description']))->all();

    app(ApplyIndustryThemePresetAction::class)->execute('silicon_pc');
    expect($settings->get('store.name'))->toBe('Merchant name')->and($settings->get('store.logo_url'))->toBe('/storage/my-logo.webp')
        ->and($settings->getHeaderConfig()['announcement']['text'])->toBe('Merchant announcement')
        ->and($settings->getHeaderConfig()['menu_items'][0]['label'])->toBe('Merchant menu')
        ->and($settings->getFooterConfig()['social_links']['facebook'])->toBe('https://example.com/myshop')
        ->and($settings->getFooterConfig()['bottom_bar']['copyright_text'])->toBe('Merchant copyright')
        ->and($settings->getProductCardConfig()['add_to_cart_label'])->toBe('My cart label')
        ->and($settings->getProductCheckoutConfig()['checkout']['submit_button_label'])->toBe('My order label');
    $hero = collect($settings->getHomepageConfig()['sections'])->firstWhere('key', 'hero_slider');
    expect($hero['title'])->toBe('My hero title')->and($hero['enabled'])->toBeFalse();
    expect(app(UndoIndustryThemePresetAction::class)->execute())->toBeTrue();
    $after = Setting::query()->whereIn('key', ApplyIndustryThemePresetAction::SNAPSHOT_KEYS)->get()->keyBy('key')->map(fn ($row) => $row->only(['value', 'group', 'is_encrypted', 'description']))->all();
    expect($after)->toEqual($before)->and(app(UndoIndustryThemePresetAction::class)->execute())->toBeFalse();
});

test('invalid preset and damaged undo snapshot do not modify settings', function () {
    $settings = app(SettingsService::class);
    $settings->set('theme.primary_color', '#123456');
    try {
        app(ApplyIndustryThemePresetAction::class)->execute('invalid');
        $this->fail('Expected invalid preset');
    } catch (InvalidArgumentException) {
    }
    expect($settings->get('theme.primary_color'))->toBe('#123456')->and($settings->has(ApplyIndustryThemePresetAction::SNAPSHOT_KEY))->toBeFalse();
    $settings->set(ApplyIndustryThemePresetAction::SNAPSHOT_KEY, '{"version":1,"settings":{}}', 'appearance');
    try {
        app(UndoIndustryThemePresetAction::class)->execute();
        $this->fail('Expected invalid snapshot');
    } catch (UnexpectedValueException) {
    }
    expect($settings->get('theme.primary_color'))->toBe('#123456')->and($settings->has(ApplyIndustryThemePresetAction::SNAPSHOT_KEY))->toBeTrue();
});

test('applying a preset does not recolor an existing published campaign with implicit primary color', function () {
    $page = LandingPage::create(['title' => 'Campaign', 'slug' => 'preset-campaign', 'status' => 'published']);
    $revision = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'settings' => [], 'blocks' => [['id' => 'btn', 'type' => 'ButtonBlock', 'props' => ['text' => 'Campaign action']]]]]);
    $page->update(['published_revision_id' => $revision->id]);
    $before = $this->get('/p/preset-campaign')->assertOk()->getContent();
    app(ApplyIndustryThemePresetAction::class)->execute('techpulse_gadgets');
    $after = $this->get('/p/preset-campaign')->assertOk()->getContent();
    expect($after)->toBe($before);
});

test('undo is single-level and restores the prior preset instead of the original theme', function () {
    $apply = app(ApplyIndustryThemePresetAction::class);
    $undo = app(UndoIndustryThemePresetAction::class);
    $settings = app(SettingsService::class);
    $apply->execute('freshmart_grocery');
    $before = $settings->getProductCardConfig();
    $apply->execute('bloom_cosmetics');
    expect($settings->get('storefront.active_theme_preset'))->toBe('bloom_cosmetics');
    expect($undo->execute())->toBeTrue()
        ->and($settings->get('storefront.active_theme_preset'))->toBe('freshmart_grocery')
        ->and($settings->getProductCardConfig())->toBe($before)
        ->and($undo->execute())->toBeFalse();
});

test('undo preserves fallback color of campaigns created after applying a preset across later applies', function () {
    $apply = app(ApplyIndustryThemePresetAction::class);
    $undo = app(UndoIndustryThemePresetAction::class);
    $apply->execute('silicon_pc');
    $page = LandingPage::create(['title' => 'New campaign', 'slug' => 'new-preset-campaign', 'status' => 'published']);
    $revision = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'settings' => [], 'blocks' => [['id' => 'btn', 'type' => 'ButtonBlock', 'props' => ['text' => 'Order now']]]]]);
    $page->update(['published_revision_id' => $revision->id]);
    $before = $this->get('/p/new-preset-campaign')->assertOk()->getContent();
    expect($undo->execute())->toBeTrue();
    expect($this->get('/p/new-preset-campaign')->assertOk()->getContent())->toBe($before);
    $apply->execute('freshmart_grocery');
    expect($this->get('/p/new-preset-campaign')->assertOk()->getContent())->toBe($before);
    expect($undo->execute())->toBeTrue();
    expect($this->get('/p/new-preset-campaign')->assertOk()->getContent())->toBe($before);
});

test('all preset layout identities preserve merchant text and undo restores the prior layouts', function () {
    $expected = [
        'velure_fashion' => ['photo_pair', 'tall_lookbook', 'dual_split', 'editorial_minimal', 'top_filter_bar', 'editorial_stacked', 'two_column_classic'],
        'techpulse_gadgets' => ['product_stage', 'icon_pills', 'three_column_mini', 'tech_spec', 'left_sidebar', 'spec_first_wide', 'two_column_classic'],
        'silicon_pc' => ['compact_flash_hero', 'directory', 'full_strip', 'tech_spec', 'compact_catalog', 'spec_first_wide', 'compact_boxed'],
        'freshmart_grocery' => ['banner_row', 'aisle_shelf', 'asymmetric_showcase', 'grocery_quick_qty', 'left_sidebar', 'split_gallery', 'two_column_classic'],
        'bloom_cosmetics' => ['arch_window', 'circle_story', 'asymmetric_showcase', 'editorial_minimal', 'top_filter_bar', 'editorial_stacked', 'two_column_classic'],
        'bazaar_cod' => ['deal_board', 'grid_cards', 'full_strip', 'bazaar_express', 'top_filter_bar', 'split_gallery', 'two_column_classic'],
        'noir_jewelry' => ['gallery_frame', 'name_index', 'asymmetric_showcase', 'editorial_minimal', 'top_filter_bar', 'editorial_stacked', 'two_column_classic'],
        'nordic_home' => ['room_view', 'mosaic_tiles', 'dual_split', 'classic', 'left_sidebar', 'split_gallery', 'two_column_classic'],
        'playbox_kids' => ['play_blocks', 'color_blocks', 'three_column_mini', 'classic', 'top_filter_bar', 'split_gallery', 'express_single_column'],
        'bookhaven_stationery' => ['book_shelf', 'text_labels', 'dual_split', 'classic', 'left_sidebar', 'split_gallery', 'compact_boxed'],
        'medicare_health' => ['search_first', 'need_list', 'three_column_mini', 'grocery_quick_qty', 'left_sidebar', 'spec_first_wide', 'express_single_column'],
        'apex_sports' => ['slant_split', 'slant_panels', 'full_strip', 'bazaar_express', 'top_filter_bar', 'split_gallery', 'two_column_classic'],
    ];
    $settings = app(SettingsService::class);
    $home = $settings->getHomepageConfig();
    $home['hero_layout'] = 'compact_flash_hero';
    $home['sections'][2]['title'] = 'Merchant title';
    $home['sections'][2]['subtitle'] = 'Merchant subtitle';
    $home['sections'][2]['view_all_label'] = 'See everything';
    $home['trust_badges'][0]['title'] = 'Merchant trust';
    $settings->set('storefront.homepage_config', json_encode($home), 'appearance');
    $card = $settings->getProductCardConfig();
    $card['card_variant'] = 'grocery_quick_qty';
    $settings->set('storefront.product_card_config', json_encode($card), 'appearance');
    $checkout = $settings->getProductCheckoutConfig();
    $checkout['shop']['shop_layout'] = 'compact_catalog';
    $checkout['product_detail']['detail_layout'] = 'editorial_stacked';
    $checkout['product_detail']['tabs_style'] = 'stacked_cards';
    $checkout['product_detail']['order_now_label'] = 'Merchant order';
    $checkout['checkout']['checkout_layout'] = 'express_single_column';
    $checkout['checkout']['page_title'] = 'Merchant checkout';
    $checkout['checkout']['submit_button_label'] = 'Merchant submit';
    $settings->set('storefront.product_checkout_config', json_encode($checkout), 'appearance');
    $original = [$settings->getHomepageConfig(), $settings->getProductCardConfig(), $settings->getProductCheckoutConfig()];

    foreach ($expected as $id => $layout) {
        app(ApplyIndustryThemePresetAction::class)->execute($id);
        $actualHome = $settings->getHomepageConfig();
        $actualCard = $settings->getProductCardConfig();
        $actualCheckout = $settings->getProductCheckoutConfig();
        expect([$actualHome['hero_layout'], $actualHome['category_layout'], $actualHome['promo_layout'], $actualCard['card_variant'], $actualCheckout['shop']['shop_layout'], $actualCheckout['product_detail']['detail_layout'], $actualCheckout['checkout']['checkout_layout']])->toBe($layout);
        $section = collect($actualHome['sections'])->firstWhere('key', 'new_arrivals');
        expect($section['title'])->toBe('Merchant title')->and($section['subtitle'])->toBe('Merchant subtitle')
            ->and($section['view_all_label'])->toBe('See everything')->and($actualHome['trust_badges'][0]['title'])->toBe('Merchant trust')
            ->and($actualCheckout['product_detail']['order_now_label'])->toBe('Merchant order')
            ->and($actualCheckout['checkout']['page_title'])->toBe('Merchant checkout')->and($actualCheckout['checkout']['submit_button_label'])->toBe('Merchant submit');
        expect(app(UndoIndustryThemePresetAction::class)->execute())->toBeTrue();
        expect([$settings->getHomepageConfig(), $settings->getProductCardConfig(), $settings->getProductCheckoutConfig()])->toBe($original);
    }
});
