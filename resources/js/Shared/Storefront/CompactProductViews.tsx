import { Link } from '@inertiajs/react';
import { ShoppingCart } from 'lucide-react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import { SafeImage } from '@/Shared/SafeImage';
import type { Product } from '@/types';
import type { StorefrontProductCardConfig } from '@/types/storefront';
import { formatBdt } from './formatBdt';
import { cardButtonStyles } from './productGrid';

interface ProductViewProps {
    product: Product;
    config: StorefrontProductCardConfig | null;
    imageUrl: string;
    currentPrice: number;
    regular: number;
    discountPercent: number;
    isInStock: boolean;
    requiresSelection: boolean;
    isAdding: boolean;
    onAdd: (event: MouseEvent) => void;
    onOrder: () => void;
    selector: ReactNode;
}

function buttonsFor(config: StorefrontProductCardConfig | null) {
    const mode = config?.button_mode ?? 'both';
    const showCart = ['icon_cart', 'add_to_cart', 'both'].includes(mode);
    const showOrder = ['order_now', 'both'].includes(mode);
    const styles: { cart?: CSSProperties; order?: CSSProperties } = config ? cardButtonStyles(config, showCart && showOrder) : {};
    return { showCart, showOrder, styles };
}

/** One line of a price list: small photo, name, price and a quick way to buy. */
export function ProductRow({ product, config, imageUrl, currentPrice, regular, discountPercent, isInStock, requiresSelection, isAdding, onAdd, onOrder, selector }: ProductViewProps) {
    const { t } = useStorefrontLanguage();
    const { showCart, showOrder, styles } = buttonsFor(config);
    const href = `/product/${encodeURIComponent(product.slug)}`;
    const category = config?.show_category ? product.categories?.[0]?.name : undefined;
    return <article data-product-view="row" className="group flex min-w-0 items-center gap-3 py-2.5">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-soft sm:h-16 sm:w-16"><SafeImage src={imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" fallbackText="" /></Link>
        <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
            <div className="min-w-0 flex-1">
                <Link href={href} className="line-clamp-2 text-sm font-medium leading-snug text-ink group-hover:text-heading group-hover:underline">{product.title}</Link>
                {(category || !isInStock) && <p className="mt-0.5 hidden truncate text-xs text-muted sm:block">{isInStock ? category : (config?.out_of_stock_label || t('Out of Stock'))}</p>}
            </div>
            <p className="mt-1 flex shrink-0 items-baseline gap-1.5 tabular-nums sm:mt-0 sm:flex-col sm:items-end sm:gap-0"><span className="text-sm font-bold text-price sm:text-base">{formatBdt(currentPrice)}</span>{discountPercent > 0 && <span className="text-xs text-muted line-through">{formatBdt(regular)}</span>}</p>
        </div>
        {(showCart || showOrder) && <div className="flex shrink-0 items-center gap-1.5">
            {showCart && <button type="button" onClick={onAdd} disabled={!isInStock || isAdding} aria-label={`${requiresSelection ? t('Select options') : t('Add to Cart')}: ${product.title}`} className="sf-cta flex h-10 w-10 items-center justify-center rounded-md border border-line bg-surface text-ink disabled:cursor-not-allowed disabled:opacity-40"><ShoppingCart className="h-4 w-4" aria-hidden="true" /></button>}
            {showOrder && isInStock && <button type="button" onClick={onOrder} aria-label={`${config?.order_now_label || t('Order Now')}: ${product.title}`} className="sf-cta hidden h-10 items-center rounded-md bg-cta px-3 text-xs font-semibold text-cta-text min-[400px]:inline-flex" style={styles.order}>{config?.order_now_label || t('Order Now')}</button>}
        </div>}
        {selector}
    </article>;
}

/** Photo on the left, everything needed to decide on the right. */
export function ProductWide({ product, config, imageUrl, currentPrice, regular, discountPercent, isInStock, requiresSelection, isAdding, onAdd, onOrder, selector }: ProductViewProps) {
    const { t } = useStorefrontLanguage();
    const { showCart, showOrder, styles } = buttonsFor(config);
    const href = `/product/${encodeURIComponent(product.slug)}`;
    const category = product.categories?.[0]?.name;
    return <article data-product-view="wide" className="group grid min-w-0 grid-cols-[38%_minmax(0,1fr)] overflow-hidden rounded-xl border border-line bg-surface">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="relative min-h-40 overflow-hidden bg-soft sm:min-h-48"><SafeImage src={imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" fallbackText="" />{discountPercent > 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-sale px-2 py-0.5 text-xs font-bold text-white">−{discountPercent}%</span>}</Link>
        <div className="flex min-w-0 flex-col p-3.5 sm:p-5">
            {category && <p className="truncate text-xs text-muted">{category}</p>}
            <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-ink sm:text-base"><Link href={href} className="group-hover:underline">{product.title}</Link></h3>
            <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 tabular-nums"><span className="text-lg font-bold text-price sm:text-xl">{formatBdt(currentPrice)}</span>{discountPercent > 0 && <span className="text-sm text-muted line-through">{formatBdt(regular)}</span>}</p>
            <div className="mt-auto flex gap-2 pt-3">{!isInStock ? <p className="text-sm font-medium text-muted">{config?.out_of_stock_label || t('Out of Stock')}</p> : <>
                {showOrder && <button type="button" onClick={onOrder} aria-label={`${config?.order_now_label || t('Order Now')}: ${product.title}`} className="sf-cta min-h-10 min-w-0 flex-1 truncate rounded-lg bg-cta px-3 text-xs font-semibold text-cta-text sm:text-sm" style={styles.order}>{config?.order_now_label || t('Order Now')}</button>}
                {showCart && <button type="button" onClick={onAdd} disabled={isAdding} aria-label={`${requiresSelection ? t('Select options') : t('Add to Cart')}: ${product.title}`} className="sf-cta flex h-10 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink disabled:opacity-40"><ShoppingCart className="h-4 w-4" aria-hidden="true" /></button>}
            </>}</div>
        </div>
        {selector}
    </article>;
}

const TILE_LOOKS = {
    photo: { box: '', image: 'aspect-[4/5]', text: 'pt-3', title: 'text-sm sm:text-base' },
    cover: { box: '', image: 'mx-1.5 aspect-[2/3] rounded-t-sm shadow-[3px_0_8px_-3px_rgb(0_0_0/0.3)] sm:mx-3', text: 'border-t-[6px] border-brand px-1.5 pt-2.5 sm:px-3', title: 'text-xs sm:text-sm' },
    dense: { box: 'overflow-hidden rounded-lg border border-line bg-surface', image: 'aspect-square', text: 'flex flex-1 flex-col p-2', title: 'text-xs' },
};

/** Small products without the full card: a hanging photo, a cover on a shelf, or a tight offer tile. */
export function ProductTile({ product, config, imageUrl, currentPrice, regular, discountPercent, isInStock, onAdd, onOrder, isAdding, requiresSelection, selector, look }: ProductViewProps & { look: keyof typeof TILE_LOOKS }) {
    const { t } = useStorefrontLanguage();
    const { showCart, showOrder, styles } = buttonsFor(config);
    const href = `/product/${encodeURIComponent(product.slug)}`;
    const classes = TILE_LOOKS[look];
    const picture = look === 'photo' ? product.primaryImage?.url || product.primary_image?.url || imageUrl : imageUrl;
    const orderLabel = config?.order_now_label || t('Order Now');
    return <article data-product-view={look} className={`group flex min-w-0 flex-col ${classes.box}`}>
        <Link href={href} tabIndex={-1} aria-hidden="true" className={`relative block overflow-hidden bg-soft ${classes.image}`}><SafeImage src={picture} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" fallbackText="" />{look === 'dense' && discountPercent > 0 && <span className="absolute left-0 top-0 rounded-br-lg bg-sale px-1.5 py-0.5 text-xs font-bold text-white">−{discountPercent}%</span>}</Link>
        <div className={classes.text}>
            <h3 className={`line-clamp-2 leading-snug text-ink ${classes.title}`}><Link href={href} className="group-hover:underline">{product.title}</Link></h3>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums"><span className={`font-bold text-price ${look === 'dense' ? 'text-base' : 'text-sm sm:text-base'}`}>{formatBdt(currentPrice)}</span>{discountPercent > 0 && <span className="text-xs text-muted line-through">{formatBdt(regular)}</span>}</p>
            {!isInStock ? <p className="mt-1 text-xs text-muted">{config?.out_of_stock_label || t('Out of Stock')}</p>
                : look === 'dense'
                    ? (showOrder || showCart) && <button type="button" onClick={showOrder ? onOrder : onAdd} disabled={isAdding} aria-label={`${showOrder ? orderLabel : requiresSelection ? t('Select options') : t('Add to Cart')}: ${product.title}`} className="sf-cta mt-auto min-h-9 w-full truncate rounded-md bg-cta px-1 text-xs font-semibold text-cta-text disabled:opacity-40" style={styles.order}>{showOrder ? orderLabel : t('Add to Cart')}</button>
                    : showOrder && <button type="button" onClick={onOrder} aria-label={`${orderLabel}: ${product.title}`} className="mt-0.5 min-h-9 text-left text-xs font-semibold text-ink underline decoration-highlight decoration-2 underline-offset-4 hover:text-heading sm:text-sm">{orderLabel}</button>}
        </div>
        {selector}
    </article>;
}

/** A large photograph with a quiet caption, for shops where the picture does the selling. */
export function ProductFrame({ product, config, imageUrl, currentPrice, regular, discountPercent, isInStock, onOrder, selector, imageClassName = 'aspect-[4/5]' }: ProductViewProps & { imageClassName?: string }) {
    const { t } = useStorefrontLanguage();
    const { showOrder } = buttonsFor(config);
    const href = `/product/${encodeURIComponent(product.slug)}`;
    const large = product.primaryImage?.url || product.primary_image?.url || imageUrl;
    return <article data-product-view="frame" className="group min-w-0">
        <Link href={href} className={`relative block overflow-hidden bg-soft ${imageClassName}`}>
            <SafeImage src={large} alt={product.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 motion-safe:group-hover:scale-[1.03]" />
        </Link>
        <div className="flex items-start justify-between gap-4 pt-3 sm:pt-4">
            <div className="min-w-0">
                <h3 className="font-serif text-lg leading-snug text-ink sm:text-xl"><Link href={href}>{product.title}</Link></h3>
                {!isInStock
                    ? <p className="mt-1 text-sm text-muted">{config?.out_of_stock_label || t('Out of Stock')}</p>
                    : showOrder && <button type="button" onClick={onOrder} className="mt-1 min-h-9 text-sm font-semibold text-ink underline decoration-highlight decoration-2 underline-offset-4 hover:text-heading">{config?.order_now_label || t('Order Now')}</button>}
            </div>
            <p className="shrink-0 text-right tabular-nums"><span className="block text-base font-semibold text-price sm:text-lg">{formatBdt(currentPrice)}</span>{discountPercent > 0 && <span className="block text-xs text-muted line-through">{formatBdt(regular)}</span>}</p>
        </div>
        {selector}
    </article>;
}
