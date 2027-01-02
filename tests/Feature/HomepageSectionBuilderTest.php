<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Orders\Models\Order;
use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Actions\UndoIndustryThemePresetAction;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\IndustryThemePresets;
use App\Modules\Settings\Support\StorefrontCustomizerConfig;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function homepageBuilderProduct(string $title, array $attributes = []): Product
{
    return Product::create(['title' => $title, 'slug' => str($title)->slug()->value(), 'regular_price' => 1000, 'status' => 'active', ...$attributes]);
}

/** @param list<array<string, mixed>> $added */
function homepageWithSections(array $added): array
{
    $home = app(SettingsService::class)->getHomepageConfig();
    $home['sections'] = [...$added, ...$home['sections']];

    return $home;
}

function saveHomepageSections(array $added): void
{
    app(SettingsService::class)->set('storefront.homepage_config', json_encode(homepageWithSections($added)), 'appearance');
}

function homepageBuilderAdmin(): User
{
    return User::factory()->create(['role' => 'super_admin']);
}

test('a merchant can add the same kind of section several times and the order is kept', function () {
    $category = Category::create(['name' => 'Watches', 'slug' => 'watches', 'is_active' => true]);
    $home = homepageWithSections([
        ['key' => 'products', 'id' => 'sec-1', 'enabled' => true, 'title' => '<b>Deals</b>', 'layout' => 'carousel', 'source' => 'on_sale', 'limit' => 12],
        ['key' => 'products', 'id' => 'sec-2', 'enabled' => true, 'title' => '', 'layout' => 'price_list', 'source' => 'category', 'category_id' => $category->id, 'limit' => 6],
        ['key' => 'image_banner', 'id' => 'sec-3', 'enabled' => true, 'title' => 'Eid', 'layout' => 'split', 'image_url' => '/storage/eid.webp', 'link_url' => '/shop'],
    ]);
    $this->actingAs(homepageBuilderAdmin())->post('/admin/appearance/storefront', ['section' => 'homepage', 'homepageConfig' => $home])->assertSessionHasNoErrors();

    $sections = app(SettingsService::class)->getHomepageConfig()['sections'];
    expect($sections)->toHaveCount(10)
        ->and(array_column(array_slice($sections, 0, 3), 'id'))->toBe(['sec-1', 'sec-2', 'sec-3'])
        ->and($sections[0])->toMatchArray(['title' => 'Deals', 'layout' => 'carousel', 'source' => 'on_sale', 'limit' => 12])
        ->and($sections[1]['category_id'])->toBe($category->id)
        ->and($sections[2])->toMatchArray(['image_url' => '/storage/eid.webp', 'link_url' => '/shop', 'layout' => 'split'])->not->toHaveKey('source');
});

test('unsafe or incomplete sections are refused with an error on the right field', function (array $section, string $field) {
    $home = homepageWithSections([$section]);
    $this->actingAs(homepageBuilderAdmin())->post('/admin/appearance/storefront', ['section' => 'homepage', 'homepageConfig' => $home])
        ->assertSessionHasErrors("homepageConfig.sections.0.{$field}");
    expect(app(SettingsService::class)->has('storefront.homepage_config'))->toBeFalse();
})->with([
    'script link' => [['key' => 'image_banner', 'id' => 'a', 'enabled' => true, 'link_url' => 'javascript:alert(1)'], 'link_url'],
    'svg image' => [['key' => 'image_banner', 'id' => 'a', 'enabled' => true, 'image_url' => '/storage/a.svg'], 'image_url'],
    'no category chosen' => [['key' => 'products', 'id' => 'a', 'enabled' => true, 'source' => 'category', 'category_id' => null], 'category_id'],
    'unknown layout' => [['key' => 'products', 'id' => 'a', 'enabled' => true, 'layout' => 'aisles'], 'layout'],
    'unknown source' => [['key' => 'products', 'id' => 'a', 'enabled' => true, 'source' => 'everything'], 'source'],
    'huge limit' => [['key' => 'products', 'id' => 'a', 'enabled' => true, 'limit' => 5000], 'limit'],
    'missing id' => [['key' => 'products', 'enabled' => true], 'id'],
    'unknown kind' => [['key' => 'raw_html', 'id' => 'a', 'enabled' => true], 'key'],
]);

test('stored sections are cleaned even when the saved data was tampered with', function () {
    $many = array_map(fn (int $i): array => ['key' => 'products', 'id' => "s{$i}", 'layout' => 'bad', 'source' => [], 'limit' => '999', 'category_id' => '-4'], range(1, 30));
    $sections = StorefrontCustomizerConfig::sanitizeHomepageConfig(['sections' => [
        ['key' => 'image_banner', 'id' => 'b', 'link_url' => 'javascript:alert(1)', 'image_url' => 'data:text/html,x'],
        ['key' => 'image_banner', 'id' => 'b'], ['key' => 'products', 'id' => '<script>'], ['key' => 'new_arrivals', 'layout' => 'aisles'], ...$many,
    ]])['sections'];
    $added = collect($sections)->whereNotNull('id');
    expect($added)->toHaveCount(12)->and($added->first())->toMatchArray(['link_url' => '', 'image_url' => '', 'layout' => 'boxed'])
        ->and($added->last())->toMatchArray(['layout' => 'grid', 'source' => 'latest', 'limit' => 8, 'category_id' => null])
        ->and(collect($sections)->firstWhere('key', 'new_arrivals')['layout'])->toBe('grid');
});

test('each added product section gets its own products and hidden ones load nothing', function () {
    $parent = Category::create(['name' => 'Grocery', 'slug' => 'grocery', 'is_active' => true]);
    $child = Category::create(['name' => 'Rice', 'slug' => 'rice', 'is_active' => true, 'parent_id' => $parent->id]);
    $sale = homepageBuilderProduct('On sale', ['sale_price' => 700]);
    $rice = homepageBuilderProduct('Rice bag');
    $rice->categories()->attach($child->id);
    homepageBuilderProduct('Draft sale', ['sale_price' => 500, 'status' => 'draft']);
    $section = fn (string $id, string $source, array $more = []): array => ['key' => 'products', 'id' => $id, 'enabled' => true, 'title' => '', 'subtitle' => '', 'view_all_label' => '', 'layout' => 'grid', 'source' => $source, 'limit' => 4, ...$more];
    saveHomepageSections([$section('sale', 'on_sale'), $section('family', 'category', ['category_id' => $parent->id]), $section('off', 'latest', ['enabled' => false])]);

    $this->get('/')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->has('sectionProducts', 2)
        ->has('sectionProducts.sale', 1)->where('sectionProducts.sale.0.id', $sale->id)
        ->has('sectionProducts.family', 1)->where('sectionProducts.family.0.id', $rice->id));
});

test('best selling counts real sales only', function () {
    $products = collect(['Slow', 'Fast', 'Cancelled'])->mapWithKeys(fn (string $title): array => [$title => homepageBuilderProduct($title)]);
    foreach (['Slow' => ['pending', 1], 'Fast' => ['delivered', 3], 'Cancelled' => ['cancelled', 50]] as $title => [$status, $quantity]) {
        $variant = $products[$title]->variants()->first() ?? $products[$title]->variants()->create(['name' => 'Default', 'sku' => "SKU-{$title}", 'regular_price' => 1000, 'stock_quantity' => 5]);
        $order = Order::create([
            'order_number' => "ORD-{$title}", 'idempotency_key' => "key-{$title}", 'customer_name' => 'Buyer', 'customer_phone' => '01700000000',
            'delivery_address' => 'Mirpur', 'district' => 'Dhaka', 'subtotal' => 1000, 'shipping_fee' => 0, 'discount' => 0, 'total' => 1000,
            'payment_method' => 'cod', 'payment_status' => 'unpaid', 'status' => $status,
        ]);
        DB::table('order_items')->insert(['order_id' => $order->id, 'product_id' => $products[$title]->id, 'variant_id' => $variant->id, 'product_title' => $title, 'variant_name' => 'Default', 'unit_price' => 1000, 'quantity' => $quantity, 'total_price' => 1000 * $quantity]);
    }
    saveHomepageSections([['key' => 'products', 'id' => 'best', 'enabled' => true, 'title' => '', 'subtitle' => '', 'view_all_label' => '', 'layout' => 'grid', 'source' => 'best_selling', 'category_id' => null, 'limit' => 4]]);

    $this->get('/')->assertInertia(fn (Assert $page) => $page->has('sectionProducts.best', 2)
        ->where('sectionProducts.best.0.id', $products['Fast']->id)->where('sectionProducts.best.0.title', 'Fast')
        ->where('sectionProducts.best.1.id', $products['Slow']->id));
});

test('every preset has a homepage of its own: another first screen, category strip and order', function () {
    $settings = app(SettingsService::class);
    $shape = [];
    foreach (IndustryThemePresets::ids() as $id) {
        app(ApplyIndustryThemePresetAction::class)->execute($id);
        $home = $settings->getHomepageConfig();
        $shape[$id] = json_encode([$home['hero_layout'], $home['category_layout'], array_map(fn (array $s): array => [$s['key'], $s['layout'] ?? null], $home['sections'])]);
    }
    $homes = array_map(fn (string $json): array => json_decode($json, true), $shape);
    expect($shape)->toHaveCount(12)
        ->and(array_unique(array_column($homes, 0)))->toHaveCount(12)
        ->and(array_unique(array_column($homes, 1)))->toHaveCount(12);
    foreach ($homes as $id => [$hero, $category]) {
        // What the merchant sees in the gallery is what the shop gets: nothing was dropped by the allowlists.
        $preset = IndustryThemePresets::find($id);
        expect([$hero, $category])->toBe([$preset['homepage']['hero_layout'], $preset['homepage']['category_layout']]);
        foreach ($homes[$id][2] as [$key, $layout]) {
            if (isset($preset['homepage_layouts'][$key])) {
                expect($layout)->toBe($preset['homepage_layouts'][$key]);
            }
        }
    }
});

test('switching presets replaces untouched preset sections but keeps the ones a merchant added or edited', function () {
    $settings = app(SettingsService::class);
    $apply = app(ApplyIndustryThemePresetAction::class);
    $ids = fn (): array => collect($settings->getHomepageConfig()['sections'])->whereNotNull('id')->pluck('id')->all();
    saveHomepageSections([['key' => 'products', 'id' => 'mine', 'enabled' => true, 'title' => 'My picks', 'subtitle' => '', 'view_all_label' => '', 'layout' => 'grid', 'source' => 'latest', 'category_id' => null, 'limit' => 4]]);

    $apply->execute('freshmart_grocery');
    expect($ids())->toBe(['preset-freshmart-sale', 'mine']);
    $apply->execute('silicon_pc');
    expect($ids())->toBe(['preset-silicon-sale', 'mine']);

    $home = $settings->getHomepageConfig();
    $index = array_search('preset-silicon-sale', array_map(fn (array $s) => $s['id'] ?? null, $home['sections']), true);
    $home['sections'][$index]['title'] = 'Friday offers';
    $settings->set('storefront.homepage_config', json_encode($home), 'appearance');
    $apply->execute('silicon_pc');
    expect($ids())->toBe(['preset-silicon-sale', 'mine']);
    $apply->execute('noir_jewelry');
    expect($ids())->toBe(['preset-silicon-sale', 'mine'])
        ->and(collect($settings->getHomepageConfig()['sections'])->firstWhere('id', 'preset-silicon-sale')['title'])->toBe('Friday offers');
});

test('a preset can change only the layout or only the colors', function () {
    $settings = app(SettingsService::class);
    $admin = homepageBuilderAdmin();
    $freshmart = IndustryThemePresets::find('freshmart_grocery');
    $noir = IndustryThemePresets::find('noir_jewelry');
    $this->actingAs($admin)->post('/admin/appearance/presets/apply', ['preset_id' => 'freshmart_grocery'])->assertSessionHasNoErrors();
    $this->post('/admin/appearance/presets/apply', ['preset_id' => 'noir_jewelry', 'scope' => 'layout'])->assertSessionHasNoErrors();

    expect($settings->getHomepageConfig()['hero_layout'])->toBe('gallery_frame')
        ->and($settings->getHeaderConfig()['layout_preset'])->toBe($noir['header']['layout_preset'])
        ->and($settings->getProductCardConfig()['card_variant'])->toBe('editorial_minimal')
        ->and($settings->getStorefrontColors()['brand'])->toBe($freshmart['storefront_colors']['brand'])
        ->and($settings->getProductCardConfig()['colors']['button_bg'])->toBe($freshmart['product_card']['colors']['button_bg'])
        ->and($settings->get('theme.primary_color'))->toBe($freshmart['theme']['primary_color'])
        ->and($settings->has('storefront.active_theme_preset'))->toBeFalse();

    $this->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc', 'scope' => 'colors'])->assertSessionHasNoErrors();
    expect($settings->getHomepageConfig()['hero_layout'])->toBe('gallery_frame')
        ->and($settings->getStorefrontColors()['brand'])->toBe(IndustryThemePresets::find('silicon_pc')['storefront_colors']['brand']);
    expect(app(UndoIndustryThemePresetAction::class)->execute())->toBeTrue()
        ->and($settings->getStorefrontColors()['brand'])->toBe($freshmart['storefront_colors']['brand']);
    $this->post('/admin/appearance/presets/apply', ['preset_id' => 'silicon_pc', 'scope' => 'everything'])->assertSessionHasErrors('scope');
});
