<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Support\AdminAstValidation;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->superAdmin = User::factory()->create(['role' => 'super_admin']);
    $this->storeManager = User::factory()->create(['role' => 'store_manager']);
    $this->fulfillmentAgent = User::factory()->create(['role' => 'fulfillment_agent']);

    $this->productA = Product::create([
        'title' => 'Smartwatch Titanium Pro',
        'slug' => 'smartwatch-titanium-pro',
        'regular_price' => 5000.00,
        'status' => 'active',
        'has_variants' => false,
    ]);

    $this->productB = Product::create([
        'title' => 'Winter Jacket Waterproof',
        'slug' => 'winter-jacket-waterproof',
        'regular_price' => 3200.00,
        'status' => 'active',
        'has_variants' => false,
    ]);
});

test('admin can view landing pages dashboard with search and status filtering', function (): void {
    LandingPage::create([
        'title' => 'Gadget Campaign',
        'slug' => 'gadget-deal',
        'status' => 'published',
    ]);

    LandingPage::create([
        'title' => 'Clothing Winter Sale',
        'slug' => 'winter-sale',
        'status' => 'draft',
    ]);

    $response = $this->actingAs($this->superAdmin)
        ->get('/admin/landing-pages');

    $response->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/LandingPages/Index')
            ->has('landingPages.data', 2)
            ->has('products')
        );

    // Search filter
    $searchResponse = $this->actingAs($this->superAdmin)
        ->get('/admin/landing-pages?search=winter');

    $searchResponse->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('landingPages.data', 1)
            ->where('landingPages.data.0.slug', 'winter-sale')
        );

    // Status filter
    $statusResponse = $this->actingAs($this->superAdmin)
        ->get('/admin/landing-pages?status=published');

    $statusResponse->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('landingPages.data', 1)
            ->where('landingPages.data.0.slug', 'gadget-deal')
        );
});

test('admin can create multiple independent landing pages with auto-generated initial AST', function (): void {
    // 1. Create page 1
    $responseA = $this->actingAs($this->storeManager)
        ->post('/admin/landing-pages', [
            'title' => 'Smartwatch Launch Offer',
            'slug' => 'smartwatch-deal',
            'product_id' => $this->productA->id,
            'status' => 'draft',
            'settings' => [
                'primaryColor' => '#059669',
                'fontFamily' => 'Outfit',
            ],
            'meta_seo' => [
                'title' => 'Smartwatch Flash Sale',
                'description' => 'Fast delivery nationwide.',
            ],
        ]);

    $responseA->assertRedirect('/admin/landing-pages');

    $pageA = LandingPage::where('slug', 'smartwatch-deal')->first();
    expect($pageA)->not->toBeNull()
        ->and($pageA->title)->toBe('Smartwatch Launch Offer')
        ->and($pageA->product_id)->toBe($this->productA->id)
        ->and($pageA->status)->toBe('draft')
        ->and($pageA->revisions()->count())->toBe(1);

    // Check that revision #1 has valid compatible AST
    $revA = $pageA->revisions()->first();
    expect($revA->revision_number)->toBe(1)
        ->and($revA->ast_content['settings']['primaryColor'])->toBe('#059669')
        ->and($revA->ast_content['blocks'])->toBe([]);

    $this->actingAs($this->storeManager)->get("/admin/landing-pages/{$pageA->id}/builder")
        ->assertOk()->assertInertia(fn ($page) => $page->where('initialAst.blocks', []));

    // 2. Create page 2 with different product and slug
    $responseB = $this->actingAs($this->storeManager)
        ->post('/admin/landing-pages', [
            'title' => 'Winter Jacket Campaign',
            'slug' => 'winter-jacket',
            'product_id' => $this->productB->id,
            'status' => 'published',
            'settings' => [
                'primaryColor' => '#2563eb',
            ],
        ]);

    $responseB->assertRedirect('/admin/landing-pages');

    $pageB = LandingPage::where('slug', 'winter-jacket')->first();
    expect($pageB)->not->toBeNull()
        ->and($pageB->title)->toBe('Winter Jacket Campaign')
        ->and($pageB->product_id)->toBe($this->productB->id)
        ->and($pageB->status)->toBe('published')
        ->and($pageB->published_revision_id)->not->toBeNull()
        ->and($pageB->revisions()->count())->toBe(1);
    expect($pageB->revisions()->first()->ast_content['blocks'])->toHaveCount(3);

    // Independent check: Page A has not been altered by creating Page B
    $pageA->refresh();
    expect($pageA->status)->toBe('draft')
        ->and($pageA->revisions()->count())->toBe(1);
});

test('validates unique slugs and rejects duplicate or reserved slugs', function (): void {
    LandingPage::create([
        'title' => 'Existing Page',
        'slug' => 'active-offer',
        'status' => 'draft',
    ]);

    // 1. Duplicate slug rejection on create
    $dupResponse = $this->actingAs($this->superAdmin)
        ->post('/admin/landing-pages', [
            'title' => 'Another Page with same slug',
            'slug' => 'active-offer',
        ]);

    $dupResponse->assertSessionHasErrors('slug');

    // 2. Reserved system slugs rejection (admin, checkout, api, etc.)
    $reservedResponse = $this->actingAs($this->superAdmin)
        ->post('/admin/landing-pages', [
            'title' => 'System Collision Page',
            'slug' => 'checkout',
        ]);

    $reservedResponse->assertSessionHasErrors('slug');

    $apiResponse = $this->actingAs($this->superAdmin)
        ->post('/admin/landing-pages', [
            'title' => 'API Slug',
            'slug' => 'api',
        ]);

    $apiResponse->assertSessionHasErrors('slug');

    // 3. Duplicate slug rejection on update
    $page2 = LandingPage::create([
        'title' => 'Page Two',
        'slug' => 'page-two',
        'status' => 'draft',
    ]);

    $updateDup = $this->actingAs($this->superAdmin)
        ->put("/admin/landing-pages/{$page2->id}", [
            'title' => 'Page Two Updated',
            'slug' => 'active-offer', // already taken
        ]);

    $updateDup->assertSessionHasErrors('slug');
});

test('public visitors can only view published landing pages at their unique slugs', function (): void {
    // 1. Published page
    $publishedPage = LandingPage::create([
        'title' => 'Smartwatch Sale',
        'slug' => 'smartwatch-deal',
        'product_id' => $this->productA->id,
        'status' => 'published',
    ]);

    $rev1 = LandingPageRevision::create([
        'landing_page_id' => $publishedPage->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'settings' => ['primaryColor' => '#16a34a'],
            'blocks' => [
                [
                    'id' => 'hero_1',
                    'type' => 'HeroBlock',
                    'props' => ['headline' => 'Exclusive Smartwatch'],
                    'styles' => [],
                ],
            ],
        ],
    ]);

    $publishedPage->update(['published_revision_id' => $rev1->id]);

    // 2. Draft page
    $draftPage = LandingPage::create([
        'title' => 'Draft Jacket Sale',
        'slug' => 'winter-sale',
        'product_id' => $this->productB->id,
        'status' => 'draft',
    ]);

    LandingPageRevision::create([
        'landing_page_id' => $draftPage->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'settings' => ['primaryColor' => '#16a34a'],
            'blocks' => [
                [
                    'id' => 'hero_2',
                    'type' => 'HeroBlock',
                    'props' => ['headline' => 'Winter Clearance'],
                    'styles' => [],
                ],
            ],
        ],
    ]);

    // Public visit to published page -> 200 OK
    $this->get('/p/smartwatch-deal')
        ->assertOk()
        ->assertSee('Exclusive Smartwatch');

    // Public visit to draft page -> 404 Not Found
    $this->get('/p/winter-sale')
        ->assertNotFound();

    // Public visit to non-existent page -> 404 Not Found
    $this->get('/p/non-existent-deal')
        ->assertNotFound();
});

test('admin can publish and unpublish landing pages with revision verification', function (): void {
    $page = LandingPage::create([
        'title' => 'Test Promo Page',
        'slug' => 'test-promo',
        'status' => 'draft',
    ]);

    LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);

    // Publish action
    $publishResponse = $this->actingAs($this->superAdmin)
        ->post("/admin/landing-pages/{$page->id}/publish");

    $publishResponse->assertRedirect('/admin/landing-pages');
    $page->refresh();
    expect($page->status)->toBe('published')
        ->and($page->published_revision_id)->not->toBeNull();

    // Now publicly visible
    $this->get('/p/test-promo')->assertOk();

    // Unpublish action
    $unpublishResponse = $this->actingAs($this->superAdmin)
        ->post("/admin/landing-pages/{$page->id}/unpublish");

    $unpublishResponse->assertRedirect('/admin/landing-pages');
    $page->refresh();
    expect($page->status)->toBe('draft');

    // Now returns 404
    $this->get('/p/test-promo')->assertNotFound();
});

test('revisions on one landing page remain completely independent from other pages', function (): void {
    $pageA = LandingPage::create(['title' => 'Page A', 'slug' => 'page-a', 'status' => 'draft']);
    $pageB = LandingPage::create(['title' => 'Page B', 'slug' => 'page-b', 'status' => 'draft']);

    LandingPageRevision::create([
        'landing_page_id' => $pageA->id,
        'revision_number' => 1,
        'ast_content' => ['version' => 1, 'blocks' => []],
    ]);

    LandingPageRevision::create([
        'landing_page_id' => $pageB->id,
        'revision_number' => 1,
        'ast_content' => ['version' => 1, 'blocks' => []],
    ]);

    // Save a new revision on Page A
    $response = $this->actingAs($this->storeManager)
        ->postJson("/admin/landing-pages/{$pageA->id}/revisions", [
            'ast' => [
                'version' => 1,
                'settings' => ['primaryColor' => '#10b981'],
                'blocks' => [
                    [
                        'id' => 'hero_custom',
                        'type' => 'HeroBlock',
                        'props' => ['headline' => 'Updated Headline on Page A'],
                        'styles' => [],
                    ],
                ],
            ],
        ]);

    $response->assertCreated();

    // Page A has 2 revisions; Page B still has exactly 1 revision
    expect($pageA->revisions()->count())->toBe(2)
        ->and($pageB->revisions()->count())->toBe(1);

    // Latest revision on Page A has new headline; Page B is unaltered
    $latestRevA = $pageA->revisions()->orderByDesc('revision_number')->first();
    expect($latestRevA->ast_content['blocks'][0]['props']['headline'])->toBe('Updated Headline on Page A');
});

test('deleting a landing page cascades only its own revisions and protects other pages', function (): void {
    $pageA = LandingPage::create(['title' => 'Page A', 'slug' => 'page-a', 'status' => 'draft']);
    $pageB = LandingPage::create(['title' => 'Page B', 'slug' => 'page-b', 'status' => 'draft']);

    $revA1 = LandingPageRevision::create(['landing_page_id' => $pageA->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    $revA2 = LandingPageRevision::create(['landing_page_id' => $pageA->id, 'revision_number' => 2, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    $revB1 = LandingPageRevision::create(['landing_page_id' => $pageB->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);

    $deleteResponse = $this->actingAs($this->superAdmin)
        ->delete("/admin/landing-pages/{$pageA->id}");

    $deleteResponse->assertRedirect('/admin/landing-pages');

    // Page A and its revisions are gone
    expect(LandingPage::find($pageA->id))->toBeNull()
        ->and(LandingPageRevision::find($revA1->id))->toBeNull()
        ->and(LandingPageRevision::find($revA2->id))->toBeNull();

    // Page B and its revision are completely intact
    expect(LandingPage::find($pageB->id))->not->toBeNull()
        ->and(LandingPageRevision::find($revB1->id))->not->toBeNull();
});

test('enforces RBAC permissions: fulfillment_agent and guests cannot manage landing pages', function (): void {
    $page = LandingPage::create(['title' => 'Protected Page', 'slug' => 'protected-page', 'status' => 'draft']);

    // 1. Guest -> redirect to login (302)
    $this->get('/admin/landing-pages')->assertRedirect('/login');
    $this->post('/admin/landing-pages', ['title' => 'New', 'slug' => 'new'])->assertRedirect('/login');
    $this->delete("/admin/landing-pages/{$page->id}")->assertRedirect('/login');

    // 2. Fulfillment Agent -> 403 Forbidden
    $this->actingAs($this->fulfillmentAgent)
        ->get('/admin/landing-pages')
        ->assertForbidden();

    $this->actingAs($this->fulfillmentAgent)
        ->post('/admin/landing-pages', ['title' => 'Agent Page', 'slug' => 'agent-page'])
        ->assertForbidden();

    $this->actingAs($this->fulfillmentAgent)
        ->put("/admin/landing-pages/{$page->id}", ['title' => 'Tampered Title', 'slug' => 'protected-page'])
        ->assertForbidden();

    $this->actingAs($this->fulfillmentAgent)
        ->post("/admin/landing-pages/{$page->id}/publish")
        ->assertForbidden();

    $this->actingAs($this->fulfillmentAgent)
        ->delete("/admin/landing-pages/{$page->id}")
        ->assertForbidden();

    $this->actingAs($this->fulfillmentAgent)
        ->get("/admin/landing-pages/{$page->id}/builder")
        ->assertForbidden();

    // 3. Super Admin & Store Manager -> Authorized
    $this->actingAs($this->storeManager)
        ->get('/admin/landing-pages')
        ->assertOk();

    $this->actingAs($this->superAdmin)
        ->get('/admin/landing-pages')
        ->assertOk();
});

test('saving a draft keeps live revision and product unchanged until explicit publish', function (): void {
    $page = LandingPage::create([
        'title' => 'Live Sync Campaign',
        'slug' => 'live-sync-test',
        'status' => 'published',
        'product_id' => $this->productA->id,
    ]);

    // Initial revision #1
    $rev1 = LandingPageRevision::create([
        'landing_page_id' => $page->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'blocks' => [
                [
                    'id' => 'hero_1',
                    'type' => 'HeroBlock',
                    'props' => ['headline' => 'Initial Version Headline', 'ctaText' => 'Order Now', 'ctaTarget' => '#cod-checkout'],
                ],
            ],
        ],
    ]);
    $page->update(['published_revision_id' => $rev1->id]);

    // Verify initial live view has Initial Version Headline
    $this->get('/p/live-sync-test')
        ->assertOk()
        ->assertSee('Initial Version Headline');

    // Merchant edits and saves new revision in builder changing headline and selecting productB
    $updatedAst = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'hero_1',
                'type' => 'HeroBlock',
                'props' => ['headline' => 'Updated Live Headline After Edit', 'ctaText' => 'Order Now', 'ctaTarget' => '#cod-checkout'],
            ],
            [
                'id' => 'prod_1',
                'type' => 'ProductSelectorBlock',
                'props' => [
                    'productIds' => [$this->productB->id],
                    'productId' => $this->productB->id,
                    'selectionMode' => 'single',
                ],
            ],
        ],
    ];

    $saveResponse = $this->actingAs($this->storeManager)
        ->postJson("/admin/landing-pages/{$page->id}/revisions", [
            'ast' => $updatedAst,
        ]);

    $saveResponse->assertCreated()
        ->assertJson([
            'success' => true,
        ]);

    $page->refresh();
    expect($page->published_revision_id)->toBe($rev1->id)
        ->and($page->product_id)->toBe($this->productA->id);
    $this->get('/p/live-sync-test')->assertSee('Initial Version Headline')->assertDontSee('Updated Live Headline After Edit');
    $this->actingAs($this->storeManager)->get('/p/live-sync-test?preview=1')->assertSee('Updated Live Headline After Edit');
    $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $saveResponse->json('revision.id')])->assertOk();
    expect($page->fresh()->product_id)->toBe($this->productB->id);
    $this->get('/p/live-sync-test')
        ->assertOk()
        ->assertSee('Updated Live Headline After Edit')
        ->assertSee($this->productB->title);
});

test('public landing page renders multi-product in single (radio) and multiple (checkbox) modes', function (): void {
    $page = LandingPage::create([
        'title' => 'Multi Product Deal',
        'slug' => 'multi-prod-deal',
        'status' => 'published',
    ]);

    // 1. Radio mode (single selection)
    $radioAst = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'prod_blk',
                'type' => 'ProductSelectorBlock',
                'props' => [
                    'productIds' => [$this->productA->id, $this->productB->id],
                    'selectionMode' => 'single',
                ],
            ],
            [
                'id' => 'cod_blk',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'productIds' => [$this->productA->id, $this->productB->id],
                    'selectionMode' => 'single',
                ],
            ],
        ],
    ];

    $savedRadio = $this->actingAs($this->superAdmin)
        ->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => $radioAst]);
    $savedRadio->assertCreated();
    $this->actingAs($this->superAdmin)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $savedRadio->json('revision.id')])->assertOk();

    $radioResponse = $this->get('/p/multi-prod-deal');
    $radioResponse->assertOk()
        ->assertSee('type="radio"', false)
        ->assertSee('data-selection-mode="single"', false)
        ->assertSee($this->productA->title)
        ->assertSee($this->productB->title);

    // 2. Checkbox mode (multiple selection)
    $checkboxAst = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'prod_blk',
                'type' => 'ProductSelectorBlock',
                'props' => [
                    'productIds' => [$this->productA->id, $this->productB->id],
                    'selectionMode' => 'multiple',
                ],
            ],
            [
                'id' => 'cod_blk',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'productIds' => [$this->productA->id, $this->productB->id],
                    'selectionMode' => 'multiple',
                ],
            ],
        ],
    ];

    $savedCheckbox = $this->actingAs($this->superAdmin)
        ->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => $checkboxAst]);
    $savedCheckbox->assertCreated();
    $this->actingAs($this->superAdmin)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $savedCheckbox->json('revision.id')])->assertOk();

    $checkboxResponse = $this->get('/p/multi-prod-deal');
    $checkboxResponse->assertOk()
        ->assertSee('type="checkbox"', false)
        ->assertSee('data-selection-mode="multiple"', false);
});

test('restore creates a draft and only explicit publish updates live', function (): void {
    $page = LandingPage::create([
        'title' => 'Restore History Test',
        'slug' => 'restore-test-page',
        'status' => 'published',
    ]);

    // Revision 1
    $rev1 = LandingPageRevision::create([
        'landing_page_id' => $page->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'blocks' => [
                [
                    'id' => 'h1',
                    'type' => 'HeroBlock',
                    'props' => ['headline' => 'Original First Headline', 'ctaText' => 'Order', 'ctaTarget' => '#cod-checkout'],
                ],
            ],
        ],
        'created_by' => 'Admin',
    ]);
    $page->update(['published_revision_id' => $rev1->id]);

    // Revision 2 (Newer change)
    $rev2 = LandingPageRevision::create([
        'landing_page_id' => $page->id,
        'revision_number' => 2,
        'ast_content' => [
            'version' => 1,
            'blocks' => [
                [
                    'id' => 'h1',
                    'type' => 'HeroBlock',
                    'props' => ['headline' => 'Second Modified Headline', 'ctaText' => 'Order', 'ctaTarget' => '#cod-checkout'],
                ],
            ],
        ],
        'created_by' => 'Admin',
    ]);
    $page->update(['published_revision_id' => $rev2->id]);

    $this->get('/p/restore-test-page')->assertSee('Second Modified Headline');

    // Admin restores Revision 1
    $restoreResponse = $this->actingAs($this->superAdmin)
        ->postJson("/admin/landing-pages/{$page->id}/revisions/{$rev1->id}/restore");

    $restoreResponse->assertOk()
        ->assertJson([
            'success' => true,
        ]);

    $page->refresh();
    // Revision #3 should be created with Revision #1 content
    expect($page->revisions()->count())->toBe(3)
        ->and($page->published_revision_id)->toBe($rev2->id);
    $this->get('/p/restore-test-page')->assertSee('Second Modified Headline');
    $this->actingAs($this->superAdmin)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $restoreResponse->json('revision.id')])->assertOk();
    $this->get('/p/restore-test-page')
        ->assertOk()
        ->assertSee('Original First Headline')
        ->assertDontSee('Second Modified Headline');
});

test('draft saves and publish reject stale revisions and enforce page permissions', function (): void {
    $page = LandingPage::create(['title' => 'Concurrent Draft', 'slug' => 'concurrent-draft', 'status' => 'draft']);
    $first = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    $next = $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => ['version' => 1, 'blocks' => []], 'base_revision_id' => $first->id]);
    $next->assertCreated();
    $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => ['version' => 1, 'blocks' => []], 'base_revision_id' => $first->id])->assertStatus(409);
    $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $first->id])->assertStatus(409);
    $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/publish", [])->assertStatus(422);
    $this->actingAs($this->fulfillmentAgent)->postJson("/admin/landing-pages/{$page->id}/revisions/{$first->id}/restore")->assertForbidden();
    $this->actingAs($this->fulfillmentAgent)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $next->json('revision.id')])->assertForbidden();
    expect($page->fresh()->status)->toBe('draft')->and($page->fresh()->published_revision_id)->toBeNull();
    $this->actingAs($this->storeManager)->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $next->json('revision.id')])->assertOk();
    expect($page->fresh()->published_revision_id)->toBe($next->json('revision.id'));
});

test('published page without an explicit live revision cannot expose an unpublished draft', function (): void {
    $page = LandingPage::create(['title' => 'Missing Live Snapshot', 'slug' => 'missing-live-snapshot', 'status' => 'published']);
    LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => [['id' => 'secret', 'type' => 'HeadingBlock', 'props' => ['text' => 'Draft only']]]]]);
    $this->get('/p/missing-live-snapshot')->assertNotFound();
    $this->actingAs($this->storeManager)->get('/p/missing-live-snapshot?preview=1')->assertOk()->assertSee('Draft only');
});

test('migration pins the previously visible revision only for unpinned published pages', function (): void {
    $live = LandingPage::create(['title' => 'Old live', 'slug' => 'old-live', 'status' => 'published']);
    $draft = LandingPage::create(['title' => 'Draft', 'slug' => 'old-draft', 'status' => 'draft']);
    $first = LandingPageRevision::create(['landing_page_id' => $live->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    $latest = LandingPageRevision::create(['landing_page_id' => $live->id, 'revision_number' => 2, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    LandingPageRevision::create(['landing_page_id' => $draft->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => []]]);
    $migration = require database_path('migrations/2026_12_15_000001_pin_existing_published_revisions.php');
    $migration->up();
    expect($live->fresh()->published_revision_id)->toBe($latest->id)->and($draft->fresh()->published_revision_id)->toBeNull();
    $live->update(['published_revision_id' => $first->id]);
    $migration->up();
    $migration->down();
    expect($live->fresh()->published_revision_id)->toBe($first->id);
});

test('landing page list validation follows admin language without changing slug or permission rules', function (): void {
    $page = LandingPage::create(['title' => 'Existing merchant title', 'slug' => 'existing-offer', 'status' => 'draft']);
    $this->actingAs($this->superAdmin)->withUnencryptedCookie('admin_language', 'bn');
    $this->from('/admin/landing-pages')->post('/admin/landing-pages', ['title' => '', 'slug' => 'bad_slug'])
        ->assertSessionHasErrors(['title' => 'পেজের শিরোনাম দেওয়া আবশ্যক।', 'slug' => 'URL স্লাগ-এর বিন্যাস বৈধ নয়।']);
    $this->from('/admin/landing-pages')->post('/admin/landing-pages', ['title' => 'Other', 'slug' => 'checkout'])
        ->assertSessionHasErrors(['slug' => 'নির্বাচিত URL স্লাগটি সিস্টেমের জন্য সংরক্ষিত।']);
    $this->from('/admin/landing-pages')->post('/admin/landing-pages', ['title' => 'Other', 'slug' => 'existing-offer'])
        ->assertSessionHasErrors(['slug' => 'URL স্লাগ ইতিমধ্যে ব্যবহৃত হয়েছে।']);
    $this->from('/admin/landing-pages')->put('/admin/landing-pages/'.$page->id, ['title' => '', 'slug' => 'existing-offer'])
        ->assertSessionHasErrors(['title' => 'পেজের শিরোনাম দেওয়া আবশ্যক।']);
    expect($page->fresh()->title)->toBe('Existing merchant title');
    foreach (['en', 'unexpected'] as $language) {
        $this->withUnencryptedCookie('admin_language', $language)->from('/admin/landing-pages')
            ->post('/admin/landing-pages', ['title' => 'Other', 'slug' => 'checkout'])
            ->assertSessionHasErrors(['slug' => 'The selected URL slug is reserved by the system.']);
    }
    $this->actingAs($this->fulfillmentAgent)->withUnencryptedCookie('admin_language', 'bn')
        ->post('/admin/landing-pages', ['title' => 'Forbidden', 'slug' => 'forbidden-page'])->assertForbidden();
});

test('landing page list flash messages follow preference while preserving page and revision data', function (): void {
    $this->actingAs($this->superAdmin)->withUnencryptedCookie('admin_language', 'bn');
    $this->from('/admin/landing-pages')->post('/admin/landing-pages', ['title' => 'Merchant Campaign', 'slug' => 'merchant-campaign', 'status' => 'draft', 'product_id' => $this->productA->id])
        ->assertSessionHas('success', "ল্যান্ডিং পেজ 'Merchant Campaign' সফলভাবে তৈরি হয়েছে।");
    $page = LandingPage::where('slug', 'merchant-campaign')->firstOrFail();
    expect($page->title)->toBe('Merchant Campaign')->and($page->revisions()->count())->toBe(1)->and($page->product_id)->toBe($this->productA->id);
    $this->from('/admin/landing-pages')->put('/admin/landing-pages/'.$page->id, ['title' => 'Updated Campaign', 'slug' => 'merchant-campaign', 'status' => 'draft', 'product_id' => $this->productA->id])
        ->assertSessionHas('success', "ল্যান্ডিং পেজ 'Updated Campaign' সফলভাবে আপডেট হয়েছে।");
    $this->from('/admin/landing-pages')->post('/admin/landing-pages/'.$page->id.'/unpublish')
        ->assertSessionHas('success', "ল্যান্ডিং পেজ 'Updated Campaign'-এর প্রকাশনা বন্ধ করে খসড়া করা হয়েছে।");
    $this->from('/admin/landing-pages')->delete('/admin/landing-pages/'.$page->id)
        ->assertSessionHas('success', "ল্যান্ডিং পেজ 'Updated Campaign' ও এর সংস্করণের ইতিহাস মুছে ফেলা হয়েছে।");
    expect(LandingPage::find($page->id))->toBeNull();
    $this->withUnencryptedCookie('admin_language', 'en')->post('/admin/landing-pages', ['title' => 'English Campaign', 'slug' => 'english-campaign', 'status' => 'draft'])
        ->assertSessionHas('success', "Landing page 'English Campaign' created successfully.");
    $this->withUnencryptedCookie('admin_language', 'unexpected')->post('/admin/landing-pages', ['title' => 'Builder Campaign', 'slug' => 'builder-campaign', 'status' => 'draft', 'open_builder' => true])
        ->assertSessionHas('success', 'Landing page created! Start designing your blocks.');
});

test('draft and publication messages follow admin language without changing revision semantics', function (): void {
    $page = LandingPage::create(['title' => 'Merchant page', 'slug' => 'merchant-page', 'status' => 'draft']);
    $ast = ['version' => 1, 'blocks' => []];
    $this->actingAs($this->storeManager)->withCredentials()->withUnencryptedCookie('admin_language', 'bn');
    $saved = $this->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => $ast, 'base_revision_id' => 0])
        ->assertCreated()->assertJsonPath('message', 'খসড়া সংস্করণ #1 সংরক্ষিত হয়েছে। প্রকাশ না করা পর্যন্ত লাইভ পেজ অপরিবর্তিত থাকবে।');
    expect($page->fresh()->published_revision_id)->toBeNull();
    $this->postJson("/admin/landing-pages/{$page->id}/revisions", ['ast' => $ast, 'base_revision_id' => 0])
        ->assertStatus(409)->assertJsonPath('message', 'আরও নতুন খসড়া আছে। সেটি প্রতিস্থাপন এড়াতে সংরক্ষণের আগে বিল্ডার আবার লোড করুন।');
    $this->postJson("/admin/landing-pages/{$page->id}/publish", ['revision_id' => $saved->json('revision.id')])
        ->assertOk()->assertJsonPath('message', 'সংস্করণ #1 প্রকাশিত হয়েছে।');
    expect($page->fresh()->published_revision_id)->toBe($saved->json('revision.id'));
    $this->withUnencryptedCookie('admin_language', 'en')->postJson("/admin/landing-pages/{$page->id}/publish", [])
        ->assertStatus(422)->assertJsonPath('message', 'Choose the saved revision to publish.');
});

test('admin AST errors are localized without changing paths or accepting unsafe input', function (): void {
    $page = LandingPage::create(['title' => 'Merchant Page', 'slug' => 'ast-language', 'status' => 'draft']);
    $url = "/admin/landing-pages/{$page->id}/revisions";
    $ast = ['version' => 1, 'blocks' => [['id' => 'x', 'type' => 'HtmlBlock', 'props' => ['html' => '<script>alert(1)</script>']]]];
    $bn = $this->actingAs($this->storeManager)->withCredentials()->withUnencryptedCookie('admin_language', 'bn')
        ->postJson($url, ['ast' => $ast])->assertUnprocessable()->assertJsonValidationErrors('blocks.0.props.html');
    expect($bn->json('errors')['blocks.0.props.html'][0])->toBe('HTML block-এ <script> ট্যাগ অনুমোদিত নয়।');
    $en = $this->withUnencryptedCookie('admin_language', 'en')->postJson($url, ['ast' => $ast])
        ->assertUnprocessable()->assertJsonValidationErrors('blocks.0.props.html');
    expect($en->json('errors')['blocks.0.props.html'][0])->toBe('Unsanitized <script> tags are strictly forbidden in HTML block.');
    expect($page->revisions()->count())->toBe(0);
    expect(AdminAstValidation::translate('unknown merchant value'))->toBe('unknown merchant value');
    expect(AdminAstValidation::translate("CSS property 'width' must have a scalar value."))->toContain('width', 'scalar');
    expect(AdminAstValidation::translate("z-index value '99' exceeds maximum permitted limit of 50 to prevent clickjacking overlays."))->toContain('99', '50');
});

test('updating a landing page linked product syncs checkout and product selector blocks safely', function (): void {
    $page = LandingPage::create([
        'title' => 'Product Sync Page',
        'slug' => 'product-sync-page',
        'status' => 'published',
        'product_id' => $this->productA->id,
    ]);

    $revision = LandingPageRevision::create([
        'landing_page_id' => $page->id,
        'revision_number' => 1,
        'ast_content' => [
            'version' => 1,
            'blocks' => [
                [
                    'id' => 'synced_selector',
                    'type' => 'ProductSelectorBlock',
                    'props' => [
                        'productId' => $this->productA->id,
                        'productIds' => [$this->productA->id],
                    ],
                ],
                [
                    'id' => 'nested_wrapper',
                    'type' => 'ContainerBlock',
                    'props' => [],
                    'children' => [
                        [
                            'id' => 'empty_checkout',
                            'type' => 'CodCheckoutBlock',
                            'props' => [
                                'productId' => 0,
                                'productIds' => [],
                            ],
                        ],
                    ],
                ],
                [
                    'id' => 'multi_checkout',
                    'type' => 'CodCheckoutBlock',
                    'props' => [
                        'productId' => $this->productA->id,
                        'productIds' => [$this->productA->id, $this->productB->id],
                    ],
                ],
                [
                    'id' => 'opted_out_selector',
                    'type' => 'ProductSelectorBlock',
                    'props' => [
                        'productId' => 0,
                        'productIds' => [],
                        'usePageProductFallback' => false,
                    ],
                ],
            ],
        ],
    ]);
    $page->update(['published_revision_id' => $revision->id]);

    $this->actingAs($this->superAdmin)
        ->from('/admin/landing-pages')
        ->put('/admin/landing-pages/'.$page->id, [
            'title' => 'Product Sync Page',
            'slug' => 'product-sync-page',
            'status' => 'published',
            'product_id' => $this->productB->id,
        ])
        ->assertRedirect('/admin/landing-pages');

    $page->refresh();
    $blocks = $revision->fresh()->ast_content['blocks'];

    expect($page->product_id)->toBe($this->productB->id)
        ->and($blocks[0]['props']['productId'])->toBe($this->productB->id)
        ->and($blocks[0]['props']['productIds'])->toBe([$this->productB->id])
        ->and($blocks[1]['children'][0]['props']['productId'])->toBe($this->productB->id)
        ->and($blocks[1]['children'][0]['props']['productIds'])->toBe([$this->productB->id])
        ->and($blocks[2]['props']['productIds'])->toBe([$this->productA->id, $this->productB->id])
        ->and($blocks[3]['props']['productIds'])->toBe([]);

    $this->get('/p/product-sync-page')
        ->assertOk()
        ->assertSee($this->productB->title);
});

test('creating a draft landing page supports optional pre-defined template blocks validated server-side', function (): void {
    $this->actingAs($this->superAdmin);

    $validTemplateBlocks = [
        [
            'id' => 'tpl_hero_1',
            'type' => 'HeroBlock',
            'props' => ['headline' => 'Template Launch Offer', 'ctaText' => 'Order Now', 'ctaTarget' => '#cod-checkout'],
            'styles' => [],
        ],
        [
            'id' => 'tpl_cod_1',
            'type' => 'CodCheckoutBlock',
            'props' => ['productId' => $this->productA->id, 'productIds' => [$this->productA->id], 'selectionMode' => 'single'],
            'styles' => [],
        ],
    ];

    $this->from('/admin/landing-pages')
        ->post('/admin/landing-pages', [
            'title' => 'Predefined Template Draft',
            'slug' => 'predefined-template-draft',
            'status' => 'draft',
            'product_id' => $this->productA->id,
            'template_blocks' => $validTemplateBlocks,
        ])
        ->assertRedirect('/admin/landing-pages');

    $page = LandingPage::where('slug', 'predefined-template-draft')->firstOrFail();
    $revision = $page->revisions()->firstOrFail();

    expect($revision->ast_content['blocks'])->toHaveCount(2)
        ->and($revision->ast_content['blocks'][0]['props']['headline'])->toBe('Template Launch Offer');

    $this->get('/p/predefined-template-draft?preview=1')
        ->assertOk()
        ->assertSee('Template Launch Offer')
        ->assertSee($this->productA->title);

    $unsafeBlocks = [
        [
            'id' => 'bad_html',
            'type' => 'HtmlBlock',
            'props' => ['html' => '<script>alert(1)</script>'],
            'styles' => [],
        ],
    ];

    $this->postJson('/admin/landing-pages', [
        'title' => 'Blocked Template Page',
        'slug' => 'blocked-template-page',
        'status' => 'draft',
        'template_blocks' => $unsafeBlocks,
    ])->assertUnprocessable()->assertJsonValidationErrors('blocks.0.props.html');

    expect(LandingPage::where('slug', 'blocked-template-page')->exists())->toBeFalse();
});
