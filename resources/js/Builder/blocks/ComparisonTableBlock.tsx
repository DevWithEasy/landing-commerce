import { Check, Crown, X } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, ComparisonTableBlockProps } from '@/types/builder';

export interface ComparisonTableBlockComponentProps {
    props: ComparisonTableBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function ComparisonTableBlock({
    props,
    styles = {},
}: ComparisonTableBlockComponentProps) {
    const variant = (props.designVariant ?? '').trim();
    const isElevated = variant === 'elevated-columns';

    const rows = Array.isArray(props.rows) ? props.rows : [];
    const leftAccent = props.leftAccentColor || 'var(--lc-primary, #16a34a)';
    const rightAccent = props.rightAccentColor || '#64748b';

    const sectionStyle: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        padding: styles.padding,
        paddingTop: styles.padding ? undefined : styles.paddingTop,
        paddingBottom: styles.padding ? undefined : styles.paddingBottom,
        paddingLeft: styles.padding ? undefined : styles.paddingLeft,
        paddingRight: styles.padding ? undefined : styles.paddingRight,
        margin: styles.margin,
        marginTop: styles.margin ? undefined : styles.marginTop,
        marginBottom: styles.margin ? undefined : styles.marginBottom,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
    };

    const leftCellClass = isElevated
        ? 'px-4 py-3.5 text-center font-semibold text-primary-800 bg-primary-50/60'
        : 'px-4 py-3.5 text-center font-semibold text-primary-800 bg-primary-50/40';
    const leftCellStyle: CSSProperties | undefined = isElevated
        ? { boxShadow: `inset 0 0 0 2px color-mix(in srgb, ${leftAccent} 45%, transparent)` }
        : undefined;

    return (
        <section
            style={sectionStyle}
            className="lc-block-root lc-comparison-table w-full py-10"
        >
            <div className="w-full max-w-5xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {(props.title || props.subtitle) && (
                    <div className="text-center mb-8">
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
                                className="mt-2 text-sm @min-[640px]:text-base text-slate-600 max-w-2xl mx-auto"
                            >
                                {props.subtitle}
                            </p>
                        )}
                    </div>
                )}

                {rows.length > 0 && (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200">
                                    <th className="px-4 py-3.5 font-bold text-slate-700 bg-slate-50 w-1/3">
                                        বৈশিষ্ট্য
                                    </th>
                                    <th
                                        className={`px-4 py-3.5 font-extrabold text-white text-center w-1/3 ${isElevated ? 'pt-6' : ''}`}
                                        style={{ backgroundColor: leftAccent }}
                                    >
                                        {isElevated && (
                                            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-sm" style={{ color: leftAccent }}>
                                                <Crown className="w-3 h-3" />
                                                সেরা পছন্দ
                                            </span>
                                        )}
                                        {isElevated ? (
                                            <span className="block">{props.leftHeader || 'আমাদের প্রোডাক্ট'}</span>
                                        ) : (
                                            props.leftHeader || 'আমাদের প্রোডাক্ট'
                                        )}
                                    </th>
                                    <th
                                        className={`px-4 py-3.5 font-bold text-white text-center w-1/3 ${isElevated ? 'pt-6' : ''}`}
                                        style={{ backgroundColor: rightAccent }}
                                    >
                                        {isElevated && <span className="mb-1 block h-4" aria-hidden="true" />}
                                        {isElevated ? (
                                            <span className="block">{props.rightHeader || 'সাধারণ প্রোডাক্ট'}</span>
                                        ) : (
                                            props.rightHeader || 'সাধারণ প্রোডাক্ট'
                                        )}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                                            {row.feature}
                                        </td>
                                        <td className={leftCellClass} style={leftCellStyle}>
                                            <span className="inline-flex items-center justify-center gap-1.5">
                                                {isElevated ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: `color-mix(in srgb, ${leftAccent} 12%, transparent)`, color: leftAccent }}>
                                                        <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.75]" />
                                                        <span>{row.leftValue}</span>
                                                    </span>
                                                ) : (
                                                    <>
                                                        <Check
                                                            className="w-4 h-4 shrink-0 stroke-[2.75]"
                                                            style={{ color: leftAccent }}
                                                        />
                                                        <span>{row.leftValue}</span>
                                                    </>
                                                )}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-center text-slate-500">
                                            <span className="inline-flex items-center justify-center gap-1.5">
                                                {isElevated ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-500">
                                                        <X className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                                                        <span>{row.rightValue}</span>
                                                    </span>
                                                ) : (
                                                    <>
                                                        <X className="w-4 h-4 shrink-0 text-rose-500 stroke-[2.5]" />
                                                        <span>{row.rightValue}</span>
                                                    </>
                                                )}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}
