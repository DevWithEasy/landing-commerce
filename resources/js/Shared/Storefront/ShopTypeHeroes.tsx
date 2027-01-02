import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import type { Category, Product } from '@/types';
import type { HeroLayoutVariant } from '@/types/storefront';
import { formatBdt } from './formatBdt';
import { productPhoto, productPhotos, SlidePicture, type HeroProps } from './HeroLayouts';
import { pickDisplayVariant, resolveProductPrice } from './productPricing';
import { safeStorefrontImage, safeStorefrontUrl } from './safeLinks';

/** First screens that each suit one kind of shop. All of them show the merchant's slides when there are any. */
interface ShopHeroProps extends HeroProps { categories: Category[] }

const SHELL = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
const productHref = (product: Product) => `/product/${encodeURIComponent(product.slug)}`;
const priceOf = (product: Product) => resolveProductPrice(product, pickDisplayVariant(product));

interface Lead {
    title: string;
    text: string;
    image: string | null;
    button: string;
    href: string;
    /** A slide without any words: the picture carries its own text, so nothing may cover or crop it into a frame. */
    picture: ReactNode | null;
    heading: 'h1' | 'h2';
    stepper: ReactNode;
}

function useLead({ sliders, defaultHero, storeName }: HeroProps): Lead {
    const { t } = useStorefrontLanguage();
    const [current, setCurrent] = useState(0);
    const slides = sliders.filter((slide) => slide.is_active);
    if (slides.length === 0) {
        return {
            title: defaultHero?.title || storeName, text: defaultHero?.description ?? '', image: safeStorefrontImage(defaultHero?.image_url) || null,
            button: defaultHero?.primary_button_text ?? t('Shop Now'), href: safeStorefrontUrl(defaultHero?.primary_button_url) || '/shop',
            picture: null, heading: 'h1', stepper: null,
        };
    }
    const index = current % slides.length;
    const slide = slides[index];
    const href = safeStorefrontUrl(slide.link_url) || '/shop';
    const stepper = slides.length > 1 && <div className="flex items-center gap-2">
        {([[-1, 'Previous slide', ChevronLeft], [1, 'Next slide', ChevronRight]] as const).map(([direction, label, Icon]) => <button key={label} type="button" onClick={() => setCurrent((index + direction + slides.length) % slides.length)} aria-label={t(label)} className="flex h-10 w-10 items-center justify-center rounded-full border border-current/40 hover:border-current"><Icon className="h-5 w-5" aria-hidden="true" /></button>)}
        <span className="ml-1 text-sm tabular-nums">{index + 1} / {slides.length}</span>
    </div>;
    return {
        title: slide.title ?? '', text: slide.subtitle ?? '', image: safeStorefrontImage(slide.image_url) || null, button: slide.button_text || t('Shop Now'), href,
        picture: slide.title || slide.subtitle ? null : <div className={`${SHELL} pt-5`}>
            <Link href={href} aria-label={slide.button_text || t('Shop Now')} className="block overflow-hidden rounded-xl bg-soft"><SlidePicture slide={slide} className="w-full" /></Link>
            {stepper && <div className="mt-3 flex justify-end text-ink">{stepper}</div>}
        </div>,
        heading: 'h2', stepper,
    };
}

function LeadButton({ lead, className }: { lead: Lead; className: string }) {
    return lead.button ? <Link href={lead.href} className={`sf-cta inline-flex min-h-12 items-center px-7 text-sm font-semibold ${className}`}>{lead.button}</Link> : null;
}

/** Fashion: two photographs hung at different heights with the words beside them. */
function PhotoPair(props: ShopHeroProps) {
    const lead = useLead(props);
    const photos = productPhotos(props.products, 3);
    const first = lead.image ?? photos[0];
    const second = photos.find((photo) => photo !== first);
    if (lead.picture) return <>{lead.picture}</>;
    const Heading = lead.heading;
    return <div className={`${SHELL} grid gap-12 pt-5 lg:grid-cols-12 lg:gap-6 lg:pt-8`}>
        <div className="grid grid-cols-5 items-end gap-3 lg:order-2 lg:col-span-8 lg:grid-cols-8 lg:gap-6">
            {first && <div className={`relative aspect-[4/5] overflow-hidden bg-soft ${second ? 'col-span-3 lg:col-span-5' : 'col-span-5 lg:col-span-8 lg:aspect-[5/4]'}`}><img src={first} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
            {second && <div className="relative col-span-2 aspect-[3/4] translate-y-6 overflow-hidden bg-soft lg:col-span-3 lg:translate-y-12"><img src={second} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
        </div>
        <div className="flex flex-col justify-end text-ink lg:order-1 lg:col-span-4 lg:pb-4">
            <Heading className="text-balance font-serif text-4xl leading-[1.08] sm:text-5xl xl:text-6xl">{lead.title}</Heading>
            {lead.text && <p className="mt-4 line-clamp-4 max-w-sm text-sm leading-relaxed text-body sm:text-base">{lead.text}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-5"><LeadButton lead={lead} className="bg-brand text-brand-text" />{lead.stepper}</div>
        </div>
    </div>;
}

/** Electronics: one product on a stage with its price; the shopper picks which one stands there. */
function ProductStage(props: ShopHeroProps) {
    const { t } = useStorefrontLanguage();
    const lead = useLead(props);
    const [chosen, setChosen] = useState(0);
    const staged = props.products.filter(productPhoto).slice(0, 4);
    const product = staged[chosen] ?? staged[0];
    const Heading = lead.heading;
    const price = product && priceOf(product);
    const stage = product && price && <div className="relative rounded-2xl bg-surface p-4 text-ink sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_4.5rem]">
            <Link href={productHref(product)} className="relative block aspect-[5/4] overflow-hidden rounded-xl bg-soft"><img src={productPhoto(product)} alt={product.title} className="absolute inset-0 h-full w-full object-cover" /></Link>
            {staged.length > 1 && <div role="group" aria-label={t('Choose a product')} className="grid grid-cols-4 gap-2 sm:grid-cols-1 sm:content-start">{staged.map((item, index) => <button key={item.id} type="button" aria-pressed={item === product} aria-label={item.title} onClick={() => setChosen(index)} className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-soft ${item === product ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={productPhoto(item)} alt="" className="absolute inset-0 h-full w-full object-cover" /></button>)}</div>}
        </div>
        <div className="mt-4 flex items-end justify-between gap-4" aria-live="polite">
            <div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold sm:text-base">{product.title}</p><p className="mt-1 tabular-nums"><span className="text-xl font-bold text-price">{formatBdt(price.effective)}</span>{price.discountPercent > 0 && <span className="ml-2 text-sm text-muted line-through">{formatBdt(price.regular)}</span>}</p></div>
            <Link href={productHref(product)} className="sf-cta inline-flex min-h-11 shrink-0 items-center rounded-lg bg-cta px-5 text-sm font-semibold text-cta-text">{t('See details')}</Link>
        </div>
    </div>;
    if (lead.picture) return <>{lead.picture}{stage && <div className={`${SHELL} pt-4`}>{stage}</div>}</>;
    return <div className={`${SHELL} pt-5`}><div className="sf-brand-panel relative overflow-hidden rounded-3xl bg-brand text-brand-text">
        {lead.image && <><img src={lead.image} alt="" className="absolute inset-0 h-full w-full object-cover" /><span className="absolute inset-0 bg-gradient-to-b from-brand via-brand/85 to-brand/40 lg:bg-gradient-to-r" /></>}
        <div className={`relative grid items-center gap-7 p-5 sm:p-8 lg:min-h-[30rem] lg:gap-12 lg:p-12 ${stage ? 'lg:grid-cols-2' : ''}`}>
            <div><Heading className="text-balance font-serif text-3xl font-bold leading-[1.1] tracking-tight sm:text-5xl">{lead.title}</Heading>{lead.text && <p className="mt-4 line-clamp-3 max-w-md text-sm leading-relaxed opacity-90 sm:text-base">{lead.text}</p>}<div className="mt-6 flex flex-wrap items-center gap-5"><LeadButton lead={lead} className="rounded-lg bg-surface text-heading" />{lead.stepper}</div></div>
            {stage}
        </div>
    </div></div>;
}

/** Beauty: a mirror-shaped picture in the middle, words on one side, small pots on the other. */
function ArchWindow(props: ShopHeroProps) {
    const lead = useLead(props);
    if (lead.picture) return <>{lead.picture}</>;
    const pictured = props.products.filter(productPhoto);
    const main = lead.image ?? (pictured[0] && productPhoto(pictured[0]));
    const side = pictured.filter((product) => productPhoto(product) !== main).filter((product, index, all) => all.findIndex((other) => productPhoto(other) === productPhoto(product)) === index).slice(0, 2);
    const Heading = lead.heading;
    return <div className="overflow-hidden bg-soft text-ink"><div className={`${SHELL} grid items-center gap-7 pb-10 pt-8 lg:grid-cols-[1fr_24rem_1fr] lg:gap-14 lg:pb-0 lg:pt-12`}>
        <div className="order-2 text-center lg:order-1 lg:pb-12 lg:text-left">
            <Heading className="text-balance font-serif text-3xl leading-[1.15] sm:text-5xl">{lead.title}</Heading>
            {lead.text && <p className="mx-auto mt-4 line-clamp-4 max-w-sm text-sm leading-relaxed text-body sm:text-base lg:mx-0">{lead.text}</p>}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-5 lg:justify-start"><LeadButton lead={lead} className="rounded-full bg-cta text-cta-text" />{lead.stepper}</div>
        </div>
        {main && <div className="relative order-1 mx-auto aspect-[3/4] w-56 overflow-hidden rounded-t-full bg-surface ring-1 ring-highlight/40 ring-offset-8 ring-offset-soft sm:w-72 lg:order-2 lg:w-full lg:rounded-b-none"><img src={main} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
        {side.length > 0 && <div className="order-3 flex justify-center gap-6 lg:flex-col lg:gap-8 lg:pb-12">{side.map((product, index) => <Link key={product.id} href={productHref(product)} className={`group flex w-32 flex-col items-center gap-3 text-center lg:w-auto lg:flex-row lg:text-left ${index === 1 ? 'lg:ml-12' : ''}`}>
            <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-surface lg:h-28 lg:w-28"><img src={productPhoto(product)} alt="" className="absolute inset-0 h-full w-full object-cover" /></span>
            <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium group-hover:underline">{product.title}</span><span className="mt-0.5 block text-sm font-semibold text-price">{formatBdt(priceOf(product).effective)}</span></span>
        </Link>)}</div>}
    </div></div>;
}

/** General COD shop: the offers themselves fill the first screen, biggest discount first. */
function DealBoard(props: ShopHeroProps) {
    const lead = useLead(props);
    const deals = props.products.filter(productPhoto).map((product) => ({ product, price: priceOf(product) })).sort((a, b) => b.price.discountPercent - a.price.discountPercent).slice(0, 6);
    const Heading = lead.heading;
    const board = deals.length > 0 && <div className="grid grid-cols-3 gap-2 sm:gap-3">{deals.map(({ product, price }) => <Link key={product.id} href={productHref(product)} className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface">
        <span className="relative block aspect-square overflow-hidden bg-soft"><img src={productPhoto(product)} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-300 motion-safe:group-hover:scale-105" />{price.discountPercent > 0 && <span className="absolute left-0 top-0 rounded-br-lg bg-sale px-2 py-1 text-xs font-bold text-white">−{price.discountPercent}%</span>}</span>
        <span className="p-2 sm:p-2.5"><span className="block text-sm font-extrabold tabular-nums text-price sm:text-lg">{formatBdt(price.effective)}</span><span className="mt-0.5 line-clamp-1 text-xs text-body">{product.title}</span></span>
    </Link>)}</div>;
    if (lead.picture) return <>{lead.picture}{board && <div className={`${SHELL} pt-3`}>{board}</div>}</>;
    return <div className={`${SHELL} grid gap-3 pt-4 ${board ? 'lg:grid-cols-[5fr_7fr]' : ''}`}>
        <div className="relative flex min-h-44 flex-col justify-end overflow-hidden rounded-lg bg-brand p-5 text-brand-text sm:p-8 lg:min-h-80">
            {lead.image && <><img src={lead.image} alt="" className="absolute inset-0 h-full w-full object-cover" /><span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/10" /></>}
            <div className={`relative ${lead.image ? 'text-white' : ''}`}><Heading className="text-balance font-serif text-2xl font-extrabold leading-tight sm:text-4xl xl:text-5xl">{lead.title}</Heading>{lead.text && <p className="mt-2 line-clamp-2 text-sm opacity-90 sm:text-base">{lead.text}</p>}<div className="mt-4 flex flex-wrap items-center gap-4"><LeadButton lead={lead} className="rounded-md bg-surface text-heading" />{lead.stepper}</div></div>
        </div>
        {board}
    </div>;
}

/** Home and furniture: a whole room, with the words on a card that rests on its edge. */
function RoomView(props: ShopHeroProps) {
    const lead = useLead(props);
    if (lead.picture) return <>{lead.picture}</>;
    const image = lead.image ?? productPhotos(props.products, 1)[0];
    const Heading = lead.heading;
    return <div className="lg:px-8 lg:pt-6"><div className="relative mx-auto max-w-[90rem] lg:pb-16">
        {image && <div className="relative h-[52svh] min-h-72 overflow-hidden bg-soft lg:h-[calc(100svh-14rem)] lg:min-h-[26rem]"><img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
        <div className={`relative bg-surface p-6 text-ink sm:p-9 lg:w-[30rem] ${image ? '-mt-14 mr-4 sm:mr-24 lg:absolute lg:bottom-0 lg:left-12 lg:m-0' : ''}`}>
            <Heading className="text-balance font-serif text-3xl leading-[1.15] sm:text-4xl">{lead.title}</Heading>
            {lead.text && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-body sm:text-base">{lead.text}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-5"><LeadButton lead={lead} className="bg-brand text-brand-text" />{lead.stepper}</div>
        </div>
    </div></div>;
}

const TOY_SHAPES = ['rounded-full', 'rounded-t-full', 'rounded-[40%_60%_55%_45%/55%_45%_60%_40%]', 'rounded-3xl rotate-6'];
const TOY_COLORS = ['bg-cta', 'bg-highlight', 'bg-price', 'bg-brand'];

/** Kids: building blocks in the shop's own colours, each holding a toy. */
function PlayBlocks(props: ShopHeroProps) {
    const lead = useLead(props);
    const Heading = lead.heading;
    const toys = props.products.filter(productPhoto).slice(0, 4);
    const blocks = toys.map((product, index) => <Link key={product.id} href={productHref(product)} aria-label={product.title} className={`group relative flex aspect-square items-center justify-center rounded-[1.75rem] ${TOY_COLORS[index]} ${index > 1 ? 'hidden sm:flex' : ''}`}>
        <span className={`relative block h-[72%] w-[72%] overflow-hidden border-4 border-surface bg-surface transition duration-300 motion-safe:group-hover:scale-105 ${TOY_SHAPES[index]}`}><img src={productPhoto(product)} alt="" className="absolute inset-0 h-full w-full object-cover" /></span>
        <span className="absolute bottom-3 right-3 rounded-full bg-surface px-3 py-1 text-sm font-bold text-ink shadow-sm">{formatBdt(priceOf(product).effective)}</span>
    </Link>);
    if (lead.picture) return <>{lead.picture}{blocks.length > 0 && <div className={`${SHELL} grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4`}>{blocks}</div>}</>;
    return <div className={`${SHELL} grid grid-cols-2 gap-3 pt-5 sm:grid-cols-4 sm:gap-4`}>
        <div className={`relative col-span-2 flex flex-col justify-center overflow-hidden rounded-[1.75rem] bg-soft p-6 text-ink sm:p-9 ${blocks.length > 0 ? 'sm:col-span-4 lg:col-span-2 lg:row-span-2' : 'sm:col-span-4'}`}>
            {lead.image && <img src={lead.image} alt="" className="mb-5 aspect-[16/9] w-full rounded-2xl object-cover" />}
            <Heading className={`text-balance font-serif font-extrabold leading-[1.12] text-heading ${lead.image ? 'text-2xl sm:text-4xl' : 'text-4xl sm:text-5xl xl:text-6xl'}`}>{lead.title}</Heading>
            {lead.text && <p className="mt-3 line-clamp-3 max-w-md text-sm text-body sm:text-base">{lead.text}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-4"><LeadButton lead={lead} className="rounded-full bg-cta text-cta-text" />{lead.stepper}</div>
        </div>
        {blocks}
    </div>;
}

const BOOK_HEIGHTS = ['h-44 sm:h-64 lg:h-80', 'h-52 sm:h-72 lg:h-[22rem]', 'h-40 sm:h-60 lg:h-72', 'h-48 sm:h-[17rem] lg:h-[21rem]', 'h-44 sm:h-64 lg:h-[19rem]', 'h-52 sm:h-72 lg:h-[22rem]', 'h-40 sm:h-60 lg:h-72', 'h-48 sm:h-[17rem] lg:h-80'];

/** Books: covers standing on a shelf, like the front table of a shop. */
function BookShelf(props: ShopHeroProps) {
    const { t } = useStorefrontLanguage();
    const lead = useLead(props);
    const Heading = lead.heading;
    const books = props.products.filter(productPhoto).slice(0, 8);
    const shelf = books.length > 0 && <div className="border-b-[10px] border-brand"><ul aria-label={t('Featured')} className="sf-scroll-x -mx-4 flex items-end gap-2.5 px-4 sm:mx-0 sm:gap-4 sm:px-0 lg:justify-between">{books.map((product, index) => <li key={product.id} className="shrink-0 lg:min-w-0 lg:shrink"><Link href={productHref(product)} aria-label={product.title} className={`relative block aspect-[2/3] max-w-full overflow-hidden rounded-t-sm bg-surface shadow-[3px_0_8px_-2px_rgb(0_0_0/0.35)] transition duration-300 motion-safe:hover:-translate-y-2 ${BOOK_HEIGHTS[index]}`}><img src={productPhoto(product)} alt="" className="absolute inset-0 h-full w-full object-cover" /></Link></li>)}</ul></div>;
    if (lead.picture) return <>{lead.picture}{shelf && <div className={`${SHELL} overflow-hidden pt-8`}>{shelf}</div>}</>;
    return <div className="bg-soft text-ink"><div className={`${SHELL} overflow-hidden pt-8 lg:pt-12`}>
        <div className={`grid items-center gap-6 ${lead.image ? 'lg:grid-cols-2' : 'lg:grid-cols-[1.4fr_1fr] lg:items-end'}`}>
            <Heading className="max-w-[20ch] text-balance font-serif text-3xl font-bold leading-[1.15] text-heading sm:text-5xl">{lead.title}</Heading>
            {lead.image && <img src={lead.image} alt="" className="aspect-[5/2] w-full rounded object-cover lg:row-span-2" />}
            <div>{lead.text && <p className="line-clamp-3 max-w-md text-sm leading-relaxed text-body sm:text-base">{lead.text}</p>}<div className="mt-4 flex flex-wrap items-center gap-4"><LeadButton lead={lead} className="rounded bg-cta text-cta-text" />{lead.stepper}</div></div>
        </div>
        {shelf ? <div className="pt-8 lg:pt-12">{shelf}</div> : <div className="pt-8" />}
    </div></div>;
}

/** Health: people come knowing what they need, so the first thing on the page is a search box. */
function SearchFirst(props: ShopHeroProps) {
    const { t } = useStorefrontLanguage();
    const lead = useLead(props);
    const Heading = lead.heading;
    const finder = <div>
        <form action="/shop" method="get" role="search" className="flex max-w-2xl items-center gap-2 rounded-2xl border-2 border-brand bg-surface p-1.5 focus-within:ring-4 focus-within:ring-brand/20">
            <Search className="ml-2.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            <input type="search" name="search" maxLength={100} required aria-label={t('Search products')} placeholder={t('Type a product name')} className="min-h-12 w-full min-w-0 border-0 bg-transparent px-1 text-base text-ink placeholder:text-muted focus:outline-none focus:ring-0" />
            <button type="submit" className="sf-cta min-h-12 shrink-0 rounded-xl bg-cta px-5 text-sm font-semibold text-cta-text sm:px-7">{t('Search')}</button>
        </form>
        {props.categories.length > 0 && <ul aria-label={t('Categories')} className="mt-4 flex flex-wrap gap-2">{props.categories.slice(0, 6).map((category) => <li key={category.id}><Link href={`/category/${encodeURIComponent(category.slug)}`} className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink hover:border-current">{category.name}</Link></li>)}</ul>}
    </div>;
    if (lead.picture) return <>{lead.picture}<div className={`${SHELL} pt-5`}>{finder}</div></>;
    const image = lead.image;
    const common = image ? [] : props.products.filter(productPhoto).slice(0, 4);
    return <div className="bg-soft text-ink"><div className={`${SHELL} grid items-center gap-8 py-9 lg:gap-14 lg:py-14 ${image || common.length > 0 ? 'lg:grid-cols-[1.3fr_1fr]' : ''}`}>
        <div>
            <Heading className="max-w-[22ch] text-balance font-serif text-3xl font-bold leading-[1.15] text-heading sm:text-5xl">{lead.title}</Heading>
            {lead.text && <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-body sm:text-base">{lead.text}</p>}
            <div className="mt-6">{finder}</div>
            <div className="mt-5 flex flex-wrap items-center gap-5">{lead.button && <Link href={lead.href} className="min-h-9 text-sm font-semibold text-heading underline underline-offset-4">{lead.button}</Link>}{lead.stepper}</div>
        </div>
        {image && <img src={image} alt="" className="aspect-[4/3] w-full rounded-3xl object-cover" />}
        {common.length > 0 && <ul aria-label={t('Featured')} className="hidden overflow-hidden rounded-3xl bg-surface px-5 lg:block">{common.map((product) => <li key={product.id} className="border-b border-line last:border-0"><Link href={productHref(product)} className="group flex items-center gap-4 py-3"><img src={productPhoto(product)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" /><span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium group-hover:underline">{product.title}</span><span className="shrink-0 font-bold tabular-nums text-price">{formatBdt(priceOf(product).effective)}</span></Link></li>)}</ul>}
    </div></div>;
}

/** Sports: a slanted cut between heavy type and the athlete. */
function SlantSplit(props: ShopHeroProps) {
    const lead = useLead(props);
    if (lead.picture) return <>{lead.picture}</>;
    const image = lead.image ?? productPhotos(props.products, 1)[0];
    const Heading = lead.heading;
    return <div className="relative overflow-hidden bg-brand text-brand-text lg:min-h-[calc(100svh-13rem)]">
        {image && <div className="relative h-[42svh] min-h-64 [clip-path:polygon(0_0,100%_0,100%_78%,0_100%)] lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[58%] lg:[clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]"><img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
        <div className={`${SHELL} relative flex flex-col justify-center pb-10 pt-5 lg:min-h-[calc(100svh-13rem)] lg:py-14`}><div className={image ? 'lg:w-[46%]' : 'max-w-3xl'}>
            <Heading className="text-balance font-serif text-[2.75rem] font-black leading-[0.98] tracking-tight sm:text-6xl xl:text-7xl">{lead.title}</Heading>
            {lead.text && <p className="mt-5 line-clamp-3 max-w-sm text-sm leading-relaxed opacity-85 sm:text-base">{lead.text}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-5"><LeadButton lead={lead} className="bg-cta pr-10 text-cta-text [clip-path:polygon(0_0,100%_0,calc(100%_-_0.9rem)_100%,0_100%)]" />{lead.stepper}</div>
        </div></div>
    </div>;
}

const HEROES: Partial<Record<HeroLayoutVariant, (props: ShopHeroProps) => ReactNode>> = {
    photo_pair: PhotoPair, product_stage: ProductStage, arch_window: ArchWindow, deal_board: DealBoard, room_view: RoomView,
    play_blocks: PlayBlocks, book_shelf: BookShelf, search_first: SearchFirst, slant_split: SlantSplit,
};

export const isShopTypeHero = (layout: HeroLayoutVariant): boolean => layout in HEROES;

export function ShopTypeHero({ layout, ...props }: ShopHeroProps & { layout: HeroLayoutVariant }) {
    const Hero = HEROES[layout];
    return Hero ? <div data-hero-layout={layout}><Hero {...props} /></div> : null;
}
