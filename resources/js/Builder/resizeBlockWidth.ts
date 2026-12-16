import type { BlockStyles, ViewportMode } from '@/types/builder';

/** The resize handle writes percentages so widgets remain fluid in their parent. */
export function resizedWidthPercent(
    startPercent: number,
    pointerDelta: number,
    parentWidth: number,
    scale: number,
    alignment?: string
): number {
    if (!Number.isFinite(parentWidth) || parentWidth <= 0 || !Number.isFinite(scale) || scale <= 0) {
        return startPercent;
    }
    // Centered blocks grow outwards in both directions.
    const multiplier = alignment === 'center' ? 2 : 1;
    const next = startPercent + (pointerDelta / scale / parentWidth) * 100 * multiplier;
    return Math.round(Math.max(1, Math.min(100, next)) * 10) / 10;
}

/** Preserve unrelated block/element styles and the other device overrides. */
export function setDeviceBlockWidth(styles: BlockStyles, viewport: ViewportMode, width: string): BlockStyles {
    if (viewport === 'desktop') return { ...styles, width };
    return {
        ...styles,
        responsive: {
            ...styles.responsive,
            [viewport]: { ...styles.responsive?.[viewport], width },
        },
    };
}
