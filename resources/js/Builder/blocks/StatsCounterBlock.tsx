import type { CSSProperties } from 'react';
import type { BlockStyles, StatsCounterBlockProps } from '@/types/builder';

export interface StatsCounterBlockComponentProps {
    props: StatsCounterBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function StatsCounterBlock({ props, styles = {} }: StatsCounterBlockComponentProps) {
    const layout = props.layout || 'cards';
    const columns = props.columns || 3;
    const accentColor = props.accentColor || '#16a34a';
    const cardBgColor = props.cardBgColor || '#ffffff';
    const cardBorderColor = props.cardBorderColor || '#e2e8f0';
    const labelColor = props.labelColor || '#0f172a';
    const sublabelColor = props.sublabelColor || '#64748b';
    const stats = Array.isArray(props.stats) ? props.stats : [];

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
        columns === 4
            ? 'grid-cols-2 @min-[800px]:grid-cols-4'
            : columns === 2
              ? 'grid-cols-1 @min-[640px]:grid-cols-2'
              : 'grid-cols-1 @min-[640px]:grid-cols-3';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-10">
            <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {props.title && (
                    <h2
                        data-lc-el="title"
                        style={{ color: labelColor }}
                        className="text-center text-2xl @min-[640px]:text-3xl font-extrabold tracking-tight mb-8"
                    >
                        {props.title}
                    </h2>
                )}

                {layout === 'strip' ? (
                    <div
                        data-lc-el="card"
                        style={{ backgroundColor: cardBgColor, borderColor: cardBorderColor }}
                        className={`rounded-2xl border shadow-xs grid ${gridColsClass} divide-y @min-[640px]:divide-y-0 @min-[640px]:divide-x`}
                    >
                        {stats.map((stat, idx) => (
                            <div
                                key={stat.id || idx}
                                style={{ borderColor: cardBorderColor }}
                                className="px-6 py-6 text-center flex flex-col items-center justify-center"
                            >
                                <span
                                    data-lc-el="value"
                                    style={{ color: accentColor }}
                                    className="text-3xl @min-[640px]:text-4xl font-black tracking-tight leading-none"
                                >
                                    {stat.value}
                                </span>
                                <span
                                    data-lc-el="label"
                                    style={{ color: labelColor }}
                                    className="mt-2 text-sm @min-[640px]:text-base font-bold"
                                >
                                    {stat.label}
                                </span>
                                {stat.sublabel && (
                                    <span
                                        style={{ color: sublabelColor }}
                                        className="mt-0.5 text-xs"
                                    >
                                        {stat.sublabel}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={`grid gap-5 ${gridColsClass}`}>
                        {stats.map((stat, idx) => (
                            <div
                                key={stat.id || idx}
                                data-lc-el="card"
                                style={
                                    layout === 'minimal'
                                        ? undefined
                                        : {
                                              backgroundColor: cardBgColor,
                                              borderColor: cardBorderColor,
                                          }
                                }
                                className={
                                    layout === 'minimal'
                                        ? 'px-4 py-4 text-center flex flex-col items-center justify-center'
                                        : 'rounded-2xl border p-6 shadow-xs text-center flex flex-col items-center justify-center'
                                }
                            >
                                <span
                                    data-lc-el="value"
                                    style={{ color: accentColor }}
                                    className="text-3xl @min-[640px]:text-4xl font-black tracking-tight leading-none"
                                >
                                    {stat.value}
                                </span>
                                <span
                                    data-lc-el="label"
                                    style={{ color: labelColor }}
                                    className="mt-2 text-sm @min-[640px]:text-base font-bold"
                                >
                                    {stat.label}
                                </span>
                                {stat.sublabel && (
                                    <span
                                        style={{ color: sublabelColor }}
                                        className="mt-1 text-xs leading-relaxed"
                                    >
                                        {stat.sublabel}
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
