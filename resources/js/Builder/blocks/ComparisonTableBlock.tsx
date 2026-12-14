import { Check, X } from 'lucide-react';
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
    const rows = Array.isArray(props.rows) ? props.rows : [];
    const leftAccent = props.leftAccentColor || '#16a34a';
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
                                        className="px-4 py-3.5 font-extrabold text-white text-center w-1/3"
                                        style={{ backgroundColor: leftAccent }}
                                    >
                                        {props.leftHeader || 'আমাদের প্রোডাক্ট'}
                                    </th>
                                    <th
                                        className="px-4 py-3.5 font-bold text-white text-center w-1/3"
                                        style={{ backgroundColor: rightAccent }}
                                    >
                                        {props.rightHeader || 'সাধারণ প্রোডাক্ট'}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                                            {row.feature}
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-semibold text-emerald-800 bg-emerald-50/40">
                                            <span className="inline-flex items-center justify-center gap-1.5">
                                                <Check
                                                    className="w-4 h-4 shrink-0 stroke-[2.75]"
                                                    style={{ color: leftAccent }}
                                                />
                                                <span>{row.leftValue}</span>
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-center text-slate-500">
                                            <span className="inline-flex items-center justify-center gap-1.5">
                                                <X className="w-4 h-4 shrink-0 text-rose-500 stroke-[2.5]" />
                                                <span>{row.rightValue}</span>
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
