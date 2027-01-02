import { Link } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { Category, DefaultHeroConfig, Product, PromoBannersConfig, Slider } from '@/types';
import { BannerRowHero, GalleryFrameHero } from '@/Shared/Storefront/HeroLayouts';
import { isShopTypeHero, ShopTypeHero } from '@/Shared/Storefront/ShopTypeHeroes';
import { formatBdt } from '@/Shared/Storefront/formatBdt';
import { pickDisplayVariant, resolveProductImageUrl, resolveProductPrice } from '@/Shared/Storefront/productPricing';
import { safeStorefrontImage, safeStorefrontUrl } from '@/Shared/Storefront/safeLinks';
import type { HeroLayoutVariant, StorefrontTheme } from '@/types/storefront';

interface HeroSliderProps {
    sliders: Slider[];
    theme: StorefrontTheme;
    defaultHero?: DefaultHeroConfig;
    layout?: HeroLayoutVariant;
    categories?: Category[];
    promoBanners?: PromoBannersConfig;
    products?: Product[];
}

interface HeroPick {
    product: Product;
    image: string;
}

/** Up to three different photos of products on sale now, each product first contributing its main photo. */
function heroPicks(products: Product[]): HeroPick[] {
    const picks: HeroPick[] = [];
    const galleries = products.map((product) => ({
        product,
        urls: [
            pickDisplayVariant(product)?.images?.[0]?.url || resolveProductImageUrl(product),
            ...(product.images ?? []).map((image) => image.url),
            ...(product.combo_colors ?? []).map((color) => color.image_url),
        ],
    }));
    for (let position = 0; position < Math.max(0, ...galleries.map(({ urls }) => urls.length)); position++) {
        for (const { product, urls } of galleries) {
            const image = safeStorefrontImage(urls[position]);
            if (image && !picks.some((pick) => pick.image === image)) picks.push({ product, image });
            if (picks.length === 3) return picks;
        }
    }
    return picks;
}

function HeroProducts({ picks }: { picks: HeroPick[] }) {
    const [main, ...others] = picks;
    if (!main) return null;
    const price = resolveProductPrice(main.product, pickDisplayVariant(main.product)).effective;
    const href = (pick: HeroPick) => `/product/${encodeURIComponent(pick.product.slug)}`;
    return <div data-hero-products className="grid h-72 w-full max-w-md grid-cols-3 grid-rows-1 gap-3 sm:h-96 sm:gap-4">
        <Link href={href(main)} className={`group relative overflow-hidden rounded-2xl bg-soft shadow-2xl ${others.length ? 'col-span-2' : 'col-span-3'}`}>
            <img src={main.image} alt={main.product.title} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <span className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-xl bg-surface/95 px-3 py-2 text-ink shadow-sm">
                <span className="min-w-0"><span className="block truncate text-xs font-medium">{main.product.title}</span><span className="block text-sm font-bold text-price">{formatBdt(price)}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
        </Link>
        {others.length > 0 && <div className={`grid gap-3 sm:gap-4 ${others.length === 2 ? 'grid-rows-2' : ''}`}>
            {others.map((pick) => <Link key={pick.image} href={href(pick)} aria-label={pick.product.title} className="group relative overflow-hidden rounded-2xl bg-soft shadow-xl"><img src={pick.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" /></Link>)}
        </div>}
    </div>;
}

export function HeroSlider({ layout = 'boxed_slider', categories = [], promoBanners, ...props }: HeroSliderProps) {
    if (isShopTypeHero(layout)) return <ShopTypeHero layout={layout} sliders={props.sliders} defaultHero={props.defaultHero} products={props.products ?? []} storeName={props.theme.store_name} categories={categories} />;
    if (layout === 'gallery_frame' || layout === 'banner_row') {
        const Hero = layout === 'gallery_frame' ? GalleryFrameHero : BannerRowHero;
        return <Hero sliders={props.sliders} defaultHero={props.defaultHero} products={props.products ?? []} storeName={props.theme.store_name} />;
    }
    if (layout === 'boxed_slider' || !['bento_split', 'sidebar_mega_hero', 'compact_flash_hero', 'full_cover'].includes(layout)) return <HeroSliderCore {...props} />;
    if (layout === 'full_cover') return <div data-hero-layout={layout}><HeroSliderCore {...props} embedded cover /></div>;
    const safeLink = (url: string | undefined) => safeStorefrontUrl(url) || '/shop';
    const offers = promoBanners?.enabled ? promoBanners : undefined;
    return <div data-hero-layout={layout} className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className={layout === 'compact_flash_hero' ? '' : 'grid gap-4 lg:grid-cols-12'}>
            {layout === 'sidebar_mega_hero' && categories.length > 0 && <nav aria-label="Shop categories" className="hidden rounded-xl border border-line bg-surface p-4 lg:col-span-3 lg:flex lg:flex-col lg:justify-between"><div><h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Shop categories</h2><div className="space-y-0.5">{categories.slice(0, 8).map(category => <Link key={category.id} href={`/category/${encodeURIComponent(category.slug)}`} className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-ink hover:bg-soft transition-colors"><span>{category.name}</span>{Boolean(category.children?.length) && <span aria-hidden="true" className="text-muted">›</span>}</Link>)}</div></div>{categories.length < 5 && <div className="mt-4 pt-3 border-t border-line space-y-0.5"><p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Quick Links</p><Link href="/shop" className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-body hover:bg-soft hover:text-ink transition-colors"><span>All Products</span><ArrowRight className="w-3.5 h-3.5 opacity-60" /></Link><Link href="/shop?sort=latest" className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-body hover:bg-soft hover:text-ink transition-colors"><span>New Arrivals</span><ArrowRight className="w-3.5 h-3.5 opacity-60" /></Link><Link href="/track-order" className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-body hover:bg-soft hover:text-ink transition-colors"><span>Track Order</span><ArrowRight className="w-3.5 h-3.5 opacity-60" /></Link></div>}</nav>}
            <div className={layout === 'bento_split' ? 'lg:col-span-8' : layout === 'sidebar_mega_hero' && categories.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'}><HeroSliderCore {...props} embedded compact={layout === 'compact_flash_hero'} /></div>
            {layout === 'bento_split' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">{([offers?.seasonal, offers?.combo] as const).map((offer, i) => <Link key={i} href={safeLink(offer?.button_url)} className={`group relative flex min-h-36 items-end gap-3 overflow-hidden rounded-2xl p-5 sm:p-6 ${i ? 'border border-line bg-surface text-ink' : 'bg-cta text-cta-text'}`}><div className="relative z-10 min-w-0 flex-1"><p className="text-xs font-semibold opacity-75">{offer?.subtitle || (i ? 'Explore more' : 'Discover offers')}</p><p className="mt-1 font-serif text-xl font-bold leading-tight sm:text-2xl">{offer?.title || (i ? 'Combo Deals' : 'Featured collection')}</p><span className={`mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${i ? 'bg-soft text-ink' : 'bg-surface text-heading'}`}>{offer?.button_text || 'Shop now'}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span></div>{safeStorefrontImage(offer?.image_url) && <img src={safeStorefrontImage(offer?.image_url)} alt="" className="h-24 w-24 shrink-0 self-center rounded-xl object-cover" />}</Link>)}</div>}
        </div>
        {layout === 'compact_flash_hero' && <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand px-4 py-2.5 text-sm text-brand-text"><span className="font-medium">{offers?.seasonal?.title || 'Explore our latest offers'}</span><Link className="shrink-0 inline-flex items-center gap-1 rounded-md bg-surface px-3 py-1 text-xs font-bold text-heading shadow-2xs hover:bg-soft transition" href={safeLink(offers?.seasonal?.button_url)}>{offers?.seasonal?.button_text || 'Shop now'} →</Link></div>}
    </div>;
}

function HeroSliderCore({ sliders, theme, defaultHero, products = [], embedded = false, compact = false, cover = false }: HeroSliderProps & { embedded?: boolean; compact?: boolean; cover?: boolean }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const activeSlides = sliders.filter((s) => s.is_active);

    const nextSlide = useCallback(() => {
        if (activeSlides.length <= 1) return;
        setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, [activeSlides.length]);

    const prevSlide = useCallback(() => {
        if (activeSlides.length <= 1) return;
        setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
    }, [activeSlides.length]);

    // Keyboard Navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') prevSlide();
            if (e.key === 'ArrowRight') nextSlide();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [nextSlide, prevSlide]);

    // Autoplay Timer (checks reduced motion)
    useEffect(() => {
        if (activeSlides.length <= 1 || isPaused) return;

        const prefersReducedMotion =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (prefersReducedMotion) return;

        const timer = setInterval(() => {
            nextSlide();
        }, 5000);

        return () => clearInterval(timer);
    }, [activeSlides.length, isPaused, nextSlide]);

    // Fallback hero if no slides are uploaded or active
    if (activeSlides.length === 0) {
        const badgeText = defaultHero ? defaultHero.badge_text : 'NEW COLLECTION';
        const heroTitle = defaultHero?.title || 'Modern Fashion for Everyday Life';
        const heroDescription =
            defaultHero !== undefined
                ? defaultHero.description
                : `Discover premium clothing, shoes, watches and accessories curated by ${theme.store_name} for a stylish lifestyle.`;
        const primaryBtnText = defaultHero ? defaultHero.primary_button_text : 'Shop Now';
        const primaryBtnUrl = (embedded ? safeStorefrontUrl(defaultHero?.primary_button_url) : defaultHero?.primary_button_url) || '/shop';
        const secondaryBtnText = defaultHero ? defaultHero.secondary_button_text : 'Explore Collection';
        const secondaryBtnUrl = (embedded ? safeStorefrontUrl(defaultHero?.secondary_button_url) : defaultHero?.secondary_button_url) || '/shop?sort=latest';
        const cardTitle = defaultHero?.card_title || 'Curated Essentials';
        const cardSubtitle = defaultHero?.card_subtitle || '100% Authentic · Fast Cash on Delivery';
        const picks = heroPicks(products);
        const heroImageUrl = (embedded ? safeStorefrontImage(defaultHero?.image_url) : defaultHero?.image_url) || '';

        return (
            <div className={embedded ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6'}>
                <div className={`sf-brand-panel bg-brand relative overflow-hidden text-brand-text ${cover ? '' : 'rounded-2xl'}`}>
                    <div className={`grid grid-cols-1 md:grid-cols-12 items-center ${compact ? 'min-h-[220px] sm:min-h-[260px]' : cover ? 'mx-auto max-w-7xl min-h-[380px] sm:min-h-[540px]' : 'min-h-[340px] sm:min-h-[430px]'}`}>
                        <div className={`md:col-span-7 relative z-10 ${compact ? 'p-6 sm:p-8' : cover ? 'px-4 py-10 sm:px-6 sm:py-14 lg:px-8' : 'p-6 sm:p-12 lg:p-14'}`}>
                            {badgeText && (
                                <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.18em] opacity-85 mb-3">
                                    {badgeText}
                                </span>
                            )}
                            <h1 className="text-[2rem] sm:text-5xl lg:text-6xl font-serif font-bold tracking-tight leading-[1.1] text-balance mb-4">
                                {heroTitle}
                            </h1>
                            {heroDescription && (
                                <p className="text-sm sm:text-base opacity-85 max-w-md mb-7 leading-relaxed">
                                    {heroDescription}
                                </p>
                            )}
                            {(primaryBtnText || secondaryBtnText) && (
                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                    {primaryBtnText && (
                                        <Link
                                            href={primaryBtnUrl}
                                            className={`sf-cta inline-flex items-center gap-2 h-12 px-5 sm:px-7 font-semibold rounded-full shadow-lg text-sm ${cover ? 'bg-cta text-cta-text' : 'bg-surface text-heading'}`}
                                        >
                                            <span>{primaryBtnText}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    )}
                                    {secondaryBtnText && (
                                        <Link
                                            href={secondaryBtnUrl}
                                            className="inline-flex items-center h-12 px-4 sm:px-6 border border-current/40 hover:bg-white/10 text-brand-text font-medium rounded-full transition text-sm"
                                        >
                                            {secondaryBtnText}
                                        </Link>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className={`${compact ? 'hidden' : !heroImageUrl && picks.length ? `flex items-center pb-6 md:py-8 md:pl-0 ${cover ? 'px-4 md:pr-6 lg:pr-8' : 'px-6 md:pr-10'}` : 'hidden md:flex items-end pr-6 pt-6'} md:col-span-5 h-full justify-center relative`}>
                            {!heroImageUrl && picks.length ? <HeroProducts picks={picks} /> : heroImageUrl ? (
                                <div className="w-full max-w-[360px] h-[320px] rounded-t-full bg-soft border border-white/20 overflow-hidden">
                                    <img
                                        src={heroImageUrl}
                                        alt={heroTitle}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="w-full max-w-[360px] h-[320px] rounded-t-full bg-soft border border-white/20 flex flex-col items-center justify-center text-center p-8">
                                    <span className="text-xs font-bold uppercase tracking-widest text-heading/70 mb-2">
                                        {theme.store_name}
                                    </span>
                                    <p className="font-serif text-2xl font-bold text-heading leading-snug">
                                        {cardTitle}
                                    </p>
                                    {cardSubtitle && (
                                        <p className="text-xs text-body mt-2">
                                            {cardSubtitle}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={embedded ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6'}>
            <div
                className={`relative w-full overflow-hidden bg-brand group ${cover ? '' : 'rounded-2xl'}`}
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onFocus={() => setIsPaused(true)}
                onBlur={() => setIsPaused(false)}
                aria-roledescription="carousel"
                aria-label="Homepage Banners"
            >
                {/* Slide Track */}
                <div className={`relative w-full ${compact ? 'aspect-[16/7] min-h-[235px] sm:min-h-[260px] max-h-[300px]' : cover ? 'h-[420px] sm:h-[480px] lg:h-[580px]' : 'aspect-[16/8] sm:aspect-[21/8] md:aspect-[24/8.5] max-h-[430px] min-h-[280px]'}`}>
                    {activeSlides.map((slide, index) => {
                        const isActive = index === currentIndex % activeSlides.length;

                        return (
                            <div
                                key={slide.id}
                                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                                }`}
                                aria-hidden={!isActive}
                            >
                                <picture>
                                    {(embedded ? safeStorefrontImage(slide.mobile_image_url) : slide.mobile_image_url) && (
                                        <source media="(max-width: 640px)" srcSet={(embedded ? safeStorefrontImage(slide.mobile_image_url) : slide.mobile_image_url) || undefined} />
                                    )}
                                    <img
                                        src={embedded ? safeStorefrontImage(slide.image_url) || undefined : slide.image_url}
                                        alt={slide.title}
                                        className="w-full h-full object-cover"
                                    />
                                </picture>

                                {/* Deep Forest Green Overlay & Text Content */}
                                {(slide.title || slide.subtitle) && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-brand/95 via-brand/75 to-transparent flex items-center">
                                        <div className={`w-full ${cover ? 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8' : 'px-7 sm:px-12 lg:px-14'}`}>
                                            <div className="max-w-lg text-brand-text space-y-3">
                                                {slide.subtitle && (
                                                    <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] opacity-90">
                                                        {slide.subtitle}
                                                    </p>
                                                )}
                                                <h2 className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight leading-[1.12]">
                                                    {slide.title}
                                                </h2>
                                                <div className="pt-2 flex flex-wrap items-center gap-3">
                                                    <Link
                                                        href={(embedded ? safeStorefrontUrl(slide.link_url) : slide.link_url) || '/shop'}
                                                        className={`sf-cta inline-flex items-center gap-2 h-11 sm:h-12 px-6 sm:px-7 font-semibold text-xs sm:text-sm rounded-full shadow-lg ${cover ? 'bg-cta text-cta-text' : 'bg-surface text-heading'}`}
                                                    >
                                                        <span>{slide.button_text || 'Shop Now'}</span>
                                                        <ArrowRight className="w-4 h-4" />
                                                    </Link>
                                                    <Link
                                                        href="/shop?sort=latest"
                                                        className="inline-flex items-center h-11 sm:h-12 px-5 border border-current/40 hover:bg-white/10 text-brand-text font-medium text-xs sm:text-sm rounded-full transition"
                                                    >
                                                        Explore Collection
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Carousel Arrow Controls (touch-visible on mobile, hover on desktop) */}
                {activeSlides.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={prevSlide}
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-stone-900/45 hover:bg-stone-900/70 text-white transition backdrop-blur-xs opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                            aria-label="Previous slide"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={nextSlide}
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-stone-900/45 hover:bg-stone-900/70 text-white transition backdrop-blur-xs opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                            aria-label="Next slide"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>

                        {/* Bottom-left Dots Indicators (matching mockup) */}
                        <div className="absolute bottom-4 left-7 sm:left-12 z-20 flex items-center gap-1.5">
                            {activeSlides.map((_, dotIdx) => (
                                <button
                                    key={dotIdx}
                                    type="button"
                                    onClick={() => setCurrentIndex(dotIdx)}
                                    className={`h-2 rounded-full transition-all duration-300 ${
                                        dotIdx === currentIndex
                                            ? 'w-5 bg-cta'
                                            : 'w-2 bg-white/50 hover:bg-white/80'
                                    }`}
                                    aria-label={`Go to slide ${dotIdx + 1}`}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
