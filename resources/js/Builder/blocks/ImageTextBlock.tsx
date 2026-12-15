import { safeCtaTarget } from './ctaLinks';
import type { ImageTextBlockProps } from '@/types/builder';

// The same allowlist is applied by the published renderer. Do not render arbitrary schemes.
export function safeImageTextUrl(value: string | undefined, image = false): string {
    const url = (value || '').trim();
    // Reject invisible control characters before a URL reaches the browser.
    // eslint-disable-next-line no-control-regex
    if (!url || /[\s\u0000-\u001f\u007f\\]/.test(url)) return '';
    if (/^\/(?!\/)/.test(url) || /^https?:\/\/[^/]+/i.test(url)) return url;
    if (!image && (/^#[\w-]+$/.test(url) || /^tel:\+?[0-9()-]+$/i.test(url) || /^mailto:[^@\s]+@[^@\s]+$/i.test(url))) return url;
    return '';
}

const safeColor = (value: string | undefined, fallback: string) =>
    value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fallback;

const layoutCss = `
.lc-image-text-root { container-type: inline-size; }
.lc-image-text-layout { display: grid; grid-template-columns: minmax(0,1fr); gap: 2rem; align-items: center; }
.lc-image-text-media { order: 0; min-width: 0; }
.lc-image-text-content { order: 1; min-width: 0; }
.lc-image-text-mobile-last .lc-image-text-media { order: 2; }
@container (min-width: 768px) {
 .lc-image-text-layout { grid-template-columns: repeat(2,minmax(0,1fr)); }
 .lc-image-text-layout.lc-image-text-desktop-left .lc-image-text-media { order: 0; }
 .lc-image-text-layout.lc-image-text-desktop-right .lc-image-text-media { order: 2; }
}`;

export function ImageTextBlock({ props, isEditor = false }: { props: ImageTextBlockProps; isEditor?: boolean }) {
    const imageUrl = safeImageTextUrl(props.imageUrl, true);
    const target = safeCtaTarget(props.buttonTarget);
    const layout = `lc-image-text-layout lc-image-text-desktop-${props.imagePosition === 'right' ? 'right' : 'left'} ${props.mobileImagePosition === 'last' ? 'lc-image-text-mobile-last' : ''}`;
    const buttonStyle = { backgroundColor: safeColor(props.buttonBgColor, '#16a34a'), color: safeColor(props.buttonTextColor, '#ffffff') };
    const buttonClass = 'inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90';
    return (
        <section className="lc-block-root lc-image-text-root w-full">
            <style>{layoutCss}</style>
            <div className="lc-image-text-container mx-auto max-w-7xl px-4 py-8">
                <div className={layout}>
                    <div className="lc-image-text-media">
                        {imageUrl ? <img src={imageUrl} alt={props.altText || ''} data-lc-el="image" className="w-full h-auto rounded-2xl object-cover" /> :
                            <div data-lc-el="image" className="flex min-h-64 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><span>Add image</span></div>}
                    </div>
                    <div className="lc-image-text-content space-y-4">
                        {props.title && <h2 data-lc-el="title" className="text-3xl font-bold leading-tight text-slate-900">{props.title}</h2>}
                        {props.description && <p data-lc-el="description" className="whitespace-pre-line text-base leading-relaxed text-slate-600">{props.description}</p>}
                        {props.showButton !== false && props.buttonText && (target ? <a data-lc-el="button" href={target} onClick={isEditor ? (event) => event.preventDefault() : undefined} style={buttonStyle} className={buttonClass}>{props.buttonText}</a> : <span data-lc-el="button" aria-disabled="true" style={buttonStyle} className={buttonClass}>{props.buttonText}</span>)}
                    </div>
                </div>
            </div>
        </section>
    );
}
