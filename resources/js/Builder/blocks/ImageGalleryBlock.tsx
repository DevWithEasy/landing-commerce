import type { CSSProperties } from 'react';
import type { ImageGalleryBlockProps } from '@/types/builder';
import { safeGalleryImageUrl } from './galleryImageUrl';

const css = `.lc-gallery-root{container-type:inline-size}.lc-gallery-grid{display:grid;grid-template-columns:repeat(var(--gallery-mobile),minmax(0,1fr));gap:var(--gallery-gap)}@container (min-width:480px){.lc-gallery-grid{grid-template-columns:repeat(var(--gallery-tablet),minmax(0,1fr))}}@container (min-width:900px){.lc-gallery-grid{grid-template-columns:repeat(var(--gallery-desktop),minmax(0,1fr))}}`;
const allowed = (v: string | undefined, options: string[], fallback: string) => v && options.includes(v) ? v : fallback;
const ratios: Record<string, string> = { square: '1 / 1', landscape: '4 / 3', portrait: '3 / 4', wide: '16 / 9' };

export function ImageGalleryBlock({ props, isEditor = false }: { props: ImageGalleryBlockProps; isEditor?: boolean }) {
    const images = (Array.isArray(props.galleryImages) ? props.galleryImages.slice(0, 24) : []).filter(image => image && image.visible !== false && safeGalleryImageUrl(image.imageUrl));
    const desktop = allowed(props.desktopColumns, ['1', '2', '3', '4', '5', '6'], '3');
    const tablet = allowed(props.tabletColumns, ['1', '2', '3', '4'], '2');
    const mobile = allowed(props.mobileColumns, ['1', '2'], '1');
    const gap = allowed(props.galleryGap, ['0', '8', '16', '24', '32'], '16');
    const ratio = ratios[allowed(props.imageRatio, Object.keys(ratios), 'square')];
    const fit = props.imageFit === 'contain' ? 'contain' : 'cover';
    return <section className="lc-block-root lc-gallery-root w-full">
        <style>{css}</style>
        <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
            {props.title && <h2 data-lc-el="title" className="text-2xl font-bold text-slate-900">{props.title}</h2>}
            {props.description && <p data-lc-el="description" className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{props.description}</p>}
            {images.length > 0 && <div className="lc-gallery-grid mt-5" style={{ '--gallery-mobile': mobile, '--gallery-tablet': tablet, '--gallery-desktop': desktop, '--gallery-gap': `${gap}px` } as CSSProperties}>
                {images.map(image => <figure key={image.id} data-lc-el="item" className="min-w-0 overflow-hidden rounded-xl">
                    <img data-lc-el="image" src={safeGalleryImageUrl(image.imageUrl)} alt={image.altText || ''} loading="lazy" decoding="async" className="block w-full bg-slate-100" style={{ aspectRatio: ratio, objectFit: fit }} />
                    {image.caption && <figcaption data-lc-el="caption" className="break-words pt-2 text-sm text-slate-600">{image.caption}</figcaption>}
                </figure>)}
            </div>}
            {isEditor && images.length === 0 && (
                <div className="mt-5 space-y-3">
                    <div className="lc-gallery-grid" style={{ '--gallery-mobile': mobile, '--gallery-tablet': tablet, '--gallery-desktop': desktop, '--gallery-gap': `${gap}px` } as CSSProperties}>
                        {[1, 2, 3].map((slot) => (
                            <div key={slot} className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400" style={{ aspectRatio: ratio }}>
                                <span className="text-xs font-semibold text-slate-500">ছবি {slot}</span>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-slate-500">Content → Images থেকে ছবি যোগ করুন।</p>
                </div>
            )}
        </div>
    </section>;
}
