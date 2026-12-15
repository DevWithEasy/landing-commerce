export interface MobileWarning { blockId: string; kind: 'small-cta' | 'overflow'; }

/** Measure only rendered page content, never editor handles. Results are advisory. */
export function inspectMobilePreview(surface: HTMLElement, scale: number): MobileWarning[] {
    if (!Number.isFinite(scale) || scale <= 0) return [];
    const warnings = new Map<string, MobileWarning>();
    const bounds = surface.getBoundingClientRect();
    if (bounds.width <= 0) return [];
    const record = (element: Element, kind: MobileWarning['kind']) => {
        const blockId = element.closest<HTMLElement>('[data-lc-block-id]')?.dataset.lcBlockId;
        if (blockId) warnings.set(`${blockId}:${kind}`, { blockId, kind });
    };
    for (const element of surface.querySelectorAll<HTMLElement>('[data-lc-preview-content] [data-lc-el]')) {
        if (element.getClientRects().length === 0) continue;
        const computed = element.ownerDocument.defaultView?.getComputedStyle(element);
        if (computed?.visibility === 'hidden' || computed?.visibility === 'collapse' || computed?.opacity === '0') continue;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        const role = element.dataset.lcEl || '';
        if ((element.matches('a,button') && /(?:^button$|cta|button$)/.test(role)) && (rect.width / scale < 44 || rect.height / scale < 44)) record(element, 'small-cta');
        // Intentional carousels/scroll areas should not be flagged for clipped content.
        const clipped = element.parentElement?.closest('[data-lc-el="carousel"], [data-lc-el="table-scroll"], .overflow-x-auto, .overflow-hidden');
        const previewContent = element.closest('[data-lc-preview-content]');
        if (!(clipped && previewContent?.contains(clipped)) && (rect.right > bounds.right + scale || rect.left < bounds.left - scale)) record(element, 'overflow');
    }
    return [...warnings.values()];
}
