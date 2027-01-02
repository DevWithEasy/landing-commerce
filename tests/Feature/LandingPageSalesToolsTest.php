<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Services\OrderRateLimiter;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Models\LandingPageVisit;
use App\Modules\PageBuilder\Services\LandingPageExperiment;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Promotions\Models\Coupon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => 'store_manager']);
    $this->product = Product::create(['title' => 'Desk', 'slug' => 'desk', 'regular_price' => 100, 'has_variants' => false, 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'name' => 'Default', 'sku' => 'DESK-1', 'regular_price' => 100, 'stock_quantity' => 20, 'manage_stock' => true]);
    $this->makePage = function (string $slug, array $funnel = [], string $text = 'Hello'): LandingPage {
        $page = LandingPage::create(['product_id' => $this->product->id, 'title' => $slug, 'slug' => $slug, 'status' => 'published', 'funnel_settings' => ['shipping_mode' => 'free', ...$funnel]]);
        $revision = LandingPageRevision::create(['landing_page_id' => $page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => [
            ['id' => 't', 'type' => 'TextBlock', 'props' => ['content' => $text], 'styles' => []],
            ['id' => 'c', 'type' => 'CodCheckoutBlock', 'props' => ['productId' => $this->product->id, 'productIds' => [$this->product->id]], 'styles' => []],
        ]]]);
        $page->update(['published_revision_id' => $revision->id]);

        return $page;
    };
    $this->token = fn (?LandingPage $page) => CheckoutFormToken::issue(app(CheckoutFields::class)->global(), $page?->id, $page ? 'c' : null);
    $this->order = function (?LandingPage $page, string $key, array $extra = []) {
        app(OrderRateLimiter::class)->clear('127.0.0.1', $extra['customer_phone'] ?? '01711111111');

        return $this->withCredentials()->withHeaders(['User-Agent' => 'Mozilla/5.0 Chrome/130'])->postJson('/checkout/cod', [
            'customer_name' => 'Karim', 'customer_phone' => '01711111111', 'delivery_address' => 'Dhaka', 'district' => 'Dhaka', 'idempotency_key' => $key,
            'items' => [['variant_id' => $this->variant->id, 'quantity' => 2]], 'checkout_form' => ($this->token)($page), ...$extra,
        ]);
    };
});

test('a page is only public inside its schedule', function () {
    $page = ($this->makePage)('eid');
    $this->actingAs($this->admin)->put("/admin/landing-pages/{$page->id}", [
        'title' => 'eid', 'slug' => 'eid', 'status' => 'published', 'product_id' => $this->product->id,
        'publish_at' => '2027-03-01T06:00:00+06:00', 'unpublish_at' => '2027-03-05T00:00:00Z',
    ])->assertSessionHasNoErrors();
    auth()->logout();
    expect($page->fresh()->publish_at->toIso8601String())->toBe('2027-03-01T00:00:00+00:00');

    foreach (['2027-02-28 23:59:00' => false, '2027-03-01 00:01:00' => true, '2027-03-05 00:00:01' => false] as $time => $open) {
        $this->travelTo($time);
        cache()->forget('storefront_sitemap_xml');
        $this->get('/p/eid')->assertStatus($open ? 200 : 404);
        $this->get('/eid')->assertStatus($open ? 302 : 404);
        expect(str_contains($this->get('/sitemap.xml')->getContent(), '/p/eid'))->toBe($open);
    }
    $this->actingAs($this->admin)->get('/p/eid?preview=1')->assertOk();
    $this->put("/admin/landing-pages/{$page->id}", ['title' => 'eid', 'slug' => 'eid', 'publish_at' => '2027-03-05T00:00:00Z', 'unpublish_at' => '2027-03-01T00:00:00Z'])->assertSessionHasErrors('unpublish_at');
    // An edit that does not mention the schedule keeps it.
    $this->put("/admin/landing-pages/{$page->id}", ['title' => 'eid 2', 'slug' => 'eid'])->assertSessionHasNoErrors();
    expect($page->fresh()->unpublish_at)->not->toBeNull();
});

test('a coupon lowers the products price and its limits are enforced', function () {
    $page = ($this->makePage)('deal');
    $this->get('/p/deal')->assertOk()->assertDontSee('id="cod-coupon-input"', false);
    $coupon = Coupon::create(['code' => 'EID15', 'type' => 'percent', 'value' => '15.5', 'usage_limit' => 2, 'per_customer_limit' => 1, 'min_subtotal' => '150']);
    $this->get('/p/deal')->assertSee('id="cod-coupon-input"', false);

    ($this->order)($page, 'k0', ['coupon_code' => 'EID15', 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]]])->assertUnprocessable();
    ($this->order)($page, 'k1', ['coupon_code' => ' eid15 ', 'discount' => 199])->assertCreated();
    $order = Order::sole();
    expect($order->discount)->toBe('31.00')->and($order->total)->toBe('169.00')->and($order->coupon_code)->toBe('EID15')->and($coupon->fresh()->used_count)->toBe(1);

    ($this->order)($page, 'k1', ['coupon_code' => 'EID15'])->assertOk(); // retry
    ($this->order)($page, 'k2', ['coupon_code' => 'EID15'])->assertUnprocessable(); // same phone
    ($this->order)($page, 'k3', ['coupon_code' => 'EID15', 'customer_phone' => '01722222222'])->assertCreated();
    ($this->order)($page, 'k4', ['coupon_code' => 'EID15', 'customer_phone' => '01733333333'])->assertUnprocessable(); // used up
    expect(Order::count())->toBe(2)->and($this->variant->fresh()->stock_quantity)->toBe(16);

    $machine = app(OrderStateMachine::class);
    $machine->transition($order, 'cancelled');
    $machine->transition($order->fresh(), 'cancelled');
    expect($coupon->fresh()->used_count)->toBe(1);
    ($this->order)($page, 'k5', ['coupon_code' => 'EID15'])->assertCreated();
});

test('fixed and capped discounts never exceed the products or touch delivery', function () {
    Coupon::create(['code' => 'BIG', 'type' => 'fixed', 'value' => '5000']);
    Coupon::create(['code' => 'CAPPED', 'type' => 'percent', 'value' => '50', 'max_discount' => '40']);
    ($this->order)(null, 'f1', ['coupon_code' => 'BIG'])->assertCreated();
    ($this->order)(null, 'f2', ['coupon_code' => 'CAPPED'])->assertCreated();
    [$big, $capped] = Order::orderBy('id')->get();
    expect($big->discount)->toBe('200.00')->and($big->total)->toBe($big->shipping_fee)->and($capped->discount)->toBe('40.00');
});

test('checkout can preview a coupon but only where it works', function () {
    $page = ($this->makePage)('deal');
    $other = ($this->makePage)('other');
    Coupon::create(['code' => 'ONLYDEAL', 'type' => 'fixed', 'value' => '20', 'landing_page_id' => $page->id]);
    Coupon::create(['code' => 'OLD', 'type' => 'fixed', 'value' => '20', 'ends_at' => now()->subMinute()]);
    $preview = fn (string $code, ?LandingPage $at) => $this->postJson('/checkout/coupon', ['coupon_code' => $code, 'checkout_form' => ($this->token)($at)]);

    $preview('onlydeal', $page)->assertOk()->assertExactJson(['coupon' => ['code' => 'ONLYDEAL', 'type' => 'fixed', 'value' => '20.00', 'max_discount' => null, 'min_subtotal' => null]]);
    $preview('ONLYDEAL', $other)->assertUnprocessable();
    $preview('ONLYDEAL', null)->assertUnprocessable();
    $preview('OLD', $page)->assertUnprocessable();
    ($this->order)($other, 'p1', ['coupon_code' => 'ONLYDEAL'])->assertUnprocessable();
});

test('coupons are managed by staff who manage the catalog', function () {
    $data = ['code' => 'new10', 'type' => 'percent', 'value' => '10', 'is_active' => true, 'starts_at' => '2027-01-01T06:00:00+06:00'];
    $this->actingAs(User::factory()->create(['role' => 'fulfillment_agent']))->post('/admin/coupons', $data)->assertForbidden();
    $this->actingAs($this->admin)->post('/admin/coupons', $data)->assertSessionHasNoErrors();
    $coupon = Coupon::sole();
    expect($coupon->code)->toBe('NEW10')->and($coupon->starts_at->toDateTimeString())->toBe('2027-01-01 00:00:00');
    $this->post('/admin/coupons', $data)->assertSessionHasErrors('code');
    $this->put("/admin/coupons/{$coupon->id}", [...$data, 'value' => '101'])->assertSessionHasErrors('value');
    $this->put("/admin/coupons/{$coupon->id}", [...$data, 'value' => '20'])->assertSessionHasNoErrors();
    $this->get('/admin/coupons')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Coupons/Index')->where('coupons.data.0.value', '20.00'));
    $this->delete("/admin/coupons/{$coupon->id}");
    expect(Coupon::count())->toBe(0);
});

test('the thank-you offer is added once, by the buyer only', function () {
    $extra = Product::create(['title' => 'Lamp', 'slug' => 'lamp', 'regular_price' => 80, 'has_variants' => false, 'status' => 'active']);
    $lamp = ProductVariant::create(['product_id' => $extra->id, 'name' => 'Default', 'sku' => 'LAMP-1', 'regular_price' => 80, 'stock_quantity' => 1, 'manage_stock' => true]);
    $page = ($this->makePage)('deal', ['upsell' => ['enabled' => true, 'product_id' => $extra->id, 'variant_id' => $lamp->id, 'offer_price' => '49.50', 'headline' => 'Add a lamp']]);

    $this->post('/checkout/upsell')->assertForbidden();
    $number = ($this->order)($page, 'u1')->assertCreated()->json('order.order_number');
    $url = "/checkout/thank-you/{$number}";
    $this->get($url)->assertInertia(fn (AssertableInertia $view) => $view->where('upsell.offer_price', '49.50')->where('upsell.headline', 'Add a lamp'));
    $this->post('/checkout/upsell')->assertRedirect($url);
    $this->post('/checkout/upsell')->assertRedirect($url);

    $order = Order::with('items')->sole();
    expect($order->total)->toBe('249.50')->and($order->subtotal)->toBe('249.50')->and($order->items)->toHaveCount(2)->and($lamp->fresh()->stock_quantity)->toBe(0);
    $this->get($url)->assertInertia(fn (AssertableInertia $view) => $view->where('upsell', null));

    // Cancelling puts the extra product back too.
    app(OrderStateMachine::class)->transition($order, 'cancelled');
    expect($lamp->fresh()->stock_quantity)->toBe(1);

    // Another browser that knows the order number is not offered anything, and an old order is closed.
    $second = ($this->order)($page, 'u2')->json('order.order_number');
    $this->travel(31)->minutes();
    $this->post('/checkout/upsell')->assertSessionHasErrors('upsell');
    $this->travelBack();
    $this->flushSession();
    $this->get("/checkout/thank-you/{$second}")->assertInertia(fn (AssertableInertia $view) => $view->where('upsell', null));
});

test('saving the funnel without upsell fields keeps the saved upsell', function () {
    $page = ($this->makePage)('deal', ['upsell' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id]]);
    $payload = LandingPageFunnelConfig::defaults();
    unset($payload['upsell']);
    $this->actingAs($this->admin)->patchJson("/admin/landing-pages/{$page->id}/funnel", $payload)->assertOk();
    expect($page->fresh()->funnel_settings['upsell']['enabled'])->toBeTrue();
    $this->patchJson("/admin/landing-pages/{$page->id}/funnel", [...$payload, 'upsell' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => 999]])->assertJsonValidationErrors('upsell.variant_id');
    $this->patchJson("/admin/landing-pages/{$page->id}/funnel", [...$payload, 'upsell' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id, 'offer_price' => '101']])->assertJsonValidationErrors('upsell.offer_price');
});

test('an A/B test keeps each visitor on one page and compares the orders', function () {
    $a = ($this->makePage)('page-a', [], 'Version A');
    $b = ($this->makePage)('page-b', [], 'Version B');
    $url = "/admin/landing-pages/{$a->id}/ab-test";
    $this->actingAs($this->admin)->post($url, ['page_b_id' => $a->id, 'split' => 50])->assertSessionHasErrors('page_b_id');
    $this->post($url, ['page_b_id' => $b->id, 'split' => 90])->assertSessionHasNoErrors();
    $this->post("/admin/landing-pages/{$b->id}/ab-test", ['page_b_id' => $a->id, 'split' => 50])->assertSessionHasErrors('page_b_id');
    auth()->logout();

    $stamp = $a->fresh()->ab_started_at->getTimestamp();
    $visit = fn (string $variant) => $this->withHeaders(['User-Agent' => 'Mozilla/5.0 Chrome/130'])->withCookie("lc_ab_{$a->id}", "{$stamp}:{$variant}");
    $visit('a')->get('/p/page-a')->assertSee('Version A')->assertDontSee('Version B');
    $visit('b')->get('/p/page-a')->assertSee('Version B')->assertDontSee('Version A');
    ($this->order)($b, 'ab1')->assertCreated();
    expect(Order::sole()->landing_variant)->toBe('b')
        ->and(LandingPageVisit::orderBy('variant')->pluck('landing_page_id', 'variant')->all())->toBe(['a' => $a->id, 'b' => $b->id]);

    // A cookie from an earlier test is replaced by a new choice.
    $this->withCookie("lc_ab_{$a->id}", '1:b')->get('/p/page-a')->assertCookie("lc_ab_{$a->id}");

    $this->actingAs($this->admin)->get("/admin/landing-pages/{$a->id}/report")->assertInertia(fn (AssertableInertia $page) => $page
        ->where('experiment.running', true)->where('experiment.b.orders', 1)->where('experiment.b.revenue', '200.00')->where('experiment.a.orders', 0)->where('experiment.winner', null));
    $this->delete($url);
    auth()->logout();
    $visit('b')->get('/p/page-a')->assertSee('Version A');
});

test('a winner is only named when the difference is unlikely to be chance', function () {
    expect(LandingPageExperiment::winner(1000, 20, 1000, 60))->toBe('b')
        ->and(LandingPageExperiment::winner(1000, 60, 1000, 20))->toBe('a')
        ->and(LandingPageExperiment::winner(1000, 30, 1000, 34))->toBeNull()
        ->and(LandingPageExperiment::winner(50, 0, 50, 20))->toBeNull()
        ->and(LandingPageExperiment::winner(0, 0, 0, 0))->toBeNull();
});
