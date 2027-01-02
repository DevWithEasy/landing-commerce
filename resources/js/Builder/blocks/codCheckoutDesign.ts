import type { CSSProperties } from 'react';
import type { Block, CodCheckoutBlockProps, PageAst } from '@/types/builder';

/**
 * CSS injection guard shared by every merchant-configurable checkout value.
 *
 * The checkout design panel only accepts design tokens (colors, lengths,
 * shadows, gradients). Values that could escape the declaration or load
 * remote resources are rejected before they reach React or Blade.
 */
const UNSAFE_CSS_PATTERN = /(?:expression\s*\(|@import|url\s*\(|javascript\s*:|behavior\s*:|-moz-binding|[;{}<>\\])/i;

export function safeCheckoutCss(value?: string | number | null): string | undefined {
    if (value === undefined || value === null) {
        return undefined;
    }

    const cssValue = String(value).trim();

    if (cssValue === '' || UNSAFE_CSS_PATTERN.test(cssValue)) {
        return undefined;
    }

    return cssValue;
}

export type CheckoutCssVariables = CSSProperties & Record<`--${string}`, string>;

/** Props that follow the accent/theme colour while they are empty. Mirrors CheckoutTheme.php. */
export const CHECKOUT_THEME_KEYS = [
    'highlightColor', 'accentColor', 'badgeBgColor', 'badgeTextColor', 'cardBorderColor',
    'inputFocusColor', 'inputFocusRingColor', 'selectedMarkColor', 'productCardSelectedBgColor',
    'productCardSelectedBorderColor', 'productPriceColor', 'variantSelectedBgColor',
    'variantSelectedBorderColor', 'shippingBgColor', 'shippingBorderColor', 'summaryTotalColor',
    'buttonBgColor', 'buttonHoverBgColor', 'buttonBorderColor', 'buttonShadow', 'trustIconColor',
] as const satisfies ReadonlyArray<keyof CodCheckoutBlockProps>;

export const LEGACY_CARD_SHADOW = '0 25px 50px -12px rgb(0 0 0 / 0.25)';
export const DEFAULT_CARD_SHADOW = '0 10px 30px -12px rgb(15 23 42 / 0.16)';

/** Every colour the old defaults derived from one theme colour, or [] when none was stored. */
function legacyThemeCopies(props: CodCheckoutBlockProps): string[] {
    const match =
        /^rgba\((\d+), ?(\d+), ?(\d+), ?0\.18\)$/.exec(String(props.inputFocusRingColor ?? '')) ??
        /^0 20px 25px -5px rgba\((\d+), ?(\d+), ?(\d+), ?0\.3\)$/.exec(String(props.buttonShadow ?? ''));
    if (!match) return [];

    const rgb = match.slice(1, 4).map((channel) => Math.min(255, Number(channel)));
    const toHex = (channels: number[]) => '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('');
    const hex = toHex(rgb);
    const short = hex[1] === hex[2] && hex[3] === hex[4] && hex[5] === hex[6] ? ['#' + hex[1] + hex[3] + hex[5]] : [];

    return [
        hex,
        ...short,
        toHex(rgb.map((channel) => Math.round(255 * 0.92 + channel * 0.08))),
        `rgba(${rgb.join(', ')}, 0.18)`,
        `0 20px 25px -5px rgba(${rgb.join(', ')}, 0.3)`,
        // Blocks added while no theme colour was set used these greens.
        ...(hex === '#10b981' ? ['#16a34a', '#059669', '#047857', '#065f46', '#d1fae5', '#ecfdf5'] : []),
    ];
}

/**
 * Drop the copies of an earlier theme colour that older checkout blocks stored,
 * so they follow the active theme. Colours the merchant picked are kept.
 */
export function followCheckoutTheme(props: CodCheckoutBlockProps): CodCheckoutBlockProps {
    const copies = legacyThemeCopies(props);
    if (copies.length === 0) return props;

    const isCopy = (value: unknown) => typeof value === 'string' && copies.includes(value.trim().toLowerCase());
    const next: CodCheckoutBlockProps = { ...props };

    CHECKOUT_THEME_KEYS.forEach((key) => {
        if (isCopy(props[key])) next[key] = '';
    });
    if (isCopy(props.cardBorderColor) && props.cardBorderWidth === '2px' && (props.cardBorderStyle ?? 'solid') === 'solid') {
        next.cardBorderWidth = '';
    }
    if (props.cardShadow === LEGACY_CARD_SHADOW) next.cardShadow = '';

    return next;
}

/** Apply {@link followCheckoutTheme} to every checkout block of a page. */
export function followCheckoutThemeInAst(ast: PageAst): PageAst {
    const walk = (blocks: Block[]): Block[] => {
        let changed = false;
        const next = blocks.map((block) => {
            const children = block.children ? walk(block.children) : block.children;
            const props =
                block.type === 'CodCheckoutBlock'
                    ? (followCheckoutTheme(block.props as unknown as CodCheckoutBlockProps) as unknown as Block['props'])
                    : block.props;
            if (children === block.children && props === block.props) return block;
            changed = true;
            return { ...block, props, ...(children ? { children } : {}) };
        });
        return changed ? next : blocks;
    };
    const blocks = walk(ast.blocks ?? []);
    return blocks === ast.blocks || !ast.blocks ? ast : { ...ast, blocks };
}

/** Colours shared by every selected item, border and button. Mirrors cod-checkout.blade.php. */
export function resolveCheckoutColors(props: CodCheckoutBlockProps, stylesButtonBg?: string) {
    const accent = safeCheckoutCss(props.accentColor) ?? safeCheckoutCss(props.highlightColor) ?? 'var(--lc-primary, #059669)';
    const soft = `color-mix(in srgb, ${accent} 8%, #ffffff)`;
    const button = safeCheckoutCss(props.buttonBgColor) ?? safeCheckoutCss(stylesButtonBg) ?? accent;

    return {
        accent,
        soft,
        mark: safeCheckoutCss(props.selectedMarkColor) ?? accent,
        button,
        buttonHover: safeCheckoutCss(props.buttonHoverBgColor) ?? `color-mix(in srgb, ${button} 85%, #000000)`,
        buttonShadow: safeCheckoutCss(props.buttonShadow) ?? `0 14px 24px -10px color-mix(in srgb, ${button} 45%, transparent)`,
        focusRing: safeCheckoutCss(props.inputFocusRingColor) ?? `color-mix(in srgb, ${accent} 18%, transparent)`,
    };
}

/**
 * Pseudo-class styling (focus rings, placeholder colour, button hover) cannot
 * be expressed through React inline styles, so it is driven by CSS variables
 * set on the checkout section. Only sanitized values are written to variables.
 */
export function buildCheckoutCssVariables(props: CodCheckoutBlockProps, stylesButtonBg?: string): CheckoutCssVariables {
    const colors = resolveCheckoutColors(props, stylesButtonBg);

    return {
        '--cod-accent': colors.accent,
        '--cod-soft': colors.soft,
        '--cod-mark': colors.mark,
        '--cod-focus': safeCheckoutCss(props.inputFocusColor) ?? colors.accent,
        '--cod-focus-ring': colors.focusRing,
        '--cod-focus-ring-width': safeCheckoutCss(props.inputFocusRingWidth) ?? '3px',
        '--cod-placeholder': safeCheckoutCss(props.inputPlaceholderColor) ?? '#94a3b8',
        '--cod-btn-hover': colors.buttonHover,
    } as CheckoutCssVariables;
}

/** Colour rules for the parts drawn with utility classes. Shared text with cod-checkout.blade.php. */
export const COD_TONE_CSS = `
#cod-checkout .cod-tone-text { color: var(--cod-accent); }
#cod-checkout .cod-tone-soft {
    background-color: var(--cod-soft);
    border-color: color-mix(in srgb, var(--cod-accent) 35%, #ffffff);
    color: var(--cod-accent);
}
#cod-checkout .cod-tone-filled { border-color: var(--cod-accent); }
#cod-checkout .cod-tone-picked {
    border-color: var(--cod-accent);
    background-color: var(--cod-soft);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--cod-accent) 22%, transparent);
}
`;

/**
 * Static, developer-authored CSS. No merchant strings are interpolated here;
 * dynamic values are injected as sanitized CSS custom properties instead.
 */
export const COD_CHECKOUT_STATIC_CSS = `${COD_TONE_CSS}
#cod-checkout input:focus,
#cod-checkout select:focus,
#cod-checkout textarea:focus {
    outline: none !important;
    border-color: var(--cod-focus, #10b981) !important;
    box-shadow: 0 0 0 var(--cod-focus-ring-width, 3px) var(--cod-focus-ring, rgba(16, 185, 129, 0.18)) !important;
}
#cod-checkout input::placeholder,
#cod-checkout textarea::placeholder {
    color: var(--cod-placeholder, #94a3b8) !important;
    opacity: 1;
}
#cod-checkout .cod-submit-btn:hover:not(:disabled) {
    background-color: var(--cod-btn-hover, #047857) !important;
}
#cod-checkout .cod-product-card {
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}
#cod-checkout .cod-product-card:not(.cod-card-selected):hover {
    border-color: var(--cod-accent, #10b981) !important;
}
`;
