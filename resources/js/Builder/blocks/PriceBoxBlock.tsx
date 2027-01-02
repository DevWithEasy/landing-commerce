import { Truck } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, PriceBoxBlockProps } from '@/types/builder';

export interface PriceBoxBlockComponentProps {
    props: PriceBoxBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function PriceBoxBlock({ props, styles = {} }: PriceBoxBlockComponentProps) {
    const variant = (props.designVariant ?? '').trim();
    const isCardVariant = variant === 'card';
    const isTicket = variant === 'ticket';
    const isBanner = variant === 'banner';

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

    const framed = layout === 'card' || isCardVariant || isTicket || isBanner;

    const cardStyle: CSSProperties | undefined = framed
        ? {
              backgroundColor: props.cardBgColor || '#f8fafc',
              borderColor: props.cardBorderColor || '#e2e8f0',
              borderRadius: props.borderRadius || (isTicket ? '18px' : isBanner ? '12px' : '14px'),
          }
        : undefined;

    if (isBanner && cardStyle) {
        cardStyle.background = `linear-gradient(135deg, ${props.cardBgColor || '#f8fafc'} 0%, color-mix(in srgb, ${props.badgeBgColor || 'var(--lc-primary, #16a34a)'} 7%, ${props.cardBgColor || '#f8fafc'}) 100%)`;
    }

    const ticketMask: CSSProperties | undefined = isTicket
        ? {
              maskImage:
                  'radial-gradient(circle 9px at 50% 0%, transparent 9px, black 9.5px), radial-gradient(circle 9px at 50% 100%, transparent 9px, black 9.5px)',
              WebkitMaskImage:
                  'radial-gradient(circle 9px at 50% 0%, transparent 9px, black 9.5px), radial-gradient(circle 9px at 50% 100%, transparent 9px, black 9.5px)',
              maskComposite: 'intersect',
              WebkitMaskComposite: 'source-in',
          }
        : undefined;

    const tabularClass = variant ? 'tabular-nums' : '';
    const badgePillClass = variant ? 'rounded-full px-3.5 py-1.5 shadow-sm' : 'rounded-md px-3 py-1';

    const salePriceElement = props.salePrice ? (
        <span
            data-lc-el="sale-price"
            className={`font-extrabold leading-none tracking-tight ${tabularClass}`}
            style={{
                color: props.salePriceColor || '#dc2626',
                fontSize: props.salePriceFontSize || '36px',
            }}
        >
            {props.salePrice}
        </span>
    ) : null;

    const regularPriceElement = props.regularPrice ? (
        <span
            data-lc-el="regular-price"
            className={`text-lg font-medium line-through opacity-85 ${tabularClass}`}
            style={{ color: props.regularPriceColor || '#64748b' }}
        >
            {props.regularPrice}
        </span>
    ) : null;

    const badgeElement = props.discountBadge ? (
        <span
            data-lc-el="badge"
            className={`inline-flex items-center text-xs font-bold leading-snug shadow-xs ${badgePillClass}`}
            style={{
                backgroundColor: props.badgeBgColor || '#16a34a',
                color: props.badgeTextColor || '#ffffff',
            }}
        >
            {props.discountBadge}
        </span>
    ) : null;

    const noteElement =
        props.offerNote && variant ? (
            <p
                data-lc-el="note"
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-medium leading-relaxed"
                style={{
                    borderColor: props.cardBorderColor || '#e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                }}
            >
                <Truck className="w-3.5 h-3.5 shrink-0" style={{ color: props.badgeBgColor || '#16a34a' }} />
                <span data-lc-inline="offerNote">{props.offerNote}</span>
            </p>
        ) : props.offerNote ? (
            <p data-lc-inline="offerNote" data-lc-el="note" className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {props.offerNote}
            </p>
        ) : null;

    const priceRow = (
        <div
            className={`flex ${
                layout === 'stacked' && !isTicket && !isBanner
                    ? 'flex-col gap-1.5'
                    : 'flex-row flex-wrap items-center gap-3'
            } ${rowJustify}`}
        >
            {salePriceElement}
            {regularPriceElement}
            {badgeElement}
        </div>
    );

    return (
        <div
            style={wrapperStyle}
            className="lc-block-root lc-price-box w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0"
        >
            <div
                style={{ ...cardStyle, ...ticketMask }}
                className={`flex flex-col ${alignClasses} ${
                    framed ? 'border p-4 sm:p-5 shadow-xs' : ''
                } ${isTicket ? 'border-2 border-dashed shadow-sm' : ''} ${
                    isBanner
                        ? 'border-l-4 shadow-sm @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between @min-[640px]:gap-6'
                        : ''
                }`}
            >
                {isTicket ? (
                    <div className="flex flex-col @min-[640px]:flex-row @min-[640px]:items-center gap-4">
                        <div className="flex flex-row flex-wrap items-center gap-3">{priceRow}</div>
                        {noteElement && (
                            <>
                                <div aria-hidden="true" className="hidden @min-[640px]:block self-stretch border-l-2 border-dashed border-slate-300" />
                                <div className="@min-[640px]:flex-1">{noteElement}</div>
                            </>
                        )}
                    </div>
                ) : isBanner ? (
                    <>
                        <div className={align === 'center' ? 'text-center' : align === 'right' ? 'text-right @min-[640px]:text-right' : ''}>{priceRow}</div>
                        {noteElement && <div className="mt-2 @min-[640px]:mt-0 shrink-0">{noteElement}</div>}
                    </>
                ) : (
                    <>
                        {priceRow}
                        {noteElement}
                    </>
                )}
            </div>
        </div>
    );
}
