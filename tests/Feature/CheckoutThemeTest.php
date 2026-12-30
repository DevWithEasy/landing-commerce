<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\PageBuilder\Support\CheckoutTheme;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function renderCheckoutBlock(array $props = [], array $styles = []): string
{
    return app(BlockRendererService::class)->renderBlock([
        'id' => 'cod', 'type' => 'CodCheckoutBlock', 'props' => $props, 'styles' => $styles,
    ], ['isPreview' => true]);
}

/** Style attribute of the checkout card. */
function checkoutCardStyle(string $html): string
{
    expect(preg_match('/<div style="([^"]*)" data-lc-el="card">/', $html, $match))->toBe(1);

    return $match[1];
}

/** Colours an older block stored while the theme colour was #be185d. */
function legacyCheckoutProps(array $props = []): array
{
    return array_merge([
        'highlightColor' => '#be185d', 'accentColor' => '#be185d', 'buttonBgColor' => '#be185d', 'buttonHoverBgColor' => '#be185d',
        'cardBorderColor' => '#be185d', 'cardBorderWidth' => '2px', 'cardBorderStyle' => 'solid',
        'cardShadow' => CheckoutTheme::LEGACY_CARD_SHADOW,
        'productCardSelectedBgColor' => '#faedf2', 'shippingBorderColor' => '#be185d',
        'inputFocusRingColor' => 'rgba(190, 24, 93, 0.18)', 'buttonShadow' => '0 20px 25px -5px rgba(190, 24, 93, 0.3)',
    ], $props);
}

test('a new checkout has no card border and follows the theme colour', function () {
    $html = renderCheckoutBlock(BlockRegistry::getDefaultProps('CodCheckoutBlock', '#1d4ed8'));

    expect(checkoutCardStyle($html))
        ->toContain('border-width: 0px')
        ->toContain('border-style: none')
        ->toContain('--cod-accent: var(--lc-primary')
        ->and($html)->toContain('background-color: var(--lc-primary, #059669); color: #ffffff')
        ->not->toContain('#1d4ed8')
        ->not->toContain('emerald');
});

test('an older checkout drops its stored theme colour and default border', function () {
    $html = renderCheckoutBlock(legacyCheckoutProps());

    expect($html)->not->toContain('#be185d')->not->toContain('190, 24, 93')->not->toContain('#faedf2')
        ->and(checkoutCardStyle($html))->toContain('border-width: 0px')->not->toContain('0 25px 50px');
});

test('colours and borders the merchant picked are kept', function () {
    $html = renderCheckoutBlock(legacyCheckoutProps(['buttonBgColor' => '#112233', 'cardBorderColor' => '#445566']));

    expect($html)->toContain('background-color: #112233')
        ->and(checkoutCardStyle($html))->toContain('border-color: #445566')->toContain('border-width: 2px');

    // Without the old signature nothing is treated as a copy.
    expect(renderCheckoutBlock(['accentColor' => '#be185d']))->toContain('--cod-accent: #be185d');
});

test('one accent colour drives the button, selected items and borders', function () {
    $html = renderCheckoutBlock(['accentColor' => '#7c3aed', 'cardBorderWidth' => '1px']);

    expect(checkoutCardStyle($html))
        ->toContain('border-color: #7c3aed')
        ->toContain('--cod-mark: #7c3aed')
        ->toContain('--cod-card-selected-border: #7c3aed')
        ->toContain('--cod-variant-active-bg: #7c3aed')
        ->toContain('--cod-ship-border: #7c3aed')
        ->and($html)->toContain('background-color: #7c3aed; color: #ffffff');
});

test('the order form can sit on the right', function () {
    expect(renderCheckoutBlock(['formSide' => 'right']))->toContain('lg:order-last')
        ->and(renderCheckoutBlock())->not->toContain('lg:order-last')
        ->and(renderCheckoutBlock(['formSide' => 'right', 'checkoutLayout' => 'one-column']))->not->toContain('lg:order-last');
});
