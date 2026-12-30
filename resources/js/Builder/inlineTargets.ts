import type { Block, BlockProps, BlockType } from '@/types/builder';

/** A piece of canvas text that can be edited in place. */
export interface InlineTarget {
    /** A prop name, or `list:itemId:field` for text inside a repeated item. */
    path: string;
    selector: string;
    multiline: boolean;
    labelEn: string;
    labelBn: string;
}

type ElementTarget = Omit<InlineTarget, 'selector'> & { el: string };

const title = (path = 'title'): ElementTarget => ({ path, el: 'title', multiline: false, labelEn: 'Edit title', labelBn: 'শিরোনাম সম্পাদনা করুন' });
const subtitle = (path = 'subtitle'): ElementTarget => ({ path, el: 'subtitle', multiline: true, labelEn: 'Edit subtitle', labelBn: 'উপশিরোনাম সম্পাদনা করুন' });

/** Text that already has a `data-lc-el` style hook. Everything else is marked with `data-lc-inline`. */
const ELEMENT_TARGETS: Partial<Record<BlockType, ElementTarget[]>> = {
    HeadingBlock: [{ ...title('text'), labelEn: 'Edit heading' }],
    TextBlock: [{ path: 'content', el: 'text', multiline: true, labelEn: 'Edit text', labelBn: 'লেখা সম্পাদনা করুন' }],
    HeroBlock: [
        { ...title('headline'), labelEn: 'Edit hero headline', labelBn: 'হিরো শিরোনাম সম্পাদনা করুন' },
        { ...subtitle('subheadline'), labelEn: 'Edit hero subheadline', labelBn: 'হিরো উপশিরোনাম সম্পাদনা করুন' },
    ],
    GuaranteeBannerBlock: [{ ...title('headline'), labelEn: 'Edit guarantee headline', labelBn: 'গ্যারান্টি শিরোনাম সম্পাদনা করুন' }],
    WhatsAppCallCtaBlock: [title('headline'), subtitle()],
    CodCheckoutBlock: [title('headerTitle'), subtitle('headerSubtitle')],
    AccordionBlock: [title()],
    BeforeAfterBlock: [title(), subtitle()],
    BenefitsGridBlock: [title()],
    BusinessContactBlock: [title()],
    ComparisonTableBlock: [title(), subtitle()],
    DeliveryPaymentBlock: [title()],
    DeliveryReturnPolicyBlock: [title()],
    FaqBlock: [title(), subtitle()],
    IconListBlock: [title()],
    ImageCarouselBlock: [title()],
    ImageGalleryBlock: [title()],
    ImageTextBlock: [title()],
    OfferBundleBlock: [title(), subtitle()],
    ProductsBlock: [title()],
    ProductSpecificationsBlock: [title()],
    ReviewsBlock: [title()],
    SizeGuideBlock: [title()],
    StatsCounterBlock: [title()],
    StepsTimelineBlock: [title(), subtitle()],
};

const MULTILINE_FIELDS = new Set(['description', 'content', 'answer']);

function markedTarget(path: string): InlineTarget {
    const field = path.split(':').pop() ?? path;
    const button = path === 'text' || /cta|button|link/i.test(field);
    return {
        path,
        selector: `[data-lc-inline="${path}"]`,
        multiline: MULTILINE_FIELDS.has(field),
        labelEn: button ? 'Edit button label' : 'Edit text',
        labelBn: button ? 'বাটনের লেখা সম্পাদনা করুন' : 'লেখা সম্পাদনা করুন',
    };
}

/** All editable text currently shown in a block, main heading first, without its nested blocks. */
export function inlineTargetsIn(block: Block, wrapper: HTMLElement | null): Array<InlineTarget & { element: HTMLElement }> {
    if (!wrapper) return [];
    const own = (element: Element) => element.closest('[data-lc-block-id]') === wrapper;
    const found: Array<InlineTarget & { element: HTMLElement }> = [];
    for (const { el, ...target } of ELEMENT_TARGETS[block.type] ?? []) {
        const selector = `[data-lc-el="${el}"]`;
        const element = [...wrapper.querySelectorAll<HTMLElement>(selector)].find(own);
        if (element) found.push({ ...target, selector, element });
    }
    for (const element of wrapper.querySelectorAll<HTMLElement>('[data-lc-inline]')) {
        const path = element.getAttribute('data-lc-inline') ?? '';
        if (own(element) && readInlineValue(block.props, path) !== null) found.push({ ...markedTarget(path), element });
    }
    return found;
}

export function hasInlineText(type: BlockType): boolean {
    return type === 'ButtonBlock' || ELEMENT_TARGETS[type] !== undefined;
}

/** The text under the pointer, or the block's main text when the pointer is not on any. */
export function inlineTargetAt(block: Block, wrapper: HTMLElement | null, x: number, y: number): InlineTarget | null {
    const targets = inlineTargetsIn(block, wrapper);
    const hit = targets.find(({ element }) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    });
    return hit ?? targets[0] ?? null;
}

type Item = Record<string, unknown>;

function listItem(props: BlockProps, path: string): { list: string; items: Item[]; index: number; field: string } | null {
    const [list, id, field] = path.split(':');
    const items = (props as unknown as Record<string, unknown>)[list];
    if (!field || !Array.isArray(items)) return null;
    const index = (items as Item[]).findIndex((item) => item && String(item.id) === id);
    return index < 0 ? null : { list, items: items as Item[], index, field };
}

/** Current value, or null when the path does not point at text of this block. */
export function readInlineValue(props: BlockProps, path: string): string | null {
    if (!path.includes(':')) return String((props as unknown as Record<string, unknown>)[path] ?? '');
    const found = listItem(props, path);
    return found ? String(found.items[found.index][found.field] ?? '') : null;
}

export function inlineValuePatch(props: BlockProps, path: string, value: string): Partial<BlockProps> | null {
    if (!path.includes(':')) return { [path]: value } as Partial<BlockProps>;
    const found = listItem(props, path);
    if (!found) return null;
    const items = found.items.map((item, index) => (index === found.index ? { ...item, [found.field]: value } : item));
    return { [found.list]: items } as unknown as Partial<BlockProps>;
}
