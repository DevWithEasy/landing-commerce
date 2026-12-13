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
