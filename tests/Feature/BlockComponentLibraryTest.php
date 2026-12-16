<?php

declare(strict_types=1);

use App\Modules\Catalog\Models\Product;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\BlockRendererService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->renderer = app(BlockRendererService::class);

    $this->product = Product::create([
        'title' => 'Executive Leather Backpack',
        'slug' => 'executive-leather-backpack',
        'regular_price' => 3800.00,
        'sale_price' => 3200.00,
        'description' => 'Waterproof genuine leather backpack with 15.6 inch laptop compartment.',
        'has_variants' => false,
        'status' => 'active',
    ]);
});

test('block registry returns all 41 approved blocks with complete schema definitions', function () {
    $blocks = BlockRegistry::APPROVED_BLOCKS;
    expect($blocks)->toHaveCount(41);

    $definitions = BlockRegistry::getAllBlockDefinitions();
    expect($definitions)->toHaveCount(41);

    foreach ($blocks as $blockType) {
        expect(BlockRegistry::isApproved($blockType))->toBeTrue();

        $defaultProps = BlockRegistry::getDefaultProps($blockType);
        expect($defaultProps)->toBeArray();

        $defaultStyles = BlockRegistry::getDefaultStyles($blockType);
        expect($defaultStyles)->toBeArray();

        expect($definitions)->toHaveKey($blockType);
        expect($definitions[$blockType])->toHaveKeys(['type', 'name', 'category', 'defaultProps', 'defaultStyles']);
    }
});

test('feature list block defaults to a title and two list items', function () {
    $props = BlockRegistry::getDefaultProps('IconListBlock');

    expect($props['title'])->toBe('Title')
        ->and($props['listType'])->toBe('ul')
        ->and($props['showMarkers'])->toBeTrue()
        ->and($props['itemSpacing'])->toBe(12)
        ->and($props['items'])->toHaveCount(2)
        ->and($props['items'][0]['text'])->toBe('List Item 01')
        ->and($props['items'][1]['text'])->toBe('List Item 2');
});

test('feature list supports adjustable spacing between items', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'icon-list-spacing',
        'type' => 'IconListBlock',
        'props' => [
            'title' => 'Feature Spacing',
            'itemSpacing' => 28,
            'items' => [
                ['id' => '1', 'text' => 'First feature'],
                ['id' => '2', 'text' => 'Second feature'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('row-gap: 28px')
        ->toContain('First feature')
        ->toContain('Second feature');
});

test('accordion block defaults to a title and one editable item', function () {
    $props = BlockRegistry::getDefaultProps('AccordionBlock');

    expect($props['title'])->toBe('Title')
        ->and($props['items'])->toHaveCount(1)
        ->and($props['items'][0]['title'])->not->toBeEmpty()
        ->and($props['items'][0]['content'])->not->toBeEmpty();
});

test('accordion block renders multiple collapsible details items', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'accordion-1',
        'type' => 'AccordionBlock',
        'props' => [
            'title' => 'Delivery Information',
            'items' => [
                [
                    'id' => 'a1',
                    'title' => 'Inside Dhaka',
                    'content' => 'Delivery within 24-48 hours.',
                ],
                [
                    'id' => 'a2',
                    'title' => 'Outside Dhaka',
                    'content' => 'Delivery within 48-72 hours.',
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('Delivery Information')
        ->toContain('Inside Dhaka')
        ->toContain('Delivery within 24-48 hours.')
        ->toContain('Outside Dhaka')
        ->toContain('Delivery within 48-72 hours.')
        ->toContain('<details')
        ->toContain('name="accordion-accordion-1"');
});

test('hero block renders expected title and escaped markup', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Luxury Timepiece Collection',
            'subheadline' => 'Crafted with precision & style',
            'badgeText' => 'Exclusive Eid Launch',
            'ctaText' => 'Order COD Now',
            'ctaTarget' => '#cod-checkout',
        ],
        'styles' => [
            'backgroundColor' => '#0f172a',
            'paddingTop' => '60px',
        ],
    ]);

    expect($html)
        ->toContain('Luxury Timepiece Collection')
        ->toContain('Crafted with precision &amp; style')
        ->toContain('Exclusive Eid Launch')
        ->toContain('Order COD Now')
        ->toContain('style="background-color: #0f172a; padding-top: 60px"');
});

test('product selector block renders with loaded product', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'prod-1',
        'type' => 'ProductSelectorBlock',
        'props' => [
            'productId' => $this->product->id,
            'showDescription' => true,
            'showPrice' => true,
        ],
    ]);

    expect($html)
        ->toContain('Executive Leather Backpack')
        ->toContain('3,200')
        ->toContain('3,800')
        ->toContain('Waterproof genuine leather backpack');
});

test('cod checkout block renders nationwide guarantee and honeypot field', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'cod-1',
        'type' => 'CodCheckoutBlock',
        'props' => [
            'productId' => $this->product->id,
            'buttonText' => 'Complete COD Order',
        ],
    ]);

    expect($html)
        ->toContain('Complete COD Order')
        ->toContain('Cash On Delivery Available Nationwide')
        ->toContain('name="website_url"')
        ->toContain('name="idempotency_key"');
});

test('cod checkout block ships with zero outer spacing by default', function () {
    $defaults = BlockRegistry::getDefaultStyles('CodCheckoutBlock');

    expect($defaults)
        ->toMatchArray([
            'paddingTop' => '0px',
            'paddingBottom' => '0px',
            'marginTop' => '0px',
            'marginBottom' => '0px',
        ]);

    $html = $this->renderer->renderBlock([
        'id' => 'cod-spacing',
        'type' => 'CodCheckoutBlock',
        'props' => ['productId' => $this->product->id],
        'styles' => $defaults,
    ]);

    expect($html)
        ->toContain('padding-top: 0px')
        ->toContain('padding-bottom: 0px')
        ->not->toContain('py-12')
        ->not->toContain('py-10');
});

test('cod checkout design props are rendered and unsafe css values are discarded', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'cod-design',
        'type' => 'CodCheckoutBlock',
        'props' => [
            'productId' => $this->product->id,
            'headerTitle' => 'Custom Checkout Heading',
            'headerSubtitle' => 'Custom subtitle copy',
            'showHeaderSubtitle' => false,
            'cardBgColor' => '#123456',
            'cardBorderRadius' => '6px',
            'containerMaxWidth' => '800px',
            'containerPaddingX' => '37px',
            'buttonBgColor' => '#abcdef',
            'buttonTextColor' => '#111111',
            'inputFocusColor' => '#ff0000',
            'fontFamily' => 'Arial, sans-serif',
            'cardShadow' => 'red; position: fixed; z-index: 9999',
        ],
        'styles' => BlockRegistry::getDefaultStyles('CodCheckoutBlock'),
    ]);

    expect($html)
        ->toContain('Custom Checkout Heading')
        ->toContain('background-color: #123456')
        ->toContain('border-radius: 6px')
        ->toContain('max-width: 800px')
        ->toContain('padding-top: 37px')
        ->toContain('padding-bottom: 37px')
        ->toContain('padding-left: 37px')
        ->toContain('padding-right: 37px')
        ->toContain('background-color: #abcdef')
        ->toContain('color: #111111')
        ->toContain('--cod-focus: #ff0000')
        ->toContain('font-family: Arial, sans-serif')
        ->not->toContain('Custom subtitle copy')
        ->not->toContain('position: fixed')
        ->not->toContain('z-index: 9999');
});

test('benefits grid block renders items properly', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'ben-1',
        'type' => 'BenefitsGridBlock',
        'props' => [
            'title' => 'Why Customers Choose Us',
            'columns' => 3,
            'items' => [
                ['id' => '1', 'title' => '100% Genuine', 'description' => 'Original imported product.'],
                ['id' => '2', 'title' => 'Fast Delivery', 'description' => '24-48 hour nationwide shipping.'],
                ['id' => '3', 'title' => 'Open Box Check', 'description' => 'Inspect product before paying COD.'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('Why Customers Choose Us')
        ->toContain('100% Genuine')
        ->toContain('Fast Delivery')
        ->toContain('Open Box Check');
});

test('icon list block renders ordered text items without legacy icons', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'icon-list-1',
        'type' => 'IconListBlock',
        'props' => [
            'title' => 'আমাদের ৫টি সুবিধা',
            'listType' => 'ol',
            'showMarkers' => true,
            'showDividers' => true,
            'items' => [
                ['id' => '1', 'icon' => '🌸', 'text' => 'ত্বক উজ্জ্বল দেখাতে সাহায্য করে'],
                ['id' => '2', 'icon' => '🌿', 'text' => 'প্রাকৃতিক উপাদানে তৈরি'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('<ol')
        ->not->toContain('<ul')
        ->toContain('আমাদের ৫টি সুবিধা')
        ->toContain('aria-hidden="true"')
        ->toMatch('/aria-hidden="true">\s*1\.\s*<\/span>/')
        ->toMatch('/aria-hidden="true">\s*2\.\s*<\/span>/')
        ->toContain('ত্বক উজ্জ্বল দেখাতে সাহায্য করে')
        ->toContain('প্রাকৃতিক উপাদানে তৈরি')
        ->toContain('<strong')
        ->toContain('gap-1.5')
        ->not->toContain('gap-3.5')
        ->not->toContain('🌸')
        ->not->toContain('🌿')
        ->not->toContain('কেন InnerMe Cream নিবেন ?');
});

test('icon list block supports unordered markers and hiding them', function () {
    $withBullets = $this->renderer->renderBlock([
        'id' => 'icon-list-2',
        'type' => 'IconListBlock',
        'props' => [
            'listType' => 'ul',
            'showMarkers' => true,
            'items' => [
                ['id' => '1', 'text' => 'First benefit'],
            ],
        ],
    ]);

    expect($withBullets)
        ->toContain('<ul')
        ->not->toContain('<ol')
        ->toContain('•')
        ->toContain('First benefit');

    $withoutMarkers = $this->renderer->renderBlock([
        'id' => 'icon-list-3',
        'type' => 'IconListBlock',
        'props' => [
            'listType' => 'ol',
            'showMarkers' => false,
            'items' => [
                ['id' => '1', 'text' => 'Second benefit'],
            ],
        ],
    ]);

    expect($withoutMarkers)
        ->toContain('<ol')
        ->toContain('Second benefit')
        ->not->toContain('•')
        ->not->toContain('aria-hidden="true"');
});

test('image carousel block renders dynamic images and responsive item settings', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'carousel-1',
        'type' => 'ImageCarouselBlock',
        'props' => [
            'title' => 'Product Gallery',
            'desktopItemsPerView' => 4,
            'mobileItemsPerView' => 2,
            'gap' => '12px',
            'aspectRatio' => '1 / 1',
            'showArrows' => true,
            'showDots' => true,
            'images' => [
                [
                    'id' => '1',
                    'imageUrl' => 'https://example.com/first.jpg',
                    'altText' => 'First product image',
                ],
                [
                    'id' => '2',
                    'imageUrl' => 'https://example.com/second.jpg',
                    'altText' => 'Second product image',
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('Product Gallery')
        ->toContain('https://example.com/first.jpg')
        ->toContain('https://example.com/second.jpg')
        ->toContain('alt="First product image"')
        ->toContain('--lc-desktop: 4')
        ->toContain('--lc-mobile: 2')
        ->toContain('--lc-gap: 12px')
        ->toContain('aspect-ratio: 1 / 1')
        ->toContain('data-lc-carousel-track')
        ->toContain('data-lc-prev')
        ->toContain('data-lc-next');
});

test('image carousel block skips unsafe image schemes and escapes alt text', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'carousel-2',
        'type' => 'ImageCarouselBlock',
        'props' => [
            'images' => [
                [
                    'id' => '1',
                    'imageUrl' => 'https://example.com/safe.jpg',
                    'altText' => '"><script>alert(1)</script>',
                ],
                [
                    'id' => '2',
                    'imageUrl' => 'javascript:alert(1)',
                    'altText' => 'Unsafe image',
                ],
            ],
        ],
    ]);

    expect($html)
        ->not->toContain('javascript:alert')
        ->not->toContain('<script>alert')
        ->toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
        ->toContain('https://example.com/safe.jpg');
});

test('reviews block renders customer feedback and star ratings', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'rev-1',
        'type' => 'ReviewsBlock',
        'props' => [
            'title' => 'Real Reviews from Verified Customers',
            'items' => [
                [
                    'id' => '1',
                    'authorName' => 'Ashraful Islam',
                    'location' => 'Dhaka',
                    'rating' => 5,
                    'comment' => 'Excellent build quality, loved the packaging!',
                    'verifiedPurchase' => true,
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('Real Reviews from Verified Customers')
        ->toContain('Ashraful Islam')
        ->toContain('Dhaka')
        ->toContain('Excellent build quality, loved the packaging!')
        ->toContain('Verified');
});

test('video block formats and embeds youtube and vimeo URLs safely', function () {
    $ytUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    $embedYt = BlockRendererService::formatVideoEmbedUrl($ytUrl);
    expect($embedYt)->toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');

    $vimeoUrl = 'https://vimeo.com/76979871';
    $embedVimeo = BlockRendererService::formatVideoEmbedUrl($vimeoUrl);
    expect($embedVimeo)->toBe('https://player.vimeo.com/video/76979871');

    $html = $this->renderer->renderBlock([
        'id' => 'vid-1',
        'type' => 'VideoBlock',
        'props' => [
            'videoUrl' => $ytUrl,
            'aspectRatio' => '16:9',
        ],
    ]);

    expect($html)
        ->toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0')
        ->toContain('<iframe');
});

test('faq block renders expandable details accordions', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'faq-1',
        'type' => 'FaqBlock',
        'props' => [
            'title' => 'Frequently Asked Questions',
            'items' => [
                [
                    'id' => '1',
                    'question' => 'How can I pay for my order?',
                    'answer' => 'You can pay using Cash On Delivery when receiving the parcel.',
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('Frequently Asked Questions')
        ->toContain('How can I pay for my order?')
        ->toContain('You can pay using Cash On Delivery when receiving the parcel.')
        ->toContain('<details');
});

test('countdown timer block displays countdown components', function () {
    $futureDate = date('Y-m-d\TH:i:s\Z', time() + 86400 * 2);

    $html = $this->renderer->renderBlock([
        'id' => 'timer-1',
        'type' => 'CountdownTimerBlock',
        'props' => [
            'targetDate' => $futureDate,
            'headline' => 'Special Ramadan Offer Ending Soon',
            'urgencyText' => 'Limited stock remaining at this discounted price!',
        ],
    ]);

    expect($html)
        ->toContain('Special Ramadan Offer Ending Soon')
        ->toContain('Limited stock remaining at this discounted price!')
        ->toContain('Days')
        ->toContain('Hours')
        ->toContain('Minutes');
});

test('sticky bar block renders fixed action bar', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'bar-1',
        'type' => 'StickyBarBlock',
        'props' => [
            'message' => 'Free Delivery on all orders today!',
            'buttonText' => 'Claim Offer',
            'buttonTarget' => '#cod-checkout',
            'placement' => 'bottom',
        ],
    ]);

    expect($html)
        ->toContain('Free Delivery on all orders today!')
        ->toContain('Claim Offer')
        ->toContain('#cod-checkout')
        ->toContain('fixed bottom-0');
});

test('unapproved block types return empty string and do not render', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'malicious-1',
        'type' => 'ArbitraryHtmlBlock',
        'props' => ['rawHtml' => '<script>alert(1)</script>'],
    ]);

    expect($html)->toBe('');
});

test('dangerous css properties and injection attacks are stripped from inline styles', function () {
    $styles = [
        'backgroundColor' => '#ffffff',
        'position' => 'relative',
        'expression' => 'expression(alert(1))',
        'backgroundImage' => 'url(javascript:alert(1))',
        'evilProperty' => 'red',
        'color' => 'blue; font-size: 500px', // Attempting multiple statements
    ];

    $css = $this->renderer->convertStylesToCssAttribute($styles);

    expect($css)
        ->toContain('background-color: #ffffff')
        ->toContain('position: relative')
        ->not->toContain('expression')
        ->not->toContain('url(')
        ->not->toContain('evilProperty')
        ->not->toContain('blue')
        ->not->toContain('font-size: 500px');
});

test('renderAst renders complete page sequence', function () {
    $ast = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'hero-1',
                'type' => 'HeroBlock',
                'props' => ['headline' => 'AST Hero Headline'],
            ],
            [
                'id' => 'benefits-1',
                'type' => 'BenefitsGridBlock',
                'props' => [
                    'title' => 'AST Benefits Title',
                    'items' => [
                        ['id' => '1', 'title' => 'Quality First', 'description' => 'Tested rigorously.'],
                    ],
                ],
            ],
        ],
    ];

    $html = $this->renderer->renderAst($ast);

    expect($html)
        ->toContain('AST Hero Headline')
        ->toContain('AST Benefits Title')
        ->toContain('Quality First');
});

test('html block renders safe custom html and scoped css', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'html-1',
        'type' => 'HtmlBlock',
        'props' => [
            'html' => '<div class="custom-card"><h3 class="custom-title">Special Custom Feature</h3></div>',
            'css' => '.custom-card { border-radius: 16px; } .custom-title { color: #16a34a; }',
        ],
        'styles' => [
            'paddingTop' => '20px',
        ],
    ]);

    expect($html)
        ->toContain('Special Custom Feature')
        ->toContain('.custom-title { color: #16a34a; }')
        ->toContain('style="padding-top: 20px"');
});

test('hero block applies individual element styling to headline, subheadline, badge and button', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-elem-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Custom Headline Title',
            'headlineColor' => '#dc2626',
            'headlineFontSize' => '48px',
            'subheadline' => 'Custom Subheadline Description',
            'subheadlineColor' => '#4b5563',
            'badgeText' => 'Super Deal',
            'badgeTextColor' => '#1e40af',
            'badgeBgColor' => '#dbeafe',
            'ctaText' => 'Instant Buy',
            'buttonSize' => 'xl',
            'buttonWidth' => 'full',
            'buttonBgColor' => '#059669',
        ],
    ]);

    expect($html)
        ->toContain('Custom Headline Title')
        ->toContain('color: #dc2626;')
        ->toContain('font-size: 48px;')
        ->toContain('Custom Subheadline Description')
        ->toContain('color: #4b5563;')
        ->toContain('Super Deal')
        ->toContain('color: #1e40af;')
        ->toContain('background-color: #dbeafe;')
        ->toContain('Instant Buy')
        ->toContain('background-color: #059669;')
        ->toContain('w-full justify-center')
        ->toContain('px-10 py-5 text-xl font-black');
});

test('grid block renders responsive column rules and nested children', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'grid-1',
        'type' => 'GridBlock',
        'props' => [
            'columns' => 4,
            'tabletColumns' => 2,
            'mobileColumns' => 1,
            'columnGap' => '20px',
            'rowGap' => '12px',
        ],
        'styles' => ['paddingTop' => '24px'],
        'children' => [
            [
                'id' => 'grid-child-1',
                'type' => 'TextBlock',
                'props' => ['content' => 'Child inside grid'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('grid-template-columns: repeat(4, minmax(0, 1fr))')
        ->toContain('@container (max-width: 1024px)')
        ->toContain('grid-template-columns: repeat(2, minmax(0, 1fr))')
        ->toContain('@container (max-width: 640px)')
        ->toContain('container-type: inline-size')
        ->toContain('column-gap: 20px')
        ->toContain('row-gap: 12px')
        ->toContain('Child inside grid');
});

test('testimonial block renders quote, author, rating and verified badge', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'testimonial-1',
        'type' => 'TestimonialBlock',
        'props' => [
            'quote' => 'The product quality exceeded my expectations.',
            'authorName' => 'Nusrat Jahan',
            'authorRole' => 'Verified Buyer',
            'location' => 'Chattogram',
            'rating' => 4,
            'avatarUrl' => 'https://example.com/avatar.jpg',
            'verifiedPurchase' => true,
            'accentColor' => '#0f766e',
        ],
    ]);

    expect($html)
        ->toContain('The product quality exceeded my expectations.')
        ->toContain('Nusrat Jahan')
        ->toContain('Verified Buyer')
        ->toContain('Chattogram')
        ->toContain('4 out of 5 stars')
        ->toContain('Verified')
        ->toContain('https://example.com/avatar.jpg')
        ->toContain('color: #0f766e');
});

test('testimonial block renders a multi-item carousel with custom stars', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'testimonial-carousel',
        'type' => 'TestimonialBlock',
        'props' => [
            'items' => [
                [
                    'id' => 't1',
                    'quote' => 'First customer quote.',
                    'authorName' => 'First Customer',
                    'rating' => 5,
                    'verifiedPurchase' => true,
                ],
                [
                    'id' => 't2',
                    'quote' => 'Second customer quote.',
                    'authorName' => 'Second Customer',
                    'rating' => 4,
                    'verifiedPurchase' => false,
                ],
            ],
            'autoplay' => true,
            'autoplayInterval' => 4000,
            'loop' => true,
            'showArrows' => true,
            'showDots' => true,
            'starColor' => '#123456',
            'starSize' => '22px',
            'starStyle' => 'outline',
        ],
    ]);

    expect($html)
        ->toContain('First customer quote.')
        ->toContain('Second customer quote.')
        ->toContain('data-lc-carousel')
        ->toContain('data-lc-carousel-track')
        ->toContain('data-autoplay="1"')
        ->toContain('data-interval="4000"')
        ->toContain('data-lc-prev')
        ->toContain('data-lc-next')
        ->toContain('data-lc-dot')
        ->toContain('First Customer')
        ->toContain('Second Customer')
        ->toContain('width: 22px')
        ->toContain('color: #123456')
        ->toContain('fill: transparent');
});

test('reviews block allows custom star colors, size and summary text', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'reviews-custom',
        'type' => 'ReviewsBlock',
        'props' => [
            'title' => 'Customer Feedback',
            'items' => [
                [
                    'id' => 'r1',
                    'authorName' => 'Review Author',
                    'rating' => 3,
                    'comment' => 'Solid purchase.',
                    'verifiedPurchase' => true,
                ],
            ],
            'starColor' => '#ff5500',
            'starEmptyColor' => '#eeeeee',
            'starSize' => '20px',
            'starStyle' => 'outline',
            'showStars' => true,
            'showRatingSummary' => true,
            'ratingSummaryText' => 'Rated 4.8 by 500 buyers',
            'ratingSummaryColor' => '#112233',
        ],
    ]);

    expect($html)
        ->toContain('Rated 4.8 by 500 buyers')
        ->toContain('color: #ff5500')
        ->toContain('color: #eeeeee')
        ->toContain('width: 20px')
        ->toContain('fill: transparent')
        ->toContain('color: #112233');
});

test('testimonial block escapes markup and rejects unsafe avatar urls', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'testimonial-2',
        'type' => 'TestimonialBlock',
        'props' => [
            'quote' => '<script>alert(1)</script>',
            'authorName' => '"><img src=x onerror=alert(1)>',
            'avatarUrl' => 'javascript:alert(1)',
        ],
    ]);

    expect($html)
        ->not->toContain('<script>alert(1)</script>')
        ->not->toContain('javascript:alert')
        ->not->toContain('<img src=x onerror=alert')
        ->toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
});

test('hero block renders left image split, secondary CTA, trust note, and sanitizes unsafe hrefs', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-upgraded-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => '২০ ইঞ্চি জাম্বো ফিল্টার',
            'subheadline' => 'পরিষ্কার ও নিরাপদ পানির নিশ্চয়তা',
            'ctaText' => 'এখনই অর্ডার করুন',
            'ctaTarget' => '#cod-checkout',
            'secondaryCtaText' => 'ভিডিও দেখুন',
            'secondaryCtaTarget' => 'javascript:alert(1)',
            'secondaryCtaStyle' => 'soft',
            'trustNote' => 'সারাদেশে ফ্রি ডেলিভারি',
            'imageUrl' => 'https://example.com/filter.webp',
            'imagePosition' => 'left',
        ],
    ]);

    expect($html)
        ->toContain('lg:order-1')
        ->toContain('lg:order-2')
        ->toContain('ভিডিও দেখুন')
        ->toContain('data-lc-el="secondary-cta"')
        ->toContain('data-lc-el="trust-note"')
        ->toContain('সারাদেশে ফ্রি ডেলিভারি')
        ->not->toContain('javascript:alert');
});

test('hero block background mode renders dark overlay and auto-contrasts default headline color', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'hero-bg-1',
        'type' => 'HeroBlock',
        'props' => [
            'headline' => 'Background Hero',
            'headlineColor' => '#0f172a',
            'imageUrl' => 'https://example.com/bg.jpg',
            'imagePosition' => 'background',
            'overlayOpacity' => 80,
        ],
    ]);

    expect($html)
        ->toContain('bg-slate-900 text-white')
        ->toContain('opacity: 0.8;')
        ->toContain('color: #ffffff;');
});

test('countdown timer renders evergreen mode, custom Bangla labels, hidden days, and custom colors', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'timer-evergreen-1',
        'type' => 'CountdownTimerBlock',
        'props' => [
            'timerMode' => 'evergreen',
            'evergreenMinutes' => 90,
            'showDays' => false,
            'headline' => 'অফার শেষ হচ্ছে শীঘ্রই',
            'daysLabel' => 'দিন',
            'hoursLabel' => 'ঘণ্টা',
            'minutesLabel' => 'মিনিট',
            'secondsLabel' => 'সেকেন্ড',
            'accentColor' => '#38bdf8',
            'sectionBgColor' => '#0f172a',
            'boxBgColor' => '#1e293b',
            'boxTextColor' => '#38bdf8',
            'labelColor' => '#cbd5e1',
            'borderColor' => '#334155',
        ],
    ]);

    expect($html)
        ->toContain('data-timer-mode="evergreen"')
        ->toContain('data-evergreen-minutes="90"')
        ->toContain('data-show-days="0"')
        ->not->toContain('data-lc-el="timebox" data-unit="days"')
        ->toContain('ঘণ্টা')
        ->toContain('মিনিট')
        ->toContain('সেকেন্ড')
        ->toContain('background-color: #0f172a;')
        ->toContain('background-color: #1e293b;');
});

test('button block renders gradient variant, icon, and subText cleanly', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'button-upgraded-1',
        'type' => 'ButtonBlock',
        'props' => [
            'text' => 'এখনই অর্ডার করুন',
            'subText' => 'কোনো অগ্রিম পেমেন্ট নেই',
            'target' => '#cod-checkout',
            'variant' => 'gradient',
            'backgroundColor' => '#16a34a',
            'gradientEndColor' => '#059669',
            'icon' => 'cart',
            'iconPosition' => 'left',
        ],
    ]);

    expect($html)
        ->toContain('এখনই অর্ডার করুন')
        ->toContain('কোনো অগ্রিম পেমেন্ট নেই')
        ->toContain('linear-gradient(135deg, #16a34a, #059669)')
        ->toContain('<svg');
});

test('sticky bar renders price strip, discount badge, and sanitized whatsapp action', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'sticky-upgraded-1',
        'type' => 'StickyBarBlock',
        'props' => [
            'message' => 'সারাদেশে ফ্রি ডেলিভারি',
            'buttonText' => 'অর্ডার করুন',
            'buttonTarget' => '#cod-checkout',
            'priceText' => '৳৩,৫০০',
            'oldPriceText' => '৳৪,৫০০',
            'discountBadge' => '২২% ছাড়',
            'secondaryActionType' => 'whatsapp',
            'secondaryActionLabel' => 'WhatsApp',
            'secondaryActionTarget' => 'https://wa.me/8801700000000',
        ],
    ]);

    expect($html)
        ->toContain('৳৩,৫০০')
        ->toContain('৳৪,৫০০')
        ->toContain('২২% ছাড়')
        ->toContain('https://wa.me/8801700000000')
        ->toContain('data-lc-el="secondary-button"');
});

test('video block parses YouTube Shorts, renders 9:16 vertical ratio, and click-to-play facade', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'video-shorts-1',
        'type' => 'VideoBlock',
        'props' => [
            'videoUrl' => 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
            'aspectRatio' => '9:16',
            'useFacade' => true,
            'playButtonColor' => '#059669',
            'caption' => 'প্রোডাক্ট ডেমো ভিডিও',
        ],
    ]);

    expect($html)
        ->toContain('aspect-[9/16]')
        ->toContain('max-w-[380px]')
        ->toContain('data-lc-video-facade="1"')
        ->toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&amp;autoplay=1')
        ->toContain('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg')
        ->toContain('প্রোডাক্ট ডেমো ভিডিও');
});

test('benefits grid renders icon-left layout, custom dark colors, and per-item icons', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'benefits-dark-1',
        'type' => 'BenefitsGridBlock',
        'props' => [
            'title' => 'কেন আমাদের থেকে নেবেন?',
            'columns' => 2,
            'layout' => 'icon-left',
            'sectionTitleColor' => '#f8fafc',
            'cardBgColor' => '#1e293b',
            'cardBorderColor' => '#334155',
            'iconBgColor' => '#0f172a',
            'iconColor' => '#38bdf8',
            'titleColor' => '#f8fafc',
            'textColor' => '#cbd5e1',
            'items' => [
                ['id' => 'b1', 'icon' => 'Truck', 'title' => 'ফ্রি ডেলিভারি', 'description' => 'সারাদেশে'],
                ['id' => 'b2', 'icon' => 'Lock', 'title' => 'নিরাপদ পেমেন্ট', 'description' => 'হাতে পেয়ে টাকা'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('flex items-start gap-4 text-left')
        ->toContain('background-color: #1e293b; border-color: #334155;')
        ->toContain('color: #38bdf8;')
        ->toContain('ফ্রি ডেলিভারি')
        ->toContain('নিরাপদ পেমেন্ট');
});

test('announcement bar block renders badge, message, and sanitizes unsafe link urls', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'announce-1',
        'type' => 'AnnouncementBarBlock',
        'props' => [
            'badgeText' => 'ফ্ল্যাশ অফার',
            'message' => 'সারাদেশে ফ্রি ডেলিভারি চলছে!',
            'linkText' => 'অর্ডার করুন',
            'linkUrl' => 'javascript:alert(1)',
            'icon' => 'truck',
            'backgroundColor' => '#0f172a',
            'textColor' => '#ffffff',
        ],
    ]);

    expect($html)
        ->toContain('ফ্ল্যাশ অফার')
        ->toContain('সারাদেশে ফ্রি ডেলিভারি চলছে!')
        ->toContain('অর্ডার করুন')
        ->toContain('href="#"')
        ->not->toContain('javascript:alert');
});

test('divider block renders gradient line with label and blank spacer mode', function () {
    $dividerHtml = $this->renderer->renderBlock([
        'id' => 'divider-1',
        'type' => 'DividerBlock',
        'props' => [
            'lineStyle' => 'gradient',
            'color' => '#16a34a',
            'thickness' => 2,
            'widthPercent' => 80,
            'spacingY' => 32,
            'label' => 'প্যাকেজ সমূহ',
        ],
    ]);

    expect($dividerHtml)
        ->toContain('linear-gradient(90deg, transparent, #16a34a, transparent)')
        ->toContain('width: 80%;')
        ->toContain('padding-top: 32px;')
        ->toContain('প্যাকেজ সমূহ');

    $spacerHtml = $this->renderer->renderBlock([
        'id' => 'spacer-1',
        'type' => 'DividerBlock',
        'props' => [
            'lineStyle' => 'none',
            'spacingY' => 40,
        ],
    ]);

    expect($spacerHtml)
        ->toContain('padding-top: 40px;')
        ->not->toContain('data-lc-el="line"');
});

test('steps timeline block renders vertical timeline and cards layouts cleanly', function () {
    $verticalHtml = $this->renderer->renderBlock([
        'id' => 'steps-1',
        'type' => 'StepsTimelineBlock',
        'props' => [
            'title' => 'সহজ ৩ ধাপে ব্যবহার করুন',
            'layout' => 'vertical',
            'accentColor' => '#0284c7',
            'steps' => [
                ['id' => 's1', 'badge' => 'ধাপ ১', 'title' => 'ট্যাংকে যুক্ত করুন', 'description' => 'ইনলেট পাইপের সাথে ফিট করুন'],
                ['id' => 's2', 'badge' => 'ধাপ ২', 'title' => 'পানি চালু করুন', 'description' => 'ফিল্টার হয়ে বিশুদ্ধ পানি আসবে'],
            ],
        ],
    ]);

    expect($verticalHtml)
        ->toContain('সহজ ৩ ধাপে ব্যবহার করুন')
        ->toContain('background-color: #0284c7;')
        ->toContain('ট্যাংকে যুক্ত করুন')
        ->toContain('data-lc-el="step-number"');
});

test('guarantee banner block renders seal card and compact trust strip layouts', function () {
    $cardHtml = $this->renderer->renderBlock([
        'id' => 'guarantee-1',
        'type' => 'GuaranteeBannerBlock',
        'props' => [
            'layout' => 'card',
            'icon' => 'award',
            'sealText' => '২ বছরের ওয়ারেন্টি',
            'headline' => '১০০% অরিজিনাল প্রোডাক্ট গ্যারান্টি',
            'description' => 'কোনো সমস্যা হলে ফ্রি রিপ্লেসমেন্ট।',
            'highlights' => [
                ['id' => 'g1', 'text' => 'ক্যাশ অন ডেলিভারি'],
                ['id' => 'g2', 'text' => 'ফ্রি রিটার্ন'],
            ],
        ],
    ]);

    expect($cardHtml)
        ->toContain('২ বছরের ওয়ারেন্টি')
        ->toContain('১০০% অরিজিনাল প্রোডাক্ট গ্যারান্টি')
        ->toContain('ক্যাশ অন ডেলিভারি')
        ->toContain('data-lc-el="seal"');

    $stripHtml = $this->renderer->renderBlock([
        'id' => 'guarantee-strip-1',
        'type' => 'GuaranteeBannerBlock',
        'props' => [
            'layout' => 'trust-strip',
            'sealText' => '১০০% নিরাপদ',
            'highlights' => [['id' => 'g1', 'text' => 'সারাদেশে ফ্রি ডেলিভারি']],
        ],
    ]);

    expect($stripHtml)
        ->toContain('১০০% নিরাপদ')
        ->toContain('সারাদেশে ফ্রি ডেলিভারি');
});

test('whatsapp call cta block sanitizes phone and whatsapp links cleanly', function () {
    $unsafeHtml = $this->renderer->renderBlock([
        'id' => 'wa-cta-1',
        'type' => 'WhatsAppCallCtaBlock',
        'props' => [
            'layout' => 'compact',
            'headline' => 'সরাসরি কল বা হোয়াটসঅ্যাপে অর্ডার করুন',
            'phoneNumber' => '+880-1711-000000" onclick="alert(1)',
            'callButtonLabel' => 'কল করুন',
            'whatsappNumber' => '+880 1711-000000<script>',
            'whatsappMessage' => 'Order inquiry',
            'whatsappButtonLabel' => 'WhatsApp',
            'availabilityNote' => 'সকাল ৯টা – রাত ১১টা',
        ],
    ]);

    expect($unsafeHtml)
        ->not->toContain('onclick=')
        ->not->toContain('<script>')
        ->not->toContain('href="tel:')
        ->not->toContain('href="https://wa.me/')
        ->toContain('সকাল ৯টা – রাত ১১টা');

    $safeHtml = $this->renderer->renderBlock([
        'id' => 'wa-cta-2',
        'type' => 'WhatsAppCallCtaBlock',
        'props' => [
            'layout' => 'compact',
            'headline' => 'সরাসরি কল বা হোয়াটসঅ্যাপে অর্ডার করুন',
            'phoneNumber' => '+880-1711-000000',
            'callButtonLabel' => 'কল করুন',
            'whatsappNumber' => '+880 1711-000000',
            'whatsappMessage' => 'Order inquiry',
            'whatsappButtonLabel' => 'WhatsApp',
            'availabilityNote' => 'সকাল ৯টা – রাত ১১টা',
        ],
    ]);

    expect($safeHtml)
        ->toContain('href="tel:+8801711000000"')
        ->toContain('href="https://wa.me/8801711000000?text=Order%20inquiry"')
        ->toContain('সকাল ৯টা – রাত ১১টা');
});

test('stats counter block renders connected strip layout with custom metrics', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'stats-1',
        'type' => 'StatsCounterBlock',
        'props' => [
            'title' => 'আমাদের অর্জন',
            'layout' => 'strip',
            'columns' => 3,
            'accentColor' => '#0284c7',
            'stats' => [
                ['id' => 's1', 'value' => '২০,০০০+', 'label' => 'সন্তুষ্ট ক্রেতা'],
                ['id' => 's2', 'value' => '৬৪ জেলা', 'label' => 'ডেলিভারি কভারেজ'],
            ],
        ],
    ]);

    expect($html)
        ->toContain('আমাদের অর্জন')
        ->toContain('২০,০০০+')
        ->toContain('color: #0284c7;')
        ->toContain('data-lc-el="value"');
});

test('before after block renders accessible comparison slider and sanitizes unsafe image urls', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'ba-1',
        'type' => 'BeforeAfterBlock',
        'props' => [
            'title' => 'আগে ও পরের পার্থক্য',
            'beforeImageUrl' => 'https://example.com/before.webp',
            'afterImageUrl' => 'javascript:alert(1)',
            'beforeLabel' => 'ফিল্টারের আগে',
            'afterLabel' => 'ফিল্টারের পরে',
            'initialPosition' => 60,
        ],
    ]);

    expect($html)
        ->toContain('https://example.com/before.webp')
        ->not->toContain('javascript:alert')
        ->toContain('ফিল্টারের আগে')
        ->toContain('ফিল্টারের পরে')
        ->toContain('clip-path: inset(0 40% 0 0);')
        ->toContain('data-lc-ba-input');
});

test('offer bundle block renders combo cards, highlighted tier, features, and sanitized cta urls', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'bundle-1',
        'type' => 'OfferBundleBlock',
        'props' => [
            'title' => 'প্যাকেজ বেছে নিন',
            'accentColor' => '#16a34a',
            'bundles' => [
                [
                    'id' => 'b1',
                    'name' => '২ পিস কম্বো প্যাক',
                    'badge' => 'সবচেয়ে জনপ্রিয়',
                    'salePrice' => '৳৬,৫০০',
                    'regularPrice' => '৳৯,০০০',
                    'savingsText' => '২,৫০০৳ সাশ্রয়',
                    'featuresText' => "২টি সেট\nফ্রি ডেলিভারি",
                    'ctaText' => 'কম্বো অর্ডার করুন',
                    'ctaTarget' => 'javascript:alert(1)',
                    'highlighted' => true,
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('প্যাকেজ বেছে নিন')
        ->toContain('২ পিস কম্বো প্যাক')
        ->toContain('সবচেয়ে জনপ্রিয়')
        ->toContain('৳৬,৫০০')
        ->toContain('২,৫০০৳ সাশ্রয়')
        ->toContain('ফ্রি ডেলিভারি')
        ->toContain('aria-disabled="true"')
        ->not->toContain('javascript:alert');
});

test('button block renders linked product data attribute without inline onclick handlers', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'btn-linked-1',
        'type' => 'ButtonBlock',
        'props' => [
            'text' => 'এই প্রোডাক্ট অর্ডার করুন',
            'target' => '#cod-checkout',
            'productId' => 42,
        ],
    ]);

    expect($html)
        ->toContain('এই প্রোডাক্ট অর্ডার করুন')
        ->toContain('data-lc-order-product-id="42"')
        ->not->toContain('onclick=');
});

test('cod checkout block supports starting without predefined products while hydrating page product catalog', function () {
    $product = \App\Modules\Catalog\Models\Product::create([
        'title' => 'Water Filter Jumbo 20 Inch',
        'slug' => 'water-filter-jumbo-20',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'has_variants' => true,
        'status' => 'active',
    ]);
    $variant = \App\Modules\Catalog\Models\ProductVariant::create([
        'product_id' => $product->id,
        'name' => 'Standard',
        'sku' => 'WF-JUMBO-20',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'stock_quantity' => 25,
    ]);

    $html = $this->renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'btn-order-1',
                'type' => 'ButtonBlock',
                'props' => [
                    'text' => 'অর্ডার করুন',
                    'target' => '#cod-checkout',
                    'productId' => $product->id,
                ],
            ],
            [
                'id' => 'cod-empty-1',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'usePredefinedProducts' => false,
                    'emptyProductMessage' => 'প্রোডাক্ট বাছাই করতে উপরে অর্ডার বাটনে ক্লিক করুন।',
                ],
            ],
        ],
    ], ['product' => $product]);

    expect($html)
        ->toContain('data-lc-order-product-id="'.$product->id.'"')
        ->toContain('id="cod-page-products-catalog"')
        ->toContain('Water Filter Jumbo 20 Inch')
        ->toContain('"variant_id":'.$variant->id)
        ->toContain('প্রোডাক্ট বাছাই করতে উপরে অর্ডার বাটনে ক্লিক করুন।')
        ->not->toContain('name="items[0][variant_id]"');
});

test('cod checkout block renders all customizable section, summary, payment, and privacy texts', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'cod-custom-copy-1',
        'type' => 'CodCheckoutBlock',
        'props' => [
            'usePredefinedProducts' => false,
            'billingTitle' => 'ক্রেতার তথ্য',
            'orderSummaryTitle' => 'আপনার অর্ডার সামারি',
            'summaryProductLabel' => 'পণ্য',
            'summarySubtotalLabel' => 'সাবটোটাল',
            'summaryShipmentLabel' => 'ডেলিভারি চার্জ',
            'summaryTotalLabel' => 'সর্বমোট',
            'paymentTitle' => 'ক্যাশ অন ডেলিভারি',
            'paymentDescription' => 'পণ্য হাতে পেয়ে টাকা পরিশোধ করুন।',
            'privacyNoticeText' => 'আপনার তথ্য সম্পূর্ণ নিরাপদ রাখা হবে।',
            'emptyProductMessage' => 'কোনো পণ্য সিলেক্ট করা হয়নি।',
        ],
    ]);

    expect($html)
        ->toContain('ক্রেতার তথ্য')
        ->toContain('আপনার অর্ডার সামারি')
        ->toContain('পণ্য')
        ->toContain('সাবটোটাল')
        ->toContain('ডেলিভারি চার্জ')
        ->toContain('সর্বমোট')
        ->toContain('ক্যাশ অন ডেলিভারি')
        ->toContain('পণ্য হাতে পেয়ে টাকা পরিশোধ করুন।')
        ->toContain('আপনার তথ্য সম্পূর্ণ নিরাপদ রাখা হবে।')
        ->toContain('কোনো পণ্য সিলেক্ট করা হয়নি।');
});

test('products block filters by categories, manual slugs/ids, limit, order, and hydrates checkout catalog', function () {
    $catTop = \App\Modules\Catalog\Models\Category::create([
        'name' => 'টপ সেলস আইটেম',
        'slug' => 'top-sales',
        'is_active' => true,
    ]);
    $catOther = \App\Modules\Catalog\Models\Category::create([
        'name' => 'অন্যান্য',
        'slug' => 'others',
        'is_active' => true,
    ]);

    $prodA = \App\Modules\Catalog\Models\Product::create([
        'title' => 'Alpha Hoodie',
        'slug' => 'alpha-hoodie',
        'regular_price' => 2000.00,
        'sale_price' => 1500.00,
        'has_variants' => false,
        'status' => 'active',
    ]);
    $prodB = \App\Modules\Catalog\Models\Product::create([
        'title' => 'Beta Jacket',
        'slug' => 'beta-jacket',
        'regular_price' => 3000.00,
        'sale_price' => 2500.00,
        'has_variants' => false,
        'status' => 'active',
    ]);
    $prodC = \App\Modules\Catalog\Models\Product::create([
        'title' => 'Gamma Cap',
        'slug' => 'gamma-cap',
        'regular_price' => 800.00,
        'sale_price' => null,
        'has_variants' => false,
        'status' => 'active',
    ]);

    $prodA->categories()->attach($catTop->id);
    $prodB->categories()->attach($catTop->id);
    $prodC->categories()->attach($catOther->id);

    $html = $this->renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'products-cat-1',
                'type' => 'ProductsBlock',
                'props' => [
                    'title' => 'টপ সেলস প্রোডাক্টস',
                    'source' => 'categories',
                    'categoryIds' => [$catTop->id],
                    'limit' => 1,
                    'orderBy' => 'name',
                    'order' => 'asc',
                    'orderButtonText' => 'এখনই অর্ডার',
                ],
            ],
            [
                'id' => 'cod-from-products-1',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'usePredefinedProducts' => false,
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('টপ সেলস প্রোডাক্টস')
        ->toContain('Alpha Hoodie')
        ->toContain('Beta Jacket')
        ->not->toContain('Gamma Cap')
        ->toContain('data-lc-order-product-id="'.$prodA->id.'"')
        ->toContain('data-lc-products-load-more="products-cat-1"')
        ->toContain('id="cod-page-products-catalog"');

    $manualHtml = $this->renderer->renderBlock([
        'id' => 'products-manual-1',
        'type' => 'ProductsBlock',
        'props' => [
            'source' => 'categories',
            'manualQuery' => 'gamma-cap, '.$prodA->id,
            'orderBy' => 'price',
            'order' => 'asc',
        ],
    ]);

    expect($manualHtml)
        ->toContain('Gamma Cap')
        ->toContain('Alpha Hoodie')
        ->not->toContain('Beta Jacket')
        ->not->toContain('onclick=');
});

test('products block renders category filter tabs and quick-select metadata for multi-variant and combo products', function () {
    $cat = \App\Modules\Catalog\Models\Category::create([
        'name' => 'ফ্যাশন কম্বো',
        'slug' => 'fashion-combo',
        'is_active' => true,
    ]);

    $multiProd = \App\Modules\Catalog\Models\Product::create([
        'title' => 'Premium Polo Shirt',
        'slug' => 'premium-polo-shirt',
        'regular_price' => 1200.00,
        'sale_price' => 950.00,
        'has_variants' => true,
        'status' => 'active',
    ]);
    \App\Modules\Catalog\Models\ProductVariant::create([
        'product_id' => $multiProd->id,
        'name' => 'Medium - Navy',
        'sku' => 'POLO-M-NAVY',
        'regular_price' => 1200.00,
        'sale_price' => 950.00,
        'stock_quantity' => 10,
    ]);
    \App\Modules\Catalog\Models\ProductVariant::create([
        'product_id' => $multiProd->id,
        'name' => 'Large - Black',
        'sku' => 'POLO-L-BLK',
        'regular_price' => 1200.00,
        'sale_price' => 950.00,
        'stock_quantity' => 10,
    ]);
    $multiProd->categories()->attach($cat->id);

    $html = $this->renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'products-tabs-1',
                'type' => 'ProductsBlock',
                'props' => [
                    'source' => 'all',
                    'showCategoryTabs' => true,
                    'allCategoryTabLabel' => 'সব আইটেম',
                ],
            ],
            [
                'id' => 'cod-cart-mode-1',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'usePredefinedProducts' => false,
                    'selectionMode' => 'multiple',
                ],
            ],
        ],
    ]);

    expect($html)
        ->toContain('data-lc-products-tabs="products-tabs-1"')
        ->toContain('সব আইটেম')
        ->toContain('ফ্যাশন কম্বো')
        ->toContain('data-lc-products-quick-select="'.$multiProd->id.'"')
        ->toContain('data-lc-products-quick-meta="products-tabs-1"')
        ->toContain('Medium - Navy')
        ->toContain('Large - Black')
        ->toContain('cod-summary-qty-inc')
        ->toContain('cod-summary-item-remove')
        ->toContain("checkoutSelectionMode = 'multiple'");
});

test('floating chat block renders sanitized call, whatsapp, messenger, telegram, and email channels without inline onclick', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'chaty-1',
        'type' => 'FloatingChatBlock',
        'props' => [
            'position' => 'bottom-right',
            'buttonLabel' => 'কথা বলুন',
            'greetingTitle' => 'সাহায্য লাগবে?',
            'showCall' => true,
            'phoneNumber' => '+8801711223344',
            'callLabel' => 'কল করুন',
            'showWhatsApp' => true,
            'whatsappNumber' => '8801711223344',
            'whatsappMessage' => 'Hello!',
            'whatsappLabel' => 'WhatsApp',
            'showMessenger' => true,
            'messengerUsername' => 'mybrandbd',
            'messengerLabel' => 'Messenger',
            'showTelegram' => true,
            'telegramUsername' => 'mybrandtg',
            'telegramLabel' => 'Telegram',
            'showEmail' => true,
            'emailAddress' => 'help@mybrand.com',
            'emailLabel' => 'Email',
        ],
    ]);

    expect($html)
        ->toContain('data-lc-chaty="chaty-1"')
        ->toContain('tel:+8801711223344')
        ->toContain('https://wa.me/8801711223344?text=Hello%21')
        ->toContain('https://m.me/mybrandbd')
        ->toContain('https://t.me/mybrandtg')
        ->toContain('mailto:help@mybrand.com')
        ->toContain('কথা বলুন')
        ->not->toContain('onclick=');
});

test('checkout and delivery layouts are independent and preserve old defaults', function () {
    \App\Modules\Shipping\Models\ShippingMethod::create([
        'name' => 'Inside Dhaka',
        'code' => 'inside_dhaka_layout_test',
        'zone_code' => 'inside_dhaka',
        'rate' => 70.00,
        'delivery_time' => '24-48 hours',
        'is_active' => true,
        'is_default' => true,
        'sort_order' => 1,
    ]);

    $render = fn (array $props): string => $this->renderer->renderBlock([
        'id' => 'cod-layout',
        'type' => 'CodCheckoutBlock',
        'props' => array_merge(['productId' => $this->product->id], $props),
    ]);

    $old = $render([]);
    expect($old)->toContain('grid grid-cols-1 lg:grid-cols-12 gap-6')
        ->toContain('grid gap-2 grid-cols-1')
        ->toContain('name="shipping_method_id"');

    $stacked = $render(['checkoutLayout' => 'one-column', 'shippingLayout' => 'two-column']);
    expect($stacked)->not->toContain('lg:grid-cols-12')
        ->not->toContain('lg:col-span-6')
        ->toContain('grid gap-2 grid-cols-2')
        ->toContain('name="shipping_method_id"')
        ->toContain('data-rate=');

    $sideBySide = $render(['checkoutLayout' => 'two-column', 'shippingLayout' => 'two-column']);
    expect($sideBySide)->toContain('lg:grid-cols-12')
        ->toContain('grid gap-2 grid-cols-2');
});

test('image text block renders configured content, colors and responsive image order', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'image-text-1', 'type' => 'ImageTextBlock',
        'props' => ['title' => 'A useful product', 'description' => 'Details here', 'imageUrl' => '/media/product.jpg', 'altText' => 'Blue bag', 'imagePosition' => 'right', 'mobileImagePosition' => 'last', 'buttonText' => 'Order', 'buttonTarget' => '#cod-checkout', 'buttonBgColor' => '#e11d48'],
        'styles' => ['elements' => ['title' => ['color' => '#123456', 'responsive' => ['mobile' => ['fontSize' => '20px']]]]],
    ]);
    expect($html)->toContain('A useful product', 'Details here', 'src="/media/product.jpg"', 'alt="Blue bag"', 'lc-image-text-desktop-right', 'lc-image-text-mobile-last', 'href="#cod-checkout"', 'background-color: #e11d48', 'font-size: 20px !important');
});

test('image text output rejects unsafe links and escapes content even if validation is bypassed', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'image-text-unsafe', 'type' => 'ImageTextBlock',
        'props' => ['title' => '<script>alert(1)</script>', 'imageUrl' => 'data:text/html,evil', 'buttonText' => 'Go', 'buttonTarget' => 'javascript:alert(1)', 'buttonBgColor' => 'red;display:none'],
    ]);
    expect($html)->not->toContain('<script>', 'href="javascript:', 'src="data:', 'red;display:none')
        ->toContain('&lt;script&gt;', 'aria-disabled="true"');
});

test('image text block can hide its button', function () {
    $html = $this->renderer->renderBlock(['id' => 'image-text-no-cta', 'type' => 'ImageTextBlock', 'props' => ['showButton' => false]]);
    expect($html)->not->toContain('data-lc-el="button"');
});


test('image text defaults inherit the builder primary color and pass AST validation', function () {
    $props = BlockRegistry::getDefaultProps('ImageTextBlock', '#e11d48');
    expect($props['buttonBgColor'])->toBe('#e11d48');
    $ast = ['version' => 1, 'blocks' => [['id' => 'it-1', 'type' => 'ImageTextBlock', 'props' => $props, 'styles' => []]]];
    expect(app(\App\Modules\PageBuilder\Services\PageAstValidator::class)->validate($ast))->toBeArray();
});

test('delivery payment block renders only merchant supplied visible information', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'delivery-info', 'type' => 'DeliveryPaymentBlock',
        'props' => ['title' => 'Delivery and payment', 'displayLayout' => 'cards', 'accentColor' => '#e11d48', 'items' => [
            ['id' => 'area', 'title' => 'Area', 'description' => 'Dhaka only', 'visible' => true],
            ['id' => 'hidden', 'title' => 'Hidden', 'description' => 'Secret', 'visible' => false],
            ['id' => 'empty', 'title' => 'Not filled in', 'description' => '', 'visible' => true],
        ]],
        'styles' => ['elements' => ['description' => ['responsive' => ['mobile' => ['fontSize' => '14px']]]]],
    ]);
    expect($html)->toContain('Delivery and payment', 'Dhaka only', 'lc-delivery-payment-cards', 'background-color: #e11d48', 'font-size: 14px !important')
        ->not->toContain('Secret', 'Not filled in');
});

test('delivery payment validates item shape while accepting plain text with colons', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('DeliveryPaymentBlock', '#e11d48');
    $props['items'][0]['description'] = 'Area: Dhaka';
    $ast = ['version' => 1, 'blocks' => [['id' => 'delivery-1', 'type' => 'DeliveryPaymentBlock', 'props' => $props, 'styles' => []]]];
    expect($props['accentColor'])->toBe('#e11d48')
        ->and($validator->validate($ast))->toBeArray();
    $ast['blocks'][0]['props']['items'][0]['description'] = '<script>alert(1)</script>';
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
    $ast['blocks'][0]['props']['items'][0]['description'] = 'OK';
    $ast['blocks'][0]['props']['items'][0]['visible'] = 'yes';
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('delivery payment output escapes untrusted text and CSS if validation was bypassed', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'delivery-unsafe', 'type' => 'DeliveryPaymentBlock', 'props' => ['accentColor' => 'red;display:none', 'items' => [
            ['id' => 'a', 'title' => '<script>bad</script>', 'description' => '<img src=x onerror=alert(1)>', 'visible' => true],
        ]],
    ]);
    expect($html)->not->toContain('<script>', '<img src=x', 'red;display:none')->toContain('&lt;script&gt;');
});

test('product specifications display only complete visible rows with responsive styling', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'product-specs', 'type' => 'ProductSpecificationsBlock',
        'props' => ['title' => 'Details', 'description' => 'Actual product details', 'specLayout' => 'table', 'accentColor' => '#e11d48', 'specRows' => [
            ['id' => 'material', 'label' => 'Material', 'value' => 'Cotton', 'visible' => true],
            ['id' => 'hidden', 'label' => 'Size', 'value' => 'Secret', 'visible' => false],
            ['id' => 'empty', 'label' => 'Weight', 'value' => '', 'visible' => true],
        ]],
        'styles' => ['elements' => ['value' => ['responsive' => ['mobile' => ['fontSize' => '14px']]]]],
    ]);
    expect($html)->toContain('Actual product details', 'Cotton', 'scope="row"', 'background-color: #e11d48', 'font-size: 14px !important')
        ->not->toContain('Secret', 'Weight');
    $cards = $this->renderer->renderBlock(['id' => 'product-specs-cards', 'type' => 'ProductSpecificationsBlock', 'props' => ['specLayout' => 'cards', 'specRows' => [['id' => 'a', 'label' => 'Size', 'value' => 'M', 'visible' => true]]]]);
    expect($cards)->toContain('<dl class="lc-specifications-cards', '<dt', '<dd', '>M</dd>');
});

test('product specifications validate rows and allow plain text with colons', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('ProductSpecificationsBlock', '#e11d48');
    $props['specRows'][0]['value'] = 'Fabric: Cotton';
    $ast = ['version' => 1, 'blocks' => [['id' => 'specs-1', 'type' => 'ProductSpecificationsBlock', 'props' => $props, 'styles' => []]]];
    expect($props['accentColor'])->toBe('#e11d48')
        ->and($validator->validate($ast))->toBeArray();
    $ast['blocks'][0]['props']['specRows'][0]['value'] = '<script>alert(1)</script>';
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
    $ast['blocks'][0]['props']['specRows'][0]['value'] = 'Cotton';
    $ast['blocks'][0]['props']['specRows'][0]['visible'] = 'yes';
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
    $ast['blocks'][0]['props']['specRows'][0]['visible'] = true;
    $ast['blocks'][0]['props']['specRows'][1]['id'] = $ast['blocks'][0]['props']['specRows'][0]['id'];
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('product specifications escape unsafe text and color even without validation', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'specs-unsafe', 'type' => 'ProductSpecificationsBlock', 'props' => ['accentColor' => 'red;display:none', 'specRows' => [
            ['id' => 'a', 'label' => '<script>bad</script>', 'value' => '<img src=x onerror=alert(1)>', 'visible' => true],
        ]],
    ]);
    expect($html)->not->toContain('<script>', '<img src=x', 'red;display:none')->toContain('&lt;script&gt;');
});

test('size guide renders merchant measurements and accessible scrollable chart', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'size-guide-1', 'type' => 'SizeGuideBlock',
        'props' => ['title' => 'Size Guide', 'instructions' => 'Measure before purchase.', 'sizeUnit' => 'cm', 'imageUrl' => '/media/guide.jpg', 'altText' => 'How to measure', 'guideImagePosition' => 'above', 'accentColor' => '#e11d48', 'sizeChart' => [
            'columns' => [['id' => 'size', 'label' => 'Size'], ['id' => 'chest', 'label' => 'Chest']],
            'rows' => [['id' => 'm', 'cells' => ['M', '38'], 'visible' => true], ['id' => 'l', 'cells' => ['L', '40'], 'visible' => false], ['id' => 'empty', 'cells' => ['', '99'], 'visible' => true]],
        ]],
        'styles' => ['elements' => ['cell' => ['responsive' => ['mobile' => ['fontSize' => '14px']]]]],
    ]);
    expect($html)->toContain('Measure before purchase.', 'মাপের একক: cm', 'alt="How to measure"', 'scope="col"', 'scope="row"', 'role="region"', 'tabindex="0"', 'overflow-x-auto', 'font-size: 14px !important', '>M</th>', '>38</td>')
        ->not->toContain('>L</th>', '>99</td>');
    expect(strpos($html, 'src="/media/guide.jpg"'))->toBeLessThan(strpos($html, '<table'));
});

test('size guide validation rejects invalid chart shapes and unsafe input', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('SizeGuideBlock', '#e11d48');
    $props['sizeChart']['rows'][0]['cells'] = ['Size: M', '38', '28'];
    $ast = ['version' => 1, 'blocks' => [['id' => 'size-guide', 'type' => 'SizeGuideBlock', 'props' => $props, 'styles' => []]]];
    expect($props['accentColor'])->toBe('#e11d48')->and($validator->validate($ast))->toBeArray();
    $invalid = $ast;
    $invalid['blocks'][0]['props']['sizeChart']['rows'][0]['cells'] = ['M'];
    expect(fn () => $validator->validate($invalid))->toThrow(\Illuminate\Validation\ValidationException::class);
    $invalid = $ast;
    $invalid['blocks'][0]['props']['sizeChart']['columns'][1]['id'] = 'size';
    expect(fn () => $validator->validate($invalid))->toThrow(\Illuminate\Validation\ValidationException::class);
    $invalid = $ast;
    $invalid['blocks'][0]['props']['sizeChart']['columns'] = 'not a list';
    expect(fn () => $validator->validate($invalid))->toThrow(\Illuminate\Validation\ValidationException::class);
    $invalid = $ast;
    $invalid['blocks'][0]['props']['sizeChart']['rows'][0]['cells'][0] = '<script>alert(1)</script>';
    expect(fn () => $validator->validate($invalid))->toThrow(\Illuminate\Validation\ValidationException::class);
    $invalid = $ast;
    $invalid['blocks'][0]['props']['imageUrl'] = 'javascript:alert(1)';
    expect(fn () => $validator->validate($invalid))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('size guide escapes text and rejects unsafe image URLs even without validation', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'size-unsafe', 'type' => 'SizeGuideBlock', 'props' => ['imageUrl' => 'javascript:alert(1)', 'accentColor' => 'red;display:none', 'sizeChart' => [
            'columns' => [['id' => 'c', 'label' => '<script>bad</script>']],
            'rows' => [['id' => 'r', 'cells' => ['<img src=x onerror=alert(1)>'], 'visible' => true]],
        ]],
    ]);
    expect($html)->not->toContain('<script>', '<img src=x', 'src="javascript:', 'red;display:none')->toContain('&lt;script&gt;');
});

test('business contact displays merchant data and hides empty or disabled fields', function () {
    $html = $this->renderer->renderBlock(['id' => 'contact', 'type' => 'BusinessContactBlock', 'props' => [
        'title' => 'Contact', 'businessName' => 'Example', 'address' => 'Hidden address', 'showAddress' => false,
        'phone' => '+880 1700-000000', 'email' => 'a@example.com', 'websiteUrl' => 'https://example.com/?a=1&b=2',
        'contactLinks' => [['id' => 'social', 'label' => 'Social', 'url' => 'https://example.com/social', 'visible' => true], ['id' => 'hidden', 'label' => 'Hidden link', 'url' => 'https://example.com/hidden', 'visible' => false]],
    ]]);
    expect($html)->toContain('Example', 'href="tel:+8801700000000"', 'href="mailto:a%40example.com"', 'href="https://example.com/?a=1&amp;b=2"', '>Social</a>')
        ->not->toContain('Hidden address', 'Hidden link');
});

test('business contact validation enforces safe destinations and link structure', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('BusinessContactBlock', '#e11d48');
    $props['phone'] = '+880 1700-000000'; $props['email'] = 'a@example.com'; $props['websiteUrl'] = 'https://example.com';
    $props['contactLinks'] = [['id' => 'one', 'label' => 'Social', 'url' => 'https://example.com/path', 'visible' => true]];
    $ast = ['version' => 1, 'blocks' => [['id' => 'contact', 'type' => 'BusinessContactBlock', 'props' => $props, 'styles' => []]]];
    expect($validator->validate($ast))->toBeArray();
    foreach (['javascript:alert(1)', 'https://example.com\\@evil.com', 'https://example.com:99999'] as $url) {
        $bad = $ast; $bad['blocks'][0]['props']['contactLinks'][0]['url'] = $url;
        expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    }
    $bad = $ast; $bad['blocks'][0]['props']['phone'] = '123" onclick=bad';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['contactLinks'][] = $props['contactLinks'][0];
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('business contact renderer escapes input and rejects unsafe links without validation', function () {
    $html = $this->renderer->renderBlock(['id' => 'unsafe-contact', 'type' => 'BusinessContactBlock', 'props' => [
        'businessName' => '<script>bad</script>', 'phone' => '123" onclick=bad', 'websiteUrl' => 'javascript:alert(1)', 'accentColor' => 'red;display:none',
        'contactLinks' => [['id' => 'x', 'label' => 'Danger', 'url' => 'javascript:alert(1)', 'visible' => true]],
    ]]);
    expect($html)->toContain('&lt;script&gt;')->not->toContain('<script>', 'href="javascript:', 'href="tel:', 'red;display:none', '>Danger</a>');
});

test('footer renders brand, contact, responsive columns and safe policy links', function () {
    $html = $this->renderer->renderBlock(['id' => 'footer-1', 'type' => 'FooterBlock', 'styles' => ['paddingTop' => '20px'], 'props' => [
        'brandName' => 'Example', 'address' => 'Dhaka', 'phone' => '+880 1700-000000', 'email' => 'a@example.com', 'copyright' => '© Example',
        'backgroundColor' => '#123456', 'desktopColumns' => '4', 'mobileColumns' => '2',
        'groups' => [['id' => 'policies', 'title' => 'Policies', 'visible' => true, 'links' => [
            ['id' => 'privacy', 'label' => 'Privacy', 'url' => '/privacy', 'visible' => true],
            ['id' => 'hidden', 'label' => 'Hidden', 'url' => '#hidden', 'visible' => false],
        ]]],
    ]]);
    expect($html)->toContain('Example', 'Dhaka', 'href="tel:+8801700000000"', 'href="mailto:a%40example.com"', 'href="/privacy"', '--footer-mobile: 2; --footer-desktop: 4', 'background-color: #123456', 'padding-top: 20px', '© Example')
        ->not->toContain('>Hidden</a>');
});

test('footer AST validates safe links, shapes and responsive layout', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('FooterBlock');
    $props['groups'] = [['id' => 'p', 'title' => 'Policies', 'visible' => true, 'links' => [['id' => 'l', 'label' => 'Privacy', 'url' => '/privacy', 'visible' => true]]]];
    $ast = ['version' => 1, 'blocks' => [['id' => 'footer', 'type' => 'FooterBlock', 'props' => $props, 'styles' => []]]];
    expect($validator->validate($ast))->toBeArray();
    foreach (['//evil.com', '/\\evil.com', 'javascript:alert(1)', 'https://example.com:99999'] as $url) {
        $bad = $ast; $bad['blocks'][0]['props']['groups'][0]['links'][0]['url'] = $url;
        expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    }
    $bad = $ast; $bad['blocks'][0]['props']['groups'][0]['links'][] = $props['groups'][0]['links'][0];
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['mobileColumns'] = '99';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['backgroundColor'] = 'red;display:none';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('footer escapes text and rejects unsafe destinations without validation', function () {
    $html = $this->renderer->renderBlock(['id' => 'footer-unsafe', 'type' => 'FooterBlock', 'props' => [
        'brandName' => '<script>bad</script>', 'phone' => '123" onclick=bad', 'backgroundColor' => 'red;display:none',
        'groups' => [['title' => 'Danger', 'links' => [['label' => 'Bad', 'url' => 'javascript:alert(1)'], ['label' => '<img src=x>', 'url' => '/safe']]]],
    ]]);
    expect($html)->toContain('&lt;script&gt;', '&lt;img src=x&gt;', 'href="/safe"')->not->toContain('<script>', '<img src=x>', 'href="javascript:', 'href="tel:', 'red;display:none');
});

test('image gallery renders ordered images with captions, alt text and responsive layouts', function () {
    $html = $this->renderer->renderBlock(['id' => 'gallery', 'type' => 'ImageGalleryBlock', 'styles' => [], 'props' => [
        'title' => 'Gallery', 'description' => 'Product photos', 'desktopColumns' => '4', 'tabletColumns' => '3', 'mobileColumns' => '2', 'imageRatio' => 'portrait', 'imageFit' => 'contain', 'galleryGap' => '24',
        'galleryImages' => [
            ['id' => 'a', 'imageUrl' => '/media/a.jpg', 'altText' => 'Front view', 'caption' => 'Front', 'visible' => true],
            ['id' => 'b', 'imageUrl' => 'https://example.com/b.jpg', 'altText' => 'Side view', 'caption' => '', 'visible' => true],
            ['id' => 'c', 'imageUrl' => '/media/hidden.jpg', 'altText' => 'Hidden', 'caption' => '', 'visible' => false],
        ],
    ]]);
    expect($html)->toContain('Gallery', 'Product photos', 'src="/media/a.jpg"', 'alt="Front view"', '>Front</figcaption>', '--gallery-mobile: 2; --gallery-tablet: 3; --gallery-desktop: 4; --gallery-gap: 24px', 'aspect-ratio: 3 / 4; object-fit: contain')
        ->not->toContain('/media/hidden.jpg');
    expect(strpos($html, '/media/a.jpg'))->toBeLessThan(strpos($html, 'https://example.com/b.jpg'));
});

test('image gallery AST validates image lists, destinations and device options', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('ImageGalleryBlock');
    $props['galleryImages'] = [['id' => 'a', 'imageUrl' => '/media/a.jpg', 'altText' => 'Front', 'caption' => 'Details', 'visible' => true]];
    $ast = ['version' => 1, 'blocks' => [['id' => 'gallery', 'type' => 'ImageGalleryBlock', 'props' => $props, 'styles' => []]]];
    expect($validator->validate($ast))->toBeArray();
    foreach (['#image', '//evil.com/a.jpg', '/\\evil.com', 'javascript:alert(1)', 'https://example.com:99999/x'] as $url) {
        $bad = $ast; $bad['blocks'][0]['props']['galleryImages'][0]['imageUrl'] = $url;
        expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    }
    $bad = $ast; $bad['blocks'][0]['props']['galleryImages'][] = $props['galleryImages'][0];
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['galleryImages'] = array_fill(0, 25, $props['galleryImages'][0]);
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['tabletColumns'] = '99';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['galleryImages'][0]['altText'] = '<script>alert(1)</script>';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('image gallery escapes text and ignores unsafe image destinations without validation', function () {
    $html = $this->renderer->renderBlock(['id' => 'gallery-unsafe', 'type' => 'ImageGalleryBlock', 'props' => [
        'title' => '<script>bad</script>', 'imageRatio' => 'red;display:none', 'galleryImages' => [
            ['imageUrl' => 'javascript:alert(1)', 'altText' => 'Bad'],
            ['imageUrl' => '/safe.jpg', 'altText' => '<img src=x>', 'caption' => '<script>oops</script>'],
        ],
    ]]);
    expect($html)->toContain('&lt;script&gt;', '&lt;img src=x&gt;', 'src="/safe.jpg"')->not->toContain('<script>', '<img src=x>', 'src="javascript:', 'red;display:none');
});

test('delivery return policy renders merchant terms and safe links responsively', function () {
    $html = $this->renderer->renderBlock(['id' => 'policy-1', 'type' => 'DeliveryReturnPolicyBlock', 'props' => [
        'title' => 'Policies', 'policyLayout' => 'full', 'accentColor' => '#e11d48',
        'deliveryTitle' => 'Delivery', 'deliveryText' => 'Merchant delivery details.', 'deliveryLink' => '/delivery-policy', 'deliveryLinkLabel' => 'Read delivery',
        'returnTitle' => 'Returns', 'returnText' => 'Merchant return details.', 'returnLink' => 'https://example.com/return?x=1&y=2', 'returnLinkLabel' => 'Read returns',
    ], 'styles' => ['elements' => ['description' => ['responsive' => ['mobile' => ['fontSize' => '14px']]]]]]);
    expect($html)->toContain('lc-policy-full', 'Merchant delivery details.', 'Merchant return details.', 'href="/delivery-policy"', 'aria-label="Delivery: Read delivery"', 'href="https://example.com/return?x=1&amp;y=2"', 'background-color: #e11d48', 'font-size: 14px !important');
});

test('policy validation enforces length, visibility and safe URLs', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $props = BlockRegistry::getDefaultProps('DeliveryReturnPolicyBlock');
    $props['deliveryText'] = 'Delivery details.'; $props['returnLink'] = '#returns';
    $ast = ['version' => 1, 'blocks' => [['id' => 'policy', 'type' => 'DeliveryReturnPolicyBlock', 'props' => $props, 'styles' => []]]];
    expect($validator->validate($ast))->toBeArray();
    foreach (['//evil.com', '/\\evil.com', 'javascript:alert(1)', 'https://example.com:99999'] as $url) {
        $bad = $ast; $bad['blocks'][0]['props']['deliveryLink'] = $url;
        expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    }
    $bad = $ast; $bad['blocks'][0]['props']['showReturn'] = 'yes';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['returnText'] = str_repeat('x', 3001);
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['policyLayout'] = 'invalid';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
    $bad = $ast; $bad['blocks'][0]['props']['deliveryText'] = '<script>alert(1)</script>';
    expect(fn () => $validator->validate($bad))->toThrow(\Illuminate\Validation\ValidationException::class);
});

test('policy renderer hides blank and disabled policies and escapes unsafe content without validation', function () {
    $html = $this->renderer->renderBlock(['id' => 'policy-unsafe', 'type' => 'DeliveryReturnPolicyBlock', 'props' => [
        'deliveryTitle' => '<script>bad</script>', 'deliveryText' => '<img src=x>', 'deliveryLink' => 'javascript:alert(1)', 'accentColor' => 'red;display:none',
        'returnTitle' => 'Returns', 'returnText' => 'Hidden terms', 'showReturn' => false,
    ]]);
    expect($html)->toContain('&lt;script&gt;', '&lt;img src=x&gt;')->not->toContain('<script>', '<img src=x>', 'href="javascript:', 'red;display:none', 'Hidden terms');
    $empty = $this->renderer->renderBlock(['id' => 'policy-empty', 'type' => 'DeliveryReturnPolicyBlock', 'props' => ['deliveryTitle' => 'No details', 'returnTitle' => 'No return details']]);
    expect($empty)->not->toContain('<article', 'No details', 'No return details');
});

test('ready sections composed of native blocks validate and publish their edited inner content', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $cases = [
        'ImageTextBlock' => [['title' => '', 'imageUrl' => '/media/product.jpg', 'altText' => 'Product', 'description' => 'Actual product detail', 'showButton' => false], 'Actual product detail'],
        'DeliveryPaymentBlock' => [['title' => '', 'items' => [['id' => 'delivery', 'title' => 'Delivery', 'description' => 'Actual delivery detail', 'visible' => true]]], 'Actual delivery detail'],
        'ProductSpecificationsBlock' => [['title' => '', 'specRows' => [['id' => 'material', 'label' => 'Material', 'value' => 'Cotton', 'visible' => true]]], 'Cotton'],
        'SizeGuideBlock' => [['title' => '', 'sizeChart' => ['columns' => [['id' => 'size', 'label' => 'Size']], 'rows' => [['id' => 'row', 'cells' => ['Medium'], 'visible' => true]]]], 'Medium'],
        'BusinessContactBlock' => [['title' => '', 'businessName' => 'Real Shop'], 'Real Shop'],
        'FooterBlock' => [['brandName' => 'Footer Brand', 'groups' => [['id' => 'links', 'title' => 'Policies', 'visible' => true, 'links' => [['id' => 'link', 'label' => 'Privacy', 'url' => '/privacy', 'visible' => true]]]]], 'href="/privacy"'],
        'ImageGalleryBlock' => [['title' => '', 'galleryImages' => [['id' => 'image', 'imageUrl' => '/media/gallery.jpg', 'altText' => 'Product view', 'caption' => 'Front view', 'visible' => true]]], 'alt="Product view"'],
        'DeliveryReturnPolicyBlock' => [['title' => '', 'deliveryText' => 'Actual delivery policy'], 'Actual delivery policy'],
    ];
    foreach ($cases as $type => [$overrides, $expected]) {
        $leadType = $type === 'FooterBlock' ? 'DividerBlock' : 'HeadingBlock';
        $leadProps = BlockRegistry::getDefaultProps($leadType);
        if ($leadType === 'HeadingBlock') $leadProps['text'] = 'Editable heading';
        else $leadProps = array_replace($leadProps, ['label' => '', 'spacingY' => 8, 'mobileSpacingY' => 8]);
        $section = [
            'id' => 'section-'.$type, 'type' => 'ContainerBlock',
            'props' => array_replace(BlockRegistry::getDefaultProps('ContainerBlock'), ['direction' => 'column', 'gap' => '0px']), 'styles' => ['padding' => '0px'],
            'children' => [
                ['id' => 'lead-'.$type, 'type' => $leadType, 'props' => $leadProps, 'styles' => BlockRegistry::getDefaultStyles($leadType)],
                ['id' => 'content-'.$type, 'type' => $type, 'props' => array_replace(BlockRegistry::getDefaultProps($type), $overrides), 'styles' => BlockRegistry::getDefaultStyles($type)],
            ],
        ];
        $ast = ['version' => 1, 'blocks' => [$section]];
        expect($validator->validate($ast))->toBeArray();
        $html = $this->renderer->renderBlock($section);
        expect($html)->toContain($expected, 'lc-container', 'lc-block-root', 'padding: 0px');
        if ($leadType === 'HeadingBlock') expect($html)->toContain('Editable heading');
    }
});

test('container base styles render safely alongside layout and preserve responsive rules', function () {
    $html = $this->renderer->renderBlock([
        'id' => 'styled-section', 'type' => 'ContainerBlock',
        'props' => ['direction' => 'column', 'gap' => '0px'],
        'styles' => ['padding' => '0px', 'backgroundColor' => '#ffeecc', 'borderColor' => 'red;position:fixed', 'responsive' => ['mobile' => ['padding' => '8px']]],
        'children' => [['id' => 'heading-in-section', 'type' => 'HeadingBlock', 'props' => ['text' => 'Title'], 'styles' => []]],
    ]);
    expect($html)->toContain('padding: 0px', 'background-color: #ffeecc', 'padding: 8px !important', 'Title')->not->toContain('red;position:fixed');
});

test('CTA destination allowlist and phone normalization match the editor', function () {
    $vectors = json_decode(file_get_contents(base_path('tests/fixtures/cta-targets.json')), true, flags: JSON_THROW_ON_ERROR);
    foreach ($vectors as [$input, $expected]) {
        expect(\App\Modules\PageBuilder\Services\CtaLinks::target($input))->toBe($expected, $input);
    }
    expect(\App\Modules\PageBuilder\Services\CtaLinks::whatsappTarget('+880 1700 000000', 'Hi! (test)'))
        ->toBe('https://wa.me/8801700000000?text=Hi%21%20%28test%29')
        ->and(\App\Modules\PageBuilder\Services\CtaLinks::whatsappTarget('01700000000'))->toBe('');
});

test('published CTA blocks preserve safe destinations and disable unsafe links', function () {
    $button = fn (string $target) => $this->renderer->renderBlock([
        'id' => 'cta-button', 'type' => 'ButtonBlock',
        'props' => ['text' => 'Buy', 'target' => $target, 'productId' => 12], 'styles' => [],
    ]);
    expect($button('https://example.com/?a=1&b=2'))->toContain('href="https://example.com/?a=1&amp;b=2"')
        ->and($button('mailto:shop@example.com'))->toContain('href="mailto:shop@example.com"');
    $unsafe = $button('//evil.example');
    expect($unsafe)->toContain('aria-disabled="true"')->not->toContain('href=', 'data-lc-order-product-id');
    $sticky = $this->renderer->renderBlock(['id' => 'cta-sticky', 'type' => 'StickyBarBlock', 'styles' => [], 'props' => [
        'buttonTarget' => 'tel:+8801700000000', 'secondaryActionType' => 'whatsapp', 'secondaryActionTarget' => '//evil.example',
    ]]);
    expect($sticky)->toContain('href="tel:+8801700000000"', 'aria-disabled="true"')->not->toContain('//evil.example');
    $contact = $this->renderer->renderBlock(['id' => 'cta-contact', 'type' => 'WhatsAppCallCtaBlock', 'styles' => [], 'props' => [
        'phoneNumber' => 'oops123', 'whatsappNumber' => '01700000000',
    ]]);
    expect($contact)->not->toContain('href="tel:', 'href="https://wa.me/');
    $hero = $this->renderer->renderBlock(['id' => 'cta-hero', 'type' => 'HeroBlock', 'styles' => [], 'props' => [
        'headline' => 'Hello', 'ctaText' => 'Order', 'ctaTarget' => 'mailto:shop@example.com', 'secondaryCtaText' => 'More', 'secondaryCtaTarget' => '//evil.example',
    ]]);
    expect($hero)->toContain('href="mailto:shop@example.com"', 'aria-disabled="true"')->not->toContain('//evil.example');
    $imageText = $this->renderer->renderBlock(['id' => 'cta-image-text', 'type' => 'ImageTextBlock', 'styles' => [], 'props' => [
        'title' => 'Hello', 'buttonText' => 'Call', 'buttonTarget' => 'tel:+8801700000000',
    ]]);
    expect($imageText)->toContain('href="tel:+8801700000000"');
    $bundle = $this->renderer->renderBlock(['id' => 'cta-bundle', 'type' => 'OfferBundleBlock', 'styles' => [], 'props' => [
        'bundles' => [['id' => 'one', 'ctaText' => 'Order', 'ctaTarget' => '//evil.example']],
    ]]);
    expect($bundle)->toContain('aria-disabled="true"')->not->toContain('//evil.example');
});

test('template product selectors can explicitly opt out of page product fallback', function () {
    $block = ['id' => 'template-product', 'type' => 'ProductSelectorBlock', 'props' => ['productIds' => [], 'productId' => null, 'usePageProductFallback' => false]];
    $withoutProduct = $this->renderer->renderBlock($block, ['product' => $this->product]);
    expect($withoutProduct)->not->toContain('Executive Leather Backpack');

    $block['props']['usePageProductFallback'] = true;
    $withProduct = $this->renderer->renderBlock($block, ['product' => $this->product]);
    expect($withProduct)->toContain('Executive Leather Backpack')
        ->not->toContain('Verified Authentic')
        ->not->toContain('Inspect Before Paying');
});

test('checkout without configured shipping never invents a shipping method', function () {
    \App\Modules\Shipping\Models\ShippingMethod::query()->update(['is_active' => false]);
    $html = $this->renderer->renderBlock([
        'id' => 'template-checkout', 'type' => 'CodCheckoutBlock',
        'props' => ['productIds' => [$this->product->id], 'showTrustBadges' => false],
    ]);
    expect($html)->toContain('ডেলিভারি পদ্ধতি এখনো সেট করা হয়নি')
        ->not->toContain('Inside Dhaka')
        ->not->toContain('Outside Dhaka')
        ->toMatch('/id="cod-submit-btn"\s+disabled/');
});

test('logo strip and audience compositions validate and render editable real content safely', function () {
    $validator = app(\App\Modules\PageBuilder\Services\PageAstValidator::class);
    $logoProps = array_replace(BlockRegistry::getDefaultProps('ImageGalleryBlock'), [
        'title' => '', 'description' => '', 'desktopColumns' => '5', 'tabletColumns' => '3', 'mobileColumns' => '2',
        'imageRatio' => 'wide', 'imageFit' => 'contain', 'galleryGap' => '16',
        'galleryImages' => [['id' => 'brand', 'imageUrl' => '/media/logo.png', 'altText' => 'Real brand logo', 'caption' => '', 'visible' => true]],
    ]);
    $audienceProps = array_replace(BlockRegistry::getDefaultProps('IconListBlock'), [
        'title' => '', 'items' => [['id' => 'customer', 'text' => 'People seeking daily use']], 'listType' => 'ul', 'showMarkers' => true, 'showDividers' => true,
    ]);
    $blocks = [];
    foreach ([['logo', 'ImageGalleryBlock', 'ব্র্যান্ড লোগো', $logoProps], ['audience', 'IconListBlock', 'কাদের জন্য', $audienceProps]] as [$id, $type, $heading, $props]) {
        $blocks[] = [
            'id' => $id, 'type' => 'ContainerBlock', 'props' => array_replace(BlockRegistry::getDefaultProps('ContainerBlock'), ['direction' => 'column', 'gap' => '0px']), 'styles' => ['padding' => '0px'],
            'children' => [
                ['id' => $id.'-heading', 'type' => 'HeadingBlock', 'props' => array_replace(BlockRegistry::getDefaultProps('HeadingBlock'), ['text' => $heading]), 'styles' => BlockRegistry::getDefaultStyles('HeadingBlock')],
                ['id' => $id.'-content', 'type' => $type, 'props' => $props, 'styles' => BlockRegistry::getDefaultStyles($type)],
            ],
        ];
    }
    $ast = ['version' => 1, 'blocks' => $blocks];
    expect($validator->validate($ast))->toBeArray();
    $logo = $this->renderer->renderBlock($blocks[0]);
    expect($logo)->toContain('ব্র্যান্ড লোগো', 'src="/media/logo.png"', 'alt="Real brand logo"', 'object-fit: contain', '--gallery-desktop: 5', '--gallery-mobile: 2')->not->toContain('partner', 'Trusted by');
    $audience = $this->renderer->renderBlock($blocks[1]);
    expect($audience)->toContain('কাদের জন্য', 'People seeking daily use')->not->toContain('New list item', 'List Item 01');
    $ast['blocks'][0]['children'][1]['props']['galleryImages'][0]['imageUrl'] = 'javascript:alert(1)';
    expect(fn () => $validator->validate($ast))->toThrow(\Illuminate\Validation\ValidationException::class);
    $blocks[1]['children'][1]['props']['items'][0]['text'] = '<img src=x onerror=alert(1)>';
    expect($this->renderer->renderBlock($blocks[1]))->toContain('&lt;img')->not->toContain('<img src=x');
});
