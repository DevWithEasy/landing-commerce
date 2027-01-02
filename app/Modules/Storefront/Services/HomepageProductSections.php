<?php

declare(strict_types=1);

namespace App\Modules\Storefront\Services;

use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

/** Loads the products of the sections a merchant added to the homepage. */
final class HomepageProductSections
{
    /** Orders in these statuses do not count as sales. */
    private const NOT_SOLD = ['cancelled', 'returned', 'spam'];

    /**
     * @param  list<array<string, mixed>>  $sections
     * @return object Products keyed by section id; always an object in JSON, even when empty.
     */
    public function load(array $sections): object
    {
        $loaded = [];
        $results = [];
        foreach ($sections as $section) {
            if ($section['key'] !== 'products' || ! $section['enabled']) {
                continue;
            }
            $signature = $section['source'].':'.($section['source'] === 'category' ? $section['category_id'] : '').':'.$section['limit'];
            $results[$section['id']] = $loaded[$signature] ??= $this->products($section['source'], $section['category_id'], $section['limit']);
        }

        return (object) $results;
    }

    /** @return Collection<int, Product> */
    private function products(string $source, ?int $categoryId, int $limit): Collection
    {
        $query = Product::query()->active()
            ->with(['primaryImage', 'images', 'categories:id,name,slug', 'variants' => fn ($variants) => $variants->with('images')->orderBy('id')])
            ->take($limit);

        if ($source === 'on_sale') {
            $query->where(fn (Builder $sale) => $sale
                ->where(fn (Builder $product) => $product->whereNotNull('sale_price')->whereColumn('sale_price', '<', 'regular_price'))
                ->orWhereHas('variants', fn (Builder $variant) => $variant->whereNotNull('sale_price')->whereColumn('sale_price', '<', 'regular_price')));
        } elseif ($source === 'category') {
            $familyIds = Category::query()->active()
                ->where(fn (Builder $family) => $family->where('id', $categoryId)->orWhere('parent_id', $categoryId))->pluck('id');
            $query->whereHas('categories', fn (Builder $category) => $category->whereIn('categories.id', $familyIds));
        } elseif ($source === 'best_selling') {
            $sold = DB::table('order_items')->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->whereNotIn('orders.status', self::NOT_SOLD)
                ->groupBy('order_items.product_id')
                ->select('order_items.product_id')->selectRaw('SUM(order_items.quantity) as sold');

            return $query->select('products.*')->joinSub($sold, 'sales', 'sales.product_id', '=', 'products.id')
                ->orderByDesc('sales.sold')->orderByDesc('products.id')->get();
        }

        return $query->latest('created_at')->latest('id')->get();
    }
}
