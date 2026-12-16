<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\PageBuilder\Services\PageAstValidator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;

uses(RefreshDatabase::class);

test('screenshot carousel defaults validate and renderer escapes customer content', function () {
    $props = BlockRegistry::getDefaultProps('ScreenshotReviewCarouselBlock');
    $props['items'][0] = ['id' => 'one', 'imageUrl' => '/storage/branding/review.webp', 'authorName' => 'A & B', 'source' => 'Inbox', 'label' => 'Pack'];
    $ast = ['version' => 1, 'blocks' => [['id' => 'review-block', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props, 'styles' => BlockRegistry::getDefaultStyles('ScreenshotReviewCarouselBlock')]]];
    expect(app(PageAstValidator::class)->validate($ast))->toBe($ast);
    $html = app(BlockRendererService::class)->renderBlock($ast['blocks'][0]);
    expect($html)->toContain('data-sr-carousel')->toContain('/storage/branding/review.webp')->toContain('A &amp; B')->toContain('Inbox')->toContain('Pack')->toContain('data-sr-next');
});

test('screenshot carousel rejects unsafe image urls and oversized lists', function () {
    $props = BlockRegistry::getDefaultProps('ScreenshotReviewCarouselBlock');
    $props['items'][0]['imageUrl'] = '//evil.example/review.png';
    $ast = ['version' => 1, 'blocks' => [['id' => 'review-block', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props]]];
    try { app(PageAstValidator::class)->validate($ast); $this->fail('Unsafe URL was accepted'); } catch (ValidationException $e) { expect($e->errors())->toHaveKey('blocks.0.props.items.0.imageUrl'); }
    $ast['blocks'][0]['props']['items'] = array_fill(0, 21, $props['items'][0]);
    try { app(PageAstValidator::class)->validate($ast); $this->fail('Too many reviews were accepted'); } catch (ValidationException $e) { expect($e->errors())->toHaveKey('blocks.0.props.items'); }
});
