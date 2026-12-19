<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\Settings\Services\SettingsService;
use Database\Seeders\BangladeshGeographicSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(BangladeshGeographicSeeder::class);

    $this->superAdmin = User::factory()->create([
        'name' => 'Super Administrator',
        'email' => 'superadmin@landingcommerce.test',
        'role' => 'super_admin',
    ]);

    $this->storeManager = User::factory()->create([
        'name' => 'Store Manager',
        'email' => 'manager@landingcommerce.test',
        'role' => 'store_manager',
    ]);

    $this->fulfillmentAgent = User::factory()->create([
        'name' => 'Fulfillment Agent',
        'email' => 'agent@landingcommerce.test',
        'role' => 'fulfillment_agent',
    ]);

    $this->product = Product::create([
        'title' => 'Ergonomic Standing Desk',
        'slug' => 'ergonomic-standing-desk',
        'regular_price' => 18500.00,
        'sale_price' => 16500.00,
        'has_variants' => false,
        'status' => 'active',
    ]);

    $this->landingPage = LandingPage::create([
        'product_id' => $this->product->id,
        'title' => 'Standing Desk Campaign',
        'slug' => 'standing-desk-deal',
        'status' => 'draft',
    ]);
});

test('unauthenticated users cannot access visual page builder', function () {
    $response = $this->get("/admin/landing-pages/{$this->landingPage->id}/builder");
    $response->assertRedirect('/login');
});

test('fulfillment agents without landing page authorization receive HTTP 403', function () {
    $response = $this->actingAs($this->fulfillmentAgent)
        ->get("/admin/landing-pages/{$this->landingPage->id}/builder");

    $response->assertStatus(403);
});

test('super admin and store manager can access visual page builder with correct inertia props', function () {
    $response = $this->actingAs($this->storeManager)
        ->get("/admin/landing-pages/{$this->landingPage->id}/builder");

    $response->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->has('landingPage', fn (Assert $lp) => $lp
                ->where('id', $this->landingPage->id)
                ->where('title', 'Standing Desk Campaign')
                ->where('slug', 'standing-desk-deal')
                ->etc()
            )
            ->has('initialAst', fn (Assert $ast) => $ast
                ->has('version')
                ->has('blocks')
                ->etc()
            )
            ->has('blockDefinitions')
            ->has('products')
        );
});

test('builder preloads latest revision ast if available', function () {
    $customAst = [
        'version' => 1,
        'settings' => ['primaryColor' => '#2563eb'],
        'blocks' => [
            [
                'id' => 'custom_hero_1',
                'type' => 'HeroBlock',
                'props' => [
                    'headline' => 'Custom Preloaded Headline',
                    'ctaText' => 'Order Today',
                    'ctaTarget' => '#cod-checkout',
                ],
                'styles' => ['backgroundColor' => '#f1f5f9'],
            ],
        ],
    ];

    LandingPageRevision::create([
        'landing_page_id' => $this->landingPage->id,
        'revision_number' => 1,
        'ast_content' => $customAst,
        'created_by' => 'Store Manager',
    ]);

    $response = $this->actingAs($this->superAdmin)
        ->get("/admin/landing-pages/{$this->landingPage->id}/builder");

    $response->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->where('initialAst.blocks.0.props.headline', 'Custom Preloaded Headline')
        );
});

test('builder saves valid revision and increments revision number', function () {
    $astPayload = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'hero_new',
                'type' => 'HeroBlock',
                'props' => [
                    'headline' => 'Next Generation Standing Desk',
                    'subheadline' => 'Dual motor silent height adjustment with nationwide COD.',
                    'ctaText' => 'Shop Now',
                    'ctaTarget' => '#cod-checkout',
                ],
                'styles' => [
                    'backgroundColor' => '#0f172a',
                    'paddingTop' => '50px',
                ],
            ],
            [
                'id' => 'cod_new',
                'type' => 'CodCheckoutBlock',
                'props' => [
                    'productId' => $this->product->id,
                    'buttonText' => 'Order Desk Cash On Delivery',
                ],
            ],
        ],
    ];

    $response = $this->actingAs($this->superAdmin)->postJson(
        "/admin/landing-pages/{$this->landingPage->id}/revisions",
        ['ast' => $astPayload]
    );

    $response->assertStatus(201)
        ->assertJson([
            'success' => true,
            'message' => 'Draft revision #1 saved. Live content is unchanged until published.',
        ]);

    $this->assertDatabaseHas('landing_page_revisions', [
        'landing_page_id' => $this->landingPage->id,
        'revision_number' => 1,
        'created_by' => 'Super Administrator',
    ]);
});

test('builder rejects revision with invalid block type or malicious html', function () {
    $maliciousAst = [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'evil_1',
                'type' => 'HeroBlock',
                'props' => [
                    'headline' => 'Hacked <script>alert("xss")</script>',
                    'ctaText' => 'Click',
                    'ctaTarget' => 'javascript:steal()',
                ],
            ],
        ],
    ];

    $response = $this->actingAs($this->storeManager)->postJson(
        "/admin/landing-pages/{$this->landingPage->id}/revisions",
        ['ast' => $maliciousAst]
    );

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['blocks.0.props.headline']);
});

test('builder widget default primary colors inherit active storefront cta color even when legacy theme color is black', function () {
    $settings = app(SettingsService::class);
    $settings->set('theme.primary_color', '#000000', 'theme');
    $settings->saveStorefrontColors(['cta' => '#e11d48']);

    $response = $this->actingAs($this->superAdmin)
        ->get("/admin/landing-pages/{$this->landingPage->id}/builder");

    $response->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->where('initialAst.settings.primaryColor', '#e11d48')
            ->where('blockDefinitions.HeroBlock.defaultProps.buttonBgColor', '#e11d48')
            ->where('blockDefinitions.ButtonBlock.defaultProps.backgroundColor', '#e11d48')
            ->where('blockDefinitions.ProductsBlock.defaultProps.accentColor', '#e11d48')
            ->where('blockDefinitions.CodCheckoutBlock.defaultProps.buttonBgColor', '#e11d48')
            ->where('blockDefinitions.OfferBundleBlock.defaultProps.accentColor', '#e11d48')
            ->where('blockDefinitions.StepsTimelineBlock.defaultProps.accentColor', '#e11d48')
            ->where('blockDefinitions.StickyBarBlock.defaultStyles.buttonBgColor', '#e11d48')
        );
});

test('builder widget default primary colors fall back to storefront default cta color when no storefront override is saved', function () {
    $settings = app(SettingsService::class);
    $settings->set('theme.primary_color', '#000000', 'theme');

    $response = $this->actingAs($this->superAdmin)
        ->get("/admin/landing-pages/{$this->landingPage->id}/builder");

    $response->assertStatus(200)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->where('initialAst.settings.primaryColor', '#f96d16')
            ->where('blockDefinitions.ProductsBlock.defaultProps.accentColor', '#f96d16')
            ->where('blockDefinitions.ButtonBlock.defaultProps.backgroundColor', '#f96d16')
            ->where('blockDefinitions.HeroBlock.defaultProps.buttonBgColor', '#f96d16')
        );
});

test('checkout color defaults derive tints and focus ring from the storefront primary', function () {
    $props = BlockRegistry::getDefaultProps('CodCheckoutBlock', '#e11d48');
    expect($props['accentColor'])->toBe('#e11d48')
        ->and($props['buttonBgColor'])->toBe('#e11d48')
        ->and($props['inputFocusRingColor'])->toBe('rgba(225, 29, 72, 0.18)')
        ->and($props['productCardSelectedBgColor'])->toBe('#fdedf0')
        ->and($props['shippingBgColor'])->toBe('#fdedf0');

    $short = BlockRegistry::getDefaultProps('CodCheckoutBlock', '#f00');
    expect($short['inputFocusRingColor'])->toBe('rgba(255, 0, 0, 0.18)');
});

test('all themed widgets derive tints, borders, and badge colors from active storefront cta color', function () {
    $themeColor = '#2563eb';

    $hero = BlockRegistry::getDefaultProps('HeroBlock', $themeColor);
    $countdown = BlockRegistry::getDefaultProps('CountdownTimerBlock', $themeColor);
    $guarantee = BlockRegistry::getDefaultProps('GuaranteeBannerBlock', $themeColor);
    $featureList = BlockRegistry::getDefaultProps('FeatureBadgeListBlock', $themeColor);
    $whatsApp = BlockRegistry::getDefaultProps('WhatsAppCallCtaBlock', $themeColor);
    $html = BlockRegistry::getDefaultProps('HtmlBlock', $themeColor);

    expect($hero['badgeTextColor'])->toBe($themeColor)
        ->and($hero['badgeBgColor'])->not->toBe('#dbeafe')
        ->and($countdown['accentColor'])->toBe($themeColor)
        ->and($countdown['sectionBgColor'])->not->toBe('#fff1f2')
        ->and($countdown['borderColor'])->not->toBe('#fecdd3')
        ->and($countdown['labelColor'])->not->toBe('#9f1239')
        ->and($guarantee['accentColor'])->toBe($themeColor)
        ->and($guarantee['bgColor'])->not->toBe('#ecfdf5')
        ->and($guarantee['borderColor'])->not->toBe('#a7f3d0')
        ->and($guarantee['titleColor'])->not->toBe('#064e3b')
        ->and($featureList['pillBgColor'])->not->toBe('#f0fdf4')
        ->and($whatsApp['bgColor'])->not->toBe('#f0fdf4')
        ->and($whatsApp['borderColor'])->not->toBe('#bbf7d0')
        ->and($html['html'])->toContain('custom-promo-btn')->not->toContain('bg-emerald-600')
        ->and($html['css'])->toContain('var(--lc-primary');
});

test('builder editor receives global theme font while leaving new page font free to inherit', function () {
    $settings = app(SettingsService::class);
    $settings->set('theme.font_family', 'Tiro Bangla, serif', 'theme');

    $freshPage = LandingPage::create([
        'title' => 'Font Check Page',
        'slug' => 'font-check-page',
        'status' => 'draft',
    ]);

    $this->actingAs($this->superAdmin)
        ->get("/admin/landing-pages/{$freshPage->id}/builder")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->where('themeTokens.bodyFont', 'Tiro Bangla, serif')
            ->where('initialAst.settings.fontFamily', '')
        );
});
