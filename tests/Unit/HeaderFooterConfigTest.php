<?php

declare(strict_types=1);

use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\HeaderFooterConfig;

it('accepts safe links and rejects ambiguous or dangerous links', function () {
    foreach (['/shop', '/category/example?sort=new', '#details', 'https://example.com/a%20b', 'http://example.com', 'tel:+8801700000000', 'mailto:shop@example.com'] as $url) {
        expect(HeaderFooterConfig::sanitizeSafeUrl($url))->toBe($url);
    }
    foreach (['javascript:alert(1)', 'data:text/html,x', 'vbscript:msgbox(1)', '//evil.example', '/%2f%2fevil.example', '/%5cevil.example', '/%250afoo', "https://example.com\n.evil", 'https://user@evil.example', ' https://example.com'] as $url) {
        expect(HeaderFooterConfig::sanitizeSafeUrl($url))->toBe('');
    }
});

it('sanitizes structured header and footer values and bounds collections', function () {
    $settings = new SettingsService;
    $header = HeaderFooterConfig::sanitizeHeaderConfig([
        'layout_preset' => 'bad', 'sticky_enabled' => false,
        'announcement' => ['text' => '<b>Sale</b>', 'link_url' => 'javascript:alert(1)', 'bg_color' => 'red'],
        'branding' => ['logo_url' => 'data:image/png;base64,evil'],
        'menu_items' => array_fill(0, 20, ['id' => '<x>', 'label' => '<script>bad</script>Offer', 'url' => '//evil.example']),
    ], $settings);
    expect($header['layout_preset'])->toBe('clean_single_row')
        ->and($header['sticky_enabled'])->toBeFalse()
        ->and($header['announcement']['text'])->toBe('Sale')
        ->and($header['announcement']['link_url'])->toBe('')
        ->and($header['announcement']['bg_color'])->toBe('#0b3b2e')
        ->and($header['branding']['logo_url'])->toBe('')
        ->and($header['menu_items'])->toHaveCount(12)
        ->and($header['menu_items'][0]['url'])->toBe('');

    $footer = HeaderFooterConfig::sanitizeFooterConfig([
        'columns_count' => 4,
        'columns' => array_fill(0, 6, ['type' => 'image_banner', 'image_url' => '/storage/evil.svg', 'links' => array_fill(0, 15, ['label' => 'Hi', 'url' => 'data:text/html,x'])]),
        'social_links' => ['facebook' => '//evil.example'],
    ], $settings);
    expect($footer['columns'])->toHaveCount(4)
        ->and($footer['columns'][0]['links'])->toHaveCount(10)
        ->and($footer['columns'][0]['image_url'])->toBe('')
        ->and($footer['columns'][0]['links'][0]['url'])->toBe('')
        ->and($footer['social_links']['facebook'])->toBe('');
});


it('keeps useful default menu links while allowing an explicitly empty menu', function () {
    $settings = new SettingsService;
    $defaults = HeaderFooterConfig::sanitizeHeaderConfig([], $settings);
    expect(array_column($defaults['menu_items'], 'url'))->toBe(['/', '/shop?sort=latest', '/shop']);
    expect(HeaderFooterConfig::sanitizeHeaderConfig(['menu_items' => []], $settings)['menu_items'])->toBe([]);
});
