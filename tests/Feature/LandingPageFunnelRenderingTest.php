<?php

declare(strict_types=1);

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->product = Product::create(['title' => 'Filter', 'slug' => 'render-funnel-filter', 'regular_price' => '100.00', 'status' => 'active']);
    $this->variant = ProductVariant::create(['product_id' => $this->product->id, 'sku' => 'RENDER-FUN', 'name' => 'Default', 'regular_price' => '100.00', 'sale_price' => '90.00', 'manage_stock' => true, 'stock_quantity' => 3]);
    $this->page = LandingPage::create(['title' => 'Campaign', 'slug' => 'render-funnel-campaign', 'status' => 'published', 'product_id' => $this->product->id]);
    $this->shipping = ShippingMethod::create(['name' => 'Allowed delivery', 'code' => 'allowed-render', 'rate' => '55.50', 'is_active' => true]);
    $this->other = ShippingMethod::create(['name' => 'Other delivery', 'code' => 'other-render', 'rate' => '99.00', 'is_active' => true]);
    $this->ast = ['version' => 1, 'settings' => ['primaryColor' => '#123456'], 'blocks' => [['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => []]]];
});

test('default checkout has no bump markup and retains global shipping without payment lookup', function () {
    DB::enableQueryLog();
    DB::flushQueryLog();
    $html = app(BlockRendererService::class)->renderAst($this->ast, ['landingPage' => $this->page, 'product' => $this->product]);
    $queries = collect(DB::getQueryLog())->pluck('query')->implode(' ');
    DB::disableQueryLog();
    expect($html)->toContain('Allowed delivery')->toContain('Other delivery')->not->toContain('data-funnel-order-bump')
        ->not->toContain('name="accept_order_bump"')->not->toContain('data-funnel-free-shipping')
        ->and(strtolower($queries))->not->toContain('payment_methods');
});

test('custom methods and bump use active allowlists with escaped text and batched lookups', function () {
    PaymentMethod::create(['name' => 'Cash', 'code' => 'cod', 'is_active' => true, 'requires_transaction_id' => false]);
    PaymentMethod::create(['name' => 'Mobile pay', 'code' => 'bkash', 'is_active' => true, 'requires_transaction_id' => true, 'instructions' => 'Use safe transfer']);
    PaymentMethod::create(['name' => 'Inactive method', 'code' => 'nagad', 'is_active' => false]);
    $this->page->update(['funnel_settings' => [
        'shipping_mode' => 'custom_methods', 'shipping_method_ids' => [$this->shipping->id],
        'payment_mode' => 'custom_methods', 'payment_method_codes' => ['cod', 'bkash', 'nagad'],
        'order_bump' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id, 'headline' => '<b>Extra</b>', 'offer_price' => '35.25'],
    ]]);
    DB::enableQueryLog();
    DB::flushQueryLog();
    $html = app(BlockRendererService::class)->renderAst($this->ast, ['landingPage' => $this->page->fresh(), 'product' => $this->product]);
    $queries = collect(DB::getQueryLog())->pluck('query')->all();
    DB::disableQueryLog();
    expect($html)->toContain('Allowed delivery')->not->toContain('Other delivery')->toContain('name="payment_method"')
        ->toContain('Mobile pay')->toContain('Transaction ID')->not->toContain('Inactive method')
        ->toContain('data-funnel-order-bump')->toContain('35.25')->toContain('Extra')->not->toContain('<b>Extra</b>');
    $paymentQueries = array_values(array_filter($queries, fn ($query) => str_contains(strtolower($query), 'payment_methods')));
    expect($paymentQueries)->toHaveCount(1)->and(strtolower($paymentQueries[0]))->toContain('union');
    $this->variant->update(['stock_quantity' => 0]);
    $html = app(BlockRendererService::class)->renderAst($this->ast, ['landingPage' => $this->page->fresh(), 'product' => $this->product]);
    expect($html)->not->toContain('data-funnel-order-bump');
});

test('free delivery renders without shipping radios and signed incomplete capture resolves page', function () {
    $this->page->update(['funnel_settings' => ['shipping_mode' => 'free', 'free_shipping_label' => 'Free <b>Delivery</b>']]);
    $html = app(BlockRendererService::class)->renderAst($this->ast, ['landingPage' => $this->page->fresh(), 'product' => $this->product]);
    expect($html)->toContain('data-funnel-free-shipping')->toContain('Free Delivery')->not->toContain('name="shipping_method_id"');
    $token = CheckoutFormToken::issue(CheckoutFieldDefinitions::defaults(), $this->page->id, 'block');
    $this->postJson('/checkout/incomplete', ['draft_token' => 'funnel_capture_12345', 'source' => 'landing_page', 'checkout_form' => $token, 'customer_name' => 'Rahim', 'customer_phone' => '01712345678'])->assertOk()->assertJson(['captured' => true]);
    expect(IncompleteOrder::where('draft_token', 'funnel_capture_12345')->firstOrFail()->landing_page_id)->toBe($this->page->id);
    $this->postJson('/checkout/incomplete', ['draft_token' => 'funnel_invalid_12345', 'source' => 'landing_page', 'checkout_form' => 'invalid', 'landing_page_id' => $this->page->id, 'customer_name' => 'Rahim', 'customer_phone' => '01712345679'])->assertOk();
    expect(IncompleteOrder::where('draft_token', 'funnel_invalid_12345')->firstOrFail()->landing_page_id)->toBeNull();
});

test('published landing page displays an enabled bump and omits it when disabled', function () {
    $revision = LandingPageRevision::create([
        'landing_page_id' => $this->page->id, 'revision_number' => 1, 'ast_content' => $this->ast,
    ]);
    $this->page->update(['published_revision_id' => $revision->id, 'funnel_settings' => [
        'order_bump' => ['enabled' => true, 'product_id' => $this->product->id, 'variant_id' => $this->variant->id, 'headline' => 'Campaign bonus', 'offer_price' => '35.25'],
    ]]);
    $this->get('/p/'.$this->page->slug)->assertOk()->assertSee('Campaign bonus')->assertSee('data-funnel-order-bump', false);
    $this->page->update(['funnel_settings' => null]);
    $this->get('/p/'.$this->page->slug)->assertOk()->assertDontSee('data-funnel-order-bump', false)->assertDontSee('name="accept_order_bump"', false);
});
