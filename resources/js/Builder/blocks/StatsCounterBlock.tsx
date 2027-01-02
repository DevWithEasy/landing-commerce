import { Award, Heart, MapPin, Package, ShieldCheck, Star, Truck, Users } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { surfaceBackground } from './surfaces';
import type { BlockStyles, StatCounterIcon, StatsCounterBlockProps } from '@/types/builder';

export interface StatsCounterBlockComponentProps {
    props: StatsCounterBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function renderStatIcon(icon: StatCounterIcon | undefined, accentColor: string): ReactNode {
    const shared = { className: 'w-4 h-4', style: { color: accentColor } };
    switch (icon) {
        case 'users':
            return <Users {...shared} />;
        case 'truck':
            return <Truck {...shared} />;
        case 'shield-check':
            return <ShieldCheck {...shared} />;
        case 'star':
            return <Star {...shared} />;
        case 'map-pin':
            return <MapPin {...shared} />;
        case 'package':
            return <Package {...shared} />;
        case 'heart':
            return <Heart {...shared} />;
        case 'award':
            return <Award {...shared} />;
        default:
            return null;
    }
}

export function StatsCounterBlock({ props, styles = {} }: StatsCounterBlockComponentProps) {
    const layout = props.layout || 'cards';
    const columns = props.columns || 3;
    const accentColor = props.accentColor || 'var(--lc-primary, #16a34a)';
    const cardBgColor = props.cardBgColor || '#ffffff';
    const cardBorderColor = props.cardBorderColor || '#e2e8f0';
    const labelColor = props.labelColor || '#0f172a';
    const sublabelColor = props.sublabelColor || '#64748b';
    const stats = Array.isArray(props.stats) ? props.stats : [];

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor ?? surfaceBackground(props.surfaceStyle, accentColor),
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
                        {stats.map((stat, idx) => {
                            const iconNode = renderStatIcon(stat.icon, accentColor);
                            return (
                                <div
                                    key={stat.id || idx}
                                    style={{ borderColor: cardBorderColor }}
                                    className="px-6 py-6 text-center flex flex-col items-center justify-center"
                                >
                                    {stat.showAccentBar && (
                                        <span aria-hidden="true" className="mb-3 h-1 w-12 rounded-full" style={{ backgroundColor: accentColor }} />
                                    )}
                                    {iconNode && (
                                        <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 ring-1 ring-primary-200/60">
                                            {iconNode}
                                        </span>
                                    )}
                                    <span data-lc-inline={`stats:${stat.id}:value`}
                                        data-lc-el="value"
                                        style={{ color: accentColor }}
                                        className="text-4xl @min-[640px]:text-5xl font-black tracking-tight leading-none tabular-nums"
                                    >
                                        {stat.value}
                                    </span>
                                    <span data-lc-inline={`stats:${stat.id}:label`}
                                        data-lc-el="label"
                                        style={{ color: labelColor }}
                                        className="mt-2 text-sm @min-[640px]:text-base font-bold"
                                    >
                                        {stat.label}
                                    </span>
                                    {stat.sublabel && (
                                        <span data-lc-inline={`stats:${stat.id}:sublabel`}
                                            style={{ color: sublabelColor }}
                                            className="mt-0.5 text-xs"
                                        >
                                            {stat.sublabel}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className={`grid gap-5 ${gridColsClass}`}>
                        {stats.map((stat, idx) => {
                            const iconNode = renderStatIcon(stat.icon, accentColor);
                            return (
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
                                    {stat.showAccentBar && (
                                        <span aria-hidden="true" className="mb-3 h-1 w-12 rounded-full" style={{ backgroundColor: accentColor }} />
                                    )}
                                    {iconNode && (
                                        <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 ring-1 ring-primary-200/60">
                                            {iconNode}
                                        </span>
                                    )}
                                    <span data-lc-inline={`stats:${stat.id}:value`}
                                        data-lc-el="value"
                                        style={{ color: accentColor }}
                                        className="text-4xl @min-[640px]:text-5xl font-black tracking-tight leading-none tabular-nums"
                                    >
                                        {stat.value}
                                    </span>
                                    <span data-lc-inline={`stats:${stat.id}:label`}
                                        data-lc-el="label"
                                        style={{ color: labelColor }}
                                        className="mt-2 text-sm @min-[640px]:text-base font-bold"
                                    >
                                        {stat.label}
                                    </span>
                                    {stat.sublabel && (
                                        <span data-lc-inline={`stats:${stat.id}:sublabel`}
                                            style={{ color: sublabelColor }}
                                            className="mt-1 text-xs leading-relaxed"
                                        >
                                            {stat.sublabel}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}
