import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import { ProductCard } from '@/Shared/ProductCard';
import { SafeImage } from '@/Shared/SafeImage';
import type { Category, Product } from '@/types';
import type { ProductSectionLayout } from '@/types/storefront';
import { safeStorefrontImage } from './safeLinks';

const categoryHref = (category: Pick<Category, 'slug'>) => `/category/${encodeURIComponent(category.slug)}`;

function ProductCarousel({ products }: { products: Product[] }) {
    const { t } = useStorefrontLanguage();
    const track = useRef<HTMLDivElement>(null);
    const move = (direction: -1 | 1) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' });
    return <div data-product-layout="carousel" className="relative sm:[&_.sf-cta:has(>span)>svg]:hidden">
        <div ref={track} className="sf-scroll-x -mx-4 flex snap-x scroll-px-4 gap-3 px-4 py-1 sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0">
            {products.map((product) => <div key={product.id} className="flex w-[44%] shrink-0 snap-start flex-col sm:w-[30%] lg:w-[23%] xl:w-[18.6%] [&>*]:flex-1"><ProductCard product={product} /></div>)}
        </div>
        {products.length > 4 && <div className="mt-4 hidden justify-end gap-2 lg:flex">
            {([[-1, 'Previous products', ChevronLeft], [1, 'Next products', ChevronRight]] as const).map(([direction, label, Icon]) => <button key={label} type="button" onClick={() => move(direction)} aria-label={t(label)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink hover:border-current"><Icon className="h-5 w-5" aria-hidden="true" /></button>)}
        </div>}
    </div>;
}

function PriceList({ products, columns = 2 }: { products: Product[]; columns?: 1 | 2 }) {
    return <div data-product-layout="price_list" className={`rounded-md border border-line bg-surface px-3 sm:px-4 ${columns === 2 ? 'grid lg:grid-cols-2 lg:gap-x-8' : ''}`}>
        {products.map((product, index) => <div key={product.id} className={`min-w-0 border-line ${index > 0 ? 'border-t' : ''} ${columns === 2 && index === 1 ? 'lg:border-t-0' : ''}`}><ProductCard product={product} view="row" /></div>)}
    </div>;
}

/** Every category with its sub-categories beside a dense price list, like the counter of a parts shop. */
function DirectoryList({ products, categories }: { products: Product[]; categories: Category[] }) {
    const { t } = useStorefrontLanguage();
    if (categories.length === 0) return <PriceList products={products} />;
    return <div data-product-layout="directory_list" className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6">
        <nav aria-label={t('All categories')} className="min-w-0 lg:self-start lg:rounded-md lg:border lg:border-line lg:bg-surface lg:py-2">
            <ul className="sf-scroll-x -mx-4 flex gap-2 px-4 lg:mx-0 lg:block lg:max-h-[43rem] lg:overflow-y-auto lg:px-0">
                {categories.map((category) => <li key={category.id} className="shrink-0">
                    <Link href={categoryHref(category)} className="inline-flex min-h-10 items-center rounded-md border border-line bg-surface px-3 text-sm font-semibold text-ink hover:text-price lg:flex lg:min-h-0 lg:border-0 lg:bg-transparent lg:px-4 lg:py-1.5">{category.name}</Link>
                    {category.children && category.children.length > 0 && <ul className="hidden pb-1.5 lg:block">{category.children.slice(0, 6).map((child) => <li key={child.id}><Link href={categoryHref(child)} className="block px-4 py-1 pl-7 text-sm text-body hover:text-price hover:underline">{child.name}</Link></li>)}</ul>}
                </li>)}
            </ul>
        </nav>
        <PriceList products={products} columns={1} />
    </div>;
}

function FeatureSplit({ products }: { products: Product[] }) {
    const [main, ...others] = products;
    return <div data-product-layout="feature" className="grid gap-8 lg:grid-cols-2 lg:gap-10">
        <ProductCard product={main} view="frame" frameClassName="aspect-[4/5] lg:aspect-auto lg:h-[calc(100%-5.5rem)] lg:min-h-[28rem]" />
        <div className="grid content-start grid-cols-2 gap-4 sm:gap-5">{others.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </div>;
}

/** Two sizes of step: neighbours hang at different heights, so a row of photos does not read as a shelf. */
function Staggered({ products }: { products: Product[] }) {
    return <div data-product-layout="staggered" className="grid grid-cols-2 gap-x-3 gap-y-8 pb-8 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-12 lg:pb-14 [&>*:nth-child(even)]:translate-y-8 lg:[&>*:nth-child(even)]:translate-y-14">{products.map((product) => <div key={product.id} className="min-w-0"><ProductCard product={product} view="photo" /></div>)}</div>;
}

/** Small products in a row; the count decides the columns, so the last row is not left half empty. */
const SMALL_GRIDS: Record<number, string> = { 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5', 8: 'sm:grid-cols-4 lg:grid-cols-8' };
const smallGrid = (count: number) => SMALL_GRIDS[count] ?? 'sm:grid-cols-4 lg:grid-cols-6';

/** Few products, each given a place of its own, so the page reads like a gallery wall and not a shelf. */
const LOOKBOOK_PLACES = [
    { place: 'lg:col-span-7', image: 'aspect-[4/5]' },
    { place: 'ml-auto w-4/5 lg:col-span-4 lg:col-start-9 lg:mt-56 lg:w-full', image: 'aspect-[3/4]' },
    { place: 'w-4/5 lg:col-span-4 lg:col-start-2 lg:w-full lg:self-end', image: 'aspect-[3/4]' },
    { place: 'lg:col-span-6 lg:col-start-7', image: 'aspect-square' },
    { place: 'lg:col-span-12', image: 'aspect-[4/5] lg:aspect-[21/9]' },
];

function Lookbook({ products }: { products: Product[] }) {
    return <div data-product-layout="lookbook" className="grid gap-x-8 gap-y-12 lg:grid-cols-12 lg:gap-y-20">
        {products.slice(0, 4).map((product, index) => <div key={product.id} className={products.length === 1 ? LOOKBOOK_PLACES[4].place : LOOKBOOK_PLACES[index].place}>
            <ProductCard product={product} view="frame" frameClassName={products.length === 1 ? LOOKBOOK_PLACES[4].image : LOOKBOOK_PLACES[index].image} />
        </div>)}
    </div>;
}

export function ProductLayout({ layout, products, categories, gridClassName }: { layout: ProductSectionLayout; products: Product[]; categories: Category[]; gridClassName: string }) {
    if (layout === 'carousel') return <ProductCarousel products={products} />;
    if (layout === 'price_list') return <PriceList products={products} />;
    if (layout === 'directory_list') return <DirectoryList products={products} categories={categories} />;
    if (layout === 'feature' && products.length > 2) return <FeatureSplit products={products} />;
    if (layout === 'lookbook') return <Lookbook products={products} />;
    if (layout === 'staggered') return <Staggered products={products} />;
    if (layout === 'wide_cards') return <div data-product-layout="wide_cards" className="grid gap-3 sm:gap-4 lg:grid-cols-2 lg:[&>*:last-child:nth-child(odd)]:col-span-2">{products.map((product) => <ProductCard key={product.id} product={product} view="wide" />)}</div>;
    if (layout === 'shelf') return <div data-product-layout="shelf" className={`grid grid-cols-3 gap-y-7 ${smallGrid(products.length)}`}>{products.map((product) => <ProductCard key={product.id} product={product} view="cover" />)}</div>;
    if (layout === 'dense') return <div data-product-layout="dense" className={`grid grid-cols-2 gap-2 ${smallGrid(products.length)}`}>{products.map((product) => <ProductCard key={product.id} product={product} view="dense" />)}</div>;
    return <div className={gridClassName}>{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}

interface AislesProps {
    /** Categories already loaded with the page, products included. */
    loaded: Category[];
    /** Ids of the other categories that have products. */
    pendingIds: number[];
    categories: Category[];
    viewAllLabel: string;
    /** Put the choices in a row above the products instead of a list beside them. */
    tabs?: boolean;
}

/** Pick an aisle on the left, its products appear on the right without leaving the page. */
export function CategoryAisles({ loaded, pendingIds, categories, viewAllLabel, tabs = false }: AislesProps) {
    const { t } = useStorefrontLanguage();
    const [fetched, setFetched] = useState<Record<number, Category>>({});
    const aisles = [...loaded, ...pendingIds.flatMap((id) => categories.find((category) => category.id === id) ?? [])];
    const [activeId, setActiveId] = useState<number | null>(null);
    const [failedId, setFailedId] = useState<number | null>(null);
    const [attempt, setAttempt] = useState(0);
    const active = aisles.find((aisle) => aisle.id === activeId) ?? aisles[0];
    const shelf = active && (loaded.find((aisle) => aisle.id === active.id) ?? fetched[active.id]);
    const missingId = active && !shelf ? active.id : null;

    useEffect(() => {
        if (missingId === null) return;
        const request = new AbortController();
        setFailedId(null);
        fetch(`/storefront/home/category-section/${missingId}`, { headers: { Accept: 'application/json' }, signal: request.signal })
            .then((response) => response.json())
            .then((data: { status: string; category: Category | null }) => {
                if (data.status !== 'ok' || !data.category) throw new Error('empty');
                setFetched((current) => ({ ...current, [missingId]: data.category as Category }));
            })
            .catch(() => { if (!request.signal.aborted) setFailedId(missingId); });
        return () => request.abort();
    }, [missingId, attempt]);

    if (!active) return null;
    const shelfGrid = tabs ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4' : 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4';
    return <div data-product-layout={tabs ? 'tabs' : 'aisles'} className={tabs ? 'space-y-5' : 'grid grid-cols-[4.75rem_minmax(0,1fr)] gap-3 sm:gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6'}>
        {tabs ? <div role="group" aria-label={t('Categories')} className="sf-scroll-x -mx-4 flex gap-1 border-b border-line px-4 sm:mx-0 sm:px-0">
            {aisles.map((aisle) => <button key={aisle.id} type="button" aria-pressed={aisle.id === active.id} onClick={() => setActiveId(aisle.id)} className={`min-h-12 shrink-0 border-b-[3px] px-3 text-base sm:px-5 sm:text-lg ${aisle.id === active.id ? 'border-brand font-bold text-heading' : 'border-transparent font-medium text-body hover:text-ink'}`}>{aisle.name}</button>)}
        </div> : <div role="group" aria-label={t('Categories')} className="lc-panel-scroll sticky top-20 flex max-h-[calc(100svh-9rem)] flex-col gap-1 self-start overflow-y-auto lg:top-36 lg:max-h-[calc(100svh-10rem)]">
            {aisles.map((aisle) => <button key={aisle.id} type="button" aria-pressed={aisle.id === active.id} onClick={() => setActiveId(aisle.id)} className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-[11px] leading-tight lg:flex-row lg:gap-3 lg:px-2.5 lg:text-left lg:text-sm ${aisle.id === active.id ? 'bg-brand font-bold text-brand-text' : 'font-medium text-ink hover:bg-soft'}`}>
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-soft"><SafeImage src={safeStorefrontImage(aisle.image_url)} alt="" loading="lazy" className="h-full w-full object-cover" fallbackText="" fallbackClassName="bg-transparent" fallbackIcon={<span className="text-base font-bold text-heading">{aisle.name.charAt(0)}</span>} /></span>
                <span className="line-clamp-2 w-full break-words">{aisle.name}</span>
            </button>)}
        </div>}
        <div className="min-w-0 sm:[&_.sf-cta:has(>span)>svg]:hidden" aria-live="polite" aria-busy={!shelf && failedId !== active.id}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-lg font-bold text-ink sm:text-xl">{active.name}</h3>{viewAllLabel && <Link href={categoryHref(active)} className="shrink-0 text-sm font-semibold text-heading underline underline-offset-4">{viewAllLabel}</Link>}</div>
            {shelf
                ? <div className={shelfGrid}>{(shelf.products ?? []).slice(0, 8).map((product) => <ProductCard key={product.id} product={product} />)}</div>
                : failedId === active.id
                    ? <div className="rounded-xl border border-line bg-surface p-5 text-sm text-body"><p>{t('These products did not load. Check your connection and try again.')}</p><button type="button" onClick={() => setAttempt((count) => count + 1)} className="mt-3 min-h-10 rounded-lg bg-cta px-4 font-semibold text-cta-text">{t('Try again')}</button></div>
                    : <div aria-hidden="true" className={shelfGrid}>{Array.from({ length: 8 }, (_, index) => <div key={index} className="h-64 rounded-xl bg-soft motion-safe:animate-pulse" />)}</div>}
        </div>
    </div>;
}
