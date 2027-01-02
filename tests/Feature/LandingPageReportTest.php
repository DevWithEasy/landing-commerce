<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Models\LandingPageVisit;
use App\Modules\Tracking\Services\TrackingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia;

uses(RefreshDatabase::class);

const REPORT_BROWSER = ['User-Agent' => 'Mozilla/5.0 (Linux; Android 14; CUBOT X70) Chrome/130.0 Mobile Safari/537.36'];

beforeEach(function () {
    $this->admin = User::factory()->create(['role' => 'store_manager']);
    $this->product = Product::create(['title' => 'Desk', 'slug' => 'desk', 'regular_price' => 100, 'has_variants' => false, 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'name' => 'Default', 'sku' => 'DESK-1', 'regular_price' => 100, 'stock_quantity' => 50, 'manage_stock' => true]);
    $this->page = LandingPage::create(['product_id' => $this->product->id, 'title' => 'Deal', 'slug' => 'deal', 'status' => 'published', 'funnel_settings' => ['shipping_mode' => 'free']]);
    $revision = LandingPageRevision::create(['landing_page_id' => $this->page->id, 'revision_number' => 1, 'ast_content' => ['version' => 1, 'blocks' => [['id' => 't', 'type' => 'TextBlock', 'props' => ['content' => 'Hi'], 'styles' => []]]]]);
    $this->page->update(['published_revision_id' => $revision->id]);
    $this->order = fn (string $key) => [
        'customer_name' => 'Karim Uddin', 'customer_phone' => '01711111111', 'delivery_address' => 'Dhaka', 'district' => 'Dhaka',
        'idempotency_key' => $key, 'items' => [['variant_id' => $this->variant->id, 'quantity' => 1]],
        'checkout_form' => CheckoutFormToken::issue(app(CheckoutFields::class)->global(), $this->page->id, 'checkout-1'),
    ];
});

test('visits are counted once a day per browser and leave out bots, prefetches and staff', function () {
    $first = $this->withHeaders(REPORT_BROWSER)->get('/p/deal?utm_source=Facebook&utm_campaign=eid')->assertOk();
    $seen = $first->getCookie("lc_seen_{$this->page->id}")->getValue();
    $campaign = $first->getCookie('lc_campaign')->getValue();
    $this->withCookies(["lc_seen_{$this->page->id}" => $seen, 'lc_campaign' => $campaign])->get('/p/deal')->assertOk();

    $this->get('/p/deal', ['User-Agent' => 'facebookexternalhit/1.1']);
    $this->get('/p/deal', ['Sec-Purpose' => 'prefetch;prerender']);
    $this->actingAs($this->admin)->get('/p/deal')->assertOk();

    $row = LandingPageVisit::sole();
    expect($row->only(['source', 'views', 'visitors', 'variant']))->toBe(['source' => 'facebook', 'views' => 2, 'visitors' => 1, 'variant' => '']);
});

test('made-up sources cannot grow the visit table without limit', function () {
    foreach (range(1, 53) as $number) {
        LandingPageVisit::create(['landing_page_id' => $this->page->id, 'visit_date' => now('Asia/Dhaka')->toDateString(), 'variant' => '', 'source' => "s{$number}", 'views' => 1, 'visitors' => 1]);
    }
    $this->withHeaders(REPORT_BROWSER)->get('/p/deal?utm_source=brand-new')->assertOk();
    expect(LandingPageVisit::where('source', 'brand-new')->exists())->toBeFalse()
        ->and(LandingPageVisit::where('source', 'other')->exists())->toBeTrue();
});

test('an order remembers its campaign and only staff can see it', function () {
    $campaign = $this->withHeaders(REPORT_BROWSER)->get('/p/deal?fbclid=IwAR0abc&utm_campaign=%3Cb%3Eeid')->getCookie('lc_campaign')->getValue();
    $response = $this->withCredentials()->withCookie('lc_campaign', $campaign)->postJson('/checkout/cod', ($this->order)('attr-1'))->assertCreated();
    expect($response->json('order'))->not->toHaveKey('attribution')->not->toHaveKey('traffic_source')->not->toHaveKey('landing_page');

    $order = Order::sole();
    expect($order->traffic_source)->toBe('facebook')->and($order->attribution['utm_campaign'])->toBe('beid');
    $this->actingAs($this->admin)->getJson("/admin/orders/{$order->id}")->assertJsonPath('order.attribution.utm_campaign', 'beid');
});

test('the report compares orders with visits by day, source and campaign', function () {
    $this->travelTo('2027-01-10 19:00:00'); // 01:00 on the 11th in Dhaka
    LandingPageVisit::create(['landing_page_id' => $this->page->id, 'visit_date' => '2027-01-11', 'source' => 'facebook', 'views' => 60, 'visitors' => 40]);
    $order = function (string $number, string $status, ?string $source, string $at) {
        $model = Order::create(['order_number' => $number, 'idempotency_key' => $number, 'landing_page_id' => $this->page->id, 'customer_name' => 'A', 'customer_phone' => '01700000000', 'delivery_address' => 'D', 'district' => 'D', 'subtotal' => '100.10', 'shipping_fee' => 0, 'discount' => 0, 'total' => '100.10', 'status' => $status, 'traffic_source' => $source, 'attribution' => $source ? ['source' => $source, 'utm_campaign' => 'eid'] : null]);
        $model->forceFill(['created_at' => $at])->save();
    };
    $order('A', 'pending', 'facebook', '2027-01-10 18:30:00');
    $order('B', 'cancelled', 'facebook', '2027-01-10 18:40:00');
    $order('C', 'pending', null, '2027-01-08 10:00:00'); // before counting began

    $this->actingAs($this->admin)->get("/admin/landing-pages/{$this->page->id}/report?days=7")->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/LandingPages/Report')
            ->where('report.total', ['views' => 60, 'visitors' => 40, 'orders' => 3, 'revenue' => '200.20', 'conversion' => 5])
            ->has('report.daily', 7)
            ->where('report.daily.6.date', '2027-01-11')->where('report.daily.6.orders', 2)
            ->where('report.sources.0.source', 'facebook')->where('report.sources.0.revenue', '100.10')
            ->where('report.sources.1.source', 'direct')
            ->where('report.campaigns.0.orders', 2));
    $this->actingAs(User::factory()->create(['role' => 'fulfillment_agent']))->get("/admin/landing-pages/{$this->page->id}/report")->assertForbidden();
});

test('a new order is reported to Meta once, hashed and without exposing the token', function () {
    app(TrackingService::class)->updateGlobalSettings(['meta_pixel' => ['enabled' => true, 'pixel_id' => '111111111111111', 'access_token' => 'secret-token', 'test_event_code' => 'TEST1'], 'target_mode' => 'all']);
    Http::fake(['graph.facebook.com/*' => Http::response(['error' => ['code' => 190, 'message' => 'bad secret-token']], 400)]);
    Log::spy();
    $send = fn () => $this->withHeaders(REPORT_BROWSER)->withCredentials()->withUnencryptedCookie('_fbp', 'fb.1.1700000000000.123')->postJson('/checkout/cod', ($this->order)('capi-1'));
    $send()->assertCreated();
    $send()->assertOk();

    Http::assertSentCount(1);
    Http::assertSent(function (ClientRequest $request) {
        $event = $request['data'][0];

        return $request->url() === 'https://graph.facebook.com/v24.0/111111111111111/events'
            && $request['access_token'] === 'secret-token' && $request['test_event_code'] === 'TEST1'
            && $event['event_name'] === 'Purchase' && $event['event_id'] === Order::sole()->order_number
            && $event['user_data']['ph'] === hash('sha256', '8801711111111') && $event['user_data']['fn'] === hash('sha256', 'karim')
            && $event['user_data']['fbp'] === 'fb.1.1700000000000.123'
            && $event['custom_data']['content_ids'] === [(string) $this->variant->id] && (float) $event['custom_data']['value'] === 100.0
            && ! str_contains($request->body(), '01711111111') && ! str_contains($request->body(), 'Karim');
    });
    Log::shouldHaveReceived('warning')->once()->withArgs(fn (string $message, array $context) => ! str_contains((string) json_encode($context), 'secret-token'));
});

test('nothing is sent to Meta without a token', function () {
    app(TrackingService::class)->updateGlobalSettings(['meta_pixel' => ['enabled' => true, 'pixel_id' => '111111111111111'], 'target_mode' => 'all']);
    Http::fake();
    $this->postJson('/checkout/cod', ($this->order)('capi-2'))->assertCreated();
    Http::assertNothingSent();
});

test('a landing page view reports the same variant id and price as checkout', function () {
    app(TrackingService::class)->updateGlobalSettings(['meta_pixel' => ['enabled' => true, 'pixel_id' => '111111111111111'], 'target_mode' => 'all']);
    $this->product->update(['has_variants' => true]);
    $this->variant->update(['regular_price' => 80]);
    ProductVariant::whereKey($this->variant->id)->update(['id' => 901]);

    $this->get('/p/deal')->assertOk()->assertSee("content_ids: ['901']", false)->assertSee('value: 80', false);
});
