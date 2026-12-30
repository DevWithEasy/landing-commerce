import type { Product, ProductVariant } from '@/types';

export interface ResolvedProductPrice {
    regular: number;
    sale: number | null;
    effective: number;
    discountPercent: number;
}

function toNumeric(value: string | number | null | undefined): number | null {
    if (value === null || value === undefined || value === '') return null;
    const parsed = typeof value === 'string' ? parseFloat(value) : value;
    return Number.isFinite(parsed) ? parsed : null;
}

export function isNonDefaultVariant(variant?: ProductVariant | null): boolean {
    if (!variant) return false;
    return (
        variant.name !== 'Default' ||
        Boolean(variant.attributes && Object.keys(variant.attributes).length > 0)
    );
}

export function pickDisplayVariant(product: Product): ProductVariant | undefined {
    const variants = product.variants || [];
    if (variants.length === 0) return undefined;
    const active = variants.filter((v) => !v.manage_stock || v.stock_quantity > 0);
    const pool = active.length > 0 ? active : variants;
    const real = pool.find((v) => isNonDefaultVariant(v));
    return real || pool[0];
}

export function resolveProductPrice(
    product: Product,
    variant?: ProductVariant | null
): ResolvedProductPrice {
    const isCombo = Math.max(1, Number(product.combo_pack_size || 1)) > 1;
    const productRegular = toNumeric(product.regular_price) ?? 0;
    const rawProductSale = toNumeric(product.sale_price);
    const productSale = rawProductSale !== null && rawProductSale >= 0 ? rawProductSale : null;

    if (!variant || isCombo || !product.has_variants) {
        const validSale = productSale !== null && productSale < productRegular ? productSale : null;
        const effective = validSale ?? productRegular;
        const discountPercent =
            validSale !== null && productRegular > 0
                ? Math.round(((productRegular - validSale) / productRegular) * 100)
                : 0;
        return { regular: productRegular, sale: validSale, effective, discountPercent };
    }

    const variantRegular = toNumeric(variant.regular_price) ?? productRegular;
    const rawVariantSale = toNumeric(variant.sale_price);
    const variantSale = rawVariantSale !== null && rawVariantSale >= 0 ? rawVariantSale : null;

    if (
        variant.name === 'Default' &&
        productRegular > 0 &&
        Math.abs(productRegular - variantRegular) > 0.001
    ) {
        const validSale = productSale !== null && productSale < productRegular ? productSale : null;
        const effective = validSale ?? productRegular;
        const discountPercent =
            validSale !== null && productRegular > 0
                ? Math.round(((productRegular - validSale) / productRegular) * 100)
                : 0;
        return { regular: productRegular, sale: validSale, effective, discountPercent };
    }

    // Mirrors ProductPricing::resolve(): only a variant at the product's own regular price inherits its sale price.
    const inheritsProductSale = Math.abs(productRegular - variantRegular) < 0.005;
    const candidateSale = variantSale ?? (inheritsProductSale ? productSale : null);
    const validSale = candidateSale !== null && candidateSale < variantRegular ? candidateSale : null;
    const effective = validSale ?? variantRegular;
    const discountPercent =
        validSale !== null && variantRegular > 0
            ? Math.round(((variantRegular - validSale) / variantRegular) * 100)
            : 0;

    return { regular: variantRegular, sale: validSale, effective, discountPercent };
}

export function resolveProductImageUrl(
    product?: Product | null,
    variant?: ProductVariant | null
): string {
    if (!product) return '';
    const fromVariant = variant?.images?.[0]?.thumb_url || variant?.images?.[0]?.url;
    if (fromVariant) return fromVariant;

    const primary = product.primaryImage?.url || product.primary_image?.url;
    if (primary) return primary;

    const sortedImages = [...(product.images || [])].sort(
        (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order
    );
    if (sortedImages[0]?.url) return sortedImages[0].url;

    const fromCombo = product.combo_colors?.find((c) => c && c.image_url)?.image_url;
    return fromCombo || '';
}
