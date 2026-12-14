import { ArrowRight, Check, Sparkles } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, OfferBundleBlockProps } from '@/types/builder';

export interface OfferBundleBlockComponentProps {
    props: OfferBundleBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function sanitizeHref(raw: string | undefined, fallback: string): string {
    const value = (raw || '').trim();
    if (!value) return fallback;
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

export function OfferBundleBlock({
    props,
    styles = {},
    isEditor = false,
}: OfferBundleBlockComponentProps) {
    const accentColor = props.accentColor || '#16a34a';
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

    const gridColsClass =
        bundles.length <= 2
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
                        const features = (bundle.featuresText || '')
                            .split('\n')
                            .map((line) => line.trim())
                            .filter(Boolean);
                        const href = sanitizeHref(bundle.ctaTarget, '#cod-checkout');

                        return (
                            <div
                                key={bundle.id || idx}
                                data-lc-el="card"
                                style={{
                                    backgroundColor: cardBgColor,
                                    borderColor: isHighlighted ? accentColor : borderColor,
                                }}
                                className={`relative rounded-2xl p-6 flex flex-col transition-all ${
                                    isHighlighted
                                        ? 'border-2 shadow-xl @min-[800px]:-translate-y-1.5'
                                        : 'border shadow-sm hover:shadow-md'
                                }`}
                            >
                                {bundle.badge && (
                                    <div className="mb-3">
                                        <span
                                            data-lc-el="badge"
                                            style={
                                                isHighlighted
                                                    ? { backgroundColor: accentColor, color: '#ffffff' }
                                                    : {
                                                          color: accentColor,
                                                          backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                                                      }
                                            }
                                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
                                        >
                                            {isHighlighted && <Sparkles className="w-3 h-3" />}
                                            <span>{bundle.badge}</span>
                                        </span>
                                    </div>
                                )}

                                <h3 className="text-lg font-extrabold text-slate-900">
                                    {bundle.name}
                                </h3>

                                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                                    <span
                                        data-lc-el="price"
                                        style={{ color: isHighlighted ? accentColor : '#0f172a' }}
                                        className="text-3xl font-black tracking-tight"
                                    >
                                        {bundle.salePrice}
                                    </span>
                                    {bundle.regularPrice && (
                                        <span className="text-base text-slate-400 line-through font-semibold">
                                            {bundle.regularPrice}
                                        </span>
                                    )}
                                </div>

                                {bundle.savingsText && (
                                    <div className="mt-1.5">
                                        <span
                                            style={{
                                                color: accentColor,
                                                backgroundColor: `color-mix(in srgb, ${accentColor} 10%, transparent)`,
                                            }}
                                            className="inline-block px-2 py-0.5 rounded text-xs font-bold"
                                        >
                                            {bundle.savingsText}
                                        </span>
                                    </div>
                                )}

                                {features.length > 0 && (
                                    <ul className="mt-5 mb-6 space-y-2.5 flex-1 border-t border-slate-100 pt-4">
                                        {features.map((feat, fIdx) => (
                                            <li
                                                key={fIdx}
                                                className="flex items-start gap-2 text-sm text-slate-700"
                                            >
                                                <Check
                                                    className="w-4 h-4 shrink-0 mt-0.5"
                                                    style={{ color: accentColor }}
                                                />
                                                <span>{feat}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <div className="mt-auto pt-2">
                                    {isEditor ? (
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
                                                          color: accentColor,
                                                      }
                                            }
                                            className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition cursor-pointer ${
                                                isHighlighted
                                                    ? 'shadow-md hover:opacity-95'
                                                    : 'border-2 bg-transparent hover:bg-slate-50'
                                            }`}
                                        >
                                            <span>{bundle.ctaText || 'এখনই অর্ডার করুন'}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </button>
                                    ) : (
                                        <a
                                            href={href}
                                            data-lc-el="button"
                                            style={
                                                isHighlighted
                                                    ? {
                                                          backgroundColor: accentColor,
                                                          color: '#ffffff',
                                                      }
                                                    : {
                                                          borderColor: accentColor,
                                                          color: accentColor,
                                                      }
                                            }
                                            className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition ${
                                                isHighlighted
                                                    ? 'shadow-md hover:opacity-95 hover:-translate-y-0.5'
                                                    : 'border-2 bg-transparent hover:bg-slate-50'
                                            }`}
                                        >
                                            <span>{bundle.ctaText || 'এখনই অর্ডার করুন'}</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
