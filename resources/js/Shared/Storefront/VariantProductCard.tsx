import { Link } from '@inertiajs/react';
import { Heart, ShoppingCart } from 'lucide-react';
import type { Dispatch, MouseEvent, ReactNode, SetStateAction } from 'react';
import { formatBdt } from './formatBdt';
import { SafeImage } from '@/Shared/SafeImage';
import type { Product } from '@/types';
import type { StorefrontProductCardConfig } from '@/types/storefront';
import { cardButtonContainerClasses } from './productGrid';
import { safeStorefrontColor } from './safeLinks';

interface Props {
    product: Product; config: StorefrontProductCardConfig; imageUrl: string; secondaryImage: string;
    currentPrice: number; regular: number; sale: number | null; discountPercent: number; isInStock: boolean;
    requiresSelection: boolean; isAdding: boolean; quantity: number; maxQuantity: number;
    onQuantityChange: Dispatch<SetStateAction<number>>; onAdd: (event: MouseEvent) => void; onOrder: () => void; selector: ReactNode;
}

/** Presentation only: checkout, stock, cart and modal decisions remain in ProductCard. */
export function VariantProductCard({ product, config, imageUrl, secondaryImage, currentPrice, regular, sale, discountPercent, isInStock, requiresSelection, isAdding, quantity, maxQuantity, onQuantityChange, onAdd, onOrder, selector }: Props) {
    const variant = config.card_variant;
    const editorial = variant === 'editorial_minimal', tech = variant === 'tech_spec', grocery = variant === 'grocery_quick_qty', express = variant === 'bazaar_express';
    const c = config.colors;
    const color = (value: string, fallback: string) => safeStorefrontColor(value, fallback);
    const showCart = ['icon_cart', 'add_to_cart', 'both'].includes(config.button_mode);
    const showOrder = ['order_now', 'both'].includes(config.button_mode);
    const buttonStyle = (background: string, text: string) => config.button_style === 'outline'
        ? { backgroundColor: 'transparent', color: color(background, '#f96d16'), border: `1px solid ${color(background, '#f96d16')}` }
        : { backgroundColor: color(background, '#f96d16'), color: color(text, '#ffffff') };
    const aspect = { '1/1': 'aspect-square', '4/5': 'aspect-[4/5]', '4/3': 'aspect-[4/3]' }[config.image_aspect] ?? 'aspect-[4/5]';
    const radius = { none: 'rounded-none', md: 'rounded-md', xl: 'rounded-xl', '2xl': 'rounded-2xl' }[config.border_radius] ?? 'rounded-xl';
    const href = `/product/${encodeURIComponent(product.slug)}`;
    const dualButtons = showCart && showOrder;
    const buttonRadius = editorial ? 'rounded-full' : 'rounded-lg';
    const actions = (showCart || showOrder) && <div className="mt-auto space-y-1.5">
        {grocery && showCart && <div className="flex h-9 w-full justify-between items-center rounded-lg border border-line bg-surface text-ink" aria-label={`Quantity for ${product.title}`}>
            <button type="button" aria-label="Decrease quantity" disabled={!isInStock || isAdding || quantity <= 1} onClick={() => onQuantityChange(q => Math.max(1, q - 1))} className="h-9 w-9 disabled:opacity-40">−</button>
            <output aria-live="polite" className="min-w-6 text-center text-sm font-semibold">{quantity}</output>
            <button type="button" aria-label="Increase quantity" disabled={!isInStock || isAdding || quantity >= maxQuantity} onClick={() => onQuantityChange(q => Math.min(maxQuantity, q + 1))} className="h-9 w-9 disabled:opacity-40">+</button>
        </div>}
        <div className={cardButtonContainerClasses(config, dualButtons)}>
            {showCart && <button type="button" onClick={onAdd} disabled={!isInStock || isAdding} aria-label={requiresSelection ? `Select options for ${product.title}` : `Add ${product.title} to cart`} className={`flex min-h-9 w-full min-w-0 items-center justify-center gap-1 ${buttonRadius} px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50`} style={buttonStyle(c.button_bg,c.button_text)}><ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{config.button_mode !== 'icon_cart' && <span className="truncate">{isInStock ? (config.add_to_cart_label || 'Add to Cart') : (config.out_of_stock_label || 'Out of Stock')}</span>}</button>}
            {showOrder && <button type="button" onClick={onOrder} disabled={!isInStock} className={`flex min-h-9 w-full min-w-0 items-center justify-center ${buttonRadius} px-2.5 text-xs ${express ? 'font-bold' : 'font-semibold'} disabled:cursor-not-allowed disabled:opacity-50`} style={buttonStyle(c.secondary_button_bg,c.secondary_button_text)}><span className="truncate">{isInStock ? (config.order_now_label || 'Order Now') : (config.out_of_stock_label || 'Out of Stock')}</span></button>}
        </div>
    </div>;
    const hasTopLeftDiscount = !tech && config.show_discount_badge && discountPercent > 0;
    return <article data-card-variant={variant} className={`group relative flex h-full flex-col overflow-hidden ${radius} ${editorial || config.card_style === 'minimal' ? 'border border-transparent' : config.card_style === 'shadow' ? 'border shadow-md' : 'border'}`} style={{backgroundColor:color(c.card_bg,'#fff'),borderColor:editorial || config.card_style === 'minimal' ? 'transparent' : color(c.card_border,'#e7e5e4'),textAlign:config.text_align}}>
        {tech && <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2 text-[11px] font-semibold text-muted">{config.show_stock_badge && <span>{isInStock ? 'In stock' : config.out_of_stock_label}</span>}{config.show_discount_badge && discountPercent > 0 && <span style={{color:color(c.sale_price_color,'#ea580c')}}>−{discountPercent}%</span>}</div>}
        <div className={`relative overflow-hidden bg-soft ${aspect}`}>
            <Link href={href} className="block h-full w-full"><SafeImage src={imageUrl} alt={product.title} width={400} height={500} loading="eager" className={`h-full w-full object-cover transition duration-500 ${config.hover_zoom ? 'group-hover:scale-103' : ''}`} />{editorial && secondaryImage && <SafeImage src={secondaryImage} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100" fallbackText="" />}</Link>
            {hasTopLeftDiscount && <span className="absolute left-2 top-2 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{backgroundColor:color(c.badge_bg,'#f96d16'),color:color(c.badge_text,'#fff')}}>{express ? `Save ${formatBdt(regular-currentPrice)}` : `−${discountPercent}%`}</span>}
            {config.show_wishlist && <Link href="/customer/wishlist" title="Add to Wishlist" aria-label="Add to Wishlist" className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-700"><Heart className="h-4 w-4" /></Link>}
            {!tech && config.show_stock_badge && !isInStock && <span className={`absolute left-2 rounded-full bg-stone-900 px-2 py-1 text-[11px] text-white ${hasTopLeftDiscount ? 'top-10' : 'top-2'}`}>{config.out_of_stock_label}</span>}
            {product.is_free_shipping && isInStock && <span className="absolute bottom-2 left-2 rounded-full bg-brand px-2 py-1 text-[11px] font-bold text-brand-text">Free Delivery</span>}
        </div>
        <div className={`flex flex-1 flex-col gap-2 ${grocery ? 'p-2.5' : 'p-3 sm:p-3.5'}`}>
            {config.show_category && product.categories?.[0] && <p className="text-xs font-semibold text-muted">{product.categories[0].name}</p>}
            <Link href={href} title={product.title} className={`line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] text-sm ${editorial ? 'font-serif text-base' : 'font-semibold'}`} style={{color:color(c.title_color,'#1c1917')}}>{product.title}</Link>
            {tech && requiresSelection && <span className="w-fit rounded-md bg-soft px-2 py-1 text-[11px] font-medium text-ink">Options available</span>}
            <div className={`flex flex-wrap items-baseline gap-1.5 ${config.text_align === 'center' ? 'justify-center' : ''}`}><span className={`${express ? 'text-xl' : 'text-base'} font-bold text-price`} style={{color:color(c.sale_price_color,'#ea580c')}}>{formatBdt(currentPrice)}</span>{sale !== null && sale < regular && <span className="text-xs line-through" style={{color:color(c.regular_price_color,'#78716c')}}>{formatBdt(regular)}</span>}</div>
            {actions && <div className={`mt-auto ${tech ? 'border-t border-line pt-3' : 'pt-1'}`}>{actions}</div>}
        </div>{selector}
    </article>;
}
