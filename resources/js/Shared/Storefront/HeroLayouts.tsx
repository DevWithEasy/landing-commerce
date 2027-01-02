import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import type { DefaultHeroConfig, Product, Slider } from '@/types';
import { pickDisplayVariant, resolveProductImageUrl } from './productPricing';
import { safeStorefrontImage, safeStorefrontUrl } from './safeLinks';

export interface HeroProps { sliders: Slider[]; defaultHero?: DefaultHeroConfig; products: Product[]; storeName: string }

/** Full-size photos, not thumbnails: these heroes show one picture very large. */
export function productPhoto(product: Product): string | undefined {
    return safeStorefrontImage(product.primaryImage?.url || product.primary_image?.url || resolveProductImageUrl(product, pickDisplayVariant(product))) || undefined;
}

export function productPhotos(products: Product[], count: number): string[] {
    return [...new Set(products.map(productPhoto).filter((photo): photo is string => Boolean(photo)))].slice(0, count);
}

export function SlidePicture({ slide, className }: { slide: Slider; className: string }) {
    const mobile = safeStorefrontImage(slide.mobile_image_url);
    return <picture>{mobile && <source media="(max-width: 640px)" srcSet={mobile} />}<img src={safeStorefrontImage(slide.image_url) || undefined} alt={slide.title} className={className} /></picture>;
}

/** One picture at a time, as tall as the screen, changed only when the shopper asks. */
export function GalleryFrameHero({ sliders, defaultHero, products, storeName }: HeroProps) {
    const { t } = useStorefrontLanguage();
    const [current, setCurrent] = useState(0);
    const slides = sliders.filter((slide) => slide.is_active);
    const height = 'h-[calc(100svh-10rem)] lg:h-[calc(100svh-9.5rem)] min-h-[30rem] max-h-[60rem]';
    const button = 'sf-cta inline-flex min-h-12 items-center bg-cta px-7 text-sm font-semibold text-cta-text';
    if (slides.length === 0) {
        const title = defaultHero?.title || storeName;
        const image = safeStorefrontImage(defaultHero?.image_url) || productPhotos(products, 1)[0];
        return <section data-hero-layout="gallery_frame" className={`relative grid overflow-hidden bg-brand text-brand-text ${height} ${image ? 'lg:grid-cols-2' : ''}`}>
            {image && <div className="absolute inset-0 lg:relative lg:order-2"><img src={image} alt="" className="h-full w-full object-cover lg:absolute lg:inset-0" /><span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent lg:hidden" /></div>}
            <div className={`relative flex flex-col justify-end px-4 pb-10 sm:px-8 lg:px-14 lg:pb-16 ${image ? 'text-white lg:text-brand-text' : ''}`}>
                <h1 className="max-w-[14ch] text-balance font-serif text-4xl leading-[1.08] sm:text-6xl xl:text-7xl">{title}</h1>
                {defaultHero?.description && <p className="mt-5 line-clamp-3 max-w-md text-sm leading-relaxed opacity-85 sm:text-base">{defaultHero.description}</p>}
                {(defaultHero?.primary_button_text ?? t('Shop Now')) && <div className="mt-7"><Link href={safeStorefrontUrl(defaultHero?.primary_button_url) || '/shop'} className={button}>{defaultHero?.primary_button_text ?? t('Shop Now')}</Link></div>}
            </div>
        </section>;
    }
    const index = current % slides.length;
    const slide = slides[index];
    const step = (direction: -1 | 1) => setCurrent((index + direction + slides.length) % slides.length);
    return <section data-hero-layout="gallery_frame" aria-roledescription="carousel" aria-label={t('Featured')} className={`relative overflow-hidden bg-brand text-white ${height}`}>
        <SlidePicture key={slide.id} slide={slide} className="absolute inset-0 h-full w-full object-cover" />
        {(slide.title || slides.length > 1) && <span className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-black/90 via-black/55 to-transparent" />}
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-6 px-4 pb-8 sm:px-8 lg:px-14 lg:pb-14">
            <div aria-live="polite">
                {slide.title && <h2 className="max-w-[16ch] text-balance font-serif text-4xl leading-[1.08] sm:text-6xl xl:text-7xl">{slide.title}</h2>}
                {slide.subtitle && <p className="mt-4 max-w-md text-sm opacity-90 sm:text-base">{slide.subtitle}</p>}
                {(slide.title || slide.button_text) && <div className="mt-6"><Link href={safeStorefrontUrl(slide.link_url) || '/shop'} className={button}>{slide.button_text || t('Shop Now')}</Link></div>}
            </div>
            {slides.length > 1 && <div className="flex items-center gap-3"><span className="text-sm tabular-nums">{index + 1} / {slides.length}</span>{([[-1, 'Previous slide', ChevronLeft], [1, 'Next slide', ChevronRight]] as const).map(([direction, label, Icon]) => <button key={label} type="button" onClick={() => step(direction)} aria-label={t(label)} className="flex h-11 w-11 items-center justify-center border border-white/60 hover:bg-white/15"><Icon className="h-5 w-5" aria-hidden="true" /></button>)}</div>}
        </div>
    </section>;
}

/** Offers side by side in one slim row, so products stay close to the top of the page. */
export function BannerRowHero({ sliders, defaultHero, products, storeName }: HeroProps) {
    const { t } = useStorefrontLanguage();
    const slides = sliders.filter((slide) => slide.is_active);
    const shell = 'mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8';
    if (slides.length === 0) {
        const photos = productPhotos(products, 3);
        return <section data-hero-layout="banner_row" className={shell}>
            <div className="sf-brand-panel flex items-center justify-between gap-5 overflow-hidden rounded-2xl bg-brand px-5 py-5 text-brand-text sm:px-8 sm:py-6">
                <div className="min-w-0">
                    <h1 className="text-balance text-xl font-bold leading-snug sm:text-3xl">{defaultHero?.title || storeName}</h1>
                    {(defaultHero?.primary_button_text ?? t('Shop Now')) && <Link href={safeStorefrontUrl(defaultHero?.primary_button_url) || '/shop'} className="sf-cta mt-4 inline-flex min-h-10 items-center rounded-full bg-surface px-5 text-sm font-semibold text-heading">{defaultHero?.primary_button_text ?? t('Shop Now')}</Link>}
                </div>
                {photos.length > 0 && <div className="flex shrink-0 -space-x-5" aria-hidden="true">{photos.map((photo, index) => <img key={photo} src={photo} alt="" className={`h-20 w-20 rounded-full border-4 border-brand object-cover sm:h-28 sm:w-28 ${index > 0 ? 'hidden sm:block' : ''}`} />)}</div>}
            </div>
        </section>;
    }
    const width = slides.length === 1 ? 'w-full aspect-[5/2] lg:aspect-[9/2]' : slides.length === 2 ? 'w-[86%] aspect-[2/1] lg:w-[calc(50%-0.5rem)] lg:aspect-[5/2]' : 'w-[86%] aspect-[2/1] sm:w-[48%] lg:w-[calc(33.333%-0.67rem)]';
    return <section data-hero-layout="banner_row" aria-label={t('Offers')} className={shell}>
        <div className="sf-scroll-x -mx-4 flex snap-x scroll-px-4 gap-3 px-4 sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0">
            {slides.map((slide) => <Link key={slide.id} href={safeStorefrontUrl(slide.link_url) || '/shop'} className={`group relative shrink-0 snap-start overflow-hidden rounded-2xl bg-brand ${width}`}>
                <SlidePicture slide={slide} className="absolute inset-0 h-full w-full object-cover" />
                {slide.title && <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/25 to-transparent p-4 text-white sm:p-5"><span className="line-clamp-2 text-lg font-bold leading-snug sm:text-xl">{slide.title}</span>{slide.button_text && <span className="mt-1 text-sm font-semibold underline underline-offset-4">{slide.button_text}</span>}</span>}
            </Link>)}
        </div>
    </section>;
}
