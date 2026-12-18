<?php

declare(strict_types=1);

use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\StorefrontCustomizerConfig as Config;

it('sanitizes card choices, text, booleans, colors and column bounds', function () {
    $settings = new SettingsService;
    $card = Config::sanitizeProductCardConfig([
        'card_style' => 'unknown', 'mobile_columns' => '9', 'desktop_columns' => '5',
        'desktop_button_layout' => 'two_rows', 'mobile_button_layout' => 'invalid',
        'hover_zoom' => false, 'show_wishlist' => '0', 'order_now_label' => "<b>Order</b>\0 now",
        'colors' => ['card_bg' => '#abc', 'button_bg' => 'red', 'unexpected' => '#fff'], 'unexpected' => '<script>x</script>',
    ], $settings);
    expect($card['card_style'])->toBe('bordered')->and($card['mobile_columns'])->toBe(2)
        ->and($card['desktop_columns'])->toBe(5)->and($card['hover_zoom'])->toBeFalse()
        ->and($card['desktop_button_layout'])->toBe('two_rows')
        ->and($card['mobile_button_layout'])->toBe('two_rows')
        ->and($card['show_wishlist'])->toBeFalse()->and($card['order_now_label'])->toBe('Order now')
        ->and($card['colors']['card_bg'])->toBe('#abc')->and($card['colors']['button_bg'])->toBe('#f96d16')
        ->and($card)->not->toHaveKey('unexpected')->and($card['colors'])->not->toHaveKey('unexpected');
});

it('preserves requested section ordering while restoring missing sections and deduplicating', function () {
    $home = Config::sanitizeHomepageConfig([
        'sections' => [
            ['key' => 'new_arrivals', 'title' => '<b>আমাদের পণ্য</b>', 'enabled' => false],
            ['key' => 'new_arrivals', 'title' => 'Duplicate'], ['key' => 'unknown'],
            ['key' => 'hero_slider', 'subtitle' => str_repeat('x', 400)],
        ],
        'trust_badges' => array_fill(0, 6, ['id' => 'same', 'icon' => 'bad', 'title' => '<i>Fast</i>', 'visible' => false]),
    ]);
    expect(array_column($home['sections'], 'key'))->toBe(['new_arrivals', 'hero_slider', 'categories', 'category_sections', 'other_products', 'promo_banners', 'trust_badges'])
        ->and($home['sections'][0]['title'])->toBe('আমাদের পণ্য')->and($home['sections'][0]['enabled'])->toBeFalse()
        ->and(mb_strlen($home['sections'][1]['subtitle']))->toBe(300)->and($home['trust_badges'])->toHaveCount(4)
        ->and(count(array_unique(array_column($home['trust_badges'], 'id'))))->toBe(4)
        ->and($home['trust_badges'][0]['icon'])->toBe('truck')->and($home['trust_badges'][0]['title'])->toBe('Fast');
    expect(Config::sanitizeHomepageConfig(['trust_badges' => []])['trust_badges'])->toBe([]);
});

it('sanitizes product and checkout labels, switches and colors without accepting unknown keys', function () {
    $config = Config::sanitizeProductCheckoutConfig([
        'product_detail' => ['show_whatsapp_order' => false, 'order_now_label' => '<script>bad</script>Order', 'colors' => ['primary_btn_bg' => '#12xz99']],
        'checkout' => ['page_title' => "<b>Checkout</b>\x01", 'submit_button_bg' => '#f00', 'show_trust_note' => false, 'unknown' => 'x'],
    ], new SettingsService);
    expect($config['product_detail']['show_whatsapp_order'])->toBeFalse()->and($config['product_detail']['order_now_label'])->toBe('badOrder')
        ->and($config['product_detail']['colors']['primary_btn_bg'])->toBe('#0b3b2e')
        ->and($config['checkout']['page_title'])->toBe('Checkout')->and($config['checkout']['submit_button_bg'])->toBe('#f00')
        ->and($config['checkout']['show_trust_note'])->toBeFalse()->and($config['checkout'])->not->toHaveKey('unknown');
});

it('preserves explicitly cleared nullable text and tolerates malformed saved badge text', function () {
    $card = Config::sanitizeProductCardConfig(['add_to_cart_label' => null], new SettingsService);
    $home = Config::sanitizeHomepageConfig(['trust_badges' => [['id' => 'a', 'title' => ['bad'], 'subtitle' => 2]]]);
    expect($card['add_to_cart_label'])->toBe('')->and($home['trust_badges'][0]['title'])->toBe('')
        ->and($home['trust_badges'][0]['subtitle'])->toBe('');
});

it('defaults every layout to the existing storefront architecture', function () {
    $settings = new SettingsService;
    $card = Config::sanitizeProductCardConfig([], $settings);
    $home = Config::sanitizeHomepageConfig([]);
    $other = Config::sanitizeProductCheckoutConfig([], $settings);
    expect($card['card_variant'])->toBe('classic')
        ->and($home['hero_layout'])->toBe('boxed_slider')->and($home['category_layout'])->toBe('grid_cards')
        ->and($home['promo_layout'])->toBe('dual_split')->and($home['section_heading_style'])->toBe('classic')
        ->and($other['shop'])->toBe(['shop_layout' => 'left_sidebar', 'shop_hero_style' => 'brand_banner', 'default_view' => 'grid'])
        ->and($other['product_detail']['detail_layout'])->toBe('split_gallery')->and($other['product_detail']['tabs_style'])->toBe('accordion')
        ->and($other['checkout']['checkout_layout'])->toBe('two_column_classic');
});

it('accepts every allowlisted layout and defaults invalid types and values', function () {
    $settings = new SettingsService;
    $groups = [
        'card' => ['card_variant'],
        'home' => ['hero_layout', 'category_layout', 'promo_layout', 'section_heading_style'],
        'shop' => ['shop_layout', 'shop_hero_style', 'default_view'],
        'product_detail' => ['detail_layout', 'tabs_style'],
        'checkout' => ['checkout_layout'],
    ];
    $sanitize = static function (string $group, array $input) use ($settings): array {
        return match ($group) {
            'card' => Config::sanitizeProductCardConfig($input, $settings),
            'home' => Config::sanitizeHomepageConfig($input),
            default => Config::sanitizeProductCheckoutConfig([$group => $input], $settings)[$group],
        };
    };
    foreach ($groups as $group => $keys) {
        $defaults = $sanitize($group, []);
        foreach ($keys as $key) {
            foreach (Config::LAYOUT_CHOICES[$key] as $value) {
                expect($sanitize($group, [$key => $value])[$key])->toBe($value);
            }
            foreach (['<script>alert(1)</script>', 'unknown', '', null, [], true, 1] as $value) {
                expect($sanitize($group, [$key => $value])[$key])->toBe($defaults[$key]);
            }
        }
    }
    $bad = Config::sanitizeProductCheckoutConfig(['shop' => 'bad', 'product_detail' => null, 'checkout' => []], $settings);
    expect($bad['shop']['shop_layout'])->toBe('left_sidebar')->and($bad['product_detail']['detail_layout'])->toBe('split_gallery');
});
