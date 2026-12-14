import type { CSSProperties } from 'react';
import type { BlockStyles, PriceBoxBlockProps } from '@/types/builder';

export interface PriceBoxBlockComponentProps {
    props: PriceBoxBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function PriceBoxBlock({ props, styles = {} }: PriceBoxBlockComponentProps) {
    const layout = props.layout || 'inline';
    const align = props.align || 'left';

    const alignClasses = {
        left: 'justify-start text-left items-start',
        center: 'justify-center text-center items-center',
        right: 'justify-end text-right items-end',
    }[align];

    const rowJustify = {
        left: 'justify-start',
        center: 'justify-center',
        right: 'justify-end',
    }[align];

    const wrapperStyle: CSSProperties = {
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
        maxWidth: styles.maxWidth,
        borderRadius: styles.borderRadius,
    };

    const cardStyle: CSSProperties | undefined =
        layout === 'card'
            ? {
                  backgroundColor: props.cardBgColor || '#f8fafc',
                  borderColor: props.cardBorderColor || '#e2e8f0',
                  borderRadius: props.borderRadius || '14px',
              }
            : undefined;

    return (
        <div
            style={wrapperStyle}
            className="lc-block-root lc-price-box w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0"
        >
            <div
                style={cardStyle}
                className={`flex flex-col ${alignClasses} ${
                    layout === 'card' ? 'border p-4 sm:p-5 shadow-xs' : ''
                }`}
            >
                <div
                    className={`flex ${
                        layout === 'stacked'
                            ? 'flex-col gap-1.5'
                            : 'flex-row flex-wrap items-center gap-3'
                    } ${rowJustify}`}
                >
                    {props.salePrice && (
                        <span
                            data-lc-el="sale-price"
                            className="font-extrabold leading-none tracking-tight"
                            style={{
                                color: props.salePriceColor || '#dc2626',
                                fontSize: props.salePriceFontSize || '36px',
                            }}
                        >
                            {props.salePrice}
                        </span>
                    )}
                    {props.regularPrice && (
                        <span
                            data-lc-el="regular-price"
                            className="text-lg font-medium line-through opacity-85"
                            style={{ color: props.regularPriceColor || '#64748b' }}
                        >
                            {props.regularPrice}
                        </span>
                    )}
                    {props.discountBadge && (
                        <span
                            data-lc-el="badge"
                            className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold leading-snug shadow-xs"
                            style={{
                                backgroundColor: props.badgeBgColor || '#16a34a',
                                color: props.badgeTextColor || '#ffffff',
                            }}
                        >
                            {props.discountBadge}
                        </span>
                    )}
                </div>
                {props.offerNote && (
                    <p
                        data-lc-el="note"
                        className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed"
                    >
                        {props.offerNote}
                    </p>
                )}
            </div>
        </div>
    );
}
