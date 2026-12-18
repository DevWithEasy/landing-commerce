import { Check, Layers, Minus, Plus, ShoppingCart, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    type ComboColorOption,
    formatComboSummary,
    getComboColors,
    getComboPackSize,
    getComboSizes,
    getProductFallbackImage,
    isComboProduct,
} from '@/Builder/blocks/commerceComboHelpers';
import type { Product } from '@/types';
import { SafeImage } from './SafeImage';

export interface QuickSelectCheckoutPayload {
    productId: number;
    variantId: number;
    price: number;
    title: string;
    image: string;
    quantity: number;
    comboSlots?: Array<ComboColorOption | null>;
    comboSize?: string;
    comboSummary?: string;
}

export interface ProductQuickSelectModalProps {
    product: Product;
    isOpen: boolean;
    onClose: () => void;
    onAdded?: (cartData: unknown) => void;
    onSelectForCheckout?: (payload: QuickSelectCheckoutPayload) => void;
    ctaLabel?: string;
    accentColor?: string;
    initialQuantity?: number;
}

function formatBdt(amount: number | string): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `৳${(isNaN(num) ? 0 : num).toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })}`;
}

export function ProductQuickSelectModal({
    product,
    isOpen,
    onClose,
    onAdded,
    onSelectForCheckout,
    ctaLabel,
    accentColor,
    initialQuantity = 1,
}: ProductQuickSelectModalProps) {
    const isCombo = isComboProduct(product);
    const packSize = getComboPackSize(product);
    const comboColors = useMemo(() => getComboColors(product), [product]);
    const comboSizes = useMemo(() => getComboSizes(product), [product]);
    const variants = useMemo(() => product.variants || [], [product.variants]);

    const firstInStockVariant = useMemo(
        () => variants.find((v) => !v.manage_stock || v.stock_quantity > 0) || variants[0],
        [variants]
    );

    const [selectedVariantId, setSelectedVariantId] = useState<number>(
        firstInStockVariant?.id || 0
    );
    const [comboSlots, setComboSlots] = useState<Array<ComboColorOption | null>>(() =>
        Array.from({ length: packSize }, () => null)
    );
    const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
    const [selectedSize, setSelectedSize] = useState<string>(comboSizes[0] || '');
    const [quantity, setQuantity] = useState<number>(1);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen) return;
        setSelectedVariantId(firstInStockVariant?.id || 0);
        setComboSlots(Array.from({ length: packSize }, () => null));
        setActiveSlotIndex(0);
        setSelectedSize(comboSizes[0] || '');
        setQuantity(Math.max(1, Math.min(20, Math.floor(initialQuantity) || 1)));
        setErrorMsg(null);
    }, [isOpen, product.id, packSize, firstInStockVariant?.id, comboSizes, initialQuantity]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || typeof document === 'undefined') {
        return null;
    }

    const activeVariant =
        variants.find((v) => v.id === selectedVariantId) || firstInStockVariant;
    const regularPrice = activeVariant
        ? Number(activeVariant.regular_price)
        : Number(product.regular_price);
    const variantSale = activeVariant?.sale_price;
    const productSale = product.sale_price;
    const salePrice = variantSale !== null && variantSale !== undefined && variantSale !== ''
        ? Number(variantSale)
        : productSale !== null && productSale !== undefined && productSale !== ''
          ? Number(productSale)
          : null;
    const effectivePrice =
        salePrice !== null && salePrice < regularPrice ? salePrice : regularPrice;
    const hasDiscount = salePrice !== null && regularPrice > 0 && salePrice < regularPrice;
    const discountPct = hasDiscount
        ? Math.round(((regularPrice - (salePrice ?? 0)) / regularPrice) * 100)
        : 0;

    const previewImage =
        (!isCombo ? activeVariant?.images?.[0]?.url : null) ||
        getProductFallbackImage(product) ||
        '/placeholder.png';

    const filledCount = comboSlots.filter(Boolean).length;

    const handlePickColor = (color: ComboColorOption) => {
        setErrorMsg(null);
        const updated = [...comboSlots];
        updated[activeSlotIndex] = color;
        setComboSlots(updated);

        const nextEmpty = updated.findIndex((slot, i) => i > activeSlotIndex && slot === null);
        const firstEmpty = updated.findIndex((slot) => slot === null);
        if (nextEmpty !== -1) {
            setActiveSlotIndex(nextEmpty);
        } else if (firstEmpty !== -1) {
            setActiveSlotIndex(firstEmpty);
        }
    };

    const handleClearSlot = (slotIdx: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setErrorMsg(null);
        const updated = [...comboSlots];
        updated[slotIdx] = null;
        setComboSlots(updated);
        setActiveSlotIndex(slotIdx);
    };

    const handleConfirmAddToCart = async () => {
        if (isSubmitting) return;
        setErrorMsg(null);

        if (isCombo) {
            if (comboColors.length > 0 && filledCount < packSize) {
                const firstMissing = comboSlots.findIndex((s) => s === null);
                if (firstMissing !== -1) setActiveSlotIndex(firstMissing);
                setErrorMsg(
                    `অনুগ্রহ করে সবগুলো (${packSize}টি) কালার সিলেক্ট করুন। এখনো ${packSize - filledCount}টি বাকি আছে।`
                );
                return;
            }
            if (comboSizes.length > 0 && !selectedSize) {
                setErrorMsg('অনুগ্রহ করে একটি সাইজ সিলেক্ট করুন।');
                return;
            }
        } else if (variants.length > 1) {
            if (!activeVariant) {
                setErrorMsg('অনুগ্রহ করে একটি ভ্যারিয়েন্ট সিলেক্ট করুন।');
                return;
            }
            if (activeVariant.manage_stock && activeVariant.stock_quantity <= 0) {
                setErrorMsg('এই ভ্যারিয়েন্টটি বর্তমানে স্টক আউট। অন্যটি বাছাই করুন।');
                return;
            }
        }

        if (activeVariant?.manage_stock && quantity > activeVariant.stock_quantity) {
            setErrorMsg('নির্বাচিত পরিমাণ পর্যাপ্ত স্টকে নেই। পরিমাণ কমান অথবা অন্য ভ্যারিয়েন্ট বাছুন।');
            return;
        }

        const comboSummary = isCombo
            ? formatComboSummary(product, comboSlots, selectedSize)
            : null;

        if (onSelectForCheckout) {
            onSelectForCheckout({
                productId: product.id,
                variantId: activeVariant?.id ?? 0,
                price: effectivePrice,
                title:
                    product.title +
                    (!isCombo && activeVariant?.name ? ` (${activeVariant.name})` : ''),
                image: previewImage,
                quantity,
                ...(isCombo
                    ? {
                          comboSlots,
                          comboSize: selectedSize,
                          comboSummary: comboSummary || undefined,
                      }
                    : {}),
            });
            onClose();
            return;
        }

        setIsSubmitting(true);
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
                    variant_id: activeVariant?.id ?? null,
                    quantity,
                    ...(comboSummary ? { combo_summary: comboSummary } : {}),
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorMsg(data.message || 'কার্টে যোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
                return;
            }

            onAdded?.(data.cart);
            onClose();
        } catch {
            setErrorMsg('নেটওয়ার্ক সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
        } finally {
            setIsSubmitting(false);
        }
    };

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label={product.title}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="bg-white w-full sm:max-w-[440px] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden border border-stone-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Compact Header */}
                <div className="flex items-center justify-between gap-2.5 px-4 py-3 border-b border-stone-100 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                            <SafeImage
                                src={previewImage}
                                alt={product.title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm font-bold text-stone-900 line-clamp-1 leading-snug">
                                {product.title}
                            </h3>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                                <span className="text-sm font-extrabold text-emerald-700">
                                    {formatBdt(effectivePrice)}
                                </span>
                                {hasDiscount && (
                                    <>
                                        <span className="text-[11px] text-stone-400 line-through">
                                            {formatBdt(regularPrice)}
                                        </span>
                                        <span className="text-[10px] font-bold bg-rose-50 text-rose-600 px-1.5 py-0.5 rounded">
                                            -{discountPct}%
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center shrink-0 transition cursor-pointer"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* Compact Body */}
                <div className="px-4 py-3 overflow-y-auto space-y-3 flex-1">
                    {isCombo ? (
                        <>
                            {/* Compact Combo Slots Strip */}
                            <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 px-3 py-2.5">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
                                        <Layers className="w-3.5 h-3.5 text-amber-600" />
                                        পছন্দের {packSize}টি কালার ({filledCount}/{packSize})
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                                        বক্স #{activeSlotIndex + 1} অ্যাক্টিভ
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {comboSlots.map((slot, idx) => {
                                        const isActive = activeSlotIndex === idx;
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => setActiveSlotIndex(idx)}
                                                className={`relative w-12 h-12 rounded-lg border-2 flex flex-col items-center justify-center overflow-hidden transition cursor-pointer ${
                                                    isActive
                                                        ? 'border-emerald-600 ring-2 ring-emerald-500/20 bg-white'
                                                        : slot
                                                          ? 'border-emerald-300 bg-white'
                                                          : 'border-dashed border-amber-400 bg-white/80 hover:border-amber-500'
                                                }`}
                                            >
                                                {slot ? (
                                                    <>
                                                        <SafeImage
                                                            src={slot.imageUrl}
                                                            alt={slot.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                        <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[8px] font-bold px-0.5 truncate text-center leading-tight py-0.5">
                                                            {slot.name}
                                                        </span>
                                                        <span
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={(e) =>
                                                                handleClearSlot(idx, e)
                                                            }
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    handleClearSlot(
                                                                        idx,
                                                                        e as unknown as React.MouseEvent
                                                                    );
                                                                }
                                                            }}
                                                            aria-label={`Remove slot ${idx + 1}`}
                                                            className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                                                        >
                                                            <X className="w-2 h-2" />
                                                        </span>
                                                    </>
                                                ) : (
                                                    <div className="flex flex-col items-center text-amber-700 leading-none">
                                                        <Plus className="w-3.5 h-3.5" />
                                                        <span className="text-[8px] font-bold mt-0.5">
                                                            #{idx + 1}
                                                        </span>
                                                    </div>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Compact 4-Column Color Grid */}
                            {comboColors.length > 0 && (
                                <div>
                                    <label className="block text-[11px] font-bold text-stone-700 mb-1.5">
                                        বক্স #{activeSlotIndex + 1}-এর জন্য কালার বাছাই করুন:
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {comboColors.map((color) => {
                                            const isSelectedHere =
                                                comboSlots[activeSlotIndex]?.name === color.name;
                                            return (
                                                <button
                                                    key={color.name}
                                                    type="button"
                                                    onClick={() => handlePickColor(color)}
                                                    className={`group flex flex-col items-center rounded-lg border p-1 transition cursor-pointer ${
                                                        isSelectedHere
                                                            ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-500/40'
                                                            : 'border-stone-200 hover:border-amber-400 bg-white'
                                                    }`}
                                                >
                                                    <div className="w-full aspect-square rounded-md overflow-hidden bg-stone-50 mb-1">
                                                        <SafeImage
                                                            src={color.imageUrl}
                                                            alt={color.name}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                        />
                                                    </div>
                                                    <span className="text-[10.5px] font-bold text-stone-800 truncate w-full text-center leading-tight">
                                                        {color.name}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Compact Inline Size Row */}
                            {comboSizes.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <label className="text-[11px] font-bold text-stone-700 shrink-0">
                                        সাইজ:
                                    </label>
                                    <div className="flex flex-wrap gap-1.5">
                                        {comboSizes.map((sz) => {
                                            const isSelected = selectedSize === sz;
                                            return (
                                                <button
                                                    key={sz}
                                                    type="button"
                                                    onClick={() => {
                                                        setErrorMsg(null);
                                                        setSelectedSize(sz);
                                                    }}
                                                    className={`min-w-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                                            : 'bg-white border-stone-200 text-stone-700 hover:border-emerald-500'
                                                    }`}
                                                >
                                                    {sz}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        /* Compact Multi-Variant Selector */
                        <div>
                            <label className="block text-[11px] font-bold text-stone-700 mb-2">
                                ভ্যারিয়েন্ট বাছাই করুন (Choose Option):
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {variants.map((v) => {
                                    const isSelected = activeVariant?.id === v.id;
                                    const outOfStock = v.manage_stock && v.stock_quantity <= 0;
                                    const vPrice = v.sale_price
                                        ? Number(v.sale_price)
                                        : Number(v.regular_price);

                                    return (
                                        <button
                                            key={v.id}
                                            type="button"
                                            disabled={outOfStock}
                                            onClick={() => {
                                                setErrorMsg(null);
                                                setSelectedVariantId(v.id);
                                            }}
                                            className={`px-2.5 py-2 rounded-lg border text-left transition flex items-center justify-between gap-1.5 ${
                                                outOfStock
                                                    ? 'border-stone-100 bg-stone-50 text-stone-400 cursor-not-allowed line-through'
                                                    : isSelected
                                                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30 text-emerald-950 font-bold cursor-pointer'
                                                      : 'border-stone-200 hover:border-stone-400 bg-white text-stone-800 cursor-pointer'
                                            }`}
                                        >
                                            <span className="text-xs truncate flex items-center gap-1">
                                                {isSelected && (
                                                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                )}
                                                <span className="truncate">{v.name}</span>
                                            </span>
                                            <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                                {formatBdt(vPrice)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {errorMsg && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700">
                            {errorMsg}
                        </div>
                    )}
                </div>

                {/* Compact Footer: Inline Quantity Stepper + Add to Cart CTA */}
                <div className="px-4 py-3 border-t border-stone-100 bg-stone-50/80 shrink-0 flex items-center gap-2.5">
                    <div className="inline-flex items-center rounded-xl border border-stone-200 bg-white shrink-0 h-10">
                        <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                            aria-label="Decrease quantity"
                            className="w-8 h-full flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-l-xl transition cursor-pointer"
                        >
                            <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-stone-900">
                            {quantity}
                        </span>
                        <button
                            type="button"
                            onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                            aria-label="Increase quantity"
                            className="w-8 h-full flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-r-xl transition cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleConfirmAddToCart}
                        style={accentColor ? { backgroundColor: accentColor } : undefined}
                        className={`flex-1 h-10 px-4 rounded-xl ${
                            accentColor
                                ? 'text-white hover:opacity-95'
                                : 'bg-cta hover:bg-cta-hover text-cta-text'
                        } font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60`}
                    >
                        <ShoppingCart className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                            {isSubmitting
                                ? 'যোগ করা হচ্ছে...'
                                : `${ctaLabel || 'কার্টে যোগ করুন'} — ${formatBdt(effectivePrice * quantity)}`}
                        </span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
