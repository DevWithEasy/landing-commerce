<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Models\SavedSection;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => 'store_manager']);
});

function reuseText(string $text): array
{
    return ['id' => 'text-1', 'type' => 'TextBlock', 'props' => ['content' => $text], 'styles' => []];
}

test('a page is duplicated as an unpublished draft with its latest design and settings', function () {
    $page = LandingPage::create([
        'title' => 'Eid deal', 'slug' => 'eid-deal', 'status' => 'published', 'is_default' => true,
        'meta_seo' => ['title' => 'Eid'], 'funnel_settings' => ['shipping_mode' => 'free'],
    ]);
    $live = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => [reuseText('Live')]]]);
    LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 2, 'ast_content' => ['version' => 1, 'blocks' => [reuseText('Newest')]]]);
    $page->update(['published_revision_id' => $live->id]);

    $this->actingAs($this->admin)->post("/admin/landing-pages/{$page->id}/duplicate")->assertRedirect('/admin/landing-pages');
    $this->post("/admin/landing-pages/{$page->id}/duplicate");

    $copy = LandingPage::where('slug', 'eid-deal-copy')->firstOrFail();
    expect($copy->status)->toBe('draft')
        ->and($copy->is_default)->toBeFalse()
        ->and($copy->published_revision_id)->toBeNull()
        ->and($copy->funnel_settings['shipping_mode'])->toBe('free')
        ->and($copy->meta_seo)->toBe(['title' => 'Eid'])
        ->and($copy->revisions()->sole()->ast_content['blocks'][0]['props']['content'])->toBe('Newest')
        ->and(LandingPage::where('slug', 'eid-deal-copy-2')->exists())->toBeTrue()
        ->and($page->fresh()->is_default)->toBeTrue();
    $this->get('/p/eid-deal-copy')->assertNotFound();
});

test('sections can be saved, listed and deleted', function () {
    $this->actingAs($this->admin);
    $id = $this->postJson('/admin/saved-sections', ['name' => 'Delivery info', 'block' => reuseText('Hello')])->assertCreated()->json('section.id');

    $this->getJson('/admin/saved-sections')->assertOk()
        ->assertJsonPath('sections.0.name', 'Delivery info')
        ->assertJsonPath('sections.0.block.props.content', 'Hello');
    $this->deleteJson("/admin/saved-sections/{$id}")->assertOk();
    expect(SavedSection::count())->toBe(0);
});

test('unsafe or unknown blocks cannot be saved as a section', function () {
    $this->actingAs($this->admin);
    $button = ['id' => 'b', 'type' => 'ButtonBlock', 'props' => ['text' => 'Go', 'target' => 'javascript:alert(1)'], 'styles' => []];
    $this->postJson('/admin/saved-sections', ['name' => 'Bad link', 'block' => $button])->assertUnprocessable();
    $this->postJson('/admin/saved-sections', ['name' => 'Unknown', 'block' => ['id' => 'x', 'type' => 'ScriptBlock', 'props' => [], 'styles' => []]])->assertUnprocessable();
    expect(SavedSection::count())->toBe(0);
});

test('duplicating and saved sections need landing page permission', function () {
    $page = LandingPage::create(['title' => 'A', 'slug' => 'a', 'status' => 'draft']);
    $this->actingAs(User::factory()->create(['role' => 'fulfillment_agent']));
    $this->post("/admin/landing-pages/{$page->id}/duplicate")->assertForbidden();
    $this->getJson('/admin/saved-sections')->assertForbidden();
    $this->postJson('/admin/saved-sections', ['name' => 'X', 'block' => reuseText('X')])->assertForbidden();
});
