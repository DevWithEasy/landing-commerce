import { ShoppingBag } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
    ProductQuickSelectModal,
    type QuickSelectCheckoutPayload,
} from '@/Shared/ProductQuickSelectModal';
import { SafeImage } from '@/Shared/SafeImage';
import { useBuilderStore } from '../stores/useBuilderStore';
import { resolveEffectivePagePrimaryColor } from '../styleSystem';
import type { Product } from '@/types';
import type { BlockStyles, ProductsBlockProps } from '@/types/builder';
import { getProductFallbackImage, isComboProduct } from './commerceComboHelpers';

export interface ProductsBlockComponentProps {
    props: ProductsBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function getEffectivePrice(product: Product): number {
    const firstVar = product.variants?.[0];
    const sale = firstVar?.sale_price ?? product.sale_price;
    const regular = firstVar?.regular_price ?? product.regular_price;
    const numSale = sale !== null && sale !== undefined && sale !== '' ? Number(sale) : null;
    const numReg = Number(regular || 0);
    return numSale !== null && numSale > 0 && numSale < numReg ? numSale : numReg;
}

function getRegularPrice(product: Product): number {
    const firstVar = product.variants?.[0];
    return Number(firstVar?.regular_price ?? product.regular_price ?? 0);
}

export function ProductsBlock({
    props,
    styles = {},
    isEditor = false,
}: ProductsBlockComponentProps) {
    const availableProducts = useBuilderStore((state) => state.availableProducts);
    const pageSettings = useBuilderStore((state) => state.ast.settings);
    const themePrimaryColor = useBuilderStore((state) => state.themePrimaryColor);
    const funnelSettings = useBuilderStore((state) => state.funnelSettings);

    const source = props.source || 'all';
    const categoryIds = useMemo(
        () => (Array.isArray(props.categoryIds) ? props.categoryIds.map(Number).filter((n) => n > 0) : []),
        [props.categoryIds]
    );
    const manualProductIds = useMemo(
        () => (Array.isArray(props.productIds) ? props.productIds.map(Number).filter((n) => n > 0) : []),
        [props.productIds]
    );
    const manualQuery = (props.manualQuery || '').trim();
    const limit = Math.max(0, Number(props.limit || 0));
    const orderBy = props.orderBy || 'name';
    const order = props.order === 'desc' ? 'desc' : 'asc';
    const accentColor =
        props.accentColor ||
        styles.buttonBgColor ||
        resolveEffectivePagePrimaryColor(pageSettings, themePrimaryColor);
    const orderButtonText = props.orderButtonText || 'অর্ডার করুন';
    const loadMoreText = props.loadMoreText || 'আরও দেখুন';
    const variant = (props.designVariant ?? '').trim();
    const isMinimalCard = variant === 'minimal-card';
    const isElevatedShadow = variant === 'elevated-shadow';
    const isDarkStudio = variant === 'dark-studio';
    const isGlassBadge = variant === 'glass-badge';
    const showCategoryTabs = Boolean(props.showCategoryTabs);
    const allCategoryTabLabel = props.allCategoryTabLabel || 'সবগুলো';

    const [addedFeedbackId, setAddedFeedbackId] = useState<number | null>(null);
    const [activeCategoryId, setActiveCategoryId] = useState<number>(0);
    const [visibleCount, setVisibleCount] = useState<number>(limit > 0 ? limit : 9999);
    const [modalProduct, setModalProduct] = useState<Product | null>(null);

    useEffect(() => {
        setVisibleCount(limit > 0 ? limit : 9999);
        setActiveCategoryId(0);
    }, [limit, source, manualQuery, categoryIds, manualProductIds]);

    const queriedProducts = useMemo(() => {
        let list = [...availableProducts];

        if (manualQuery !== '') {
            const tokens = manualQuery
                .split(',')
                .map((t) => t.trim().toLowerCase())
                .filter(Boolean);
            const idSet = new Set(tokens.filter((t) => /^\d+$/.test(t)).map(Number));
            const slugSet = new Set(tokens.filter((t) => !/^\d+$/.test(t)));

            list = list.filter(
                (p) => idSet.has(p.id) || (p.slug && slugSet.has(p.slug.toLowerCase()))
            );
        } else if (source === 'categories') {
            if (categoryIds.length === 0) {
                list = [];
            } else {
                const catSet = new Set(categoryIds);
                list = list.filter(
                    (p) => Array.isArray(p.categories) && p.categories.some((c) => catSet.has(c.id))
                );
            }
        } else if (source === 'manual') {
            if (manualProductIds.length === 0) {
                list = [];
            } else {
                const idSet = new Set(manualProductIds);
                list = list.filter((p) => idSet.has(p.id));
            }
        } else if (source === 'on_sale') {
            list = list.filter((p) => {
                const reg = getRegularPrice(p);
                const eff = getEffectivePrice(p);
                return eff > 0 && eff < reg;
            });
        }

        const dir = order === 'desc' ? -1 : 1;
        list.sort((a, b) => {
            if (orderBy === 'price') {
                return (getEffectivePrice(a) - getEffectivePrice(b)) * dir;
            }
            if (orderBy === 'id') {
                return (a.id - b.id) * dir;
            }
            if (orderBy === 'date') {
                const da = a.created_at ? new Date(a.created_at).getTime() : a.id;
                const db = b.created_at ? new Date(b.created_at).getTime() : b.id;
                return (da - db) * dir;
            }
            return a.title.localeCompare(b.title) * dir;
        });

        return list;
    }, [availableProducts, manualQuery, source, categoryIds, manualProductIds, orderBy, order]);

    const tabCategories = useMemo(() => {
        const map = new Map<number, { id: number; name: string }>();
        queriedProducts.forEach((p) => {
            p.categories?.forEach((c) => {
                if (!map.has(c.id)) {
                    map.set(c.id, { id: c.id, name: c.name });
                }
            });
        });
        return Array.from(map.values());
    }, [queriedProducts]);

    const filteredProducts = useMemo(() => {
        if (!showCategoryTabs || activeCategoryId <= 0) {
            return queriedProducts;
        }
        return queriedProducts.filter(
            (p) => Array.isArray(p.categories) && p.categories.some((c) => c.id === activeCategoryId)
        );
    }, [queriedProducts, showCategoryTabs, activeCategoryId]);

    const visibleProducts = limit > 0 ? filteredProducts.slice(0, visibleCount) : filteredProducts;
    const hasMore = limit > 0 && filteredProducts.length > visibleCount;

    const desktopCols =
        props.columns === 2
            ? '@min-[1024px]:grid-cols-2'
            : props.columns === 3
              ? '@min-[1024px]:grid-cols-3'
              : '@min-[1024px]:grid-cols-4';
    const tabletCols =
        props.tabletColumns === 3 ? '@min-[640px]:grid-cols-3' : '@min-[640px]:grid-cols-2';
    const mobileCols = props.mobileColumns === 1 ? 'grid-cols-1' : 'grid-cols-2';

    const inlineStyles: CSSProperties = {
        ...(styles.background
            ? { background: styles.background }
            : { backgroundColor: styles.backgroundColor }),
        color: styles.color,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
    };

    const dispatchSelectionPayload = (payload: QuickSelectCheckoutPayload) => {
        if (isEditor) return;
        const checkoutEl = document.getElementById('cod-checkout');
        const isMultiMode =
            funnelSettings?.product_selection_mode === 'multiple' ||
            checkoutEl?.getAttribute('data-selection-mode') === 'multiple';
        const prodMatch = availableProducts.find((p) => p.id === payload.productId);

        window.dispatchEvent(
            new CustomEvent('landing-selection-updated', {
                detail: {
                    ...payload,
                    append: payload.append ?? isMultiMode,
                    isFreeShipping:
                        payload.isFreeShipping ?? Boolean(prodMatch?.is_free_shipping),
                },
            })
        );
        if (isMultiMode) {
            setAddedFeedbackId(payload.productId);
            window.setTimeout(() => {
                setAddedFeedbackId((prev) => (prev === payload.productId ? null : prev));
            }, 1800);
        } else if (checkoutEl) {
            checkoutEl.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleOrderProduct = (prod: Product) => {
        if (isEditor) return;
        const needsOptions = isComboProduct(prod) || (prod.variants?.length ?? 0) > 1;
        if (needsOptions) {
            setModalProduct(prod);
            return;
        }

        dispatchSelectionPayload({
            productId: prod.id,
            variantId: prod.variants?.[0]?.id || 0,
            price: getEffectivePrice(prod),
            title: prod.title,
            image: getProductFallbackImage(prod) || '',
            quantity: 1,
        });
    };

    return (
        <section
            style={inlineStyles}
            data-lc-el="section"
            data-lc-product-source="1"
            data-design-variant={variant || undefined}
            className={`lc-block-root w-full py-8 px-4 @min-[640px]:px-6 @min-[1024px]:px-8 ${isDarkStudio ? 'bg-slate-950 text-white' : ''}`}
        >
            <div className="max-w-7xl mx-auto">
                {(props.title || props.subtitle) && (
                    <div className="text-center mb-6">
                        {props.title && (
                            <h2
                                data-lc-el="title"
                                className={`text-2xl @min-[640px]:text-3xl font-extrabold tracking-tight ${isDarkStudio ? 'text-white' : 'text-slate-900'}`}
                            >
                                {props.title}
                            </h2>
                        )}
                        {props.subtitle && (
                            <p className={`mt-1.5 text-sm max-w-2xl mx-auto ${isDarkStudio ? 'text-slate-300' : 'text-slate-600'}`}>
                                {props.subtitle}
                            </p>
                        )}
                    </div>
                )}

                {showCategoryTabs && tabCategories.length > 0 && (
                    <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveCategoryId(0);
                                setVisibleCount(limit > 0 ? limit : 9999);
                            }}
                            style={
                                activeCategoryId === 0
                                    ? { backgroundColor: accentColor, borderColor: accentColor }
                                    : undefined
                            }
                            className={`rounded-full border px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                                activeCategoryId === 0
                                    ? 'text-white shadow-xs'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                        >
                            {allCategoryTabLabel}
                        </button>
                        {tabCategories.map((cat) => {
                            const isActive = activeCategoryId === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveCategoryId(cat.id);
                                        setVisibleCount(limit > 0 ? limit : 9999);
                                    }}
                                    style={
                                        isActive
                                            ? { backgroundColor: accentColor, borderColor: accentColor }
                                            : undefined
                                    }
                                    className={`rounded-full border px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                                        isActive
                                            ? 'text-white shadow-xs'
                                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            );
                        })}
                    </div>
                )}

                {visibleProducts.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 py-12 px-6 text-center">
                        <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                        <p className="text-sm font-semibold text-slate-700">
                            কোনো প্রোডাক্ট পাওয়া যায়নি
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {source === 'categories'
                                ? 'বাম পাশের Product Source & Query থেকে এক বা একাধিক ক্যাটাগরি সিলেক্ট করুন।'
                                : source === 'manual'
                                  ? 'বাম পাশের Inspector থেকে প্রোডাক্ট বাছাই করুন অথবা ID/slug দিন।'
                                  : 'এই ফিল্টারের সাথে কোনো অ্যাক্টিভ প্রোডাক্ট মেলেনি।'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div
                            data-lc-el="grid"
                            className={`grid ${mobileCols} ${tabletCols} ${desktopCols} gap-3.5 @min-[640px]:gap-5`}
                        >
                            {visibleProducts.map((prod) => {
                                const regPrice = getRegularPrice(prod);
                                const effPrice = getEffectivePrice(prod);
                                const hasDiscount = effPrice > 0 && effPrice < regPrice;
                                const discountPct =
                                    hasDiscount && regPrice > 0
                                        ? Math.round(((regPrice - effPrice) / regPrice) * 100)
                                        : 0;
                                const imgUrl = getProductFallbackImage(prod) || undefined;
                                const needsOptions =
                                    isComboProduct(prod) || (prod.variants?.length ?? 0) > 1;

                                return (
                                    <article
                                        key={prod.id}
                                        data-lc-el="card"
                                        className={`group flex flex-col overflow-hidden transition duration-300 ${
                                            isDarkStudio
                                                ? 'rounded-2xl border border-slate-800 bg-slate-900 shadow-lg hover:border-primary-500'
                                                : isElevatedShadow
                                                  ? 'rounded-3xl border border-slate-100 bg-white shadow-lg hover:-translate-y-1 hover:shadow-2xl'
                                                  : isMinimalCard
                                                    ? 'rounded-2xl border border-transparent bg-slate-50/80 hover:bg-white hover:shadow-md'
                                                    : isGlassBadge
                                                      ? 'rounded-2xl border border-white/70 bg-white/80 backdrop-blur-md shadow-md hover:shadow-xl'
                                                      : 'rounded-2xl border border-slate-200 bg-white shadow-2xs hover:shadow-md'
                                        }`}
                                    >
                                        <div className={`relative aspect-square w-full overflow-hidden ${isDarkStudio ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                            <SafeImage
                                                src={imgUrl}
                                                alt={prod.title}
                                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                                fallbackIconSize="w-8 h-8"
                                                fallbackText=""
                                            />
                                            {props.showDiscountBadge !== false && discountPct > 0 && (
                                                <span
                                                    className="absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
                                                    style={{ backgroundColor: accentColor }}
                                                >
                                                    -{discountPct}%
                                                </span>
                                            )}
                                            {isGlassBadge && props.showPrice !== false && (
                                                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900 shadow-sm backdrop-blur-md">
                                                    ৳{effPrice.toLocaleString()}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-1 flex-col p-3.5">
                                            <h3 className={`text-sm font-bold line-clamp-2 leading-snug ${isDarkStudio ? 'text-white' : 'text-slate-900'}`}>
                                                {prod.title}
                                            </h3>

                                            {props.showDescription && prod.description && (
                                                <p className={`mt-1 text-xs line-clamp-2 ${isDarkStudio ? 'text-slate-300' : 'text-slate-500'}`}>
                                                    {prod.description.replace(/<[^>]+>/g, '')}
                                                </p>
                                            )}

                                            {props.showPrice !== false && (
                                                <div className="mt-2 flex items-baseline gap-2">
                                                    <span
                                                        className="text-base font-extrabold"
                                                        style={{ color: accentColor }}
                                                    >
                                                        ৳{effPrice.toLocaleString()}
                                                    </span>
                                                    {hasDiscount && (
                                                        <span className="text-xs text-slate-400 line-through">
                                                            ৳{regPrice.toLocaleString()}
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            <div className="mt-auto pt-3">
                                                <button
                                                    type="button"
                                                    data-lc-el="button"
                                                    data-lc-order-product-id={needsOptions ? undefined : prod.id}
                                                    onClick={() => handleOrderProduct(prod)}
                                                    style={{ backgroundColor: accentColor }}
                                                    className="w-full py-2.5 @min-[640px]:py-3 px-4 rounded-xl text-xs @min-[640px]:text-sm font-bold text-white shadow-sm hover:shadow-md transition hover:opacity-95 active:scale-[0.99] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                                >
                                                    <ShoppingBag className="w-4 h-4 shrink-0" />
                                                    <span>
                                                        {addedFeedbackId === prod.id
                                                            ? '✓ অর্ডারে যোগ হয়েছে'
                                                            : orderButtonText}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {hasMore && (
                            <div className="mt-7 text-center">
                                <button
                                    type="button"
                                    onClick={() => setVisibleCount((prev) => prev + limit)}
                                    style={{ borderColor: accentColor, color: accentColor }}
                                    className="inline-flex items-center justify-center rounded-xl border-2 bg-white px-6 py-2.5 text-sm font-bold transition hover:opacity-90 cursor-pointer"
                                >
                                    {loadMoreText} ({filteredProducts.length - visibleCount})
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            {modalProduct && (
                <ProductQuickSelectModal
                    product={modalProduct}
                    isOpen={Boolean(modalProduct)}
                    onClose={() => setModalProduct(null)}
                    onSelectForCheckout={dispatchSelectionPayload}
                    ctaLabel={orderButtonText}
                    accentColor={accentColor}
                />
            )}
        </section>
    );
}
