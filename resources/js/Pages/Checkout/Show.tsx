import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Check,
    Clock,
    CreditCard,
    Lock,
    MapPin,
    Minus,
    Plus,
    RefreshCw,
    ShieldCheck,
    ShoppingCart,
    Truck,
    Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StorefrontLayout } from '@/Layouts/StorefrontLayout';
import { couponDiscount, type CouponTerms } from '@/Shared/coupon';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import { SafeImage } from '@/Shared/SafeImage';
import { trackAddPaymentInfo, trackInitiateCheckout } from '@/Shared/Tracking';
import { safeStorefrontColor } from '@/Shared/Storefront/safeLinks';
import {
    isNonDefaultVariant,
    pickDisplayVariant,
    resolveProductImageUrl,
    resolveProductPrice,
} from '@/Shared/Storefront/productPricing';
import type { CheckoutShowProps, PaymentMethod, ProductVariant, ShippingMethod } from '@/types';

function generateUuid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

function formatBdt(amount: number | string): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `৳${(isNaN(num) ? 0 : num).toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

export default function CheckoutShow({
    mode = 'direct',
    cart = null,
    product,
    shippingMethods = [],
    defaultShippingFee,
    defaultZoneName,
    paymentMethods = [],
    theme,
    categories = [],
    policyLinks,
    checkoutFields = [],
    checkoutFormToken,
    hasCoupons = false,
    storefrontProductCheckoutConfigured, storefrontProductCheckout,
}: CheckoutShowProps) {
    const { t } = useStorefrontLanguage();
    const custom = storefrontProductCheckoutConfigured ? storefrontProductCheckout?.checkout : null;
    const checkoutLayout = custom?.checkout_layout === 'express_single_column' || custom?.checkout_layout === 'compact_boxed' ? custom.checkout_layout : 'two_column_classic';
    const isExpress = checkoutLayout === 'express_single_column';
    const isCompact = checkoutLayout === 'compact_boxed';
    const SummaryContainer = isExpress ? 'details' : 'div';
    const isCartMode = mode === 'cart' && !!cart && cart.items.length > 0;

    // 1. Variant & Quantity selection (for direct mode)
    const availableVariants = useMemo(() => {
        if (!product?.variants) return [];
        return product.variants.filter((v) => !v.manage_stock || v.stock_quantity > 0);
    }, [product?.variants]);

    const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(() => {
        if (!product?.variants || product.variants.length === 0) return undefined;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const variantId = params.get('variant');
            if (variantId) {
                const match = product.variants.find((v) => String(v.id) === variantId);
                if (match) return match;
            }
        }
        return pickDisplayVariant(product) || availableVariants[0] || product.variants[0];
    });

    const [quantity, setQuantity] = useState<number>(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const qty = parseInt(params.get('quantity') || '1', 10);
            if (!isNaN(qty) && qty > 0) return qty;
        }
        return 1;
    });

    const [comboSummary] = useState<string | null>(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const combo = params.get('combo');
            if (combo && combo.trim()) return combo.trim();
        }
        return null;
    });

    // 2. Client-side Idempotency Key (preserved across retries)
    const [idempotencyKey] = useState<string>(() => generateUuid());

    // 3. Customer & Delivery Form State
    const [customerName, setCustomerName] = useState<string>('');
    const [customerPhone, setCustomerPhone] = useState<string>('');
    const [deliveryAddress, setDeliveryAddress] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [customFields, setCustomFields] = useState<Record<string, string | boolean>>({});
    const [honeypot, setHoneypot] = useState<string>('');

    // 4. Delivery methods are managed in the database (admin panel) and are
    // rendered here without any hardcoded option list.
    const defaultShippingMethod = useMemo<ShippingMethod | null>(() => {
        return shippingMethods.find((method) => method.is_default) ?? shippingMethods[0] ?? null;
    }, [shippingMethods]);

    const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<number | null>(
        () => defaultShippingMethod?.id ?? null
    );

    const selectedShippingMethod = useMemo<ShippingMethod | null>(() => {
        return shippingMethods.find((method) => method.id === selectedShippingMethodId) ?? null;
    }, [shippingMethods, selectedShippingMethodId]);

    const hasFreeShipping = isCartMode
        ? Boolean(cart?.has_free_shipping)
        : Boolean(product?.is_free_shipping);

    // The selected method's rate is authoritative for display; the server
    // recalculates the final fee from shipping_method_id (or free shipping product) during checkout.
    const shippingFee = hasFreeShipping
        ? 0
        : selectedShippingMethod
          ? parseFloat(String(selectedShippingMethod.rate)) || 0
          : defaultShippingFee || 0;
    const selectedMethodName = hasFreeShipping
        ? 'Free Delivery'
        : (selectedShippingMethod?.name ?? defaultZoneName);
    const deliveryTime = selectedShippingMethod?.delivery_time ?? '24-48 hours';

    // 5. Payment Methods State (only methods activated in the admin panel)
    const activePaymentMethods = useMemo<PaymentMethod[]>(() => {
        return (paymentMethods ?? []).filter((method) => method.is_active);
    }, [paymentMethods]);

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>(() => {
        return activePaymentMethods[0]?.code ?? 'cod';
    });
    const [transactionId, setTransactionId] = useState<string>('');

    // 6. Submission & Error States
    const [agreedTerms, setAgreedTerms] = useState<boolean>(true);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [rateLimitMessage, setRateLimitMessage] = useState<string | null>(null);
    const [draftToken] = useState<string>(() => {
        const key = 'lc_storefront_checkout_draft_token';
        try {
            const existing = window.sessionStorage.getItem(key);
            if (existing) return existing;
            const created = `sf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
            window.sessionStorage.setItem(key, created);
            return created;
        } catch {
            return `sf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
        }
    });
    const orderSubmittedRef = useRef<boolean>(false);
    const lastCapturedRef = useRef<string>('');

    // Unit price and totals calculation aligned with Card, PDP, and Cart
    const unitPrice = useMemo(() => {
        if (!product) return 0;
        return resolveProductPrice(product, selectedVariant).effective;
    }, [product, selectedVariant]);

    const subtotal = useMemo(() => {
        if (isCartMode && cart) {
            return cart.subtotal;
        }
        return unitPrice * quantity;
    }, [isCartMode, cart, unitPrice, quantity]);

    const [couponInput, setCouponInput] = useState('');
    const [coupon, setCoupon] = useState<CouponTerms | null>(null);
    const [couponError, setCouponError] = useState('');
    const [isCheckingCoupon, setIsCheckingCoupon] = useState(false);
    const discount = couponDiscount(coupon, subtotal);

    const grandTotal = useMemo(() => {
        return subtotal - discount + shippingFee;
    }, [subtotal, discount, shippingFee]);

    const applyCoupon = async () => {
        if (couponInput.trim() === '' || isCheckingCoupon) return;
        setIsCheckingCoupon(true);
        setCouponError('');
        try {
            const response = await fetch('/checkout/coupon', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '',
                },
                body: JSON.stringify({ coupon_code: couponInput, checkout_form: checkoutFormToken }),
            });
            const data = (await response.json()) as { coupon?: CouponTerms; message?: string };
            setCoupon(response.ok && data.coupon ? data.coupon : null);
            if (!response.ok) setCouponError(response.status === 429 ? t('Too many tries. Please wait a minute.', 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পরে আবার দেখুন।') : data.message ?? '');
        } catch {
            setCouponError(t('Could not check the coupon. Please try again.', 'কুপন যাচাই করা যায়নি। আবার চেষ্টা করুন।'));
        } finally {
            setIsCheckingCoupon(false);
        }
    };

    // Track InitiateCheckout on page view
    useEffect(() => {
        trackInitiateCheckout({
            value: grandTotal,
            contentIds: isCartMode && cart
                ? cart.items.map((i) => String(i.variant_id))
                : [String(selectedVariant?.id || product?.id || '')],
            numItems: isCartMode && cart ? cart.total_items : quantity,
        });
    }, []);

    // Primary image resolution (including combo colors & primary_image)
    const primaryImageUrl = useMemo(() => {
        return resolveProductImageUrl(product, selectedVariant);
    }, [product, selectedVariant]);

    // Silent Incomplete Order auto-capture (debounced + pagehide)
    useEffect(() => {
        const phoneDigits = customerPhone.replace(/\D+/g, '');
        const hasMeaningfulLead =
            phoneDigits.length >= 10 || (customerName.trim().length >= 2 && deliveryAddress.trim().length >= 5);
        if (!hasMeaningfulLead || orderSubmittedRef.current) {
            return;
        }

        const buildPayload = () => ({
            draft_token: draftToken,
            source: 'storefront_checkout' as const,
            checkout_source: isCartMode ? 'cart' : 'direct',
            checkout_form: checkoutFormToken,
            customer_name: customerName.trim() || null,
            customer_phone: customerPhone.trim() || null,
            delivery_address: deliveryAddress.trim() || null,
            shipping_method_id: hasFreeShipping ? null : selectedShippingMethodId || null,
            payment_method: selectedPaymentMethod || null,
            custom_fields: Object.keys(customFields).length > 0 ? customFields : null,
            items:
                isCartMode && cart
                    ? cart.items.map((i) => ({
                          variant_id: i.variant_id,
                          quantity: i.quantity,
                          ...(i.combo_summary ? { combo_summary: i.combo_summary } : {}),
                      }))
                    : selectedVariant
                      ? [
                            {
                                variant_id: selectedVariant.id,
                                quantity,
                                ...(comboSummary ? { combo_summary: comboSummary } : {}),
                            },
                        ]
                      : [],
        });

        const sendCapture = () => {
            if (orderSubmittedRef.current) return;
            const serialized = JSON.stringify(buildPayload());
            if (serialized === lastCapturedRef.current) return;
            lastCapturedRef.current = serialized;

            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            fetch('/checkout/incomplete', {
                method: 'POST',
                keepalive: true,
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
                },
                body: serialized,
            }).catch(() => {});
        };

        const timer = window.setTimeout(sendCapture, 1500);
        const onPageHide = () => sendCapture();
        window.addEventListener('pagehide', onPageHide);

        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('pagehide', onPageHide);
        };
    }, [
        draftToken,
        isCartMode,
        checkoutFormToken,
        customerName,
        customerPhone,
        deliveryAddress,
        selectedShippingMethodId,
        selectedPaymentMethod,
        customFields,
        cart,
        selectedVariant,
        quantity,
        comboSummary,
    ]);

    // Handle checkout submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setRateLimitMessage(null);

        if (!isCartMode && !selectedVariant) {
            setErrors({ variant: 'অনুগ্রহ করে একটি ভ্যারিয়েন্ট নির্বাচন করুন।' });
            return;
        }

        if (isCartMode && (!cart || cart.items.length === 0)) {
            setErrors({ general: 'আপনার কার্ট খালি। অর্ডার করার পূর্বে কার্টে পণ্য যোগ করুন।' });
            return;
        }

        setIsSubmitting(true);

        const csrfToken = document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content');

        const payload = {
            checkout_source: isCartMode ? 'cart' : 'direct',
            checkout_form: checkoutFormToken,
            custom_fields: customFields,
            customer_name: customerName,
            customer_phone: customerPhone,
            delivery_address: deliveryAddress,
            notes: notes || null,
            shipping_method_id: hasFreeShipping ? undefined : selectedShippingMethodId || undefined,
            payment_method: selectedPaymentMethod,
            payment_transaction_id: transactionId || undefined,
            idempotency_key: idempotencyKey,
            coupon_code: coupon?.code,
            draft_token: draftToken,
            items: isCartMode && cart
                ? cart.items.map((i) => ({
                      variant_id: i.variant_id,
                      quantity: i.quantity,
                      ...(i.combo_summary ? { combo_summary: i.combo_summary } : {}),
                  }))
                : [
                    {
                        variant_id: selectedVariant!.id,
                        quantity,
                        ...(comboSummary ? { combo_summary: comboSummary } : {}),
                    },
                ],
            _hp_trap: honeypot || undefined,
        };

        try {
            const response = await fetch('/checkout/cod', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.status === 201 || response.status === 200) {
                orderSubmittedRef.current = true;
                try {
                    window.sessionStorage.removeItem('lc_storefront_checkout_draft_token');
                } catch {
                    // ignore storage errors
                }
                // Successful order placement or idempotent replay
                const orderNumber = data.order?.order_number;
                if (orderNumber) {
                    router.visit(`/checkout/thank-you/${orderNumber}`);
                }
                return;
            }

            if (response.status === 422) {
                if (data.error === 'out_of_stock') {
                    setErrors({
                        general:
                            data.message ||
                            'দুঃখিত, স্টক শেষ হয়ে গেছে। অন্য ভ্যারিয়েন্ট নির্বাচন করুন।',
                    });
                } else if (data.errors) {
                    const formattedErrors: Record<string, string> = {};
                    for (const [key, val] of Object.entries(data.errors)) {
                        formattedErrors[key] = Array.isArray(val) ? val[0] : String(val);
                    }
                    if (formattedErrors.phone && !formattedErrors.customer_phone) {
                        formattedErrors.customer_phone = formattedErrors.phone;
                    }
                    if ((formattedErrors.ip_address || formattedErrors.email) && !formattedErrors.general) {
                        formattedErrors.general =
                            formattedErrors.ip_address || formattedErrors.email || data.message || '';
                    }
                    setErrors(formattedErrors);
                } else {
                    setErrors({ general: data.message || 'ভ্যালিডেশন ত্রুটি ঘটেছে।' });
                }
                return;
            }

            if (response.status === 429) {
                const retryAfter =
                    data.retry_after || response.headers.get('Retry-After') || 'কিছুক্ষণ';
                setRateLimitMessage(
                    data.message ||
                        `আপনি অতি দ্রুত একাধিক অনুরোধ করেছেন। অনুগ্রহ করে ${retryAfter} সেকেন্ড পর আবার চেষ্টা করুন।`
                );
                return;
            }

            setErrors({ general: data.message || t('Unable to process order. Please try again.', 'অর্ডার প্রক্রিয়া করতে সমস্যা হয়েছে।') });
        } catch {
            setErrors({
                general: t('Network error. Please check your connection and try again.', 'ইন্টারনেট সংযোগ সমস্যা। অনুগ্রহ করে আবার চেষ্টা করুন।'),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const orderSubmitSection = (
        <div className={isExpress ? 'pt-4 border-t border-stone-100 flex flex-col gap-4' : 'mt-5 pt-4 border-t border-stone-100 flex flex-col gap-3.5'}>
            <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer leading-relaxed">
                <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded border-stone-300 text-brand focus:ring-brand accent-brand shrink-0"
                />
                <span>
                    I agree to the{' '}
                    {policyLinks?.terms_url !== null ? (
                        <Link href={policyLinks?.terms_url || '/pages/terms'} className="text-heading font-semibold underline">
                            Terms &amp; Conditions
                        </Link>
                    ) : (
                        <span className="text-heading font-semibold">Terms &amp; Conditions</span>
                    )}{' '}
                    and{' '}
                    {policyLinks?.privacy_url !== null ? (
                        <Link href={policyLinks?.privacy_url || '/pages/privacy-policy'} className="text-heading font-semibold underline">
                            Privacy Policy
                        </Link>
                    ) : (
                        <span className="text-heading font-semibold">Privacy Policy</span>
                    )}
                    .
                </span>
            </label>

            <button
                type="submit"
                style={custom ? {backgroundColor:safeStorefrontColor(custom.submit_button_bg, '#f96d16'),color:safeStorefrontColor(custom.submit_button_text, '#ffffff')} : undefined}
                disabled={isSubmitting || activePaymentMethods.length === 0 || !agreedTerms}
                className="w-full inline-flex items-center justify-center gap-2 h-11 px-6 bg-cta hover:bg-cta-hover text-cta-text font-semibold text-sm rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
                {isSubmitting ? (
                    <>
                        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        <span>{t('Processing...', 'অর্ডার জমা হচ্ছে...')}</span>
                    </>
                ) : (
                    <>
                        <span>{custom?.submit_button_label || t('Place Order')} ({formatBdt(grandTotal)})</span>
                        <ArrowRight className="w-4 h-4" />
                    </>
                )}
            </button>
        </div>
    );

    const trustCardSection = (custom?.show_trust_note ?? true) ? (
        <div data-checkout-trust-card className="bg-soft border border-line rounded-2xl p-5 space-y-3.5">
            {custom?.trust_note_text && <p className="text-xs text-gray-700">{custom.trust_note_text}</p>}
            <div className="flex items-start gap-3">
                <Truck className="w-5 h-5 text-heading shrink-0 mt-0.5" />
                <div>
                    <p className="text-xs font-bold text-gray-900">Fast Delivery</p>
                    <p className="text-[11px] text-gray-600">
                        Estimated: {deliveryTime}
                    </p>
                </div>
            </div>
            <div className="flex items-start gap-3">
                <RefreshCw className="w-5 h-5 text-heading shrink-0 mt-0.5" />
                <div>
                    <p className="text-xs font-bold text-gray-900">Easy Return</p>
                    <p className="text-[11px] text-gray-600">
                        7 days hassle-free return
                    </p>
                </div>
            </div>
            <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-heading shrink-0 mt-0.5" />
                <div>
                    <p className="text-xs font-bold text-gray-900">Secure Payment</p>
                    <p className="text-[11px] text-gray-600 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-heading" />
                        <span>100% secure &amp; multiple payment options</span>
                    </p>
                </div>
            </div>
        </div>
    ) : null;

    return (
        <StorefrontLayout theme={theme} categories={categories} hideMobileBottomBar>
            <Head>
                <title>{`${t('Confirm Order', 'অর্ডার কনফার্ম করুন')} - ${isCartMode ? t('Cart Items', 'কার্ট আইটেমস') : product?.title || t('Checkout', 'চেকআউট')}`}</title>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="bg-page py-8">
                <div data-checkout-layout={checkoutLayout} className={isExpress ? 'max-w-2xl mx-auto px-4' : isCompact ? 'max-w-5xl mx-auto px-4 bg-surface/80 sm:rounded-2xl sm:border sm:border-line sm:p-6 shadow-xs' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
                {/* Top Header & 3-Step Progress Stepper */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-7">
                    <div>
                        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight">
                            {custom?.page_title ?? 'Checkout'}
                        </h1>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                            {custom?.page_subtitle ?? 'Complete your order in a few simple steps.'}
                        </p>
                    </div>

                    {/* 3-Step Progress Stepper */}
                    <div className={isExpress ? 'hidden' : 'flex items-center gap-2 sm:gap-3'}>
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-brand text-brand-text flex items-center justify-center shadow-xs">
                                <ShoppingCart className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-semibold text-heading mt-1">Cart</span>
                        </div>
                        <div className="w-12 sm:w-20 h-0.5 bg-brand -mt-4" />
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-brand text-brand-text flex items-center justify-center shadow-xs ring-4 ring-brand/20">
                                <MapPin className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-bold text-heading mt-1">Checkout</span>
                        </div>
                        <div className="w-12 sm:w-20 h-0.5 bg-stone-300 -mt-4" />
                        <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-stone-300 text-white flex items-center justify-center">
                                <Check className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-medium text-gray-400 mt-1 whitespace-nowrap">
                                Order Complete
                            </span>
                        </div>
                    </div>
                </div>

                {/* Rate Limit Alert Banner */}
                {rateLimitMessage && (
                    <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                        <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="text-sm font-semibold text-amber-800">
                                সাময়িক অনুরোধ সীমাবদ্ধতা
                            </h4>
                            <p className="text-sm text-amber-700 mt-0.5">{rateLimitMessage}</p>
                        </div>
                    </div>
                )}

                {/* General Error Banner */}
                {errors.general && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="text-sm font-semibold text-red-800">ত্রুটি</h4>
                            <p className="text-sm text-red-700 mt-0.5">{errors.general}</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className={isExpress ? 'flex flex-col gap-4' : `grid grid-cols-1 lg:grid-cols-12 items-start ${isCompact ? 'gap-4' : 'gap-7'}`}>
                        {/* Left Column: Customer Info, Delivery Method & Payment Method */}
                        <div className={`${isExpress ? 'w-full order-2' : isCompact ? 'lg:col-span-7' : 'lg:col-span-8'} bg-surface rounded-xl border border-line/80 ${isCompact ? 'p-4 sm:p-5 space-y-5' : 'p-6 sm:p-8 space-y-7'}`}>
                            {/* Invisible Honeypot Field */}
                            <input
                                type="text"
                                name="_hp_trap"
                                value={honeypot}
                                onChange={(e) => setHoneypot(e.target.value)}
                                tabIndex={-1}
                                aria-hidden="true"
                                style={{
                                    position: 'absolute',
                                    left: '-9999px',
                                    opacity: 0,
                                    pointerEvents: 'none',
                                }}
                            />

                            <div>
                                <div className="flex items-center gap-2.5 mb-4"><span className="w-6 h-6 rounded-full bg-brand text-brand-text text-xs font-bold flex items-center justify-center shrink-0">1</span><h2 className="font-serif text-base sm:text-lg font-bold text-gray-900">{t('Contact & Delivery Information', 'যোগাযোগ ও ডেলিভারির তথ্য')}</h2></div>
                                <div className={isCompact ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
                                    {checkoutFields.map((field) => {
                                        const id = `checkout_${field.id}`;
                                        const errorKey = field.type === 'builtin' ? ({ name: 'customer_name', phone: 'customer_phone', address: 'delivery_address' } as Record<string, string>)[field.id] : `values.${field.id}`;
                                        const value = field.id === 'name' ? customerName : field.id === 'phone' ? customerPhone : field.id === 'address' ? deliveryAddress : (customFields[field.id] ?? '');
                                        const update = (next: string | boolean) => {
                                            if (field.id === 'name') setCustomerName(String(next));
                                            else if (field.id === 'phone') setCustomerPhone(String(next));
                                            else if (field.id === 'address') setDeliveryAddress(String(next));
                                            else setCustomFields((all) => ({ ...all, [field.id]: next }));
                                        };
                                        const css = 'w-full px-3.5 py-2.5 rounded-xl border border-line bg-page/50 focus:ring-2 focus:ring-brand/20 focus:border-brand text-sm';
                                        const isWide = field.type === 'textarea' || field.id === 'address' || field.type === 'checkbox';
                                        return <div key={field.id} className={isWide ? 'sm:col-span-2' : ''}>
                                            {field.type === 'checkbox' ? <label htmlFor={id} className="flex items-center gap-2 text-sm"><input id={id} type="checkbox" checked={value === true} onChange={(e) => update(e.target.checked)} required={field.required} className="accent-brand text-brand rounded border-stone-300 focus:ring-brand" /> {field.label} {field.required && '*'}</label> : <>
                                                <label htmlFor={id} className="block text-xs font-semibold text-gray-700 mb-1.5">{field.label} {field.required && <span className="text-price">*</span>}</label>
                                                {field.type === 'select' ? <select id={id} className={css} value={String(value)} onChange={(e) => update(e.target.value)} required={field.required}><option value="">{field.placeholder || 'Select an option'}</option>{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select>
                                                    : field.type === 'textarea' || field.id === 'address' ? <textarea id={id} rows={2} className={css} value={String(value)} onChange={(e) => update(e.target.value)} placeholder={field.placeholder || ''} maxLength={2000} required={field.required} />
                                                    : <input id={id} className={css} type={field.id === 'phone' ? 'tel' : 'text'} value={String(value)} onChange={(e) => update(e.target.value)} placeholder={field.placeholder || ''} maxLength={255} required={field.required} />}
                                            </>}
                                            {errors[errorKey] && <p className="text-xs text-rose-600 mt-1">{errors[errorKey]}</p>}
                                        </div>;
                                    })}
                                    <label className="sm:col-span-2 block text-xs font-semibold text-gray-700">{t('Delivery Note (Optional)')}<input type="text" className="mt-1.5 w-full rounded-xl border border-line bg-page/50 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-brand/20 focus:border-brand" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('E.g. Call before delivery', 'যেমন: ডেলিভারির আগে কল করবেন')} /></label>
                                </div>
                            </div>

                            {/* Step 3: Delivery Method */}
                            {(hasFreeShipping || shippingMethods.length > 0) && (
                                <div className="pt-2 border-t border-stone-100">
                                    <div className="flex items-center gap-2.5 mb-4 pt-3">
                                        <span className="w-6 h-6 rounded-full bg-brand text-brand-text text-xs font-bold flex items-center justify-center shrink-0">
                                            2
                                        </span>
                                        <h2 className="font-serif text-lg font-bold text-gray-900">
                                            {t('Shipping & Delivery Method')}
                                        </h2>
                                    </div>

                                    {hasFreeShipping ? (
                                        <div className="p-4 rounded-xl border border-emerald-500 bg-emerald-50/60 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <Truck className="w-5 h-5 text-emerald-700 shrink-0" />
                                                <div>
                                                    <div className="text-sm font-bold text-emerald-950">
                                                        {t('Free Delivery', 'ফ্রি ডেলিভারি')}
                                                    </div>
                                                    <div className="text-xs text-emerald-700">
                                                        {t('Free nationwide delivery applies to this product', 'এই প্রোডাক্টে সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি প্রযোজ্য')}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold shrink-0">
                                                ৳0 {t('Free')}
                                            </span>
                                        </div>
                                    ) : (
                                        <div role="radiogroup" aria-label="Delivery Method" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {shippingMethods.map((method: ShippingMethod) => {
                                            const isSelected = selectedShippingMethodId === method.id;
                                            return (
                                                <div
                                                    key={method.id}
                                                    role="radio"
                                                    aria-checked={isSelected}
                                                    tabIndex={0}
                                                    onClick={() => setSelectedShippingMethodId(method.id)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === ' ' || e.key === 'Enter') {
                                                            e.preventDefault();
                                                            setSelectedShippingMethodId(method.id);
                                                        }
                                                    }}
                                                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 focus:outline-none focus:ring-2 focus:ring-brand/40 ${
                                                        isSelected
                                                            ? 'border-brand bg-soft'
                                                            : 'border-line hover:border-stone-300 bg-surface'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div
                                                            className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center ${
                                                                isSelected
                                                                    ? 'border-brand bg-brand'
                                                                    : 'border-stone-300 bg-surface'
                                                            }`}
                                                        >
                                                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-surface" />}
                                                        </div>
                                                        <Truck className="w-5 h-5 text-heading shrink-0" />
                                                        <div className="min-w-0">
                                                            <div className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                                                                {method.name}
                                                            </div>
                                                            <div className="text-[11px] text-gray-500 leading-snug">
                                                                {method.delivery_time || method.description || 'Standard delivery'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="text-xs sm:text-sm font-bold text-heading shrink-0">
                                                        {Number(method.rate) === 0 ? 'Free' : formatBdt(method.rate)}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        </div>
                                    )}
                                    {errors.shipping_method_id && (
                                        <p className="text-xs text-rose-600 mt-1">{errors.shipping_method_id}</p>
                                    )}
                                </div>
                            )}

                            {/* Step 4: Payment Method */}
                            <div className="pt-2 border-t border-stone-100">
                                <div className="flex items-center gap-2.5 mb-4 pt-3">
                                    <span className="w-6 h-6 rounded-full bg-brand text-brand-text text-xs font-bold flex items-center justify-center shrink-0">
                                        {hasFreeShipping || shippingMethods.length > 0 ? '3' : '2'}
                                    </span>
                                    <h2 className="font-serif text-lg font-bold text-gray-900">
                                        {t('Payment Method')}
                                    </h2>
                                </div>

                                <div role="radiogroup" aria-label="Payment Method" className={`grid gap-3 ${activePaymentMethods.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                                    {activePaymentMethods.map((pm: PaymentMethod) => {
                                        const isSelected = selectedPaymentMethod === pm.code;
                                        return (
                                            <div
                                                key={pm.id}
                                                role="radio"
                                                aria-checked={isSelected}
                                                tabIndex={0}
                                                onClick={() => {
                                                    setSelectedPaymentMethod(pm.code);
                                                    trackAddPaymentInfo(pm.code, grandTotal);
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === ' ' || e.key === 'Enter') {
                                                        e.preventDefault();
                                                        setSelectedPaymentMethod(pm.code);
                                                        trackAddPaymentInfo(pm.code, grandTotal);
                                                    }
                                                }}
                                                className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 focus:outline-none focus:ring-2 focus:ring-brand/40 ${
                                                    isSelected
                                                        ? 'border-brand bg-soft'
                                                        : 'border-line hover:border-stone-300 bg-surface'
                                                }`}
                                            >
                                                <div
                                                    className={`w-4 h-4 mt-0.5 shrink-0 rounded-full border flex items-center justify-center ${
                                                        isSelected
                                                            ? 'border-brand bg-brand'
                                                            : 'border-stone-300 bg-surface'
                                                    }`}
                                                >
                                                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-surface" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5">
                                                        {pm.code === 'cod' ? (
                                                            <Wallet className="w-4 h-4 text-heading shrink-0" />
                                                        ) : (
                                                            <CreditCard className="w-4 h-4 text-brand shrink-0" />
                                                        )}
                                                        <span className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                                                            {pm.name}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                                                        {pm.description || (pm.code === 'cod' ? 'Pay when you receive your order' : 'Manual mobile/online payment')}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Transaction ID Details if Selected Method Requires It */}
                                {activePaymentMethods.map((pm: PaymentMethod) => {
                                    if (selectedPaymentMethod !== pm.code || !pm.requires_transaction_id) return null;
                                    return (
                                        <div
                                            key={`trx-${pm.id}`}
                                            className="mt-3 p-4 rounded-xl bg-page border border-line space-y-2"
                                        >
                                            {pm.account_number && (
                                                <div className="text-xs font-semibold text-gray-800">
                                                    Account Number:{' '}
                                                    <span className="font-mono text-heading font-bold">{pm.account_number}</span>
                                                </div>
                                            )}
                                            {pm.instructions && (
                                                <div className="text-xs text-gray-600 bg-surface p-2.5 rounded-lg border border-line">
                                                    {pm.instructions}
                                                </div>
                                            )}
                                            <div>
                                                <label htmlFor="checkout_transaction_id" className="block text-xs font-semibold text-gray-700 mb-1">
                                                    Transaction ID (TrxID) <span className="text-highlight">*</span>
                                                </label>
                                                <input
                                                    id="checkout_transaction_id"
                                                    type="text"
                                                    aria-required="true"
                                                    value={transactionId}
                                                    onChange={(e) => setTransactionId(e.target.value)}
                                                    placeholder="e.g. 8N7A6D..."
                                                    className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:ring-2 focus:ring-highlight/20 focus:border-highlight text-sm font-mono uppercase bg-surface"
                                                />
                                                {errors.payment_transaction_id && (
                                                    <p className="text-xs text-rose-600 mt-1">
                                                        {errors.payment_transaction_id}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {activePaymentMethods.length === 0 && (
                                    <p className="text-xs text-rose-600 mt-2">
                                        কোনো পেমেন্ট পদ্ধতি সক্রিয় নেই। অ্যাডমিন প্যানেল থেকে পেমেন্ট পদ্ধতি সক্রিয় করুন।
                                    </p>
                                )}
                                {errors.payment_method && (
                                    <p className="text-xs text-rose-600 mt-1">{errors.payment_method}</p>
                                )}
                            </div>

                            {isExpress && orderSubmitSection}
                        </div>

                        {/* Right Column: Order Summary, Place Order Button & Return Policies */}
                        <div data-checkout-summary-column className={`${isExpress ? 'w-full order-1' : isCompact ? 'lg:col-span-5 lg:sticky lg:top-32' : 'lg:col-span-4 lg:sticky lg:top-32'} space-y-5`}>
                        {/* One summary instance shared across all layouts */}
                        <SummaryContainer open={isExpress ? true : undefined} className={`bg-surface rounded-xl border border-line/80 ${isCompact ? 'p-4' : 'p-6'}`}>
                            {isExpress ? (
                                <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-ink pb-3 mb-4 border-b border-stone-100">
                                    <span>{t('Order Summary')} · {(isCartMode && cart ? cart.total_items : quantity)} {(isCartMode && cart ? cart.total_items : quantity) === 1 ? t('item', 'টি') : t('items', 'টি')}</span>
                                    <span>{formatBdt(grandTotal)}</span>
                                </summary>
                            ) : (
                                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-stone-100">
                                    <h3 className="font-serif text-lg font-bold text-gray-900">{t('Order Summary')}</h3>
                                    <span className="text-xs font-medium text-gray-500">
                                        {isCartMode && cart ? `${cart.total_items} ${t('Items', 'টি পণ্য')}` : `${quantity} ${t('Item', 'টি পণ্য')}`}
                                    </span>
                                </div>
                            )}

                            {isCartMode && cart ? (
                                <div className="space-y-3.5 divide-y divide-stone-100">
                                    {cart.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="pt-3.5 first:pt-0 flex items-center justify-between gap-3"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-14 h-14 rounded-xl bg-soft overflow-hidden shrink-0">
                                                    <SafeImage
                                                        src={item.image_url}
                                                        alt={item.product_title}
                                                        className="w-full h-full object-cover"
                                                        fallbackIconSize="w-5 h-5"
                                                        fallbackText=""
                                                        fallbackClassName="w-14 h-14 rounded-xl shrink-0"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="text-xs font-bold text-gray-900 truncate">
                                                        {item.product_title}
                                                    </h4>
                                                    {item.variant_name && (
                                                        <p className="text-[11px] text-gray-500">
                                                            {item.variant_name}
                                                        </p>
                                                    )}
                                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                                        Qty: {item.quantity} × {formatBdt(item.unit_price)}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="text-xs sm:text-sm font-bold text-gray-900 shrink-0">
                                                {formatBdt(item.line_total)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : product ? (
                                <div className="space-y-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-16 h-16 rounded-xl bg-soft overflow-hidden shrink-0">
                                                <SafeImage
                                                    src={primaryImageUrl}
                                                    alt={product.title}
                                                    className="w-full h-full object-cover"
                                                    fallbackIconSize="w-6 h-6"
                                                    fallbackText=""
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                                    {product.title}
                                                </h4>
                                                {comboSummary ? (
                                                    <p className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 mt-1 leading-snug">
                                                        {comboSummary}
                                                    </p>
                                                ) : (
                                                    selectedVariant && isNonDefaultVariant(selectedVariant) && (
                                                        <p className="text-[11px] text-gray-500 mt-0.5">
                                                            {selectedVariant.name}
                                                        </p>
                                                    )
                                                )}

                                                {/* Inline Quantity Stepper */}
                                                <div className="inline-flex items-center border border-line rounded-full bg-page px-1 py-0.5 mt-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                                        disabled={quantity <= 1}
                                                        aria-label="Decrease quantity"
                                                        className="p-1 text-gray-600 hover:text-gray-900 disabled:opacity-40"
                                                    >
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <span className="w-7 text-center text-xs font-bold text-gray-900">
                                                        {quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setQuantity((q) => q + 1)}
                                                        disabled={
                                                            selectedVariant?.manage_stock
                                                                ? quantity >= selectedVariant.stock_quantity
                                                                : false
                                                        }
                                                        aria-label="Increase quantity"
                                                        className="p-1 text-gray-600 hover:text-gray-900 disabled:opacity-40"
                                                    >
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-sm font-bold text-gray-900 shrink-0">
                                            {formatBdt(unitPrice * quantity)}
                                        </span>
                                    </div>

                                    {/* Multi-Variant Selector (hidden when Combo Pack summary is already chosen) */}
                                    {!comboSummary && product.has_variants && product.variants.length > 1 && (
                                        <div className="pt-3 border-t border-stone-100">
                                            <label className="block text-[11px] font-semibold text-gray-500 mb-2">
                                                Select Variant:
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {product.variants.map((v) => {
                                                    const isSelected = selectedVariant?.id === v.id;
                                                    const isOutOfStock = v.manage_stock && v.stock_quantity <= 0;
                                                    return (
                                                        <button
                                                            key={v.id}
                                                            type="button"
                                                            disabled={isOutOfStock}
                                                            onClick={() => setSelectedVariant(v)}
                                                            className={`p-2 text-left rounded-xl border text-xs transition-all ${
                                                                isSelected
                                                                    ? 'border-brand bg-soft text-heading font-bold'
                                                                    : 'border-line hover:border-stone-300 text-gray-700'
                                                            } ${isOutOfStock ? 'opacity-40 cursor-not-allowed bg-stone-50' : 'cursor-pointer'}`}
                                                        >
                                                            <div className="truncate font-semibold">{v.name}</div>
                                                            <div className="text-[11px] text-gray-500 mt-0.5">
                                                                {formatBdt(product ? resolveProductPrice(product, v).effective : v.regular_price)}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : null}

                            {/* Totals Breakdown */}
                            <div className="mt-5 pt-4 border-t border-stone-100 space-y-2.5 text-xs sm:text-sm">
                                <div className="flex justify-between text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-gray-900">{formatBdt(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-gray-600 items-center">
                                    <span className="truncate pr-2">
                                        Delivery Charge ({selectedMethodName})
                                    </span>
                                    <span className="font-semibold text-gray-900 shrink-0">
                                        {shippingFee === 0 ? 'Free' : formatBdt(shippingFee)}
                                    </span>
                                </div>
                                {hasCoupons && (coupon ? (
                                    <div className="flex items-start justify-between gap-3 text-emerald-700">
                                        <span>
                                            {t('Coupon', 'কুপন')} {coupon.code}{' '}
                                            <button type="button" onClick={() => { setCoupon(null); setCouponInput(''); }} className="ml-1 text-xs font-medium text-gray-600 underline">{t('Remove', 'সরান')}</button>
                                            {discount === 0 && <span className="block text-xs text-amber-700">{t('Order at least', 'কমপক্ষে')} {formatBdt(Number(coupon.min_subtotal))} {t('to use it', 'টাকার পণ্য নিলে ছাড় পাবেন')}</span>}
                                        </span>
                                        <span className="shrink-0 font-semibold">-{formatBdt(discount)}</span>
                                    </div>
                                ) : (
                                    <div>
                                        <label htmlFor="checkout-coupon" className="mb-1 block text-xs font-semibold text-gray-700">{t('Coupon code', 'কুপন কোড')}</label>
                                        <div className="flex gap-2">
                                            <input id="checkout-coupon" value={couponInput} maxLength={40} autoComplete="off" onChange={(e) => setCouponInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(); } }} aria-describedby={couponError ? 'checkout-coupon-error' : undefined} className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm uppercase" />
                                            <button type="button" disabled={isCheckingCoupon} onClick={() => void applyCoupon()} className="h-10 shrink-0 rounded-lg border border-line px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-60">{t('Apply', 'ব্যবহার করুন')}</button>
                                        </div>
                                        {couponError && <p id="checkout-coupon-error" role="alert" className="mt-1 text-xs text-rose-700">{couponError}</p>}
                                    </div>
                                ))}
                                <div className="pt-3 border-t border-stone-100 flex justify-between items-baseline">
                                    <span className="text-sm sm:text-base font-bold text-gray-900">
                                        Total Payable
                                    </span>
                                    <span className="text-xl font-extrabold text-price">
                                        {formatBdt(grandTotal)}
                                    </span>
                                </div>
                            </div>

                            {!isExpress && orderSubmitSection}
                        </SummaryContainer>

                        {!isExpress && trustCardSection}
                        </div>
                        {isExpress && trustCardSection && (
                            <div className="w-full order-3">
                                {trustCardSection}
                            </div>
                        )}
                    </div>
                </form>
                </div>
            </div>
        </StorefrontLayout>
    );
}
