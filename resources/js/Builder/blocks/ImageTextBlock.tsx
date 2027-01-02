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
    const buttonStyle = { backgroundColor: safeColor(props.buttonBgColor, 'var(--lc-primary, #16a34a)'), color: safeColor(props.buttonTextColor, '#ffffff') };
    const buttonClass = 'inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90';
    return (
        <section className="lc-block-root lc-image-text-root w-full">
            <style>{layoutCss}</style>
            <div className="lc-image-text-container mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
                <div className={layout}>
                    <div className="lc-image-text-media relative">
                        {imageUrl ? <img src={imageUrl} alt={props.altText || ''} data-lc-el="image" className="w-full h-auto rounded-2xl object-cover" /> :
                            <div data-lc-el="image" className="flex min-h-64 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-slate-100 text-slate-500">
                                <span className="flex flex-col items-center gap-2 text-sm">
                                    <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                    <span>Add image</span>
                                </span>
                            </div>}
                        {props.badgeText && (
                            <span data-lc-el="badge" className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/92 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-md backdrop-blur-sm">
                                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                                <span>{props.badgeText}</span>
                            </span>
                        )}
                    </div>
                    <div className="lc-image-text-content space-y-4">
                        {props.title && <h2 data-lc-el="title" className="text-3xl font-bold leading-tight text-slate-900">{props.title}</h2>}
                        {props.description && <p data-lc-inline="description" data-lc-el="description" className="whitespace-pre-line text-base leading-relaxed text-slate-600">{props.description}</p>}
                        {Array.isArray(props.metrics) && props.metrics.some(m => m && (m.value || m.label)) && (
                            <div data-lc-el="metrics" className="flex flex-wrap items-stretch gap-2.5">
                                {props.metrics.filter(m => m && (m.value || m.label)).map((metric, idx) => (
                                    <div key={metric.id || idx} className="min-w-24 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                                        {metric.value && <div className="text-lg font-extrabold leading-tight text-slate-900">{metric.value}</div>}
                                        {metric.label && <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{metric.label}</div>}
                                    </div>
                                ))}
                            </div>
                        )}
                        {props.showButton !== false && props.buttonText && (target ? <a data-lc-el="button" href={target} onClick={isEditor ? (event) => event.preventDefault() : undefined} style={buttonStyle} className={buttonClass}>{props.buttonText}</a> : <span data-lc-el="button" aria-disabled="true" style={buttonStyle} className={buttonClass}>{props.buttonText}</span>)}
                    </div>
                </div>
            </div>
        </section>
    );
}
