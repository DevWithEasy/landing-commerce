import type { Product } from '@/types';

export interface ComboColorOption {
    name: string;
    imageUrl: string;
}

export function resolveBlockProductIds(productIds?: number[], productId?: number): number[] {
    if (productIds && productIds.length > 0) {
        return productIds;
    }

    return productId ? [productId] : [];
}

export function getComboPackSize(prod?: Product | null): number {
    return Math.max(1, Number(prod?.combo_pack_size || 1));
}

export function isComboProduct(prod?: Product | null): boolean {
    return getComboPackSize(prod) > 1;
}

export function getProductFallbackImage(prod?: Product | null): string {
    return (
        prod?.primaryImage?.url ||
        prod?.primary_image?.url ||
        prod?.images?.[0]?.url ||
        (Array.isArray(prod?.combo_colors)
            ? prod?.combo_colors.find((c) => c?.image_url)?.image_url || ''
            : '') ||
        ''
    );
}

export function getComboColors(prod?: Product | null): ComboColorOption[] {
    if (!prod || !Array.isArray(prod.combo_colors)) {
        return [];
    }

    const fallbackImg = getProductFallbackImage(prod);

    return prod.combo_colors
        .filter((c) => c && c.name && c.name.trim().length > 0)
        .map((c) => ({
            name: c.name.trim(),
            imageUrl: c.image_url || fallbackImg,
        }));
}

export function getComboSizes(prod?: Product | null): string[] {
    if (!prod || !Array.isArray(prod.combo_sizes)) {
        return [];
    }

    return prod.combo_sizes.map((s) => String(s || '').trim()).filter(Boolean);
}

export function getComboSlotsForProduct(
    prod: Product,
    comboSlotsMap: Record<number, Array<ComboColorOption | null>>
): Array<ComboColorOption | null> {
    const size = getComboPackSize(prod);
    const existing = comboSlotsMap[prod.id];

    if (!existing) {
        return Array.from({ length: size }, () => null);
    }

    return Array.from({ length: size }, (_, idx) => existing[idx] ?? null);
}

export function getComboSizeForProduct(
    prod: Product,
    comboSizeMap: Record<number, string>
): string {
    if (comboSizeMap[prod.id] !== undefined) {
        return comboSizeMap[prod.id];
    }

    return getComboSizes(prod)[0] || '';
}

export function formatComboSummary(
    prod: Product,
    slots: Array<ComboColorOption | null>,
    sizeVal: string
): string | null {
    if (!isComboProduct(prod)) {
        return null;
    }

    const packSize = getComboPackSize(prod);
    const filled = slots
        .map((s, idx) => (s ? `[${idx + 1}] ${s.name}` : null))
        .filter(Boolean);

    if (filled.length === 0) {
        return null;
    }

    const sizePart = sizeVal ? ` | Size: ${sizeVal}` : '';

    return `${packSize} Pcs Combo — Colors: ${filled.join(', ')}${sizePart}`;
}
