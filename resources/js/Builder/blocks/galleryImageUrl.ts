import { safeFooterLink } from './footerLinks';

/** Images must be HTTP(S) URLs or root-relative asset paths, never anchors. */
export function safeGalleryImageUrl(raw: string | undefined): string {
    const safe = safeFooterLink(raw);
    return safe.startsWith('#') ? '' : safe;
}
