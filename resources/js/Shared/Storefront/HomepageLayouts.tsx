import { Link } from '@inertiajs/react';
import { ArrowRight, Truck } from 'lucide-react';
import { SafeImage } from '@/Shared/SafeImage';
import type { Category, PromoBannersConfig } from '@/types';
import type { CategoryStripVariant, PromoBannerLayoutVariant } from '@/types/storefront';
import { safeStorefrontImage, safeStorefrontUrl } from './safeLinks';

export function CategoryStrip({ categories, layout }: { categories: Category[]; layout: CategoryStripVariant }) {
    const strip = layout === 'icon_pills' ? 'flex gap-3 overflow-x-auto pb-2' : layout === 'circle_story' ? 'grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-10' : layout === 'tall_lookbook' ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6' : 'grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-3';
    return <section data-category-layout={layout} className="mx-auto max-w-7xl px-4 pb-4 pt-8 sm:px-6 lg:px-8"><div className={strip}>{categories.slice(0, layout === 'tall_lookbook' ? 12 : 10).map(cat => {
        const pill = layout === 'icon_pills', circle = layout === 'circle_story', tall = layout === 'tall_lookbook';
        return <Link key={cat.id} href={`/category/${encodeURIComponent(cat.slug)}`} className={pill ? 'flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface p-2 pr-4 text-sm font-semibold text-ink hover:bg-soft' : circle ? 'group flex flex-col items-center gap-2 text-center' : tall ? 'group relative overflow-hidden rounded-xl bg-soft' : 'group flex flex-col items-center justify-between rounded-xl border border-line/60 bg-soft p-2.5 text-center transition-all hover:brightness-95'}>
            <div className={pill ? 'h-10 w-10 overflow-hidden rounded-full' : circle ? 'aspect-square w-full overflow-hidden rounded-full border border-line bg-soft' : tall ? 'aspect-[3/4] w-full overflow-hidden' : 'mb-1.5 flex aspect-square w-full items-center justify-center overflow-hidden'}><SafeImage src={safeStorefrontImage(cat.image_url)} alt={cat.name} className={`h-full w-full ${pill || circle || tall ? 'object-cover' : 'object-contain'} transition duration-300 group-hover:scale-105`} fallbackText="" fallbackClassName="bg-transparent" fallbackIcon={<span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 font-serif text-lg font-bold text-heading">{cat.name.charAt(0)}</span>} /></div>
            <span className={tall ? 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-8 text-sm font-bold text-white' : 'line-clamp-1 text-xs font-semibold text-ink'}>{cat.name}</span>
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
        return <article className={`${kind === 'seasonal' ? 'bg-brand text-brand-text' : 'border border-line bg-surface text-ink'} flex ${layout === 'full_strip' ? 'min-h-0 rounded-2xl px-6 py-5' : 'min-h-32 rounded-xl p-5'} items-center justify-between gap-4 ${layout === 'asymmetric_showcase' ? (kind === 'seasonal' ? 'lg:col-span-7' : 'lg:col-span-5') : ''}`}>
            <div className={`min-w-0 ${layout === 'full_strip' ? 'flex flex-1 flex-wrap items-center justify-between gap-4' : ''}`}>
                <div>
                    {kind === 'seasonal' && seasonal?.badge && <span className="mb-1 inline-block text-[11px] font-semibold uppercase tracking-[0.16em] opacity-80">{seasonal.badge}</span>}
                    {kind === 'combo' && (combo?.badge_label || combo?.badge_value) && <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-sale px-2 py-0.5 text-[10px] font-bold text-white">{combo.badge_label} {combo.badge_value}</span>}
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p className="mt-1 text-sm opacity-80">{offer?.subtitle ?? (kind === 'seasonal' ? 'On Selected Items' : 'Buy More, Save More')}</p>
                </div>
                {(offer?.button_text ?? 'Shop now') && <Link href={href(offer?.button_url)} className={`${layout === 'full_strip' ? 'mt-0' : 'mt-3'} inline-flex shrink-0 items-center gap-1 rounded-lg px-4 py-2 text-xs font-semibold transition ${btnClasses}`}>{offer?.button_text ?? 'Shop now'} <ArrowRight className="h-4 w-4" /></Link>}
            </div>
            {image && <SafeImage src={image} alt={name} className="h-24 w-24 shrink-0 rounded-lg object-cover" fallbackText="" />}
        </article>;
    };
    return <section data-promo-layout={layout} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"><div className={layout === 'asymmetric_showcase' ? 'grid gap-4 lg:grid-cols-12' : layout === 'three_column_mini' ? 'grid gap-4 md:grid-cols-3' : 'grid gap-2'}>{card('seasonal')}{card('combo')}{layout === 'three_column_mini' && <article className="flex items-center gap-3 rounded-xl border border-line bg-surface p-5 text-ink"><Truck className="h-8 w-8 text-price" aria-hidden="true" /><div><h3 className="font-bold">Fast Delivery</h3><p className="text-sm text-muted">Cash on delivery available</p></div></article>}</div></section>;
}
