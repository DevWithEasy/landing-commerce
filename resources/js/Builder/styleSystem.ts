import type { CSSProperties } from 'react';
import type { Block, BlockStyles, BlockType, PageSettings, ViewportMode } from '@/types/builder';

/**
 * The builder always renders each device at its true design width. The visual
 * canvas may be narrower on a laptop, so the fixed-width surface is scaled
 * down only for display. Responsive utilities inside the canvas must therefore
 * use container queries scoped to that surface instead of the browser window.
 */
export const DEVICE_LABELS: Record<ViewportMode, string> = {
    desktop: 'Desktop',
    tablet: 'Tablet',
    mobile: 'Mobile',
};

export const DEVICE_STYLE_BREAKPOINTS: Record<'tablet' | 'mobile', number> = {
    tablet: 1024,
    mobile: 767,
};

export const NON_CSS_STYLE_KEYS = new Set<string>([
    'responsive',
    'elements',
    'selfAlign',
    'buttonBgColor',
    'buttonTextColor',
    'buttonBorderRadius',
    'buttonPulseAnimation',
    'backgroundImageUrl',
    'backgroundOverlayColor',
    'backgroundOverlayOpacity',
    'hoverBackgroundColor',
    'hoverColor',
    'hoverBorderColor',
    'hoverBoxShadow',
    'hoverTransform',
    'transitionDuration',
    'anchorId',
    'entranceAnimation',
    'animationDuration',
    'animationDelay',
]);

const SAFE_ANCHOR_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const RESERVED_ANCHOR_IDS = new Set(['cod-checkout', 'landing-cod-form']);

export function sanitizeAnchorId(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const clean = value.trim().replace(/^#+/, '');
    if (!clean || RESERVED_ANCHOR_IDS.has(clean.toLowerCase()) || !SAFE_ANCHOR_ID_PATTERN.test(clean)) {
        return undefined;
    }
    return clean;
}

export function normalizeAnchorIdInput(raw: string): string {
    return raw
        .trim()
        .replace(/^#+/, '')
        .replace(/\s+/g, '-')
        .replace(/[^A-Za-z0-9_-]/g, '')
        .slice(0, 64);
}

export interface PageAnchorSummary {
    id: string;
    blockId: string;
    blockType: BlockType;
}

export function collectPageAnchors(blocks: Block[]): PageAnchorSummary[] {
    const seen = new Set<string>();
    const results: PageAnchorSummary[] = [];

    const visit = (list: Block[]) => {
        for (const blk of list) {
            const anchor = sanitizeAnchorId(blk.styles?.anchorId);
            if (anchor && !seen.has(anchor)) {
                seen.add(anchor);
                results.push({ id: anchor, blockId: blk.id, blockType: blk.type });
            }
            if (Array.isArray(blk.children) && blk.children.length > 0) {
                visit(blk.children);
            }
        }
    };

    visit(blocks);
    return results;
}

const SAFE_CSS_VALUE_PATTERN = /(?:expression\s*\(|@import|url\s*\(|javascript\s*:|behavior\s*:|-moz-binding|[;{}<>\\])/i;

const ELEMENT_KEY_PATTERN = /^[a-z][a-z0-9-]{0,39}$/;

const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export const LEGACY_DEFAULT_PAGE_PRIMARY_COLOR = '#16a34a';

export function normalizeHexColor(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }

    const trimmed = value.trim().toLowerCase();

    return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : undefined;
}

/**
 * Resolve an explicit page-level primary color override from AST `settings`,
 * returning `undefined` when the page should follow the active Store Theme.
 */
export function resolveExplicitPagePrimaryColor(settings?: PageSettings | null): string | undefined {
    if (!settings) {
        return undefined;
    }

    const source = settings.primaryColorSource;
    if (source === 'theme') {
        return undefined;
    }

    const hex = normalizeHexColor(settings.primaryColor);
    if (!hex) {
        return undefined;
    }

    if (source === 'custom') {
        return hex;
    }

    return hex !== LEGACY_DEFAULT_PAGE_PRIMARY_COLOR ? hex : undefined;
}

/**
 * Resolve the effective primary color shared identically across the Builder
 * Canvas, Page Settings inspector, Preview, and Live page shells.
 */
export function resolveEffectivePagePrimaryColor(
    settings?: PageSettings | null,
    themePrimaryColor?: string | null
): string {
    const explicitPrimary = resolveExplicitPagePrimaryColor(settings);
    if (explicitPrimary) {
        return explicitPrimary;
    }

    const themeHex = normalizeHexColor(themePrimaryColor);
    if (themeHex) {
        return themeHex;
    }

    return normalizeHexColor(settings?.primaryColor) || LEGACY_DEFAULT_PAGE_PRIMARY_COLOR;
}

export function sanitizeStyleValue(value: unknown): string | undefined {
    if (value === undefined || value === null || typeof value === 'boolean') {
        return undefined;
    }

    const text = String(value).trim();

    if (text === '' || SAFE_CSS_VALUE_PATTERN.test(text)) {
        return undefined;
    }

    return text;
}

export function toCssPropertyName(property: string): string {
    return property
        .replace(/^ms-?/, 'ms-')
        .replace(/([A-Z])/g, '-$1')
        .toLowerCase();
}

/** Preserve CSS cascade order when flattening separate media-query layers. */
function mergeStyleLayers(...layers: Array<Partial<BlockStyles> | undefined>): BlockStyles {
    const result: Record<string, unknown> = {};
    for (const layer of layers) {
        if (!layer) continue;
        for (const [key, value] of Object.entries(layer)) {
            if (key === 'responsive' || key === 'elements') continue;
            const normalized = key.replace(/[-_]/g, '').toLowerCase();
            // Support both camelCase and kebab-case keys accepted by the validator.
            for (const previous of Object.keys(result)) {
                const previousNormalized = previous.replace(/[-_]/g, '').toLowerCase();
                if (previousNormalized === normalized || ((normalized === 'padding' || normalized === 'margin') && ['top', 'right', 'bottom', 'left'].some(side => previousNormalized === normalized + side))) delete result[previous];
            }
            result[key] = value;
        }
    }
    return result as BlockStyles;
}

/**
 * Desktop values live on the flat style object. Tablet and mobile only store
 * explicit overrides. Mobile inherits tablet, then desktop, exactly as the
 * published max-width media queries cascade.
 */
export function resolveBlockStyles(
    styles: BlockStyles | undefined,
    viewport: ViewportMode
): BlockStyles {
    if (!styles) {
        return {};
    }

    if (viewport === 'desktop') {
        return styles;
    }

    const tablet = styles.responsive?.tablet ?? {};
    const override = styles.responsive?.[viewport] ?? {};

    return {
        ...mergeStyleLayers(styles, viewport === 'mobile' ? tablet : undefined, override),
        responsive: styles.responsive,
        elements: mergeElementStyleMaps(styles.elements, override.elements),
    };
}

function mergeElementStyleMaps(
    base?: Record<string, Partial<BlockStyles>>,
    override?: Record<string, Partial<BlockStyles>>
): Record<string, Partial<BlockStyles>> | undefined {
    if (!base && !override) {
        return undefined;
    }

    const merged: Record<string, Partial<BlockStyles>> = { ...(base || {}) };

    Object.entries(override || {}).forEach(([key, value]) => {
        merged[key] = { ...(merged[key] || {}), ...(value || {}) };
    });

    return merged;
}

export function resolveElementStyles(
    styles: BlockStyles | undefined,
    element: string,
    viewport: ViewportMode
): Partial<BlockStyles> {
    const elementStyles = styles?.elements?.[element] || {};

    if (viewport === 'desktop') {
        return elementStyles;
    }

    return {
        ...mergeStyleLayers(elementStyles, viewport === 'mobile' ? elementStyles.responsive?.tablet : undefined, elementStyles.responsive?.[viewport]),
    };
}

export function resolveBlocksForViewport(blocks: Block[], viewport: ViewportMode): Block[] {
    return blocks.map((block) => ({
        ...block,
        styles: resolveBlockStyles(block.styles, viewport),
        children: block.children ? resolveBlocksForViewport(block.children, viewport) : undefined,
    }));
}

export function getBlockWrapperStyle(styles: BlockStyles | undefined): CSSProperties {
    if (!styles) {
        return {};
    }

    const wrapperStyle: CSSProperties = {};

    if (styles.width) {
        wrapperStyle.width = styles.width;
    }

    switch (styles.selfAlign) {
        case 'left':
            wrapperStyle.marginLeft = 0;
            wrapperStyle.marginRight = 'auto';
            break;
        case 'center':
            wrapperStyle.marginLeft = 'auto';
            wrapperStyle.marginRight = 'auto';
            break;
        case 'right':
            wrapperStyle.marginLeft = 'auto';
            wrapperStyle.marginRight = 0;
            break;
        default:
            break;
    }

    return wrapperStyle;
}

export function getBlockScopeClass(blockId: string): string {
    return `lc-scope-${blockId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

const SAFE_MEDIA_IMAGE_URL_PATTERN = /^(?:\/(?!\/)|https?:\/\/)[^\s"'()<>{};\\]+$/i;

export function sanitizeBackgroundImageUrl(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }

    const trimmed = value.trim();
    if (trimmed === '' || !SAFE_MEDIA_IMAGE_URL_PATTERN.test(trimmed)) {
        return undefined;
    }

    if (/^(?:javascript|data|vbscript|file|about)\s*:/i.test(trimmed)) {
        return undefined;
    }

    return trimmed;
}

function overlayColorWithOpacity(color: unknown, opacityValue: unknown): string | undefined {
    const safeColor = sanitizeStyleValue(color);
    if (!safeColor) {
        return undefined;
    }

    const rawOpacity = opacityValue === undefined || opacityValue === '' ? 0.45 : Number(opacityValue);
    if (!Number.isFinite(rawOpacity) || rawOpacity <= 0) {
        return undefined;
    }

    const alpha = Math.min(1, Math.max(0, Math.round(rawOpacity * 100) / 100));
    const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(safeColor);
    if (hexMatch) {
        const hex = hexMatch[1].length === 3
            ? hexMatch[1].split('').map((ch) => ch + ch).join('')
            : hexMatch[1];
        const r = Number.parseInt(hex.slice(0, 2), 16);
        const g = Number.parseInt(hex.slice(2, 4), 16);
        const b = Number.parseInt(hex.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/i.exec(safeColor);
    if (rgbMatch) {
        return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
    }

    return safeColor;
}

function buildBackgroundImageDeclarations(styles: Partial<BlockStyles> | undefined): string[] {
    if (!styles) {
        return [];
    }

    const imageUrl = sanitizeBackgroundImageUrl(styles.backgroundImageUrl);
    if (!imageUrl) {
        return [];
    }

    const overlay = overlayColorWithOpacity(styles.backgroundOverlayColor, styles.backgroundOverlayOpacity);
    const backgroundImage = overlay
        ? `linear-gradient(${overlay}, ${overlay}), url("${imageUrl}")`
        : `url("${imageUrl}")`;

    const size = sanitizeStyleValue(styles.backgroundSize) || 'cover';
    const position = sanitizeStyleValue(styles.backgroundPosition) || 'center center';
    const repeat = sanitizeStyleValue(styles.backgroundRepeat) || 'no-repeat';

    return [
        `background-image: ${backgroundImage} !important;`,
        `background-size: ${size} !important;`,
        `background-position: ${position} !important;`,
        `background-repeat: ${repeat} !important;`,
    ];
}

function buildHoverDeclarations(styles: Partial<BlockStyles> | undefined): string[] {
    if (!styles) {
        return [];
    }

    const declarations: string[] = [];
    const bg = sanitizeStyleValue(styles.hoverBackgroundColor);
    const color = sanitizeStyleValue(styles.hoverColor);
    const border = sanitizeStyleValue(styles.hoverBorderColor);
    const shadow = sanitizeStyleValue(styles.hoverBoxShadow);
    const transform = sanitizeStyleValue(styles.hoverTransform);

    if (bg) {
        declarations.push(`background-color: ${bg} !important;`);
        if (!sanitizeBackgroundImageUrl(styles.backgroundImageUrl)) {
            declarations.push('background-image: none !important;');
        }
    }
    if (color) {
        declarations.push(`color: ${color} !important;`);
    }
    if (border) {
        declarations.push(`border-color: ${border} !important;`);
    }
    if (shadow) {
        declarations.push(`box-shadow: ${shadow} !important;`);
    }
    if (transform) {
        declarations.push(`transform: ${transform} !important;`);
    }

    return declarations;
}

function buildTransitionDeclarations(styles: Partial<BlockStyles> | undefined, hasHover: boolean): string[] {
    if (!styles) {
        return [];
    }

    const explicitTransition = sanitizeStyleValue(styles.transition);
    if (explicitTransition) {
        return [];
    }

    const rawDuration = sanitizeStyleValue(styles.transitionDuration);
    if (!hasHover && !rawDuration) {
        return [];
    }

    const duration = rawDuration && /^(?:\d+(?:\.\d+)?)(?:ms|s)$/i.test(rawDuration) ? rawDuration : '200ms';
    return [
        `transition: background-color ${duration} ease, color ${duration} ease, border-color ${duration} ease, box-shadow ${duration} ease, transform ${duration} ease !important;`,
    ];
}

function buildDeclarations(styles: Partial<BlockStyles> | undefined): string[] {
    if (!styles) {
        return [];
    }

    const baseDeclarations = Object.entries(styles).flatMap(([property, value]) => {
        if (NON_CSS_STYLE_KEYS.has(property) || !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(property)) {
            return [];
        }

        const safeValue = sanitizeStyleValue(value);

        if (safeValue === undefined) {
            return [];
        }

        const cssProperty = toCssPropertyName(property);

        if (!/^[a-z][a-z0-9-]*$/.test(cssProperty)) {
            return [];
        }

        if (
            cssProperty === 'position' &&
            ['fixed', 'sticky', 'absolute'].includes(safeValue.toLowerCase())
        ) {
            return [];
        }

        if (cssProperty === 'z-index' && Number(safeValue) > 50) {
            return [];
        }

        return [`${cssProperty}: ${safeValue} !important;`];
    });

    const hoverDecls = buildHoverDeclarations(styles);
    return [
        ...baseDeclarations,
        ...buildBackgroundImageDeclarations(styles),
        ...buildTransitionDeclarations(styles, hoverDecls.length > 0),
    ];
}

const ENTRANCE_KEYFRAMES: Record<string, string> = {
    'fade-in': '@keyframes lc-anim-fade-in { from { opacity: 0; } to { opacity: 1; } }',
    'fade-up': '@keyframes lc-anim-fade-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }',
    'zoom-soft': '@keyframes lc-anim-zoom-soft { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }',
    'slide-left': '@keyframes lc-anim-slide-left { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }',
    'slide-right': '@keyframes lc-anim-slide-right { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }',
};

function buildEntranceAnimationRules(styles: Partial<BlockStyles> | undefined, roots: string[]): string[] {
    const preset = styles?.entranceAnimation;
    if (!preset || !ENTRANCE_KEYFRAMES[preset]) {
        return [];
    }

    const rawDuration = sanitizeStyleValue(styles.animationDuration);
    const rawDelay = sanitizeStyleValue(styles.animationDelay);
    const duration = rawDuration && /^(?:\d+(?:\.\d+)?)(?:ms|s)$/i.test(rawDuration) ? rawDuration : '550ms';
    const delay = rawDelay && /^(?:\d+(?:\.\d+)?)(?:ms|s)$/i.test(rawDelay) ? rawDelay : '0ms';

    return [
        ENTRANCE_KEYFRAMES[preset],
        `${roots.join(', ')} { animation: lc-anim-${preset} ${duration} cubic-bezier(0.16, 1, 0.3, 1) ${delay} both !important; }`,
    ];
}

/** Apply the same resolved root styles in the editor as the published CSS. */
export function buildRootStyleCss(block: Block): string {
    const scope = `[data-lc-block-scope="${getBlockScopeClass(block.id)}"]`;
    const styles = { ...(block.styles || {}) };
    // Width/alignment belong to the canvas wrapper, as on the published page.
    delete styles.width;
    // ImageBlock puts the width on the picture, so alignment has room to work.
    if (block.type === 'ImageBlock') delete styles.maxWidth;
    if (block.type === 'CodCheckoutBlock') {
        for (const key of ['padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderColor', 'borderWidth', 'borderStyle', 'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius', 'boxShadow'] as const) {
            delete styles[key];
        }
    }
    const declarations = buildDeclarations(styles);
    const hoverDeclarations = buildHoverDeclarations(styles);
    const roots = [
        `${scope} > .lc-block-root`,
        `${scope} > [data-lc-preview-content] > .lc-block-root`,
        `${scope} > [data-lc-preview-content] > :not([data-lc-block-scope]) > .lc-block-root`,
    ];
    const rules = declarations.length ? [`${roots.join(', ')} { ${declarations.join(' ')} }`] : [];
    rules.push(...buildEntranceAnimationRules(styles, roots));
    if (hoverDeclarations.length) {
        const hoverRoots = roots.map((root) => `${root}:hover`);
        rules.push(`${hoverRoots.join(', ')} { ${hoverDeclarations.join(' ')} }`);
    }
    if (block.type === 'CodCheckoutBlock') {
        const source = block.styles || {};
        const container = buildDeclarations({ padding: source.padding, paddingTop: source.paddingTop, paddingRight: source.paddingRight, paddingBottom: source.paddingBottom, paddingLeft: source.paddingLeft });
        const card = buildDeclarations({ borderColor: source.borderColor, borderWidth: source.borderWidth, borderStyle: source.borderStyle, borderRadius: source.borderRadius, borderTopLeftRadius: source.borderTopLeftRadius, borderTopRightRadius: source.borderTopRightRadius, borderBottomRightRadius: source.borderBottomRightRadius, borderBottomLeftRadius: source.borderBottomLeftRadius, boxShadow: source.boxShadow });
        if (container.length) rules.push(`${scope} [data-lc-el="container"] { ${container.join(' ')} }`);
        if (card.length) rules.push(`${scope} [data-lc-el="card"] { ${card.join(' ')} }`);
    }
    return rules.join('\n');
}

/**
 * Generates scoped CSS for inner elements. Only allowlisted style keys are
 * converted; dangerous values such as url(), @import and expression() are
 * discarded before the string reaches the browser.
 */
export function buildElementStyleCss(
    blockId: string,
    styles: BlockStyles | undefined,
    viewport: ViewportMode
): string {
    if (!styles?.elements) {
        return '';
    }

    const scope = getBlockScopeClass(blockId);
    const rules: string[] = [];

    Object.entries(styles.elements).forEach(([element]) => {
        if (!ELEMENT_KEY_PATTERN.test(element)) {
            return;
        }

        const resolvedElement = resolveElementStyles(styles, element, viewport);
        const declarations = buildDeclarations(resolvedElement);
        const hoverDeclarations = buildHoverDeclarations(resolvedElement);

        if (declarations.length > 0) {
            rules.push(
                `[data-lc-block-scope="${scope}"] [data-lc-el="${element}"] { ${declarations.join(' ')} }`
            );
        }

        if (hoverDeclarations.length > 0) {
            rules.push(
                `[data-lc-block-scope="${scope}"] [data-lc-el="${element}"]:hover { ${hoverDeclarations.join(' ')} }`
            );
        }
    });

    return rules.join('\n');
}

export interface ElementStyleOption {
    key: string;
    label: string;
}

/**
 * Friendly element targets shown in the inspector. The data attributes with
 * the same keys are emitted by both React and the published Blade renderers.
 */
export const BLOCK_ELEMENT_STYLE_OPTIONS: Record<BlockType, ElementStyleOption[]> = {
    DeliveryReturnPolicyBlock: [
        { key: 'title', label: 'Section heading' }, { key: 'item', label: 'Policy item' },
        { key: 'marker', label: 'Accent marker' }, { key: 'item-title', label: 'Policy heading' },
        { key: 'description', label: 'Policy text' }, { key: 'link', label: 'Policy link' },
    ],
    ImageGalleryBlock: [
        { key: 'title', label: 'Gallery heading' }, { key: 'description', label: 'Gallery description' },
        { key: 'item', label: 'Image card' }, { key: 'image', label: 'Image' }, { key: 'caption', label: 'Image caption' },
    ],
    FooterBlock: [
        { key: 'brand', label: 'Brand name' }, { key: 'description', label: 'Brand description' },
        { key: 'heading', label: 'Group heading' }, { key: 'contact', label: 'Contact details' },
        { key: 'link', label: 'Link' }, { key: 'copyright', label: 'Copyright' },
    ],
    BusinessContactBlock: [
        { key: 'title', label: 'Section heading' },
        { key: 'marker', label: 'Accent marker' },
        { key: 'item', label: 'Information item' },
        { key: 'label', label: 'Information label' },
        { key: 'value', label: 'Information value' },
        { key: 'link', label: 'Contact or social link' },
    ],
    SizeGuideBlock: [
        { key: 'title', label: 'Section heading' },
        { key: 'instructions', label: 'Measurement instructions' },
        { key: 'unit', label: 'Unit label' },
        { key: 'marker', label: 'Accent marker' },
        { key: 'image', label: 'Guide image' },
        { key: 'table', label: 'Size table' },
        { key: 'header', label: 'Table header' },
        { key: 'row', label: 'Table row' },
        { key: 'cell', label: 'Table cell' },
    ],
    ProductSpecificationsBlock: [
        { key: 'title', label: 'Section heading' },
        { key: 'description', label: 'Section description' },
        { key: 'marker', label: 'Accent marker' },
        { key: 'row', label: 'Specification row' },
        { key: 'label', label: 'Specification label' },
        { key: 'value', label: 'Specification value' },
    ],
    DeliveryPaymentBlock: [
        { key: 'title', label: 'Section heading' },
        { key: 'item', label: 'Information item' },
        { key: 'marker', label: 'Accent marker' },
        { key: 'item-title', label: 'Item heading' },
        { key: 'description', label: 'Information text' },
    ],
    ImageTextBlock: [
        { key: 'image', label: 'Image' },
        { key: 'title', label: 'Heading' },
        { key: 'description', label: 'Description' },
        { key: 'button', label: 'Button' },
    ],
    HeroBlock: [
        { key: 'badge', label: 'Badge' },
        { key: 'title', label: 'Headline' },
        { key: 'subtitle', label: 'Subheadline' },
        { key: 'cta', label: 'Primary CTA' },
        { key: 'secondary-cta', label: 'Secondary CTA' },
        { key: 'trust-note', label: 'Trust note' },
        { key: 'image', label: 'Showcase image' },
    ],
    ProductSelectorBlock: [
        { key: 'section', label: 'Section' },
        { key: 'title', label: 'Section title' },
        { key: 'card', label: 'Product card' },
        { key: 'image', label: 'Product image' },
        { key: 'product-title', label: 'Product title' },
        { key: 'price', label: 'Price' },
        { key: 'description', label: 'Description' },
        { key: 'button', label: 'Order button' },
    ],
    CodCheckoutBlock: [
        { key: 'section', label: 'Checkout section' },
        { key: 'container', label: 'Outer container' },
        { key: 'header', label: 'Header' },
        { key: 'title', label: 'Header title' },
        { key: 'subtitle', label: 'Header subtitle' },
        { key: 'card', label: 'Checkout card' },
        { key: 'label', label: 'Field labels' },
        { key: 'input', label: 'Inputs' },
        { key: 'product-card', label: 'Product card' },
        { key: 'summary', label: 'Order summary' },
        { key: 'button', label: 'Submit button' },
        { key: 'trust', label: 'Trust row' },
    ],
    BenefitsGridBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'card', label: 'Benefit card' },
        { key: 'icon', label: 'Icon box' },
        { key: 'card-title', label: 'Card title' },
        { key: 'card-text', label: 'Card description' },
    ],
    ReviewsBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'summary', label: 'Rating summary' },
        { key: 'stars', label: 'Star row' },
        { key: 'card', label: 'Review card' },
        { key: 'comment', label: 'Review text' },
        { key: 'author', label: 'Author name' },
        { key: 'verified', label: 'Verified badge' },
    ],
    VideoBlock: [{ key: 'video', label: 'Video frame' }],
    FaqBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'item', label: 'FAQ item' },
        { key: 'question', label: 'Question' },
        { key: 'answer', label: 'Answer' },
    ],
    AccordionBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'item', label: 'Accordion item' },
        { key: 'question', label: 'Question' },
        { key: 'answer', label: 'Answer' },
    ],
    CountdownTimerBlock: [
        { key: 'headline', label: 'Headline badge' },
        { key: 'urgency', label: 'Urgency text' },
        { key: 'timebox', label: 'Time box' },
        { key: 'timer-label', label: 'Time label' },
    ],
    StickyBarBlock: [
        { key: 'message', label: 'Message' },
        { key: 'button', label: 'CTA button' },
    ],
    HtmlBlock: [{ key: 'html', label: 'HTML container' }],
    ContainerBlock: [{ key: 'container', label: 'Container' }],
    GridBlock: [{ key: 'grid', label: 'Grid' }],
    HeadingBlock: [{ key: 'title', label: 'Heading text' }],
    TextBlock: [{ key: 'text', label: 'Paragraph' }],
    ImageBlock: [
        { key: 'image', label: 'Image' },
        { key: 'caption', label: 'Caption' },
    ],
    ButtonBlock: [{ key: 'button', label: 'Button' }],
    IconListBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'item', label: 'List item' },
        { key: 'marker', label: 'Marker' },
        { key: 'text', label: 'Item text' },
    ],
    ImageCarouselBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'slide', label: 'Slide' },
        { key: 'image', label: 'Image frame' },
        { key: 'arrow', label: 'Arrow buttons' },
        { key: 'dot', label: 'Dots' },
    ],
    ScreenshotReviewCarouselBlock: [{ key: 'title', label: 'Title' }, { key: 'subtitle', label: 'Subtitle' }, { key: 'card', label: 'Review card' }],
    TestimonialBlock: [
        { key: 'card', label: 'Testimonial card' },
        { key: 'quote', label: 'Quote' },
        { key: 'author', label: 'Author' },
        { key: 'avatar', label: 'Avatar' },
        { key: 'stars', label: 'Stars' },
        { key: 'arrow', label: 'Arrow buttons' },
        { key: 'dot', label: 'Dots' },
    ],
    PriceBoxBlock: [
        { key: 'sale-price', label: 'Sale price' },
        { key: 'regular-price', label: 'Regular price' },
        { key: 'badge', label: 'Discount badge' },
        { key: 'note', label: 'Offer note' },
    ],
    FeatureBadgeListBlock: [{ key: 'item', label: 'Feature item' }],
    ComparisonTableBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'subtitle', label: 'Subtitle' },
    ],
    AnnouncementBarBlock: [
        { key: 'badge', label: 'Badge' },
        { key: 'message', label: 'Message' },
        { key: 'link', label: 'Action link' },
    ],
    DividerBlock: [
        { key: 'line', label: 'Divider line' },
        { key: 'label', label: 'Center label' },
    ],
    StepsTimelineBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'subtitle', label: 'Subtitle' },
        { key: 'step-number', label: 'Step number' },
        { key: 'card', label: 'Step card' },
    ],
    GuaranteeBannerBlock: [
        { key: 'card', label: 'Guarantee box' },
        { key: 'seal', label: 'Seal icon' },
        { key: 'title', label: 'Headline' },
        { key: 'description', label: 'Description' },
        { key: 'highlight', label: 'Highlight pill' },
    ],
    WhatsAppCallCtaBlock: [
        { key: 'card', label: 'CTA container' },
        { key: 'title', label: 'Headline' },
        { key: 'subtitle', label: 'Subtitle' },
        { key: 'call-button', label: 'Call button' },
        { key: 'whatsapp-button', label: 'WhatsApp button' },
    ],
    StatsCounterBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'card', label: 'Metric card' },
        { key: 'value', label: 'Metric number' },
        { key: 'label', label: 'Metric label' },
    ],
    BeforeAfterBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'subtitle', label: 'Subtitle' },
        { key: 'slider', label: 'Comparison frame' },
        { key: 'before-label', label: 'Before badge' },
        { key: 'after-label', label: 'After badge' },
    ],
    OfferBundleBlock: [
        { key: 'title', label: 'Section title' },
        { key: 'subtitle', label: 'Subtitle' },
        { key: 'card', label: 'Bundle card' },
        { key: 'badge', label: 'Popular badge' },
        { key: 'price', label: 'Bundle price' },
        { key: 'button', label: 'Order button' },
    ],
    ProductsBlock: [
        { key: 'section', label: 'Section' },
        { key: 'title', label: 'Section title' },
        { key: 'grid', label: 'Product grid' },
        { key: 'card', label: 'Product card' },
        { key: 'button', label: 'Order button' },
    ],
    FloatingChatBlock: [
        { key: 'trigger', label: 'Floating button' },
        { key: 'panel', label: 'Chat popover' },
        { key: 'item', label: 'Channel link' },
    ],
};
