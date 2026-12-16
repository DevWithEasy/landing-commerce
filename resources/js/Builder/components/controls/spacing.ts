/** Helpers for the four-sided Elementor-style spacing control. */
const DIMENSION = /^(-?(?:\d+\.?\d*|\.\d+))\s*([a-zA-Z%]*)$/;

export function spacingInputValue(value: string): string {
    const trimmed = value.trim();
    return trimmed.match(DIMENSION)?.[1] ?? trimmed;
}

/** Preserve CSS keywords and expressions instead of treating them as numbers. */
export function formatSpacingValue(value: string, unit: string): string {
    const trimmed = value.trim();
    if (!trimmed) return '';
    if (/^-?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return `${trimmed}${unit}`;
    return trimmed;
}

/** Mixed units are represented explicitly; never silently rewrite stored values. */
export function spacingUnit(values: readonly string[], fallback: string): string {
    const actual = new Set(
        values
            .map((value) => value.trim().match(DIMENSION)?.[2])
            .filter((unit): unit is string => Boolean(unit))
    );
    if (actual.size > 1) return 'mixed';
    const unit = [...actual][0];
    return unit || fallback;
}

/** Expand CSS shorthand without splitting expressions; var() may resolve to multiple sides. */
export function expandSpacingShorthand(raw: string | undefined): [string, string, string, string] | null {
    const text = (raw || '').trim();
    if (!text) return ['', '', '', ''];
    if (/\bvar\s*\(/i.test(text)) return null;
    const parts: string[] = [];
    let depth = 0;
    let part = '';
    for (const char of text) {
        if (char === '(') depth++;
        if (char === ')') { depth--; if (depth < 0) return null; }
        if (/\s/.test(char) && depth === 0) {
            if (part) { parts.push(part); part = ''; }
        } else part += char;
    }
    if (part) parts.push(part);
    if (depth !== 0 || parts.length < 1 || parts.length > 4) return null;
    const [top, right = top, bottom = top, left = right] = parts;
    return [top, right, bottom, left];
}

type SpacingLayer = {
    padding?: string; paddingTop?: string; paddingRight?: string; paddingBottom?: string; paddingLeft?: string;
    margin?: string; marginTop?: string; marginRight?: string; marginBottom?: string; marginLeft?: string;
    responsive?: { tablet?: SpacingLayer; mobile?: SpacingLayer };
};

/** Resolve each device layer in CSS declaration order, including shorthand resets. */
export function spacingForViewport(styles: SpacingLayer | undefined, property: 'padding' | 'margin', viewport: 'desktop' | 'tablet' | 'mobile'): [string, string, string, string] {
    const sides: [string, string, string, string] = ['', '', '', ''];
    const layers = [styles, ...(viewport !== 'desktop' ? [styles?.responsive?.tablet] : []), ...(viewport === 'mobile' ? [styles?.responsive?.mobile] : [])];
    const names = [`${property}Top`, `${property}Right`, `${property}Bottom`, `${property}Left`];
    for (const layer of layers) {
        if (!layer) continue;
        for (const [key, value] of Object.entries(layer)) {
            if (typeof value !== 'string' || !value.trim()) continue;
            if (key === property) {
                const expanded = expandSpacingShorthand(value) || ['', '', '', ''];
                for (let i = 0; i < 4; i++) sides[i] = expanded[i];
            } else {
                const index = names.indexOf(key);
                if (index >= 0) sides[index] = value;
            }
        }
    }
    return sides;
}
