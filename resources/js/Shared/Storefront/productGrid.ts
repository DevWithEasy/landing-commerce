import type { CSSProperties } from 'react';
import type { StorefrontProductCardConfig } from '@/types/storefront';
import { safeStorefrontColor } from './safeLinks';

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

const isLight = (hex: string): boolean => {
    const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, (digit) => digit + digit) : hex;
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16));
    return (r * 299 + g * 587 + b * 114) / 1000 > 150;
};

/**
 * Two identical solid buttons leave shoppers without a clear next step, so "Add to Cart" becomes a tinted
 * outline beside "Order Now". Stores that chose two different colours keep them.
 */
export function quietButtonStyle(background: string): CSSProperties {
    return {
        backgroundColor: `color-mix(in srgb, ${background} 8%, transparent)`,
        color: isLight(background) ? 'inherit' : background,
        border: `1px solid ${isLight(background) ? background : `color-mix(in srgb, ${background} 35%, transparent)`}`,
    };
}

export function cardButtonStyles(config: StorefrontProductCardConfig, dualButtons: boolean): { cart: CSSProperties; order: CSSProperties } {
    const cartBackground = safeStorefrontColor(config.colors.button_bg, '#f96d16');
    const orderBackground = safeStorefrontColor(config.colors.secondary_button_bg, '#f96d16');
    const style = (background: string, text: string): CSSProperties => config.button_style === 'outline'
        ? { backgroundColor: 'transparent', color: background, border: `1px solid ${background}` }
        : { backgroundColor: background, color: safeStorefrontColor(text, '#ffffff') };
    const sameLook = dualButtons && config.button_style !== 'outline' && cartBackground.toLowerCase() === orderBackground.toLowerCase();

    return {
        cart: sameLook ? quietButtonStyle(cartBackground) : style(cartBackground, config.colors.button_text),
        order: style(orderBackground, config.colors.secondary_button_text),
    };
}
