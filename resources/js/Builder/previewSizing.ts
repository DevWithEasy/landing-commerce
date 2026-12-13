import type { ViewportMode } from '@/types/builder';
export const DEVICE_DESIGN_WIDTHS: Record<ViewportMode, number> = {
    desktop: 1440,
    tablet: 768,
    mobile: 390,
};

/** Match the published page's max-width media-query breakpoints. */
export const PREVIEW_WIDTH_LIMITS: Record<ViewportMode, { min: number; max: number }> = {
    mobile: { min: 320, max: 767 },
    tablet: { min: 768, max: 1024 },
    desktop: { min: 1025, max: 2560 },
};

export function clampPreviewWidth(mode: ViewportMode, width: number): number {
    if (!Number.isFinite(width)) return DEVICE_DESIGN_WIDTHS[mode];
    const { min, max } = PREVIEW_WIDTH_LIMITS[mode];
    return Math.round(Math.min(max, Math.max(min, width)));
}

export function previewScale(availableWidth: number, designWidth: number, fit: boolean): number {
    if (!fit || availableWidth <= 0 || designWidth <= 0) return 1;
    return Math.min(1, availableWidth / designWidth);
}
