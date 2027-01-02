import type { CSSProperties } from 'react';
import type { BlockStyles, IconListBlockProps } from '@/types/builder';

export interface IconListBlockComponentProps {
    props: IconListBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function IconListBlock({ props, styles = {}, isEditor = false }: IconListBlockComponentProps) {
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

    const items = Array.isArray(props.items) ? props.items : [];
    const showDividers = props.showDividers !== false;
    const listType = props.listType === 'ol' ? 'ol' : 'ul';
    const showMarkers = props.showMarkers !== false;
    const rawItemSpacing = Number(props.itemSpacing);
    const itemSpacing = Number.isFinite(rawItemSpacing)
        ? Math.min(48, Math.max(0, rawItemSpacing))
        : 12;
    const ListTag = listType;

    return (
        <section style={inlineStyles} className="lc-block-root w-full bg-white py-12">
            <div className="w-full mx-auto max-w-7xl px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
                {props.title && (
                    <h2
                        data-lc-el="title"
                        className="mb-8 text-center text-2xl font-extrabold leading-snug tracking-tight text-slate-900 @min-[640px]:text-3xl"
                    >
                        {props.title}
                    </h2>
                )}

                {items.length > 0 ? (
                    <ListTag
                        className="flex list-none flex-col pl-0"
                        style={{ rowGap: `${itemSpacing}px` }}
                    >
                        {items.map((item, index) => (
                            <li
                                key={item.id}
                                data-lc-el="item"
                                className={`rounded-2xl bg-slate-50/80 px-4 py-3.5 @min-[640px]:px-5 ${
                                    showDividers
                                        ? 'border border-slate-100'
                                        : 'border border-transparent'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    {showMarkers && (
                                        <span
                                            data-lc-el="marker"
                                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-extrabold text-primary-700"
                                            aria-hidden="true"
                                        >
                                            {listType === 'ol' ? index + 1 : <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
                                        </span>
                                    )}
                                    <strong data-lc-inline={`items:${item.id}:text`}
                                        data-lc-el="text"
                                        className="flex-1 text-sm font-bold leading-relaxed text-slate-800 @min-[640px]:text-base"
                                    >
                                        {item.text}
                                    </strong>
                                </div>
                            </li>
                        ))}
                    </ListTag>
                ) : isEditor ? (
                    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm font-medium text-slate-400">
                        বাম পাশের List Items থেকে তালিকার তথ্য যোগ করুন।
                    </div>
                ) : null}
            </div>
        </section>
    );
}
