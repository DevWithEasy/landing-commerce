/** Editable two-stop gradients use fixed tokens only; other CSS is never rewritten implicitly. */
export interface BackgroundGradient {
    type: 'linear' | 'radial';
    angle: number;
    firstColor: string;
    firstPosition: number;
    secondColor: string;
    secondPosition: number;
}

export const DEFAULT_GRADIENT: BackgroundGradient = {
    type: 'linear', angle: 135, firstColor: '#ecfdf5', firstPosition: 0,
    secondColor: '#065f46', secondPosition: 100,
};

const pattern = /^(linear|radial)-gradient\(\s*(?:(-?\d+(?:\.\d+)?)deg|circle)\s*,\s*(#[\da-f]{6})\s+(-?\d+(?:\.\d+)?)%\s*,\s*(#[\da-f]{6})\s+(-?\d+(?:\.\d+)?)%\s*\)$/i;

export function parseBackgroundGradient(value?: string): BackgroundGradient | null {
    const match = pattern.exec(value || '');
    if (!match || (match[1].toLowerCase() === 'linear') !== Boolean(match[2])) return null;
    const firstPosition = Number(match[4]);
    const secondPosition = Number(match[6]);
    if (firstPosition < 0 || firstPosition > 100 || secondPosition < 0 || secondPosition > 100) return null;
    return {
        type: match[1].toLowerCase() as 'linear' | 'radial', angle: match[2] ? Number(match[2]) : 135,
        firstColor: match[3], firstPosition, secondColor: match[5], secondPosition,
    };
}

export function formatBackgroundGradient(gradient: BackgroundGradient): string {
    const color = (value: string, fallback: string) => /^#[\da-f]{6}$/i.test(value) ? value : fallback;
    const position = (value: number) => Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
    const angle = Number.isFinite(gradient.angle) ? Math.min(360, Math.max(0, gradient.angle)) : 135;
    const start = `${color(gradient.firstColor, DEFAULT_GRADIENT.firstColor)} ${position(gradient.firstPosition)}%`;
    const end = `${color(gradient.secondColor, DEFAULT_GRADIENT.secondColor)} ${position(gradient.secondPosition)}%`;
    return gradient.type === 'radial'
        ? `radial-gradient(circle, ${start}, ${end})`
        : `linear-gradient(${angle}deg, ${start}, ${end})`;
}
