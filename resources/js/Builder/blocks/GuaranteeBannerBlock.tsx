import { Award, CheckCircle2, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { BlockStyles, GuaranteeBannerBlockProps } from '@/types/builder';

export interface GuaranteeBannerBlockComponentProps {
    props: GuaranteeBannerBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function renderSealIcon(icon: GuaranteeBannerBlockProps['icon'], className: string): ReactNode {
    switch (icon) {
        case 'award':
            return <Award className={className} />;
        case 'check':
            return <CheckCircle2 className={className} />;
        case 'refresh':
            return <RotateCcw className={className} />;
        case 'truck':
            return <Truck className={className} />;
        default:
            return <ShieldCheck className={className} />;
    }
}

export function GuaranteeBannerBlock({ props, styles = {} }: GuaranteeBannerBlockComponentProps) {
    const layout = props.layout || 'card';
    const accentColor = props.accentColor || 'var(--lc-primary, #059669)';
    const bgColor = props.bgColor || 'var(--lc-primary-soft, #ecfdf5)';
    const borderColor = props.borderColor || `color-mix(in srgb, ${accentColor} 26%, #ffffff)`;
    const titleColor = props.titleColor || `color-mix(in srgb, ${accentColor} 35%, #0f172a)`;
    const textColor = props.textColor || `color-mix(in srgb, ${accentColor} 65%, #0f172a)`;
    const highlights = Array.isArray(props.highlights) ? props.highlights : [];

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

    if (layout === 'trust-strip') {
        return (
            <section
                style={{
                    ...inlineStyles,
                    backgroundColor: styles.backgroundColor || bgColor,
                    borderColor: styles.borderColor || borderColor,
                }}
                className="lc-block-root w-full py-5 border-y"
            >
                <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
                        {props.sealText && (
                            <div
                                data-lc-el="seal"
                                style={{ backgroundColor: accentColor, color: '#ffffff' }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shadow-xs"
                            >
                                {renderSealIcon(props.icon, 'w-4 h-4 shrink-0')}
                                <span data-lc-inline="sealText">{props.sealText}</span>
                            </div>
                        )}
                        {highlights.map((item, idx) => (
                            <div
                                key={item.id || idx}
                                data-lc-el="highlight"
                                style={{ color: titleColor }}
                                className="inline-flex items-center gap-2 text-xs @min-[640px]:text-sm font-bold"
                            >
                                <CheckCircle2
                                    className="w-4 h-4 shrink-0"
                                    style={{ color: accentColor }}
                                />
                                <span data-lc-inline={`highlights:${item.id}:text`}>{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    const isBanner = layout === 'banner';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-8">
            <div className="max-w-5xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                <div
                    data-lc-el="card"
                    style={{
                        backgroundColor: bgColor,
                        backgroundImage: `radial-gradient(120% 140% at 85% 10%, color-mix(in srgb, ${accentColor} 8%, ${bgColor}), ${bgColor})`,
                        borderColor,
                        borderLeftColor: isBanner ? accentColor : borderColor,
                    }}
                    className={`rounded-2xl border p-6 @min-[640px]:p-8 shadow-sm ${
                        isBanner ? 'border-l-4' : 'border-2'
                    }`}
                >
                    <div className="flex flex-col @min-[700px]:flex-row items-center @min-[700px]:items-start gap-6 text-center @min-[700px]:text-left">
                        <div className="flex flex-col items-center shrink-0">
                            <div
                                data-lc-el="seal"
                                style={{
                                    backgroundColor: accentColor,
                                    color: '#ffffff',
                                    outline: `1.5px solid color-mix(in srgb, ${accentColor} 45%, transparent)`,
                                    outlineOffset: '3px',
                                }}
                                className="w-16 h-16 @min-[640px]:w-20 @min-[640px]:h-20 rounded-2xl flex items-center justify-center shadow-lg ring-4 ring-white/60"
                            >
                                {renderSealIcon(props.icon, 'w-9 h-9 @min-[640px]:w-10 @min-[640px]:h-10')}
                            </div>
                            {props.sealText && (
                                <span data-lc-inline="sealText"
                                    style={{
                                        color: accentColor,
                                        backgroundColor: '#ffffff',
                                        borderColor,
                                    }}
                                    className="-mt-2.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider shadow-xs"
                                >
                                    {props.sealText}
                                </span>
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <h3
                                data-lc-el="title"
                                style={{ color: titleColor }}
                                className="text-xl @min-[640px]:text-2xl font-extrabold leading-snug tracking-tight"
                            >
                                {props.headline ||
                                    '১০০% অরিজিনাল প্রোডাক্ট ও সহজ রিপ্লেসমেন্ট গ্যারান্টি'}
                            </h3>

                            {props.description && (
                                <p data-lc-inline="description"
                                    data-lc-el="description"
                                    style={{ color: textColor }}
                                    className="mt-2 text-sm @min-[640px]:text-base leading-relaxed"
                                >
                                    {props.description}
                                </p>
                            )}

                            {highlights.length > 0 && (
                                <div aria-hidden="true" className="mt-4 border-t border-dashed" style={{ borderColor }} />
                            )}
                            {highlights.length > 0 && (
                                <div className="mt-3 flex flex-wrap items-center justify-center @min-[700px]:justify-start gap-2">
                                    {highlights.map((item, idx) => (
                                        <span
                                            key={item.id || idx}
                                            data-lc-el="highlight"
                                            style={{
                                                backgroundColor: '#ffffff',
                                                borderColor,
                                                color: titleColor,
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold shadow-2xs"
                                        >
                                            <CheckCircle2
                                                className="w-3.5 h-3.5 shrink-0"
                                                style={{ color: accentColor }}
                                            />
                                            <span data-lc-inline={`highlights:${item.id}:text`}>{item.text}</span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
