<?php

declare(strict_types=1);

use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\StorefrontCustomizerConfig as Config;

it('sanitizes card choices, text, booleans, colors and column bounds', function () {
    $settings = new SettingsService;
    $card = Config::sanitizeProductCardConfig([
        'card_style' => 'unknown', 'mobile_columns' => '9', 'desktop_columns' => '5',
        'hover_zoom' => false, 'show_wishlist' => '0', 'order_now_label' => "<b>Order</b>\0 now",
        'colors' => ['card_bg' => '#abc', 'button_bg' => 'red', 'unexpected' => '#fff'], 'unexpected' => '<script>x</script>',
    ], $settings);
    expect($card['card_style'])->toBe('bordered')->and($card['mobile_columns'])->toBe(2)
        ->and($card['desktop_columns'])->toBe(5)->and($card['hover_zoom'])->toBeFalse()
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
        ->and($config['product_detail']['colors']['primary_btn_bg'])->toBe('#f96d16')
        ->and($config['checkout']['page_title'])->toBe('Checkout')->and($config['checkout']['submit_button_bg'])->toBe('#f00')
        ->and($config['checkout']['show_trust_note'])->toBeFalse()->and($config['checkout'])->not->toHaveKey('unknown');
});


it('preserves explicitly cleared nullable text and tolerates malformed saved badge text', function () {
    $card = Config::sanitizeProductCardConfig(['add_to_cart_label' => null], new SettingsService);
    $home = Config::sanitizeHomepageConfig(['trust_badges' => [['id' => 'a', 'title' => ['bad'], 'subtitle' => 2]]]);
    expect($card['add_to_cart_label'])->toBe('')->and($home['trust_badges'][0]['title'])->toBe('')
        ->and($home['trust_badges'][0]['subtitle'])->toBe('');
});
