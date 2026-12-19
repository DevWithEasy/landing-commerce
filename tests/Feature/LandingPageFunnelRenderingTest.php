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

test('funnel settings control widget-driven checkout and multi-product checkbox vs single radio selection', function () {
    $secondProduct = Product::create([
        'title' => 'Free Ship Bundle',
        'slug' => 'render-funnel-bundle',
        'regular_price' => '250.00',
        'is_free_shipping' => true,
        'status' => 'active',
    ]);
    ProductVariant::create([
        'product_id' => $secondProduct->id,
        'sku' => 'RENDER-FREE',
        'name' => 'Default',
        'regular_price' => '250.00',
        'manage_stock' => false,
    ]);

    $this->page->update([
        'product_ids' => [$this->product->id, $secondProduct->id],
        'funnel_settings' => [
            'checkout_product_source' => 'widgets',
            'product_selection_mode' => 'multiple',
        ],
    ]);

    $ast = [
        'version' => 1,
        'settings' => ['primaryColor' => '#123456'],
        'blocks' => [
            ['id' => 'selector', 'type' => 'ProductSelectorBlock', 'props' => ['productIds' => [$this->product->id, $secondProduct->id], 'selectionMode' => 'single']],
            ['id' => 'products', 'type' => 'ProductsBlock', 'props' => ['source' => 'manual', 'productIds' => [$secondProduct->id]]],
            ['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => ['productIds' => [$this->product->id, $secondProduct->id], 'usePredefinedProducts' => true, 'selectionMode' => 'single']],
        ],
    ];

    $html = app(BlockRendererService::class)->renderAst($ast, ['landingPage' => $this->page->fresh(), 'product' => $this->product]);

    expect($html)
        ->toContain('data-selection-mode="multiple"')
        ->toContain('class="ps-card-checkbox-btn')
        ->toContain('id="ps-multi-summary-bar"')
        ->toContain('data-is-free-shipping="1"')
        ->toContain('data-use-predefined="0"')
        ->not->toContain('data-lc-el="product-card"');

    // Now switch funnel to linked pre-loaded + single radio mode even when checkout block had widgets/multiple
    $this->page->update([
        'funnel_settings' => [
            'checkout_product_source' => 'linked',
            'product_selection_mode' => 'single',
        ],
    ]);
    $astOverride = [
        'version' => 1,
        'settings' => ['primaryColor' => '#123456'],
        'blocks' => [
            ['id' => 'selector', 'type' => 'ProductSelectorBlock', 'props' => ['productIds' => [$this->product->id, $secondProduct->id], 'selectionMode' => 'multiple']],
            ['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => ['productIds' => [$this->product->id, $secondProduct->id], 'usePredefinedProducts' => false, 'selectionMode' => 'multiple']],
        ],
    ];

    $overrideHtml = app(BlockRendererService::class)->renderAst($astOverride, ['landingPage' => $this->page->fresh(), 'product' => $this->product]);

    expect($overrideHtml)
        ->toContain('data-selection-mode="single"')
        ->toContain('data-use-predefined="1"')
        ->toContain('data-lc-el="product-card"')
        ->toContain('type="radio" name="cod_radio_product"')
        ->not->toContain('class="ps-card-checkbox-btn');
});

test('non-preselected checkout hides form behind an empty product jump card until product selection', function () {
    $ast = [
        'version' => 1,
        'blocks' => [
            ['id' => 'products', 'type' => 'ProductsBlock', 'props' => ['source' => 'manual', 'productIds' => [$this->product->id]]],
            ['id' => 'checkout', 'type' => 'CodCheckoutBlock', 'props' => [
                'usePredefinedProducts' => false,
                'emptyTitle' => 'প্রথমে পণ্য পছন্দ করুন',
                'emptyProductMessage' => 'উপর থেকে একটি পণ্য বেছে নিন',
                'emptyActionText' => 'পণ্য দেখুন ↑',
                'productSectionTarget' => '#products',
            ]],
        ],
    ];

    $html = app(BlockRendererService::class)->renderAst($ast, ['landingPage' => $this->page, 'product' => $this->product]);

    expect($html)
        ->toContain('data-lc-product-source="1"')
        ->toContain('data-lc-el="empty-checkout"')
        ->toContain('প্রথমে পণ্য পছন্দ করুন')
        ->toContain('উপর থেকে একটি পণ্য বেছে নিন')
        ->toContain('পণ্য দেখুন ↑')
        ->toContain('data-scroll-target="#products"')
        ->toMatch('/id="cod-checkout-empty-state"[^>]*class="rounded-2xl/')
        ->toMatch('/id="cod-checkout-form-body"\s+class="hidden\s+space-y-6"/');
});
