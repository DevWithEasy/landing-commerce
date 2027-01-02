<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\BlockRendererService;

beforeEach(function () {
    $this->renderer = app(BlockRendererService::class);
});

/**
 * Phase 3 design-variant contract: every designVariant option renders safely
 * through the Blade renderer with its data-lc-el hooks intact, legacy ASTs
 * (no designVariant stored) keep their exact pre-variant markup, and no
 * variant output ever carries raw script or unsafe URLs.
 */
test('hero block renders all four design variants safely with hooks intact', function (string $variant, string $marker) {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-variant-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Premium Product Headline',
            'subheadline' => 'Supporting line',
            'badgeText' => 'Limited',
            'eyebrowText' => 'Eyebrow copy',
            'trustNote' => 'Cash on delivery available',
            'ctaText' => 'Order Now',
            'ctaTarget' => '#cod-checkout',
            'imageUrl' => '/media/demo.jpg',
            'designVariant' => $variant,
        ],
    ]);

    expect($html)
        ->toContain($marker)
        ->toContain('data-lc-el="eyebrow"')
        ->toContain('data-lc-el="badge"')
        ->toContain('data-lc-el="title"')
        ->toContain('data-lc-el="subtitle"')
        ->toContain('data-lc-el="cta"')
        ->toContain('data-lc-el="trust-note"')
        ->toContain('data-lc-el="image"')
        ->not->toContain('<script')
        ->not->toContain('javascript:');
})->with([
    'editorial-split' => ['editorial-split', 'font-serif leading-[1.1]'],
    'spotlight-dark' => ['spotlight-dark', 'linear-gradient(135deg, #0f172a'],
    'centered-minimal' => ['centered-minimal', 'rounded-full border border-slate-200 bg-white text-slate-600 px-4 py-1.5'],
    'immersive-banner' => ['immersive-banner', 'linear-gradient(180deg, rgba(2,6,23,0.86)'],
]);

test('legacy hero ast without designvariant renders the pre-variant layout exactly', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-legacy-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Legacy headline',
            'subheadline' => 'Legacy sub',
            'ctaText' => 'Order',
            'ctaTarget' => '#cod-checkout',
            'imageUrl' => '/media/demo.jpg',
        ],
    ]);

    expect($html)
        ->toContain('data-lc-el="title"')
        ->toContain('data-lc-el="cta"')
        ->not->toContain('data-lc-el="eyebrow"')
        ->not->toContain('data-lc-el="verified-badge"')
        ->not->toContain('font-serif')
        ->not->toContain('radial-gradient(closest-side');
});

test('hero editorial variant adds the verified badge chip on image frames', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-variant-2',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Headline',
            'imageUrl' => '/media/demo.jpg',
            'designVariant' => 'editorial-split',
        ],
    ]);

    expect($html)->toContain('data-lc-el="verified-badge"');
});

test('hero empty image placeholder only renders in preview mode, never on live published routes', function () {
    $block = [
        'id' => 'hero-placeholder-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Clean Hero Headline',
            'imageUrl' => '',
            'showImagePlaceholder' => true,
            'designVariant' => 'editorial-split',
        ],
    ];

    $publicHtml = $this->renderer->renderBlock($block, ['isPreview' => false]);
    $previewHtml = $this->renderer->renderBlock($block, ['isPreview' => true]);

    expect($publicHtml)
        ->toContain('Clean Hero Headline')
        ->not->toContain('Add an image in Showcase Image settings')
        ->not->toContain('data-lc-el="image"');

    expect($previewHtml)
        ->toContain('Add an image in Showcase Image settings')
        ->toContain('data-lc-el="image"');
});

test('offer bundle renders all three design variants safely with hooks intact', function (string $variant, string $marker) {
    $html = $this->renderer->renderBlock([
        'id' => 'offer-variant-1',
        'type' => 'OfferBundleBlock',
        'props' => [
            'title' => 'Choose your package',
            'subtitle' => 'Best value bundles',
            'bundles' => [
                [
                    'id' => 'b1',
                    'name' => 'Single Pack',
                    'salePrice' => '৳৫০০',
                    'regularPrice' => '৳৭০০',
                    'badge' => 'জনপ্রিয়',
                    'savingsText' => '২০০৳ সাশ্রয়',
                    'featuresText' => "ফ্রি ডেলিভারি\nরিপ্লেসমেন্ট",
                    'ctaText' => 'অর্ডার করুন',
                    'ctaTarget' => '#cod-checkout',
                    'highlighted' => true,
                ],
                [
                    'id' => 'b2',
                    'name' => 'Double Pack',
                    'salePrice' => '৳৯০০',
                    'featuresText' => 'ফ্রি ডেলিভারি',
                    'ctaText' => 'অর্ডার করুন',
                    'highlighted' => false,
                ],
            ],
            'designVariant' => $variant,
        ],
    ]);

    expect($html)
        ->toContain($marker)
        ->toContain('data-lc-el="title"')
        ->toContain('data-lc-el="subtitle"')
        ->toContain('data-lc-el="card"')
        ->toContain('data-lc-el="badge"')
        ->toContain('data-lc-el="price"')
        ->toContain('data-lc-el="button"')
        ->not->toContain('<script')
        ->not->toContain('javascript:');
})->with([
    'spotlight-cards' => ['spotlight-cards', 'border-t border-dashed border-slate-200'],
    'clean-horizontal' => ['clean-horizontal', 'md:flex-row md:items-center md:gap-6'],
    'dark-luxury' => ['dark-luxury', 'background-color: #0f172a'],
]);

test('offer bundle spotlight cards crown pill renders the popular badge', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'offer-variant-2',
        'type' => 'OfferBundleBlock',
        'props' => [
            'bundles' => [
                [
                    'id' => 'b1',
                    'name' => 'Pack',
                    'salePrice' => '৳৫০০',
                    'highlighted' => true,
                ],
            ],
            'designVariant' => 'spotlight-cards',
        ],
    ]);

    expect($html)
        ->toContain('সবচেয়ে জনপ্রিয়')
        ->toContain('-top-3 left-1/2 -translate-x-1/2');
});

test('legacy offer bundle ast renders the pre-variant card markup', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'offer-legacy-1',
        'type' => 'OfferBundleBlock',
        'props' => [
            'bundles' => [
                [
                    'id' => 'b1',
                    'name' => 'Pack',
                    'salePrice' => '৳৫০০',
                    'badge' => 'জনপ্রিয়',
                    'highlighted' => true,
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('data-lc-el="card"')
        ->toContain('data-lc-el="badge"')
        ->not->toContain('-top-3 left-1/2')
        ->not->toContain('border-dashed border-slate-200')
        ->not->toContain('#0f172a');
});

test('price box renders all three design variants safely with hooks intact', function (string $variant, string $marker) {
    $html = $this->renderer->renderBlock([
        'id' => 'price-variant-1',
        'type' => 'PriceBoxBlock',
        'props' => [
            'salePrice' => '৳৩,৫০০',
            'regularPrice' => '৳৪,৫০০',
            'discountBadge' => '২২% ছাড়',
            'offerNote' => 'সারাদেশে ফ্রি ডেলিভারি',
            'designVariant' => $variant,
        ],
    ]);

    expect($html)
        ->toContain($marker)
        ->toContain('tabular-nums')
        ->toContain('data-lc-el="sale-price"')
        ->toContain('data-lc-el="regular-price"')
        ->toContain('data-lc-el="badge"')
        ->toContain('data-lc-el="note"')
        ->not->toContain('<script')
        ->not->toContain('javascript:');
})->with([
    'card' => ['card', 'rounded-full px-3.5 py-1.5 shadow-sm'],
    'ticket' => ['ticket', 'border-2 border-dashed shadow-sm'],
    'banner' => ['banner', 'border-l-4 shadow-sm'],
]);

test('legacy price box ast keeps the plain pre-variant appearance', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'price-legacy-1',
        'type' => 'PriceBoxBlock',
        'props' => [
            'salePrice' => '৳৯৯',
            'offerNote' => 'ফ্রি ডেলিভারি',
        ],
    ]);

    expect($html)
        ->toContain('data-lc-el="sale-price"')
        ->toContain('data-lc-el="note"')
        ->not->toContain('tabular-nums')
        ->not->toContain('rounded-full px-3.5 py-1.5')
        ->not->toContain('border-2 border-dashed');
});

test('button block renders pill-glow and soft-glass variants safely with hooks intact', function (string $variant, string $marker) {
    $html = $this->renderer->renderBlock([
        'id' => 'button-variant-1',
        'type' => 'ButtonBlock',
        'props' => [
            'text' => 'অর্ডার করুন',
            'subText' => 'ক্যাশ অন ডেলিভারি',
            'target' => '#cod-checkout',
            'designVariant' => $variant,
        ],
    ]);

    expect($html)
        ->toContain($marker)
        ->toContain('group relative overflow-hidden')
        ->toContain('data-lc-el="button"')
        ->toContain('অর্ডার করুন')
        ->toContain('ক্যাশ অন ডেলিভারি')
        ->not->toContain('<script')
        ->not->toContain('javascript:');
})->with([
    'pill-glow' => ['pill-glow', '9999px'],
    'soft-glass' => ['soft-glass', 'rgba(255, 255, 255, 0.28)'],
]);

test('legacy button ast keeps the pre-variant styling without sheen layers', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'button-legacy-1',
        'type' => 'ButtonBlock',
        'props' => [
            'text' => 'অর্ডার করুন',
            'target' => '#cod-checkout',
        ],
    ]);

    expect($html)
        ->toContain('data-lc-el="button"')
        ->toContain('border-radius: 12px')
        ->not->toContain('group relative overflow-hidden')
        ->not->toContain('9999px');
});

test('theme accent colors flow through the new variant surfaces', function () {
    $html = $this->renderer->renderBlock(
        [
            'id' => 'offer-variant-3',
            'type' => 'OfferBundleBlock',
            'props' => [
                'bundles' => [
                    [
                        'id' => 'b1',
                        'name' => 'Pack',
                        'salePrice' => '৳৫০০',
                        'highlighted' => true,
                    ],
                ],
                'designVariant' => 'spotlight-cards',
            ],
        ],
        ['themePrimaryColor' => '#e11d48']
    );

    expect($html)
        ->toContain('color-mix(in srgb, #e11d48 10%, transparent)')
        ->toContain('background-color: #e11d48');
});
