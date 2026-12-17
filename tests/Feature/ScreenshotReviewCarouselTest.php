<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\PageBuilder\Models\LandingPage;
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
    try {
        app(PageAstValidator::class)->validate($ast);
        $this->fail('Unsafe URL was accepted');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('blocks.0.props.items.0.imageUrl');
    }
    $ast['blocks'][0]['props']['items'] = array_fill(0, 21, $props['items'][0]);
    try {
        app(PageAstValidator::class)->validate($ast);
        $this->fail('Too many reviews were accepted');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('blocks.0.props.items');
    }
});

test('saving and publishing default and partially filled screenshots accepts nullable optional fields', function () {
    $page = LandingPage::create(['title' => 'Review campaign', 'slug' => 'review-campaign', 'status' => 'draft']);
    $props = BlockRegistry::getDefaultProps('ScreenshotReviewCarouselBlock');
    $props['items'][0]['imageUrl'] = '/storage/branding/review.webp';
    $props['items'][0]['authorName'] = 'Customer';
    $ast = ['version' => 1, 'blocks' => [['id' => 'review', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props, 'styles' => BlockRegistry::getDefaultStyles('ScreenshotReviewCarouselBlock')]]];
    expect($ast['blocks'][0]['styles']['backgroundColor'])->toBe('#ffffff');
    expect($ast['blocks'][0]['styles']['paddingTop'])->toBe('24px')
        ->and($ast['blocks'][0]['styles']['paddingBottom'])->toBe('24px');
    $this->actingAs(User::factory()->create(['role' => 'super_admin']));
    // Empty strings are converted to null by Laravel's normal HTTP middleware.
    $saved = $this->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => $ast, 'base_revision_id' => 0])->assertCreated();
    $saved->assertJsonPath('revision.ast_content.blocks.0.props.items.0.source', null)
        ->assertJsonPath('revision.ast_content.blocks.0.props.items.1.imageUrl', null);
    $this->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $saved->json('revision.id')])->assertOk();
    $this->get('/p/review-campaign')->assertOk()->assertSee('data-sr-carousel', false)->assertSee('/storage/branding/review.webp', false);
});

test('null review fields are allowed but invalid data and unsafe image urls remain rejected', function () {
    $props = BlockRegistry::getDefaultProps('ScreenshotReviewCarouselBlock');
    $props['items'][0] = ['id' => 'one', 'imageUrl' => null, 'authorName' => null, 'source' => null, 'label' => null];
    $ast = ['version' => 1, 'blocks' => [['id' => 'review', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props]]];
    expect(app(PageAstValidator::class)->validate($ast))->toBe($ast);
    $ast['blocks'][0]['props']['items'][0]['label'] = ['not text'];
    try {
        app(PageAstValidator::class)->validate($ast);
        $this->fail('Non-text label was accepted');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('blocks.0.props.items.0.label');
    }
    $ast['blocks'][0]['props']['items'][0]['label'] = null;
    $ast['blocks'][0]['props']['items'][0]['imageUrl'] = 'javascript:alert(1)';
    try {
        app(PageAstValidator::class)->validate($ast);
        $this->fail('Unsafe URL was accepted');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('blocks.0.props.items.0.imageUrl');
    }
});

test('screenshot heading visibility renders independently and keeps saved text intact', function () {
    $props = BlockRegistry::getDefaultProps('ScreenshotReviewCarouselBlock');
    $props['title'] = 'Original heading';
    $props['subtitle'] = 'Original subtitle';
    foreach ([[true, true], [false, true], [true, false], [false, false]] as [$showTitle, $showSubtitle]) {
        $props['showTitle'] = $showTitle;
        $props['showSubtitle'] = $showSubtitle;
        $block = ['id' => 'review', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props];
        $ast = ['version' => 1, 'blocks' => [$block]];
        expect(app(PageAstValidator::class)->validate($ast))->toBe($ast);
        $html = app(BlockRendererService::class)->renderBlock($block);
        expect(str_contains($html, 'Original heading'))->toBe($showTitle)
            ->and(str_contains($html, 'Original subtitle'))->toBe($showSubtitle)
            ->and(str_contains($html, 'lc-sr-heading'))->toBe($showTitle || $showSubtitle);
    }
    unset($props['showTitle'], $props['showSubtitle']);
    $html = app(BlockRendererService::class)->renderBlock(['id' => 'review', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props]);
    expect($html)->toContain('Original heading')->toContain('Original subtitle');
    $props['showTitle'] = 'false';
    try {
        app(PageAstValidator::class)->validate(['version' => 1, 'blocks' => [['id' => 'review', 'type' => 'ScreenshotReviewCarouselBlock', 'props' => $props]]]);
        $this->fail('Invalid visibility value accepted');
    } catch (ValidationException $e) {
        expect($e->errors())->toHaveKey('blocks.0.props.showTitle');
    }
});
