import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Headphones,
    RefreshCw,
    ShieldCheck,
    Truck,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StorefrontLayout } from '@/Layouts/StorefrontLayout';
import { HeroSlider } from '@/Shared/HeroSlider';
import { ProductCard } from '@/Shared/ProductCard';
import { SafeImage } from '@/Shared/SafeImage';
import { SeoHead } from '@/Shared/SeoHead';
import { CategoryStrip, PromoLayouts } from '@/Shared/Storefront/HomepageLayouts';
import { productGridClasses } from '@/Shared/Storefront/productGrid';
import type { Category } from '@/types';
import type { HomepageSectionKey, StorefrontHomeProps } from '@/types/storefront';

function CategorySectionSkeleton() {
    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
            <div className="flex items-center justify-between mb-6">
                <div className="h-8 w-44 bg-stone-200/80 rounded-lg" />
                <div className="h-4 w-20 bg-stone-200/80 rounded" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div
                        key={i}
                        className="rounded-2xl border border-stone-200/80 bg-white p-3 space-y-3 shadow-2xs"
                    >
                        <div className="w-full aspect-[4/5] bg-stone-100 rounded-xl" />
                        <div className="h-4 bg-stone-100 rounded w-3/4" />
                        <div className="h-4 bg-stone-100 rounded w-1/3" />
                    </div>
                ))}
            </div>
        </section>
    );
}

export default function Home({
    sliders,
    defaultHero,
    promoBanners,
    categories,
    newArrivals,
    categorySections,
    remainingCategoryIds = [],
    otherProducts = [],
    theme,
    sectionsConfig,
    storefrontHomepageConfigured, storefrontHomepage, storefrontProductCardConfigured, storefrontProductCard,
}: StorefrontHomeProps) {
    const homeConfig = storefrontHomepageConfigured ? storefrontHomepage : null;
    const cardConfig = storefrontProductCardConfigured ? storefrontProductCard : null;
    const productGrid = productGridClasses(cardConfig, 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5');
    const section = (key: HomepageSectionKey) => homeConfig?.sections.find(item => item.key === key);
    const enabled = (key: HomepageSectionKey, legacy: boolean) => homeConfig ? (section(key)?.enabled ?? false) : legacy;
    const headingStyle = homeConfig?.section_heading_style ?? 'classic';
    const headingClass = headingStyle === 'centered' ? 'flex flex-col items-center gap-3 text-center mb-7 sm:mb-9' : headingStyle === 'accent_bar' ? 'flex items-center justify-between gap-4 border-l-4 border-highlight pl-4 mb-7' : 'flex items-end justify-between mb-7 gap-4';
    const categoryEnabled = enabled('category_sections', sectionsConfig.category_sections_enabled);
    const customHeading = (key: HomepageSectionKey) => {
        const item = section(key);
        return item && (item.title || item.subtitle)
            ? <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8"><div className={`${headingClass} mb-0`}><div>{item.title && <h2 className="text-2xl font-bold text-ink">{item.title}</h2>}{item.subtitle && <p className="mt-1 text-sm text-muted">{item.subtitle}</p>}</div>{item.view_all_label && <Link href="/shop" className="text-xs font-semibold text-stone-700 hover:text-price">{item.view_all_label} →</Link>}</div></div>
            : null;
    };
    const [loadedCategorySections, setLoadedCategorySections] = useState<Category[]>(categorySections);
    const [pendingCategoryIds, setPendingCategoryIds] = useState<number[]>(remainingCategoryIds);
    const [isLoadingNextCategory, setIsLoadingNextCategory] = useState<boolean>(false);
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const categoryPosition = homeConfig?.sections.findIndex(item => item.key === 'category_sections') ?? -1;
    const otherPosition = homeConfig?.sections.findIndex(item => item.key === 'other_products') ?? -1;
    const waitForCategories = Boolean(homeConfig && categoryEnabled && categoryPosition >= 0 && categoryPosition < otherPosition && pendingCategoryIds.length > 0);

    useEffect(() => {
        setLoadedCategorySections(categorySections);
    }, [categorySections]);

    useEffect(() => {
        setPendingCategoryIds(remainingCategoryIds);
    }, [remainingCategoryIds]);

    useEffect(() => {
        if (!categoryEnabled || pendingCategoryIds.length === 0) {
            return;
        }

        const currentSentinel = sentinelRef.current;
        if (!currentSentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const target = entries[0];
                if (target?.isIntersecting && !isLoadingNextCategory && pendingCategoryIds.length > 0) {
                    const nextId = pendingCategoryIds[0];
                    setIsLoadingNextCategory(true);

                    fetch(`/storefront/home/category-section/${nextId}`, {
                        headers: {
                            Accept: 'application/json',
                        },
                    })
                        .then((res) => res.json())
                        .then((data) => {
                            if (data.status === 'ok' && data.category) {
                                setLoadedCategorySections((prev) => [...prev, data.category]);
                            }
                            setPendingCategoryIds((prev) => prev.filter((id) => id !== nextId));
                        })
                        .catch(() => {
                            setPendingCategoryIds((prev) => prev.filter((id) => id !== nextId));
                        })
                        .finally(() => {
                            setIsLoadingNextCategory(false);
                        });
                }
            },
            {
                rootMargin: '350px 0px',
                threshold: 0.05,
            }
        );

        observer.observe(currentSentinel);

        return () => {
            observer.disconnect();
        };
    }, [pendingCategoryIds, isLoadingNextCategory, categoryEnabled]);
    const homeJsonLd = useMemo(() => {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        return [
            {
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: theme.store_name,
                url: origin,
                potentialAction: {
                    '@type': 'SearchAction',
                    target: `${origin}/shop?search={search_term_string}`,
                    'query-input': 'required name=search_term_string',
                },
            },
            {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: theme.store_name,
                url: origin,
                logo: theme.logo_url || undefined,
                contactPoint: theme.store_phone
                    ? {
                          '@type': 'ContactPoint',
                          telephone: theme.store_phone,
                          contactType: 'customer service',
                          areaServed: 'BD',
                      }
                    : undefined,
            },
        ];
    }, [theme]);

    const sectionViews: Record<HomepageSectionKey, ReactNode> = {
        hero_slider: <>
{homeConfig && section('hero_slider')?.enabled && customHeading('hero_slider')}
            {/* 1. Hero Slider Section */}
            {enabled('hero_slider', sectionsConfig.hero_slider_enabled) && (
                <section>
                    <HeroSlider sliders={sliders} theme={theme} defaultHero={defaultHero} layout={homeConfig?.hero_layout ?? 'boxed_slider'} categories={categories} promoBanners={promoBanners} products={newArrivals} />
                </section>
            )}


        </>,
        categories: <>
{homeConfig && categories.length > 0 && section('categories')?.enabled && customHeading('categories')}
            {/* 2. Compact Category Strip (matching mockup) */}
            {enabled('categories', sectionsConfig.categories_enabled) && categories.length > 0 && (
                (!homeConfig?.category_layout || homeConfig.category_layout === 'grid_cards') ? (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
                    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-3">
                        {categories.slice(0, 10).map((cat) => (
                            <Link
                                key={cat.id}
                                href={`/category/${encodeURIComponent(cat.slug)}`}
                                className="group bg-soft hover:brightness-95 border border-line/60 rounded-xl p-2.5 transition-all text-center flex flex-col items-center justify-between"
                            >
                                <div className="w-full aspect-square mb-1.5 flex items-center justify-center overflow-hidden">
                                    <SafeImage
                                        src={cat.image_url}
                                        alt={cat.name}
                                        className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                                        fallbackText=""
                                        fallbackClassName="bg-transparent"
                                        fallbackIcon={
                                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-heading font-serif font-bold text-lg">
                                                {cat.name.charAt(0)}
                                            </span>
                                        }
                                    />
                                </div>
                                <span className="text-xs font-semibold text-ink group-hover:text-heading transition line-clamp-1">
                                    {cat.name}
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
                ) : <CategoryStrip categories={categories} layout={homeConfig.category_layout} />
            )}


        </>,
        new_arrivals: <>
            {/* 3. New Arrivals Section */}
            {enabled('new_arrivals', sectionsConfig.new_arrivals_enabled) && newArrivals.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                    <div className={headingClass}>
                        <div>
                            <h2 className="text-2xl sm:text-[2rem] font-serif font-bold text-ink tracking-tight leading-tight text-balance">
                                {section('new_arrivals')?.title || 'New Arrivals'}
                            </h2>
                            {homeConfig && section('new_arrivals')?.subtitle && (
                                <p className="text-sm text-muted mt-1">{section('new_arrivals')?.subtitle}</p>
                            )}
                        </div>
                        {(section('new_arrivals')?.view_all_label || (!homeConfig && 'View All')) && (<Link
                            href="/shop?sort=latest"
                            className="group/link inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs sm:text-sm font-semibold text-ink hover:border-current hover:text-price transition shrink-0"
                        >
                            <span>{section('new_arrivals')?.view_all_label || 'View All'}</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>)}
                    </div>

                    <div className={productGrid}>
                        {newArrivals.slice(0, cardConfig?.desktop_columns === 5 ? 5 : newArrivals.length >= 8 ? 8 : newArrivals.length > 4 ? 4 : 4).map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </section>
            )}


        </>,
        category_sections: <>
            {/* 4. Category Collection Product Showcases (with Lazy Infinite Scroll) */}
            {categoryEnabled && (loadedCategorySections.length > 0 || pendingCategoryIds.length > 0) && (
                <div className="space-y-4">
                    {homeConfig && section('category_sections')?.enabled && customHeading('category_sections')}
                    {loadedCategorySections.map((catSection) => {
                        if (!catSection.products || catSection.products.length === 0) return null;

                        return (
                            <section
                                key={catSection.id}
                                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
                            >
                                <div className={headingClass}>
                                    <div>
                                        <h2 className="text-2xl sm:text-[2rem] font-serif font-bold text-ink tracking-tight leading-tight text-balance">
                                            {catSection.name}
                                        </h2>
                                        {catSection.description && (
                                            <p className="text-xs text-muted mt-1 max-w-xl line-clamp-1">
                                                {catSection.description}
                                            </p>
                                        )}
                                    </div>
                                    {(section('category_sections')?.view_all_label || (!homeConfig && 'View All')) && (<Link
                                        href={`/category/${catSection.slug}`}
                                        className="group/link inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs sm:text-sm font-semibold text-ink hover:border-current hover:text-price transition shrink-0"
                                    >
                                        <span>{section('category_sections')?.view_all_label || 'View All'}</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>)}
                                </div>

                                <div className={productGrid}>
                                    {catSection.products.slice(0, 8).map((product) => (
                                        <ProductCard key={product.id} product={product} />
                                    ))}
                                </div>
                            </section>
                        );
                    })}

                    {/* Shimmer Skeleton Loader when fetching next category */}
                    {isLoadingNextCategory && <CategorySectionSkeleton />}

                    {/* Sentinel target for IntersectionObserver */}
                    {pendingCategoryIds.length > 0 && (
                        <div ref={sentinelRef} className="h-6 w-full pointer-events-none" />
                    )}

                    {/* 4.b Others Product Section (renders at the very end of category streams) */}
                    {!homeConfig && pendingCategoryIds.length === 0 && otherProducts.length > 0 && (
                        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl sm:text-[2rem] font-serif font-bold text-ink tracking-tight leading-tight text-balance">
                                    {section('other_products')?.title || 'Others Product'}
                                </h2>
                                {(section('other_products')?.view_all_label || (!homeConfig && 'View All')) && (<Link
                                    href="/shop"
                                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-stone-700 hover:text-price transition"
                                >
                                    <span>{section('other_products')?.view_all_label || 'View All'}</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>)}
                            </div>

                            <div className={productGrid}>
                                {otherProducts.slice(0, 8).map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            )}


        </>,
        other_products: <>
            {/* If category sections disabled but uncategorized products exist */}
            {enabled('other_products', !sectionsConfig.category_sections_enabled) && (homeConfig || !categoryEnabled) && !waitForCategories && otherProducts.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                    <div className={headingClass}>
                        <div>
                            <h2 className="text-2xl sm:text-[2rem] font-serif font-bold text-ink tracking-tight leading-tight text-balance">
                                {section('other_products')?.title || 'Others Product'}
                            </h2>
                            {homeConfig && section('other_products')?.subtitle && (
                                <p className="text-sm text-muted mt-1">{section('other_products')?.subtitle}</p>
                            )}
                        </div>
                        {(section('other_products')?.view_all_label || (!homeConfig && 'View All')) && (<Link
                            href="/shop"
                            className="group/link inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs sm:text-sm font-semibold text-ink hover:border-current hover:text-price transition shrink-0"
                        >
                            <span>{section('other_products')?.view_all_label || 'View All'}</span>
                            <ArrowRight className="w-4 h-4" />
                        </Link>)}
                    </div>

                    <div className={productGrid}>
                        {otherProducts.slice(0, 8).map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </section>
            )}


        </>,
        promo_banners: <>
{homeConfig && section('promo_banners')?.enabled && customHeading('promo_banners')}
            {/* 5. Dual Promo Banners (Seasonal Sale + Combo Deals) */}
            {enabled('promo_banners', promoBanners?.enabled ?? true) && homeConfig?.promo_layout && homeConfig.promo_layout !== 'dual_split' && <PromoLayouts layout={homeConfig.promo_layout} promo={promoBanners} />}
            {enabled('promo_banners', promoBanners?.enabled ?? true) && (!homeConfig?.promo_layout || homeConfig.promo_layout === 'dual_split') && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Left: Deep Forest Green Seasonal Sale (no gradient) */}
                        <div className="sf-brand-panel bg-brand rounded-2xl text-brand-text p-7 sm:p-10 flex items-center justify-between gap-4 min-h-[190px] relative overflow-hidden">
                            <div className="relative z-10 max-w-xs">
                                {(promoBanners?.seasonal.badge ?? 'SEASONAL SALE') && (
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] opacity-80">
                                        {promoBanners?.seasonal.badge ?? 'SEASONAL SALE'}
                                    </span>
                                )}
                                <h3 className="text-2xl sm:text-3xl font-serif font-bold mt-1 leading-tight">
                                    {promoBanners?.seasonal.title || 'Up to 50% OFF'}
                                </h3>
                                {(promoBanners?.seasonal.subtitle ?? 'On Selected Items') && (
                                    <p className="text-xs opacity-80 mt-1">
                                        {promoBanners?.seasonal.subtitle ?? 'On Selected Items'}
                                    </p>
                                )}
                                {(promoBanners?.seasonal.button_text ?? 'Shop the Sale') && (
                                    <Link
                                        href={promoBanners?.seasonal.button_url || '/shop'}
                                        className="mt-5 inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-surface hover:bg-soft text-heading text-xs font-semibold shadow-xs transition"
                                    >
                                        <span>{promoBanners?.seasonal.button_text ?? 'Shop the Sale'}</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                )}
                            </div>

                            {promoBanners?.seasonal.image_url && (
                                <div className="relative z-10 w-24 h-28 sm:w-32 sm:h-36 rounded-xl overflow-hidden border border-white/15 shrink-0">
                                    <img
                                        src={promoBanners.seasonal.image_url}
                                        alt={promoBanners.seasonal.title || 'Seasonal Sale'}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Right: Warm Sand Combo Deals */}
                        <div className="rounded-2xl bg-soft border border-line/80 p-7 sm:p-10 flex items-center justify-between gap-4 min-h-[190px] relative overflow-hidden">
                            <div className="relative z-10 max-w-xs">
                                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-ink leading-tight">
                                    {promoBanners?.combo.title || 'Combo Deals'}
                                </h3>
                                {(promoBanners?.combo.subtitle ?? 'Buy More, Save More') && (
                                    <p className="text-xs text-body mt-1">
                                        {promoBanners?.combo.subtitle ?? 'Buy More, Save More'}
                                    </p>
                                )}
                                {(promoBanners?.combo.button_text ?? 'Shop Combo') && (
                                    <Link
                                        href={promoBanners?.combo.button_url || '/shop'}
                                        className="mt-5 inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-cta hover:bg-cta-hover text-cta-text text-xs font-semibold transition"
                                    >
                                        <span>{promoBanners?.combo.button_text ?? 'Shop Combo'}</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                )}
                            </div>

                            <div className="relative z-10 flex items-center gap-3 shrink-0">
                                {promoBanners?.combo.image_url && (
                                    <div className="w-20 h-24 sm:w-28 sm:h-32 rounded-xl overflow-hidden border border-stone-300/70">
                                        <img
                                            src={promoBanners.combo.image_url}
                                            alt={promoBanners.combo.title || 'Combo Deals'}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                )}
                                {(promoBanners?.combo.badge_label || promoBanners?.combo.badge_value || !promoBanners) && (
                                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-sale text-white flex flex-col items-center justify-center shrink-0">
                                        <span className="text-[10px] font-semibold uppercase tracking-wider leading-none">
                                            {promoBanners?.combo.badge_label ?? 'SAVE'}
                                        </span>
                                        <span className="text-xl sm:text-2xl font-bold leading-tight">
                                            {promoBanners?.combo.badge_value ?? '30%'}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            )}


        </>,
        trust_badges: <>
{homeConfig && section('trust_badges')?.enabled && customHeading('trust_badges')}
            {/* 6. 4-Column Trust & Value Proposition Badges */}
            {enabled('trust_badges', true) && (homeConfig ? <section className="mx-auto max-w-7xl px-4 pb-12 pt-2 sm:px-6 lg:px-8"><div className="grid grid-cols-2 gap-5 rounded-xl border border-line/80 bg-surface px-6 py-5 lg:grid-cols-4">{homeConfig.trust_badges.filter(item => item.visible).map(item => { const Icon = {truck: Truck, refresh: RefreshCw, shield: ShieldCheck, headphones: Headphones}[item.icon]; return <div key={item.id} className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cta/10 text-price"><Icon className="h-5 w-5" aria-hidden="true" /></div><div><h4 className="text-xs font-bold text-ink sm:text-sm">{item.title}</h4><p className="text-[11px] text-muted">{item.subtitle}</p></div></div>; })}</div></section> : (            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 pt-2">
                <div className="bg-surface rounded-xl border border-line/80 px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center shrink-0 text-heading">
                            <Truck className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="text-xs sm:text-sm font-serif font-bold text-ink">Fast Delivery</h4>
                            <p className="text-[11px] text-muted">All over Bangladesh</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center shrink-0 text-heading">
                            <RefreshCw className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="text-xs sm:text-sm font-serif font-bold text-ink">Easy Return</h4>
                            <p className="text-[11px] text-muted">7 days hassle-free return</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center shrink-0 text-heading">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="text-xs sm:text-sm font-serif font-bold text-ink">Secure Payment</h4>
                            <p className="text-[11px] text-muted">100% secure &amp; COD options</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center shrink-0 text-heading">
                            <Headphones className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="text-xs sm:text-sm font-serif font-bold text-ink">Customer Support</h4>
                            <p className="text-[11px] text-muted">Dedicated support anytime</p>
                        </div>
                    </div>
                </div>
            </section>))}

        </>,
    };
    const sectionOrder: HomepageSectionKey[] = homeConfig ? homeConfig.sections.map(item => item.key) : ['hero_slider', 'categories', 'new_arrivals', 'category_sections', 'other_products', 'promo_banners', 'trust_badges'];

    return (
        <StorefrontLayout theme={theme} categories={categories}>
            <SeoHead
                title={`${theme.store_name} - Modern Online Shopping`}
                description={`${theme.store_name} - Authentic products, attractive discounts & fast Cash on Delivery across Bangladesh.`}
                canonicalUrl="/"
                theme={theme}
                jsonLd={homeJsonLd}
            />

            {sectionOrder.map(key => <Fragment key={key}>{sectionViews[key]}</Fragment>)}
        </StorefrontLayout>
    );
}
