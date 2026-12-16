/** Defensive URL validation for storefront data. Server validation remains authoritative. */
export function safeStorefrontUrl(value: unknown): string {
    if (typeof value !== 'string' || !value || value.length > 2048) return '';
    // eslint-disable-next-line no-control-regex -- browser URL parsing removes ASCII controls.
    if (/[\x00-\x20\x7f\\]/.test(value)) return '';
    let decoded = value;
    for (let i = 0; i < 3; i++) {
        try {
            const next = decodeURIComponent(decoded);
            // eslint-disable-next-line no-control-regex -- encoded controls and backslashes are unsafe.
            if (/[\x00-\x1f\x7f\\]/.test(next)) return '';
            if (next === decoded) break;
            decoded = next;
        } catch { return ''; }
    }
    if (value.startsWith('/')) return decoded.startsWith('/') && !decoded.startsWith('//') ? value : '';
    if (value.startsWith('#')) return decoded.startsWith('#') ? value : '';
    if (/^https?:\/\//i.test(value)) {
        try { const url = new URL(value); return url.hostname && !url.username && !url.password && ['http:', 'https:'].includes(url.protocol) ? value : ''; } catch { return ''; }
    }
    return /^(?:tel|mailto):[^?#]+(?:\?[^#]*)?$/i.test(value) ? value : '';
}
export function safeStorefrontImage(value: unknown): string {
    const url = safeStorefrontUrl(value);
    if (!url || url.startsWith('#') || /^(tel|mailto):/i.test(url)) return '';
    try { return /\.(png|jpe?g|webp)$/i.test(new URL(url, 'https://store.invalid').pathname) ? url : ''; } catch { return ''; }
}
export function safeStorefrontColor(value: unknown, fallback: string): string {
    return typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback;
}
