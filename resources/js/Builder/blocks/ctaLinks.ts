import { safeContactEmail, safeContactPhone, safeContactWeb } from './businessContactLinks';

/** Keep the allowlist in sync with CtaLinks.php. Empty means disabled, not checkout. */
export function safeCtaTarget(raw: string | undefined): string {
    const value = (raw || '').trim();
    // eslint-disable-next-line no-control-regex
    if (!value || value.length > 2048 || /[\s\\"'<>\x00-\x1f\x7f]/.test(value)) return '';
    if (value === '#' || /^#[a-zA-Z][a-zA-Z0-9_.:-]*$/.test(value)) return value;
    if (/^\/(?!\/)[\x21-\x7e]*$/.test(value)) return value;
    if (/^tel:/i.test(value)) {
        const number = safeContactPhone(value.slice(4));
        return number ? `tel:${number}` : '';
    }
    if (/^mailto:/i.test(value)) {
        const email = safeContactEmail(value.slice(7));
        return email ? `mailto:${email}` : '';
    }
    const web = safeContactWeb(value);
    if (web) return web;
    // Existing relative paths remain usable; schemes and protocol-relative URLs do not.
    return /^[a-zA-Z0-9._~-][a-zA-Z0-9._~\-/?#%&=+]*$/.test(value) ? value : '';
}

export function whatsappNumber(raw: string | undefined): string {
    const number = safeContactPhone(raw);
    const digits = number.replace(/^\+/, '');
    return /^[1-9][0-9]{7,14}$/.test(digits) ? digits : '';
}

export function whatsappTarget(raw: string | undefined, message = ''): string {
    const number = whatsappNumber(raw);
    if (!number) return '';
    const text = message.trim();
    return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text).replace(/[!'()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}` : ''}`;
}
