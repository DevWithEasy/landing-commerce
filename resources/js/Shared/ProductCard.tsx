import { Link, router, usePage } from '@inertiajs/react';
import { Heart, ShoppingCart } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { isComboProduct } from '@/Builder/blocks/commerceComboHelpers';
import type { Product, SharedProps } from '@/types';
import { safeStorefrontColor, safeStorefrontImage } from './Storefront/safeLinks';
import { cardButtonContainerClasses, cardButtonStyles } from './Storefront/productGrid';
import { pickDisplayVariant, resolveProductImageUrl, resolveProductPrice } from './Storefront/productPricing';
import { ProductQuickSelectModal } from './ProductQuickSelectModal';
import { SafeImage } from './SafeImage';
import { trackAddToCart } from './Tracking';
import { ProductFrame, ProductRow, ProductTile, ProductWide } from './Storefront/CompactProductViews';
import { VariantProductCard } from './Storefront/VariantProductCard';

interface ProductCardProps {
    product: Product;
    /** 'card' follows the store's card design; the others are the plain views used by homepage sections. */
    view?: 'card' | 'row' | 'frame' | 'wide' | 'photo' | 'cover' | 'dense';
    frameClassName?: string;
}

export { formatBdt } from './Storefront/formatBdt';
import { formatBdt } from './Storefront/formatBdt';

export function ProductCard({ product, view = 'card', frameClassName }: ProductCardProps) {
    const shared = usePage<SharedProps>().props;
    const config = shared.storefrontProductCardConfigured ? shared.storefrontProductCard : null;
    const isCombo = isComboProduct(product);
    const primaryVariant = useMemo(() => pickDisplayVariant(product), [product]);
    const {
        regular,
        sale,
        effective: currentPrice,
        discountPercent,
    } = useMemo(
        () => resolveProductPrice(product, isCombo ? undefined : primaryVariant),
        [product, isCombo, primaryVariant]
    );

    const imageUrl = resolveProductImageUrl(product, isCombo ? undefined : primaryVariant);

    // Calculate in-stock status
    const isInStock = useMemo(() => {
        if (!product.variants || product.variants.length === 0) return true;
        return product.variants.some((v) => !v.manage_stock || v.stock_quantity > 0);
    }, [product.variants]);

    const requiresSelection = isCombo || Boolean(product.variants && product.variants.length > 1);
    const [quantity, setQuantity] = useState(1);
    useEffect(() => { setQuantity(1); }, [product.id]);
    const maxQuantity = !requiresSelection && primaryVariant?.manage_stock ? Math.max(1, Math.min(20, primaryVariant.stock_quantity)) : 20;
    const effectiveQuantity = Math.min(quantity, maxQuantity);
    const hasStepper = view === 'card' && config?.card_variant === 'grocery_quick_qty';
    const [isAdding, setIsAdding] = useState(false);
    const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
    const [selectionAction, setSelectionAction] = useState<'cart' | 'order'>('cart');

    const handleQuickAddToCart = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isInStock || isAdding) return;

        if (requiresSelection) {
            setSelectionAction('cart');
            setIsSelectModalOpen(true);
            return;
        }

        const addedQuantity = hasStepper ? effectiveQuantity : 1;
        setIsAdding(true);
        const csrfToken = document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content');

        try {
            const res = await fetch('/cart/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
                },
                body: JSON.stringify({
                    product_id: product.id,
                    variant_id: primaryVariant?.id,
                    quantity: addedQuantity,
                }),
            });

            const data = await res.json();
            if (res.ok) {
                trackAddToCart({ contentId: primaryVariant?.id ?? product.id, name: product.title, price: currentPrice, quantity: addedQuantity });
                window.dispatchEvent(new CustomEvent('open-mini-cart', { detail: data.cart }));
                router.reload({ only: ['cart'] });
            }
        } catch {
            // Silently handle
        } finally {
            setIsAdding(false);
        }
    };

    const checkoutUrl = (variantId?: number, quantity = 1, combo?: string) => {
        const params = new URLSearchParams({ quantity: String(quantity) });
        if (variantId) params.set('variant', String(variantId));
        if (combo) params.set('combo', combo);
        return `/checkout/${encodeURIComponent(product.slug)}?${params.toString()}`;
    };
    const handleOrder = () => {
        if (!isInStock) return;
        if (requiresSelection) { setSelectionAction('order'); setIsSelectModalOpen(true); }
        else router.visit(checkoutUrl(primaryVariant?.id, hasStepper ? effectiveQuantity : 1));
    };
    const selector = requiresSelection && <ProductQuickSelectModal
        product={product} isOpen={isSelectModalOpen} onClose={() => setIsSelectModalOpen(false)}
        initialQuantity={hasStepper ? effectiveQuantity : 1}
        onSelectForCheckout={selectionAction === 'order' ? item => router.visit(checkoutUrl(item.variantId, item.quantity, item.comboSummary)) : undefined}
        ctaLabel={selectionAction === 'order' ? (config?.order_now_label || 'Order Now') : undefined}
        onAdded={cartData => { window.dispatchEvent(new CustomEvent('open-mini-cart', { detail: cartData })); router.reload({ only: ['cart'] }); }} />;

    const secondaryImage = product.images?.map(image => safeStorefrontImage(image.url)).find(url => url && url !== imageUrl) || '';
    const hoverImage = secondaryImage && <SafeImage src={secondaryImage} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 hidden h-full w-full object-cover opacity-0 [@media(hover:hover)]:block transition-opacity duration-300 group-hover:opacity-100" fallbackText="" />;

    if (view !== 'card') {
        const shown = { product, config: config ?? null, imageUrl, currentPrice, regular, discountPercent, isInStock, requiresSelection, isAdding, onAdd: handleQuickAddToCart, onOrder: handleOrder, selector };
        if (view === 'row') return <ProductRow {...shown} />;
        if (view === 'wide') return <ProductWide {...shown} />;
        if (view !== 'frame') return <ProductTile {...shown} look={view} />;
        return <ProductFrame {...shown} imageClassName={frameClassName} />;
    }

    if (config && config.card_variant && config.card_variant !== 'classic') {
        return <VariantProductCard product={product} config={config} imageUrl={imageUrl} secondaryImage={secondaryImage}
            currentPrice={currentPrice} regular={regular} sale={sale} discountPercent={discountPercent} isInStock={isInStock}
            requiresSelection={requiresSelection} isAdding={isAdding} quantity={effectiveQuantity} maxQuantity={maxQuantity}
            onQuantityChange={setQuantity} onAdd={handleQuickAddToCart} onOrder={handleOrder} selector={selector} />;
    }

    if (config) {
        const c = config.colors;
        const color = (value: string, fallback: string) => safeStorefrontColor(value, fallback);
        const radii = { none: 'rounded-none', md: 'rounded-md', xl: 'rounded-xl', '2xl': 'rounded-2xl' };
        const aspects = { '1/1': 'aspect-square', '4/5': 'aspect-[4/5]', '4/3': 'aspect-[4/3]' };
        const showCart = ['icon_cart', 'add_to_cart', 'both'].includes(config.button_mode);
        // One clear "Stock Out" button is enough when nothing can be bought.
        const showOrder = ['order_now', 'both'].includes(config.button_mode) && (isInStock || !showCart);
        const buttonStyles = cardButtonStyles(config, showCart && showOrder);
        return <div className={`sf-card group relative flex flex-col overflow-hidden ${radii[config.border_radius] ?? 'rounded-xl'} ${config.card_style === 'shadow' ? 'border shadow-md' : config.card_style === 'minimal' ? 'border border-transparent' : 'border'}`} style={{backgroundColor:color(c.card_bg, '#ffffff'),borderColor:config.card_style === 'minimal' ? 'transparent' : color(c.card_border, '#e7e5e4'),textAlign:config.text_align}}>
            <div className={`relative overflow-hidden bg-soft ${aspects[config.image_aspect] ?? 'aspect-[4/5]'}`}>
                <Link href={`/product/${product.slug}`} className="block h-full w-full"><SafeImage src={imageUrl} alt={product.title} width={400} height={500} loading="eager" className={`h-full w-full object-cover transition duration-500 ${config.hover_zoom ? 'group-hover:scale-103' : ''}`} />{hoverImage}</Link>
                {config.show_discount_badge && discountPercent > 0 && <span className="absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{backgroundColor:color(c.badge_bg, '#f96d16'),color:color(c.badge_text, '#ffffff')}}>-{discountPercent}%</span>}
                {config.show_wishlist && <Link href="/customer/wishlist" title="Add to Wishlist" aria-label="Add to Wishlist" className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-stone-700"><Heart className="h-4 w-4" /></Link>}
                {config.show_stock_badge && !isInStock && <span className={`absolute left-2.5 rounded-full bg-stone-900/85 px-2.5 py-0.5 text-[11px] text-white ${config.show_discount_badge && discountPercent > 0 ? 'top-10' : 'top-2.5'}`}>{config.out_of_stock_label}</span>}
                {product.is_free_shipping && isInStock && <span className="absolute bottom-2.5 left-2.5 rounded-full bg-brand/95 px-2.5 py-0.5 text-[11px] font-semibold text-brand-text shadow-xs">Free Delivery</span>}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-3.5">
                {config.show_category && product.categories?.[0] && <p className="text-xs text-stone-500">{product.categories[0].name}</p>}
                <Link href={`/product/${product.slug}`} title={product.title} className="line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] text-xs font-medium sm:text-sm" style={{color:color(c.title_color, '#1c1917')}}>{product.title}</Link>
                <div className={`flex flex-wrap items-baseline gap-1.5 ${config.text_align === 'center' ? 'justify-center' : ''}`}><span className="text-sm font-bold sm:text-base" style={{color:color(c.sale_price_color, '#ea580c')}}>{formatBdt(currentPrice)}</span>{sale !== null && sale < regular && <span className="text-xs line-through" style={{color:color(c.regular_price_color, '#78716c')}}>{formatBdt(regular)}</span>}</div>
                {(showCart || showOrder) && <div className={cardButtonContainerClasses(config, showCart && showOrder)}>
                    {showCart && <button type="button" onClick={handleQuickAddToCart} disabled={!isInStock || isAdding} aria-label={requiresSelection ? `Select options for ${product.title}` : `Add ${product.title} to cart`} className="sf-cta flex min-h-10 w-full min-w-0 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50" style={buttonStyles.cart}><ShoppingCart className="h-3.5 w-3.5 shrink-0" />{config.button_mode !== 'icon_cart' && <span className="truncate">{isInStock ? config.add_to_cart_label : (config.out_of_stock_label || 'Out of Stock')}</span>}</button>}
                    {showOrder && <button type="button" onClick={handleOrder} disabled={!isInStock} className="sf-cta flex min-h-10 w-full min-w-0 items-center justify-center rounded-lg px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50" style={buttonStyles.order}><span className="truncate">{isInStock ? config.order_now_label : (config.out_of_stock_label || 'Out of Stock')}</span></button>}
                </div>}
            </div>{selector}
        </div>;
    }

    return (
        <div className="sf-card group relative bg-surface rounded-xl overflow-hidden border border-line/80 flex flex-col justify-between">
            {/* Flush 4:5 Portrait Image & Badges */}
            <div className="relative aspect-[4/5] bg-soft overflow-hidden">
                <Link href={`/product/${product.slug}`} className="block w-full h-full">
                        <SafeImage
                        src={imageUrl}
                        alt={product.title}
                        width={400}
                        height={500}
                        loading="eager"
                        className="w-full h-full object-cover group-hover:scale-103 transition duration-500 ease-out"
                    />
                    {hoverImage}
                </Link>

                {/* Discount Badge */}
                {discountPercent > 0 && (
                    <div className="absolute top-2.5 left-2.5 bg-sale text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        -{discountPercent}%
                    </div>
                )}

                {/* Free Delivery Badge */}
                {product.is_free_shipping && isInStock && (
                    <div className="absolute bottom-2.5 left-2.5 bg-brand/95 text-brand-text text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs">
                        Free Delivery
                    </div>
                )}

                {/* Wishlist Heart Icon (Top Right, 36px touch target) */}
                <Link
                    href="/customer/wishlist"
                    title="Add to Wishlist"
                    aria-label="Add to Wishlist"
                    className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/85 backdrop-blur-2xs text-stone-700 hover:text-highlight hover:bg-surface flex items-center justify-center transition"
                >
                    <Heart className="w-4 h-4 stroke-[1.8]" />
                </Link>

                {/* Stock Badge */}
                {!isInStock && (
                    <div className={`absolute left-2.5 bg-stone-900/85 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-0.5 rounded-full ${discountPercent > 0 ? 'top-10' : 'top-2.5'}`}>
                        Stock Out
                    </div>
                )}
            </div>

            {/* Content Area */}
            <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between bg-surface">
                <Link
                    href={`/product/${product.slug}`}
                    className="block font-medium text-ink text-xs sm:text-sm hover:text-heading transition line-clamp-2 min-h-[2.25rem] sm:min-h-[2.5rem] mb-2"
                    title={product.title}
                >
                    {product.title}
                </Link>

                {/* Price + Add-to-Cart Button Row */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="text-sm sm:text-base font-bold text-price truncate">
                            {formatBdt(currentPrice)}
                        </span>
                        {sale !== null && sale < regular && (
                            <span className="text-xs text-stone-400 line-through truncate">
                                {formatBdt(regular)}
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={handleQuickAddToCart}
                        disabled={!isInStock || isAdding}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition ${
                            isInStock
                                ? 'bg-cta hover:bg-cta-hover text-cta-text cursor-pointer'
                                : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                        }`}
                        title={requiresSelection ? 'Select Options & Add to Cart' : 'Add to Cart'}
                        aria-label={
                            requiresSelection
                                ? `Select options for ${product.title}`
                                : `Add ${product.title} to cart`
                        }
                    >
                        <ShoppingCart className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {selector}
        </div>
    );
}
