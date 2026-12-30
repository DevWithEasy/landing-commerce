<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

use App\Modules\Catalog\Models\Product;

/** The merchant's own published products, used to illustrate presets in the admin. */
final class ThemePresetSamples
{
    /** @return array{products: list<array{title: string, image: string}>, pages: array<string, string|null>} */
    public static function get(): array
    {
        $products = Product::query()->active()
            ->with(['primaryImage', 'images', 'variants.images'])
            ->latest('created_at')->take(12)->get();
        $images = [];
        foreach ($products as $product) {
            $urls = collect([$product->primaryImage?->url])
                ->merge($product->images->pluck('url'))
                ->merge($product->variants->flatMap(fn ($variant) => $variant->images->pluck('url')))
                ->merge(collect($product->combo_colors ?? [])->pluck('image_url'));
            foreach ($urls as $url) {
                if (is_string($url) && $url !== '') {
                    $images[$url] ??= ['title' => (string) $product->title, 'image' => $url];
                }
            }
        }
        $slug = $products->first()?->slug;

        return [
            'products' => array_slice(array_values($images), 0, 5),
            'pages' => [
                'home' => '/',
                'shop' => '/shop',
                'product' => $slug === null ? null : '/product/'.rawurlencode($slug),
                'checkout' => $slug === null ? null : '/checkout/'.rawurlencode($slug),
            ],
        ];
    }
}
