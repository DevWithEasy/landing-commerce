import { safeCtaTarget } from './ctaLinks';
import { ArrowRight, Check, Crown, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, OfferBundleBlockProps } from '@/types/builder';

export interface OfferBundleBlockComponentProps {
    props: OfferBundleBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function OfferBundleBlock({
    props,
    styles = {},
    isEditor = false,
}: OfferBundleBlockComponentProps) {
    const variant = (props.designVariant ?? '').trim();
    const isSpotlightCards = variant === 'spotlight-cards';
    const isCleanHorizontal = variant === 'clean-horizontal';
    const isDarkLuxury = variant === 'dark-luxury';

    const accentColor = props.accentColor || 'var(--lc-primary, #16a34a)';
    const cardBgColor = props.cardBgColor || '#ffffff';
    const borderColor = props.borderColor || '#e2e8f0';
    const bundles = Array.isArray(props.bundles) ? props.bundles : [];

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
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
    };

    const gridColsClass = isCleanHorizontal
        ? 'grid-cols-1 max-w-5xl mx-auto'
        : bundles.length <= 2
          ? 'grid-cols-1 @min-[700px]:grid-cols-2 max-w-4xl mx-auto'
          : 'grid-cols-1 @min-[800px]:grid-cols-3';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-12">
            <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {(props.title || props.subtitle) && (
                    <div className="text-center max-w-2xl mx-auto mb-10">
                        {props.title && (
                            <h2
                                data-lc-el="title"
                                className="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight"
                            >
                                {props.title}
                            </h2>
                        )}
                        {props.subtitle && (
                            <p
                                data-lc-el="subtitle"
                                className="mt-2.5 text-sm @min-[640px]:text-base text-slate-600"
                            >
                                {props.subtitle}
                            </p>
                        )}
                    </div>
                )}

                <div className={`grid gap-6 items-stretch ${gridColsClass}`}>
                    {bundles.map((bundle, idx) => {
                        const isHighlighted = Boolean(bundle.highlighted);
                        const darkCard = isDarkLuxury && isHighlighted;
                        const features = (bundle.featuresText || '')
                            .split('\n')
                            .map((line) => line.trim())
                            .filter(Boolean);
                        const href = safeCtaTarget(bundle.ctaTarget?.trim() ? bundle.ctaTarget : '#cod-checkout');
                        const crownPill = isSpotlightCards && isHighlighted;

                        const cardStyle: CSSProperties = {
                            backgroundColor: darkCard ? '#0f172a' : cardBgColor,
                            borderColor: isHighlighted ? accentColor : borderColor,
                        };

                        const badgeVisible = Boolean(bundle.badge) || crownPill;

                        const badgeElement = badgeVisible ? (
                            <div className={crownPill ? '' : 'mb-3'}>
                                <span
                                    data-lc-el="badge"
                                    style={
                                        isHighlighted && !crownPill
                                            ? { backgroundColor: accentColor, color: '#ffffff' }
                                            : {
                                                  color: darkCard ? '#ffffff' : accentColor,
                                                  backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                                              }
                                    }
                                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                                        crownPill
                                            ? 'shadow-lg border border-white/20'
                                            : ''
                                    }`}
                                >
                                    {isHighlighted && !crownPill && <Sparkles className="w-3 h-3" />}
                                    {crownPill && <Crown className="w-3 h-3" />}
                                    <span>{bundle.badge || (crownPill ? 'সবচেয়ে জনপ্রিয়' : '')}</span>
                                </span>
                            </div>
                        ) : null;

                        const priceBlock = (
                            <div className={`flex flex-wrap items-baseline gap-2 ${isCleanHorizontal ? '@min-[640px]:justify-end' : 'mt-4'}`}>
                                <span
                                    data-lc-el="price"
                                    style={{ color: isHighlighted ? accentColor : darkCard ? '#ffffff' : '#0f172a' }}
                                    className={`text-3xl font-black tracking-tight ${variant ? 'tabular-nums' : ''}`}
                                >
                                    {bundle.salePrice}
                                </span>
                                {bundle.regularPrice && (
                                    <span className={`text-base line-through font-semibold ${darkCard ? 'text-slate-400' : 'text-slate-400'}`}>
                                        {bundle.regularPrice}
                                    </span>
                                )}
                            </div>
                        );

                        const savingsBlock = bundle.savingsText ? (
                            <div className={`mt-1.5 ${isCleanHorizontal ? '@min-[640px]:text-right' : ''}`}>
                                <span
                                    style={{
                                        color: darkCard ? '#ffffff' : accentColor,
                                        backgroundColor: darkCard
                                            ? 'rgba(255,255,255,0.12)'
                                            : `color-mix(in srgb, ${accentColor} 10%, transparent)`,
                                    }}
                                    className="inline-block px-2 py-0.5 rounded text-xs font-bold"
                                >
                                    {bundle.savingsText}
                                </span>
                            </div>
                        ) : null;

                        const featuresBlock = features.length > 0 ? (
                            <ul
                                className={`mt-5 mb-6 space-y-2.5 flex-1 pt-4 ${
                                    isSpotlightCards ? 'border-t border-dashed border-slate-200' : 'border-t border-slate-100'
                                }`}
                            >
                                {features.map((feat, fIdx) => (
                                    <li
                                        key={fIdx}
                                        className={`flex items-start gap-2 text-sm ${darkCard ? 'text-slate-300' : 'text-slate-700'}`}
                                    >
                                        <Check
                                            className="w-4 h-4 shrink-0 mt-0.5"
                                            style={{ color: darkCard ? '#34d399' : accentColor }}
                                        />
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : null;

                        const ctaElement = isEditor ? (
                            <button
                                type="button"
                                data-lc-el="button"
                                style={
                                    isHighlighted
                                        ? {
                                              backgroundColor: accentColor,
                                              color: '#ffffff',
                                          }
                                        : {
                                              borderColor: accentColor,
                                              color: darkCard ? '#ffffff' : accentColor,
                                          }
                                }
                                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                                    isHighlighted
                                        ? `shadow-md hover:opacity-95 ${isSpotlightCards ? 'shadow-[0_0_22px_color-mix(in_srgb,' + accentColor + '_45%,transparent)]' : ''}`
                                        : `border-2 bg-transparent ${darkCard ? 'border-white/30 hover:bg-white/10' : 'hover:bg-slate-50'}`
                                }`}
                            >
                                <span>{bundle.ctaText || 'এখনই অর্ডার করুন'}</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <a
                                href={href || undefined}
                                aria-disabled={!href || undefined}
                                data-lc-el="button"
                                style={
                                    isHighlighted
                                        ? {
                                              backgroundColor: accentColor,
                                              color: '#ffffff',
                                          }
                                        : {
                                              borderColor: accentColor,
                                              color: darkCard ? '#ffffff' : accentColor,
                                          }
                                }
                                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition ${
                                    isHighlighted
                                        ? `shadow-md hover:opacity-95 hover:-translate-y-0.5 ${isSpotlightCards ? 'shadow-[0_0_22px_color-mix(in_srgb,' + accentColor + '_45%,transparent)]' : ''}`
                                        : `border-2 bg-transparent ${darkCard ? 'border-white/30 hover:bg-white/10' : 'hover:bg-slate-50'}`
                                }`}
                            >
                                <span>{bundle.ctaText || 'এখনই অর্ডার করুন'}</span>
                                <ArrowRight className="w-4 h-4" />
                            </a>
                        );

                        return (
                            <div
                                key={bundle.id || idx}
                                data-lc-el="card"
                                style={cardStyle}
                                className={`relative rounded-2xl p-6 flex flex-col transition-all ${
                                    isCleanHorizontal
                                        ? `border shadow-sm hover:shadow-md ${isHighlighted ? 'border-2 shadow-xl' : ''} @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:gap-6`
                                        : isHighlighted
                                          ? 'border-2 shadow-xl @min-[800px]:-translate-y-1.5'
                                          : 'border shadow-sm hover:shadow-md'
                                } ${darkCard ? 'shadow-[0_18px_40px_-18px_rgba(2,6,23,0.55)]' : ''}`}
                            >
                                {isSpotlightCards && isHighlighted && (
                                    <div
                                        aria-hidden="true"
                                        className="absolute inset-x-0 top-0 h-28 rounded-t-2xl pointer-events-none"
                                        style={{
                                            background: `linear-gradient(180deg, color-mix(in srgb, ${accentColor} 10%, transparent), transparent)`,
                                        }}
                                    />
                                )}

                                {crownPill && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                                        <span
                                            data-lc-el="badge"
                                            style={{ backgroundColor: accentColor, color: '#ffffff' }}
                                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-lg whitespace-nowrap"
                                        >
                                            <Crown className="w-3 h-3" />
                                            <span>{bundle.badge || 'সবচেয়ে জনপ্রিয়'}</span>
                                        </span>
                                    </div>
                                )}

                                {isCleanHorizontal ? (
                                    <>
                                        <div className="flex-1 min-w-0">
                                            {!crownPill && badgeElement}
                                            <h3 className={`text-lg font-extrabold ${darkCard ? 'text-white' : 'text-slate-900'}`}>
                                                {bundle.name}
                                            </h3>
                                            {featuresBlock}
                                        </div>
                                        <div className={`mt-2 @min-[640px]:mt-0 @min-[640px]:w-52 shrink-0 ${isHighlighted ? 'pt-3' : ''}`}>
                                            {priceBlock}
                                            {savingsBlock}
                                            <div className="mt-3">{ctaElement}</div>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        {!crownPill && badgeElement}

                                        <h3 className={`text-lg font-extrabold ${darkCard ? 'text-white' : 'text-slate-900'}`}>
                                            {bundle.name}
                                        </h3>

                                        {priceBlock}
                                        {savingsBlock}
                                        {featuresBlock}

                                        <div className="mt-auto pt-2">{ctaElement}</div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
