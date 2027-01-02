<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Tracking\Services\TrackingService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => 'super_admin']);
    $this->product = Product::create(['title' => 'Desk', 'slug' => 'desk', 'regular_price' => 100, 'has_variants' => false, 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'name' => 'Default', 'sku' => 'DESK-1', 'regular_price' => 100, 'stock_quantity' => 5, 'manage_stock' => true]);
    $this->page = LandingPage::create([
        'product_id' => $this->product->id, 'title' => 'Desk deal', 'slug' => 'desk-deal', 'status' => 'published',
        'tracking_settings' => ['override_global' => true, 'meta_pixel' => ['enabled' => true, 'pixel_id' => '222222222222222']],
    ]);
    $this->live = LandingPageRevision::create(['landing_page_id' => $this->page->id, 'revision_number' => 1, 'ast_content' => safetyAst('Live')]);
    $this->page->update(['published_revision_id' => $this->live->id]);
    app(TrackingService::class)->updateGlobalSettings(['meta_pixel' => ['enabled' => true, 'pixel_id' => '111111111111111'], 'target_mode' => 'all']);
    $this->revisionsUrl = "/admin/landing-pages/{$this->page->id}/revisions";
});

function safetyAst(string $text, array $extra = []): array
{
    return ['version' => 1, 'blocks' => [['id' => 'text-1', 'type' => 'TextBlock', 'props' => ['content' => $text], 'styles' => []], ...$extra]];
}

test('autosaves replace each other and never touch the live revision', function () {
    $save = fn (string $text, int $base, bool $autosave) => $this->actingAs($this->admin)
        ->postJson($this->revisionsUrl, ['ast' => safetyAst($text), 'base_revision_id' => $base] + ($autosave ? ['autosave' => true] : []));

    $first = $save('One', $this->live->id, true)->assertSuccessful()->json('revision.id');
    $second = $save('Two', $first, true)->assertSuccessful()->json('revision.id');

    expect($second)->not->toBe($first)
        ->and($this->page->revisions()->count())->toBe(2)
        ->and($this->page->fresh()->published_revision_id)->toBe($this->live->id);
    $this->get('/p/desk-deal')->assertOk()->assertSee('Live')->assertDontSee('Two');

    // A second tab still holding the replaced autosave must not overwrite newer work.
    $save('Stale', $first, true)->assertStatus(409);

    $manual = $save('Three', $second, false)->assertSuccessful()->json('revision.id');
    $save('Four', $manual, true)->assertSuccessful();
    expect($this->page->revisions()->pluck('is_autosave', 'revision_number')->sortKeys()->all())->toBe([1 => false, 2 => false, 3 => true]);
});

test('publishing an autosave keeps it when the next draft is saved', function () {
    $this->actingAs($this->admin);
    $id = $this->postJson($this->revisionsUrl, ['ast' => safetyAst('Auto'), 'base_revision_id' => $this->live->id, 'autosave' => true])->json('revision.id');
    $this->postJson("/admin/landing-pages/{$this->page->id}/publish", ['revision_id' => $id])->assertOk();
    $this->postJson($this->revisionsUrl, ['ast' => safetyAst('Next'), 'base_revision_id' => $id, 'autosave' => true])->assertSuccessful();

    expect(LandingPageRevision::find($id))->not->toBeNull()
        ->and(LandingPageRevision::find($id)->is_autosave)->toBeFalse()
        ->and($this->page->fresh()->published_revision_id)->toBe($id);
});

test('staff preview of a live page is not tracked', function () {
    $this->get('/p/desk-deal')->assertOk()->assertSee('222222222222222');
    $this->actingAs($this->admin)->get('/p/desk-deal?preview=1')->assertOk()->assertDontSee('222222222222222')->assertDontSee('fbq(', false);
});

test('order confirmation uses the pixels of the landing page that made the sale', function () {
    $order = fn (string $number, ?int $pageId) => Order::create([
        'order_number' => $number, 'idempotency_key' => $number, 'landing_page_id' => $pageId, 'customer_name' => 'Test', 'customer_phone' => '01700000000',
        'delivery_address' => 'Dhaka', 'district' => 'Dhaka', 'subtotal' => 100, 'shipping_fee' => 0, 'discount' => 0, 'total' => 100, 'status' => 'pending',
    ]);
    $order('ORD-LP', $this->page->id);
    $order('ORD-STORE', null);

    $this->get('/checkout/thank-you/ORD-LP')->assertOk()->assertSee('222222222222222')->assertDontSee('111111111111111');
    $this->get('/checkout/thank-you/ORD-STORE')->assertOk()->assertSee('111111111111111')->assertDontSee('222222222222222');

    // Unpublishing the page must not lose a sale it already made.
    $this->page->update(['status' => 'draft']);
    $this->get('/checkout/thank-you/ORD-LP')->assertOk()->assertSee('222222222222222');
});

test('default footer shows the store name and gives way to a footer block', function () {
    app(SettingsService::class)->set('store.name', 'Rahim Furniture', 'general');
    $this->get('/p/desk-deal')->assertOk()->assertSee('Rahim Furniture. All rights reserved.');

    $footer = ['id' => 'footer-1', 'type' => 'FooterBlock', 'props' => ['brandName' => 'My Brand'], 'styles' => []];
    $this->live->update(['ast_content' => safetyAst('Live', [$footer])]);
    $this->get('/p/desk-deal')->assertOk()->assertSee('My Brand')->assertDontSee('Rahim Furniture. All rights reserved.');
});

test('product search data reports real availability', function () {
    $this->get('/p/desk-deal')->assertSee('schema.org/InStock', false);
    $this->variant->update(['stock_quantity' => 0]);
    $this->get('/p/desk-deal')->assertSee('schema.org/OutOfStock', false)->assertDontSee('schema.org/InStock', false);
    $this->variant->update(['manage_stock' => false]);
    $this->get('/p/desk-deal')->assertSee('schema.org/InStock', false);
});
