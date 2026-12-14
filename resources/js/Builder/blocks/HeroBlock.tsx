import { ArrowRight, Image as ImageIcon, ShieldCheck, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, HeroBlockProps } from '@/types/builder';

export interface HeroBlockComponentProps {
    props: HeroBlockProps;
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

export function HeroBlock({ props, styles = {}, isEditor = false }: HeroBlockComponentProps) {
    const imagePosition = props.imagePosition || 'right';
    const isBackground = imagePosition === 'background';
    const isLeft = imagePosition === 'left';
    const hasImage = Boolean(props.imageUrl);
    const showSplitMedia = !isBackground && (hasImage || Boolean(props.showImagePlaceholder));
    const overlayOpacity = Math.min(95, Math.max(20, Number(props.overlayOpacity ?? 75))) / 100;

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        color: styles.color,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        minHeight: styles.minHeight,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
        textAlign: styles.textAlign,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
    };

    const effectiveHeadlineColor =
        isBackground && (!props.headlineColor || props.headlineColor.toLowerCase() === '#0f172a')
            ? '#ffffff'
            : props.headlineColor || undefined;

    const effectiveSubheadlineColor =
        isBackground && (!props.subheadlineColor || props.subheadlineColor.toLowerCase() === '#475569')
            ? '#e2e8f0'
            : props.subheadlineColor || undefined;

    const headlineStyle: CSSProperties = {
        color: effectiveHeadlineColor,
        fontSize: props.headlineFontSize || undefined,
        fontWeight: props.headlineFontWeight || undefined,
        lineHeight: props.headlineLineHeight || undefined,
        textAlign: props.headlineAlign || undefined,
    };

    const subheadlineStyle: CSSProperties = {
        color: effectiveSubheadlineColor,
        fontSize: props.subheadlineFontSize || undefined,
        fontWeight: props.subheadlineFontWeight || undefined,
    };

    const badgeStyle: CSSProperties = {
        color: props.badgeTextColor || undefined,
        backgroundColor: props.badgeBgColor || undefined,
        borderRadius: props.badgeBorderRadius || undefined,
    };

    const buttonSizeClasses =
        {
            sm: 'px-5 py-2.5 text-sm',
            md: 'px-6 py-3 text-base',
            lg: 'px-8 py-3.5 text-base font-bold',
            xl: 'px-10 py-5 text-xl font-black',
        }[props.buttonSize || 'lg'] || 'px-8 py-3.5 text-base font-bold';

    const buttonWidthClass = props.buttonWidth === 'full' ? 'w-full justify-center' : 'w-auto';

    const buttonCustomStyle: CSSProperties = {
        backgroundColor: props.buttonBgColor || styles.buttonBgColor || undefined,
        color: props.buttonTextColor || styles.buttonTextColor || undefined,
        borderRadius: props.buttonBorderRadius || styles.buttonBorderRadius || undefined,
    };
    const buttonPulseClass = props.buttonPulseAnimation || styles.buttonPulseAnimation ? 'animate-pulse' : '';

    const secondaryStyle = props.secondaryCtaStyle || 'outline';
    const secondaryClasses = (() => {
        if (secondaryStyle === 'ghost') {
            return isBackground
                ? 'text-white/90 hover:text-white hover:bg-white/10'
                : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100';
        }
        if (secondaryStyle === 'soft') {
            return isBackground
                ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200';
        }
        return isBackground
            ? 'border-2 border-white/60 text-white hover:bg-white/10'
            : 'border-2 border-slate-300 text-slate-800 hover:border-slate-400 hover:bg-slate-50';
    })();

    const ctaHref = sanitizeHref(props.ctaTarget, '#cod-checkout');
    const secondaryHref = sanitizeHref(props.secondaryCtaTarget, '#');
    const isCentered = !showSplitMedia;
    const alignJustify = isCentered
        ? 'justify-center'
        : props.headlineAlign === 'center'
          ? 'justify-center'
          : props.headlineAlign === 'right'
            ? 'justify-end'
            : 'justify-start';

    return (
        <section
            style={inlineStyles}
            className={`lc-block-root w-full relative overflow-hidden transition-all duration-150 py-12 @min-[800px]:py-16 ${
                isBackground ? 'bg-slate-900 text-white' : ''
            }`}
        >
            {isBackground && (
                <div className="absolute inset-0 z-0 pointer-events-none">
                    {hasImage && (
                        <img
                            src={props.imageUrl}
                            alt=""
                            className="w-full h-full object-cover object-center"
                        />
                    )}
                    <div
                        className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
                        style={{ opacity: overlayOpacity }}
                    />
                </div>
            )}

            <div className="relative z-10 max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                <div
                    className={`flex flex-col ${
                        showSplitMedia
                            ? '@min-[800px]:flex-row items-center gap-8 @min-[1024px]:gap-12'
                            : 'items-center text-center'
                    }`}
                >
                    {/* Content Column */}
                    <div
                        className={`flex-1 ${
                            showSplitMedia
                                ? `text-left ${isLeft ? '@min-[800px]:order-2' : '@min-[800px]:order-1'}`
                                : 'max-w-3xl mx-auto text-center'
                        }`}
                    >
                        {props.badgeText && (
                            <div
                                style={badgeStyle}
                                data-lc-el="badge"
                                className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-4 shadow-xs ${
                                    !props.badgeBgColor
                                        ? isBackground
                                            ? 'bg-white/15 text-white border border-white/20'
                                            : 'bg-primary-100 text-primary-800'
                                        : ''
                                }`}
                            >
                                <Sparkles className="w-3.5 h-3.5 opacity-80" />
                                <span>{props.badgeText}</span>
                            </div>
                        )}

                        <h1
                            style={headlineStyle}
                            data-lc-el="title"
                            className={`text-3xl @min-[640px]:text-4xl @min-[800px]:text-5xl font-extrabold tracking-tight leading-tight ${
                                isBackground ? 'text-white' : 'text-gray-900'
                            }`}
                        >
                            {props.headline || 'Your Compelling Headline Here'}
                        </h1>

                        {props.subheadline && (
                            <p
                                style={subheadlineStyle}
                                data-lc-el="subtitle"
                                className={`mt-4 text-base @min-[640px]:text-lg leading-relaxed max-w-2xl ${
                                    isCentered ? 'mx-auto' : ''
                                } ${isBackground ? 'text-slate-200' : 'text-gray-600'}`}
                            >
                                {props.subheadline}
                            </p>
                        )}

                        <div
                            className={`mt-8 flex flex-wrap gap-3 items-center ${alignJustify} ${
                                props.buttonWidth === 'full' ? 'w-full' : ''
                            }`}
                        >
                            {isEditor ? (
                                <button
                                    type="button"
                                    style={buttonCustomStyle}
                                    data-lc-el="cta"
                                    className={`inline-flex items-center justify-center rounded-xl text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/25 transition-all transform hover:-translate-y-0.5 cursor-pointer ${buttonSizeClasses} ${buttonWidthClass} ${buttonPulseClass}`}
                                >
                                    <span>{props.ctaText || 'Order Now'}</span>
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </button>
                            ) : (
                                <a
                                    href={ctaHref}
                                    style={buttonCustomStyle}
                                    data-lc-el="cta"
                                    className={`inline-flex items-center justify-center rounded-xl text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/25 transition-all transform hover:-translate-y-0.5 ${buttonSizeClasses} ${buttonWidthClass} ${buttonPulseClass}`}
                                >
                                    <span>{props.ctaText || 'Order Now'}</span>
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </a>
                            )}

                            {props.secondaryCtaText &&
                                (isEditor ? (
                                    <button
                                        type="button"
                                        style={{
                                            borderRadius: props.buttonBorderRadius || styles.buttonBorderRadius || '12px',
                                        }}
                                        data-lc-el="secondary-cta"
                                        className={`inline-flex items-center justify-center font-semibold transition-all cursor-pointer ${buttonSizeClasses} ${buttonWidthClass} ${secondaryClasses}`}
                                    >
                                        <span>{props.secondaryCtaText}</span>
                                    </button>
                                ) : (
                                    <a
                                        href={secondaryHref}
                                        style={{
                                            borderRadius: props.buttonBorderRadius || styles.buttonBorderRadius || '12px',
                                        }}
                                        data-lc-el="secondary-cta"
                                        className={`inline-flex items-center justify-center font-semibold transition-all ${buttonSizeClasses} ${buttonWidthClass} ${secondaryClasses}`}
                                    >
                                        <span>{props.secondaryCtaText}</span>
                                    </a>
                                ))}
                        </div>

                        {props.trustNote && (
                            <p
                                data-lc-el="trust-note"
                                className={`mt-4 inline-flex items-center gap-1.5 text-xs @min-[640px]:text-sm font-medium ${
                                    isBackground ? 'text-slate-300' : 'text-slate-500'
                                }`}
                            >
                                <ShieldCheck
                                    className={`w-4 h-4 shrink-0 ${
                                        isBackground ? 'text-emerald-400' : 'text-emerald-600'
                                    }`}
                                />
                                <span>{props.trustNote}</span>
                            </p>
                        )}
                    </div>

                    {/* Image / Placeholder Column */}
                    {showSplitMedia && (
                        <div
                            data-lc-el="image"
                            className={`flex-1 w-full max-w-md @min-[800px]:max-w-none ${
                                isLeft ? '@min-[800px]:order-1' : '@min-[800px]:order-2'
                            }`}
                        >
                            {hasImage ? (
                                <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-white border border-gray-100 aspect-4/3">
                                    <img
                                        src={props.imageUrl}
                                        alt={props.headline || 'Product Showcase'}
                                        className="w-full h-full object-cover object-center"
                                    />
                                </div>
                            ) : (
                                <div className="relative rounded-2xl overflow-hidden border-2 border-dashed border-slate-300 bg-slate-100/80 aspect-4/3 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                                    <ImageIcon className="w-10 h-10 mb-2 opacity-60" />
                                    <span className="text-sm font-semibold text-slate-500">
                                        Product Showcase Image
                                    </span>
                                    <span className="text-xs text-slate-400 mt-1">
                                        Add an image in Showcase Image settings
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
