import { Link } from '@inertiajs/react';
import { ChevronRight, ArrowRight, Truck } from 'lucide-react';
import { useState } from 'react';
import { SafeImage } from '@/Shared/SafeImage';
import type { Category, PromoBannersConfig } from '@/types';
import type { BannerSectionItem, CategoryStripVariant, PromoBannerLayoutVariant } from '@/types/storefront';
import { safeStorefrontImage, safeStorefrontUrl } from './safeLinks';

/** Tile sizes that always fill complete rows, whatever the number of categories. */
function mosaicTileSpan(index: number, count: number): string {
    if (index >= 5) {
        const lastRow = count - 5;
        if (lastRow === 1) return 'col-span-2 lg:col-span-4';
        return lastRow === 2 || (lastRow === 3 && index === 5) ? 'col-span-2' : '';
    }
    if (count >= 3 && index === 0) return 'col-span-2 row-span-2';
    if (count <= 3 || (count === 4 && index === 1)) return 'col-span-2';
    return '';
}

function CategoryMosaic({ categories }: { categories: Category[] }) {
    const tiles = categories.slice(0, 9);
    return <section data-category-layout="mosaic_tiles" className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6 lg:px-8"><div className="grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] sm:gap-4 lg:grid-cols-4">{tiles.map((cat, index) => {
        const image = safeStorefrontImage(cat.image_url);
        return <Link key={cat.id} href={`/category/${encodeURIComponent(cat.slug)}`} className={`group sf-brand-panel relative overflow-hidden rounded-2xl bg-brand text-brand-text ${mosaicTileSpan(index, tiles.length)}`}>
            {image && <><img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" /><span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" /></>}
            <span className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 sm:p-5 ${image ? 'text-white' : ''}`}><span className={`font-serif font-bold leading-tight ${index === 0 && tiles.length >= 3 ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg'}`}>{cat.name}</span><ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        </Link>;
    })}</div></section>;
}

const categoryHref = (category: Pick<Category, 'slug'>) => `/category/${encodeURIComponent(category.slug)}`;

/** Category names set as large type; the photo beside them follows the name in focus. */
function CategoryNameIndex({ categories }: { categories: Category[] }) {
    const names = categories.slice(0, 8);
    const [activeId, setActiveId] = useState<number | null>(null);
    const pictured = names.filter((category) => safeStorefrontImage(category.image_url));
    const shown = pictured.find((category) => category.id === activeId) ?? pictured[0];
    return <section data-category-layout="name_index" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20"><div className={shown ? 'grid items-center gap-12 lg:grid-cols-12' : ''}>
        {shown && <div className="relative hidden aspect-[4/5] overflow-hidden bg-soft lg:col-span-4 lg:col-start-2 lg:block"><img key={shown.id} src={safeStorefrontImage(shown.image_url) || undefined} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
        <ul className={shown ? 'lg:col-span-6 lg:col-start-7' : ''}>{names.map((category) => {
            const image = safeStorefrontImage(category.image_url);
            return <li key={category.id} className="border-b border-line first:border-t">
                <Link href={categoryHref(category)} onMouseEnter={() => setActiveId(category.id)} onFocus={() => setActiveId(category.id)} className="flex min-h-20 items-center justify-between gap-4 py-3 font-serif text-2xl leading-tight text-ink hover:text-price sm:text-4xl lg:min-h-24">
                    <span>{category.name}</span>
                    {image && <span className="h-16 w-16 shrink-0 overflow-hidden bg-soft lg:hidden"><img src={image} alt="" loading="lazy" className="h-full w-full object-cover" /></span>}
                </Link>
            </li>;
        })}</ul>
    </div></section>;
}

/** Every category with its sub-categories written out, for catalogues people scan by part name. */
function CategoryDirectory({ categories }: { categories: Category[] }) {
    return <section data-category-layout="directory" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><div className="grid grid-cols-2 gap-x-6 gap-y-7 border-t-2 border-heading pt-6 md:grid-cols-3 lg:grid-cols-5">{categories.map((category) => <div key={category.id} className="min-w-0">
        <h3 className="text-sm font-bold text-ink"><Link href={categoryHref(category)} className="inline-block py-1 hover:text-price hover:underline">{category.name}</Link></h3>
        {category.children && category.children.length > 0 && <ul>{category.children.map((child) => <li key={child.id}><Link href={categoryHref(child)} className="inline-block py-1 text-sm text-body hover:text-price hover:underline">{child.name}</Link></li>)}</ul>}
    </div>)}</div></section>;
}

const SHELF_TINTS = ['var(--color-brand)', 'var(--color-cta)', 'var(--color-price)', 'var(--color-highlight)'];

/** Small tinted tiles, two rows deep on a phone, so many aisles fit above the products. */
function CategoryAisleShelf({ categories }: { categories: Category[] }) {
    const tiles = categories.slice(0, 16);
    return <section data-category-layout="aisle_shelf" className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8"><div className={`sf-scroll-x -mx-4 grid grid-flow-col auto-cols-[5.5rem] gap-2.5 px-4 sm:mx-0 sm:auto-cols-[6.5rem] sm:gap-3 sm:px-0 lg:auto-cols-fr ${tiles.length > 8 ? 'grid-rows-2' : tiles.length > 4 ? 'grid-rows-2 sm:grid-rows-1' : 'grid-rows-1'}`}>{tiles.map((category, index) => {
        const tint = SHELF_TINTS[index % SHELF_TINTS.length];
        return <Link key={category.id} href={categoryHref(category)} className="group min-w-0 text-center">
            <span className="flex h-20 items-center justify-center overflow-hidden rounded-2xl sm:h-24" style={{ backgroundColor: `color-mix(in srgb, ${tint} 14%, var(--color-surface))` }}><SafeImage src={safeStorefrontImage(category.image_url)} alt="" loading="lazy" className="h-[82%] w-[82%] rounded-xl object-cover transition motion-safe:group-hover:scale-105" fallbackText="" fallbackClassName="bg-transparent" fallbackIcon={<span className="text-2xl font-bold text-heading">{category.name.charAt(0)}</span>} /></span>
            <span className="mt-1.5 line-clamp-2 text-xs font-semibold leading-tight text-ink sm:text-sm">{category.name}</span>
        </Link>;
    })}</div></section>;
}

/** Toy-box tiles: the name on a block of colour with the picture peeking out of its corner. */
function CategoryColorBlocks({ categories }: { categories: Category[] }) {
    return <section data-category-layout="color_blocks" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">{categories.slice(0, 10).map((category, index) => {
        const image = safeStorefrontImage(category.image_url);
        return <Link key={category.id} href={categoryHref(category)} className="group relative block aspect-[6/5] overflow-hidden rounded-[1.75rem] p-4" style={{ backgroundColor: `color-mix(in srgb, ${SHELF_TINTS[(index + 1) % SHELF_TINTS.length]} 26%, var(--color-surface))` }}>
            <span className="relative z-10 line-clamp-2 text-lg font-extrabold leading-tight text-ink sm:text-xl">{category.name}</span>
            {image && <span className="absolute -bottom-5 -right-5 h-[68%] w-[62%] overflow-hidden rounded-full border-4 border-surface bg-surface transition duration-300 motion-safe:group-hover:-translate-x-1 motion-safe:group-hover:-translate-y-1"><img src={image} alt="" loading="lazy" className="h-full w-full object-cover" /></span>}
        </Link>;
    })}</div></section>;
}

/** Shelf labels: names only, for shops with many subjects and no need for pictures. */
function CategoryTextLabels({ categories }: { categories: Category[] }) {
    return <section data-category-layout="text_labels" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><ul className="flex flex-wrap gap-2 sm:gap-2.5">{categories.map((category) => <li key={category.id}><Link href={categoryHref(category)} className="inline-flex min-h-11 items-center rounded-sm border border-line border-b-highlight border-b-2 bg-surface px-3.5 font-serif text-sm text-ink hover:bg-soft sm:px-5 sm:text-base">{category.name}</Link></li>)}</ul></section>;
}

/** One line per need, with what is inside written out, so nobody has to guess from a picture. */
function CategoryNeedList({ categories }: { categories: Category[] }) {
    return <section data-category-layout="need_list" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{categories.slice(0, 12).map((category) => <li key={category.id} className="border-b border-line"><Link href={categoryHref(category)} className="group flex min-h-20 items-center gap-4 py-3">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-soft"><SafeImage src={safeStorefrontImage(category.image_url)} alt="" loading="lazy" className="h-full w-full object-cover" fallbackText="" fallbackClassName="bg-transparent" fallbackIcon={<span className="text-xl font-bold text-heading">{category.name.charAt(0)}</span>} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold text-ink group-hover:underline">{category.name}</span>{category.children && category.children.length > 0 && <span className="line-clamp-1 text-sm text-muted">{category.children.map((child) => child.name).join(', ')}</span>}</span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
    </Link></li>)}</ul></section>;
}

/** Tall leaning photographs, side by side like runners at a start line. */
function CategorySlantPanels({ categories }: { categories: Category[] }) {
    return <section data-category-layout="slant_panels" className="mx-auto max-w-7xl overflow-hidden px-4 py-8 sm:px-6 lg:px-8"><div className="sf-scroll-x -mx-4 flex gap-2 px-8 sm:mx-0 sm:px-5">{categories.slice(0, 10).map((category) => {
        const image = safeStorefrontImage(category.image_url);
        return <Link key={category.id} href={categoryHref(category)} className="group relative block h-60 w-36 shrink-0 -skew-x-6 overflow-hidden bg-brand sm:h-80 sm:w-48 lg:min-w-44 lg:flex-1">
            {image && <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full skew-x-6 scale-125 object-cover transition duration-500 motion-safe:group-hover:scale-[1.32]" />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
            <span className="absolute inset-x-4 bottom-4 skew-x-6 text-lg font-black leading-tight text-white sm:text-xl">{category.name}</span>
        </Link>;
    })}</div></section>;
}

/** A banner the merchant added: an image with optional words and a link. */
export function ImageBannerSection({ section }: { section: BannerSectionItem }) {
    const image = safeStorefrontImage(section.image_url);
    const href = safeStorefrontUrl(section.link_url);
    if (!image && !section.title) return null;
    const words = (section.title || section.subtitle || (href && section.view_all_label)) && <>
        {section.title && <h2 className="text-balance font-serif text-2xl font-bold leading-tight sm:text-4xl">{section.title}</h2>}
        {section.subtitle && <p className="mt-2 max-w-md text-sm opacity-90 sm:text-base">{section.subtitle}</p>}
        {href && section.view_all_label && <Link href={href} className="sf-cta mt-5 inline-flex min-h-11 items-center rounded-full bg-cta px-6 text-sm font-semibold text-cta-text">{section.view_all_label}</Link>}
    </>;
    if (section.layout === 'split' && image && words) return <section data-banner-layout="split" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><div className="grid overflow-hidden rounded-2xl bg-soft text-ink md:grid-cols-2"><img src={image} alt="" loading="lazy" className="aspect-[4/3] h-full w-full object-cover" /><div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-14">{words}</div></div></section>;
    const full = section.layout === 'full';
    const picture = image && <img src={image} alt={words ? '' : section.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />;
    const box = `relative block overflow-hidden ${image ? 'aspect-[3/2] text-white sm:aspect-[3/1]' : 'sf-brand-panel text-brand-text'} bg-brand ${full ? '' : 'rounded-2xl'}`;
    return <section data-banner-layout={full ? 'full' : 'boxed'} className={full ? 'py-8' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8'}>
        {words
            ? <div className={box}>{picture}{image && <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />}<div className={`${image ? 'absolute inset-x-0 bottom-0' : ''} p-5 sm:p-8 ${full ? 'mx-auto max-w-7xl sm:px-6 lg:px-8' : ''}`}>{words}</div></div>
            : href ? <Link href={href} aria-label={section.view_all_label || href} className={box}>{picture}</Link> : <div className={box}>{picture}</div>}
    </section>;
}

export function CategoryStrip({ categories, layout }: { categories: Category[]; layout: CategoryStripVariant }) {
    if (layout === 'mosaic_tiles') return <CategoryMosaic categories={categories} />;
    if (layout === 'name_index') return <CategoryNameIndex categories={categories} />;
    if (layout === 'directory') return <CategoryDirectory categories={categories} />;
    if (layout === 'aisle_shelf') return <CategoryAisleShelf categories={categories} />;
    if (layout === 'color_blocks') return <CategoryColorBlocks categories={categories} />;
    if (layout === 'text_labels') return <CategoryTextLabels categories={categories} />;
    if (layout === 'need_list') return <CategoryNeedList categories={categories} />;
    if (layout === 'slant_panels') return <CategorySlantPanels categories={categories} />;
    const strip = layout === 'icon_pills' ? 'sf-scroll-x -mx-4 flex gap-3 px-4 pb-2 sm:mx-0 sm:px-0' : layout === 'circle_story' ? 'sf-scroll-x -mx-4 flex gap-5 px-4 py-1 sm:mx-0 sm:gap-8 sm:px-0 [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto' : layout === 'tall_lookbook' ? 'flex flex-wrap justify-center gap-3 sm:gap-4' : 'grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-3';
    return <section data-category-layout={layout} className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6 lg:px-8"><div className={strip}>{categories.slice(0, layout === 'tall_lookbook' ? 12 : 10).map(cat => {
        const pill = layout === 'icon_pills', circle = layout === 'circle_story', tall = layout === 'tall_lookbook';
        return <Link key={cat.id} href={`/category/${encodeURIComponent(cat.slug)}`} className={pill ? 'flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface p-2 pr-4 text-sm font-semibold text-ink hover:bg-soft' : circle ? 'group flex w-20 shrink-0 flex-col items-center gap-2.5 text-center sm:w-28' : tall ? 'group relative w-[calc(50%-0.375rem)] overflow-hidden rounded-xl bg-soft sm:w-[calc(33.333%-0.67rem)] lg:w-[calc(16.666%-0.84rem)] lg:min-w-44' : 'group flex flex-col items-center justify-between rounded-xl border border-line/60 bg-soft p-2.5 text-center transition-all hover:brightness-95'}>
            <div className={pill ? 'h-10 w-10 overflow-hidden rounded-full' : circle ? 'aspect-square w-full overflow-hidden rounded-full border-2 border-surface bg-soft outline-2 outline-line transition group-hover:outline-brand' : tall ? 'aspect-[3/4] w-full overflow-hidden' : 'mb-1.5 flex aspect-square w-full items-center justify-center overflow-hidden'}><SafeImage src={safeStorefrontImage(cat.image_url)} alt={cat.name} className={`h-full w-full ${pill || circle || tall ? 'object-cover' : 'object-contain'} transition duration-300 group-hover:scale-105`} fallbackText="" fallbackClassName="bg-transparent" fallbackIcon={<span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 font-serif text-lg font-bold text-heading">{cat.name.charAt(0)}</span>} /></div>
            <span className={tall ? 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-8 text-sm font-bold text-white' : 'line-clamp-1 text-xs font-semibold text-ink sm:text-sm'}>{cat.name}</span>
        </Link>;
    })}</div></section>;
}

export function PromoLayouts({ layout, promo }: { layout: Exclude<PromoBannerLayoutVariant, 'dual_split'>; promo?: PromoBannersConfig }) {
    const seasonal = promo?.seasonal, combo = promo?.combo;
    const href = (url: string | undefined) => safeStorefrontUrl(url) || '/shop';
    const card = (kind: 'seasonal' | 'combo') => {
        const offer = kind === 'seasonal' ? seasonal : combo;
        const name = offer?.title || (kind === 'seasonal' ? 'Up to 50% OFF' : 'Combo Deals');
        const image = safeStorefrontImage(offer?.image_url);
        const btnClasses = kind === 'seasonal'
            ? 'bg-surface hover:bg-soft text-heading shadow-xs'
            : 'bg-cta hover:bg-cta-hover text-cta-text';
        return <article className={`${kind === 'seasonal' ? 'sf-brand-panel bg-brand text-brand-text' : 'border border-line bg-surface text-ink'} flex ${layout === 'full_strip' ? 'min-h-0 rounded-2xl px-6 py-5' : 'min-h-44 rounded-2xl p-7 sm:p-9'} items-center justify-between gap-4 ${layout === 'asymmetric_showcase' ? (kind === 'seasonal' ? 'lg:col-span-7' : 'lg:col-span-5') : ''}`}>
            <div className={`min-w-0 ${layout === 'full_strip' ? 'flex flex-1 flex-wrap items-center justify-between gap-4' : ''}`}>
                <div>
                    {kind === 'seasonal' && seasonal?.badge && <span className="mb-1 inline-block text-[11px] font-semibold uppercase tracking-[0.16em] opacity-80">{seasonal.badge}</span>}
                    {kind === 'combo' && (combo?.badge_label || combo?.badge_value) && <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-sale px-2 py-0.5 text-[10px] font-bold text-white">{combo.badge_label} {combo.badge_value}</span>}
                    <h3 className={`font-serif font-bold leading-tight ${layout === 'asymmetric_showcase' ? 'text-2xl sm:text-4xl' : 'text-xl'}`}>{name}</h3>
                    <p className="mt-1 text-sm opacity-80">{offer?.subtitle ?? (kind === 'seasonal' ? 'On Selected Items' : 'Buy More, Save More')}</p>
                </div>
                {(offer?.button_text ?? 'Shop now') && <Link href={href(offer?.button_url)} className={`${layout === 'full_strip' ? 'mt-0' : 'mt-5'} sf-cta inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold sm:text-sm ${btnClasses}`}>{offer?.button_text ?? 'Shop now'} <ArrowRight className="h-4 w-4" /></Link>}
            </div>
            {image && <SafeImage src={image} alt={name} className="h-28 w-28 shrink-0 rounded-xl object-cover sm:h-36 sm:w-36" fallbackText="" />}
        </article>;
    };
    return <section data-promo-layout={layout} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><div className={layout === 'asymmetric_showcase' ? 'grid gap-4 lg:grid-cols-12' : layout === 'three_column_mini' ? 'grid gap-4 md:grid-cols-3' : 'grid gap-2'}>{card('seasonal')}{card('combo')}{layout === 'three_column_mini' && <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-5 text-ink"><Truck className="h-8 w-8 text-price" aria-hidden="true" /><div><h3 className="font-bold">Fast Delivery</h3><p className="text-sm text-muted">Cash on delivery available</p></div></article>}</div></section>;
}
