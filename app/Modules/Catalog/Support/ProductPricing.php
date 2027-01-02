<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Support;

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;

class ProductPricing
{
    /**
     * Resolve consistent regular, sale, and effective unit prices across
     * product cards, product detail pages, cart items, and checkout.
     *
     * @return array{regular: float, sale: float|null, effective: float}
     */
    public static function resolve(Product $product, ?ProductVariant $variant = null): array
    {
        $isCombo = (int) ($product->combo_pack_size ?: 1) > 1;
        $productRegular = (float) $product->regular_price;
        $productSale = self::normalizeSale($product->sale_price);

        if ($variant === null || $isCombo || ! $product->has_variants) {
            $effective = ($productSale !== null && $productSale < $productRegular)
                ? $productSale
                : $productRegular;

            return [
                'regular' => $productRegular,
                'sale' => ($productSale !== null && $productSale < $productRegular) ? $productSale : null,
                'effective' => $effective,
            ];
        }

        $variantRegular = (float) $variant->regular_price;
        $variantSale = self::normalizeSale($variant->sale_price);

        // If a non-variant single Default row drifted out of sync with the parent product price, prefer the product price.
        if ($variant->name === 'Default' && ! $product->has_variants && $productRegular > 0 && abs($productRegular - $variantRegular) > 0.001) {
            $effective = ($productSale !== null && $productSale < $productRegular)
                ? $productSale
                : $productRegular;

            return [
                'regular' => $productRegular,
                'sale' => ($productSale !== null && $productSale < $productRegular) ? $productSale : null,
                'effective' => $effective,
            ];
        }

        // The product sale price was set against the product's own regular price, so a variant may only
        // inherit it when it sells at that same regular price (a 5 kg pack must not get the 1 kg offer).
        $inheritsProductSale = abs($productRegular - $variantRegular) < 0.005;
        $resolvedSale = $variantSale ?? ($inheritsProductSale ? $productSale : null);
        $validSale = ($resolvedSale !== null && $resolvedSale < $variantRegular) ? $resolvedSale : null;

        return [
            'regular' => $variantRegular,
            'sale' => $validSale,
            'effective' => $validSale ?? $variantRegular,
        ];
    }

    private static function normalizeSale(mixed $raw): ?float
    {
        if ($raw === null || $raw === '') {
            return null;
        }

        $num = (float) $raw;

        return $num > 0 ? $num : null;
    }
}
