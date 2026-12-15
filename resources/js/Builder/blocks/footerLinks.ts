import { safeContactWeb } from './businessContactLinks';

/** Absolute HTTP(S), same-site root paths, or page anchors only. */
export function safeFooterLink(raw: string | undefined): string {
    const value = (raw || '').trim();
    if (value.length > 2048 || /[\s\\"'<>]/.test(value)) return '';
    if (/^\/(?!\/)[\x21-\x7e]*$/.test(value) || /^#[a-zA-Z][a-zA-Z0-9_.:-]*$/.test(value)) return value;
    return safeContactWeb(value);
}
