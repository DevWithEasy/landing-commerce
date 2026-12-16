import type { BlockStyles, ViewportMode } from '@/types/builder';

type Layer = Partial<BlockStyles>;

/** A device's explicit style layer, not its inherited/computed appearance. */
export function explicitLayer(styles: Layer | undefined, device: ViewportMode): Layer {
    if (!styles) return {};
    if (device !== 'desktop') return { ...(styles.responsive?.[device] || {}) };
    const layer = { ...styles };
    delete layer.responsive;
    delete layer.elements;
    return layer;
}

function writeLayer(styles: Layer, device: ViewportMode, layer: Layer): Layer {
    if (device === 'desktop') {
        const { responsive, elements } = styles;
        return { ...layer, ...(responsive ? { responsive } : {}), ...(elements ? { elements } : {}) };
    }
    const responsive = { ...(styles.responsive || {}) };
    if (Object.keys(layer).length) responsive[device] = { ...layer };
    else delete responsive[device];
    const result = { ...styles };
    if (Object.keys(responsive).length) result.responsive = responsive;
    else delete result.responsive;
    return result;
}

/** Replace a single device's root and inner-element layers atomically. */
export function copyDeviceStyles(styles: BlockStyles, source: ViewportMode, target: ViewportMode): BlockStyles {
    if (source === target) return styles;
    const result = writeLayer(styles, target, explicitLayer(styles, source)) as BlockStyles;
    if (styles.elements) {
        result.elements = Object.fromEntries(Object.entries(styles.elements).map(([key, element]) => [key, writeLayer(element, target, explicitLayer(element, source))]));
    }
    return result;
}

export function resetDeviceStyles(styles: BlockStyles, target: ViewportMode): BlockStyles {
    const result = writeLayer(styles, target, {}) as BlockStyles;
    if (styles.elements) {
        result.elements = Object.fromEntries(Object.entries(styles.elements).map(([key, element]) => [key, writeLayer(element, target, {})]));
    }
    return result;
}

export function countDeviceStyles(styles: BlockStyles, device: ViewportMode): { root: number; elements: number } {
    return { root: Object.keys(explicitLayer(styles, device)).length, elements: Object.values(styles.elements || {}).reduce((count, element) => count + Object.keys(explicitLayer(element, device)).length, 0) };
}
