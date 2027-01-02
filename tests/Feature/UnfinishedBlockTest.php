<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\BlockRendererService;

function renderSampleBlock(string $type, array $props = [], array $styles = [], array $context = ['isPreview' => false]): string
{
    return app(BlockRendererService::class)->renderBlock([
        'id' => 'sample', 'type' => $type, 'props' => array_merge(BlockRegistry::getDefaultProps($type), $props), 'styles' => $styles,
    ], $context);
}

test('customers do not see a block that has not been filled in, but the preview does', function (string $type, array $content) {
    expect(renderSampleBlock($type))->toBe('')
        ->and(renderSampleBlock($type, context: ['isPreview' => true]))->toContain('data-lc-block-id="sample"')
        ->and(renderSampleBlock($type, $content))->toContain('data-lc-block-id="sample"');
})->with([
    'image' => ['ImageBlock', ['imageUrl' => '/storage/a.jpg']],
    'before and after' => ['BeforeAfterBlock', ['beforeImageUrl' => '/storage/a.jpg', 'afterImageUrl' => '/storage/b.jpg']],
    'video' => ['VideoBlock', ['videoUrl' => 'https://youtu.be/aqz-KE-bpKQ']],
    'screenshot reviews' => ['ScreenshotReviewCarouselBlock', ['items' => [['id' => 'r1', 'imageUrl' => '/storage/a.jpg']]]],
    'gallery' => ['ImageGalleryBlock', ['galleryImages' => [['id' => 'g1', 'imageUrl' => '/storage/a.jpg']]]],
    'delivery and payment' => ['DeliveryPaymentBlock', ['items' => [['id' => 'd1', 'title' => 'এলাকা', 'description' => 'সারাদেশ']]]],
    'specifications' => ['ProductSpecificationsBlock', ['specRows' => [['id' => 's1', 'label' => 'রং', 'value' => 'কালো']]]],
    'size guide' => ['SizeGuideBlock', ['sizeChart' => ['columns' => [['id' => 'c1', 'label' => 'সাইজ']], 'rows' => [['id' => 'r1', 'cells' => ['M']]]]]],
    'policy' => ['DeliveryReturnPolicyBlock', ['returnText' => '৭ দিনে ফেরত']],
    'contact' => ['BusinessContactBlock', ['phone' => '01700000000']],
    'footer' => ['FooterBlock', ['brandName' => 'আমার দোকান']],
]);

test('hidden rows do not count as content', function () {
    expect(renderSampleBlock('DeliveryPaymentBlock', ['items' => [['id' => 'd1', 'description' => 'সারাদেশ', 'visible' => false]]]))->toBe('');
});

test('image and text keeps its text and drops the empty image frame for customers', function () {
    expect(renderSampleBlock('ImageTextBlock'))
        ->toContain('পণ্যের বৈশিষ্ট্য লিখুন')
        ->not->toContain('data-lc-el="image"');
    expect(renderSampleBlock('ImageTextBlock', context: ['isPreview' => true]))->toContain('data-lc-el="image"');
});

test('image ratio, alignment, width and corners reach the published picture', function () {
    $html = renderSampleBlock('ImageBlock', [
        'imageUrl' => 'https://example.com/a.jpg?w=800&q=80', 'altText' => 'Tea & cup', 'aspectRatio' => '16/9', 'align' => 'right',
    ], ['maxWidth' => '50%', 'borderRadius' => '24px', 'responsive' => ['mobile' => ['maxWidth' => '100%']]]);

    expect($html)
        ->toContain('items-end')
        ->toContain('class="lc-image-frame" style="max-width: 50%; width: 100%;"')
        ->toContain('border-radius: 24px; width: 100%; aspect-ratio: 16/9; object-fit: cover;')
        ->toContain('.lc-image-frame { max-width: 100% !important; }')
        ->toContain('src="https://example.com/a.jpg?w=800&amp;q=80"')
        ->toContain('alt="Tea &amp; cup"');
    expect(substr_count($html, 'max-width: 50%'))->toBe(1);
    expect(renderSampleBlock('ImageBlock', ['imageUrl' => '/a.jpg', 'aspectRatio' => '1/1; color: red']))->not->toContain('aspect-ratio:');
});

test('hero alignment only applies beside an image', function () {
    expect(renderSampleBlock('HeroBlock', ['headlineAlign' => 'left', 'imageUrl' => '']))->not->toContain('text-align: left')
        ->and(renderSampleBlock('HeroBlock', ['headlineAlign' => 'left', 'imageUrl' => '/storage/a.jpg']))->toContain('text-align: left');
});

test('new blocks start without stock photos, a stranger\'s video or invented verified reviews', function () {
    $defaults = json_encode(array_map(static fn (string $type): array => BlockRegistry::getDefaultProps($type), ['VideoBlock', 'ImageCarouselBlock', 'TestimonialBlock', 'ScreenshotReviewCarouselBlock']));

    expect($defaults)->not->toContain('picsum')->not->toContain('youtube')->not->toContain('"verifiedPurchase":true');
});
