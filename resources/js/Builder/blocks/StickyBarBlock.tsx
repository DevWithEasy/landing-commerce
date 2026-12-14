import { ArrowRight, MessageCircle, Phone, ShoppingCart } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, StickyBarBlockProps } from '@/types/builder';

export interface StickyBarBlockComponentProps {
    props: StickyBarBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function sanitizeHref(raw: string | undefined, fallback: string): string {
    const value = (raw || '').trim();
    if (!value) {
        return fallback;
    }
    if (
        value.startsWith('#') ||
        value.startsWith('https://') ||
        value.startsWith('http://') ||
        value.startsWith('tel:') ||
        value.startsWith('/')
    ) {
        return value;
    }
    return fallback;
}

export function StickyBarBlock({
    props,
    styles = {},
    isEditor = false,
}: StickyBarBlockComponentProps) {
    const isTop = props.placement === 'top';

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor || (styles.background ? 'transparent' : '#0f172a'),
        background: styles.background,
        color: styles.color || '#ffffff',
        zIndex: styles.zIndex ? Math.min(Number(styles.zIndex), 50) : 40,
        boxShadow: styles.boxShadow,
        minHeight: styles.minHeight,
    };

    const buttonCustomStyle: CSSProperties = {
        backgroundColor: styles.buttonBgColor || undefined,
        color: styles.buttonTextColor || undefined,
    };
    const buttonPulseClass = styles.buttonPulseAnimation ? 'animate-pulse' : '';

    const hasPrice = Boolean(props.priceText);
    const secondaryType = props.secondaryActionType || 'none';
    const showSecondary = secondaryType === 'call' || secondaryType === 'whatsapp';
    const secondaryHref = sanitizeHref(props.secondaryActionTarget, '#');
    const primaryHref = sanitizeHref(props.buttonTarget, '#cod-checkout');

    return (
        <aside
            style={inlineStyles}
            className={`${
                isEditor ? 'relative' : `fixed ${isTop ? 'top-0' : 'bottom-0'} left-0 right-0`
            } lc-block-root w-full py-2.5 @min-[640px]:py-3 px-3 @min-[640px]:px-4 shadow-2xl ${
                isTop ? 'border-b' : 'border-t'
            } border-slate-800 transition-all`}
        >
            <div className="max-w-6xl mx-auto flex flex-wrap @min-[640px]:flex-nowrap items-center justify-between gap-2 @min-[640px]:gap-4">
                <div className="flex-1 min-w-0 flex flex-col @min-[640px]:flex-row @min-[640px]:items-center gap-1 @min-[640px]:gap-3">
                    {hasPrice && (
                        <div
                            data-lc-el="price"
                            className="inline-flex items-baseline gap-1.5 shrink-0"
                        >
                            <span className="text-base @min-[640px]:text-lg font-extrabold text-emerald-400 leading-none">
                                {props.priceText}
                            </span>
                            {props.oldPriceText && (
                                <span className="text-xs text-slate-400 line-through">
                                    {props.oldPriceText}
                                </span>
                            )}
                            {props.discountBadge && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                                    {props.discountBadge}
                                </span>
                            )}
                        </div>
                    )}

                    <span
                        data-lc-el="message"
                        className="text-xs @min-[640px]:text-sm font-semibold text-slate-100 line-clamp-2 @min-[640px]:truncate block"
                    >
                        {props.message || 'Special Promotion - Cash on Delivery Available!'}
                    </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {showSecondary &&
                        (isEditor ? (
                            <button
                                type="button"
                                data-lc-el="secondary-button"
                                className={`inline-flex items-center justify-center px-3 py-2.5 rounded-xl font-bold text-xs @min-[640px]:text-sm transition cursor-pointer ${
                                    secondaryType === 'whatsapp'
                                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30'
                                        : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'
                                }`}
                            >
                                {secondaryType === 'whatsapp' ? (
                                    <MessageCircle className="w-4 h-4 shrink-0" />
                                ) : (
                                    <Phone className="w-4 h-4 shrink-0" />
                                )}
                                {props.secondaryActionLabel && (
                                    <span className="hidden @min-[640px]:inline ml-1.5">
                                        {props.secondaryActionLabel}
                                    </span>
                                )}
                            </button>
                        ) : (
                            <a
                                href={secondaryHref}
                                target={secondaryType === 'whatsapp' ? '_blank' : undefined}
                                rel={
                                    secondaryType === 'whatsapp' ? 'noopener noreferrer' : undefined
                                }
                                data-lc-el="secondary-button"
                                aria-label={
                                    props.secondaryActionLabel ||
                                    (secondaryType === 'whatsapp' ? 'WhatsApp' : 'Call')
                                }
                                className={`inline-flex items-center justify-center px-3 py-2.5 rounded-xl font-bold text-xs @min-[640px]:text-sm transition ${
                                    secondaryType === 'whatsapp'
                                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30'
                                        : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'
                                }`}
                            >
                                {secondaryType === 'whatsapp' ? (
                                    <MessageCircle className="w-4 h-4 shrink-0" />
                                ) : (
                                    <Phone className="w-4 h-4 shrink-0" />
                                )}
                                {props.secondaryActionLabel && (
                                    <span className="hidden @min-[640px]:inline ml-1.5">
                                        {props.secondaryActionLabel}
                                    </span>
                                )}
                            </a>
                        ))}

                    {isEditor ? (
                        <button
                            type="button"
                            style={buttonCustomStyle}
                            data-lc-el="button"
                            className={`inline-flex items-center justify-center px-4 @min-[640px]:px-5 py-2.5 rounded-xl font-bold text-xs @min-[640px]:text-sm text-white bg-primary-600 hover:bg-primary-700 shadow-md cursor-pointer ${buttonPulseClass}`}
                        >
                            <ShoppingCart className="w-4 h-4 mr-1.5 shrink-0" />
                            <span>{props.buttonText || 'Order Now'}</span>
                        </button>
                    ) : (
                        <a
                            href={primaryHref}
                            style={buttonCustomStyle}
                            data-lc-el="button"
                            className={`inline-flex items-center justify-center px-4 @min-[640px]:px-5 py-2.5 rounded-xl font-bold text-xs @min-[640px]:text-sm text-white bg-primary-600 hover:bg-primary-700 shadow-md transform hover:-translate-y-0.5 transition-transform ${buttonPulseClass}`}
                        >
                            <ShoppingCart className="w-4 h-4 mr-1.5 shrink-0" />
                            <span>{props.buttonText || 'Order Now'}</span>
                            <ArrowRight className="w-3.5 h-3.5 ml-1 shrink-0" />
                        </a>
                    )}
                </div>
            </div>
        </aside>
    );
}
