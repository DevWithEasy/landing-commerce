import type { StorefrontProductCardConfig } from '@/types/storefront';

/** Statically enumerated Tailwind classes keep all responsive variants in the production build. */
export function productGridClasses(config: StorefrontProductCardConfig | null | undefined, legacy: string): string {
    if (!config) return legacy;
    const mobile = config.mobile_columns === 1 ? 'grid-cols-1' : 'grid-cols-2';
    const desktop = config.desktop_columns === 3 ? 'lg:grid-cols-3' : config.desktop_columns === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4';
    return `grid ${mobile} sm:grid-cols-3 ${desktop} gap-4 sm:gap-5`;
}

/** Statically enumerated classes for ProductCard & VariantProductCard dual-button row layout. */
export function cardButtonContainerClasses(config: StorefrontProductCardConfig | null | undefined, dualButtons: boolean): string {
    if (!dualButtons) {
        return 'mt-auto grid w-full grid-cols-1 gap-1.5';
    }
    const mobile = config?.mobile_button_layout === 'same_row' ? 'grid-cols-2' : 'grid-cols-1';
    const desktop = config?.desktop_button_layout === 'two_rows' ? 'md:grid-cols-1' : 'md:grid-cols-2';
    return `mt-auto grid w-full gap-1.5 ${mobile} ${desktop}`;
}
