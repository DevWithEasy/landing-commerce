import { safeCtaTarget } from './ctaLinks';
import { ArrowRight, MessageCircle, Phone, ShoppingCart, Sparkles } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { BlockStyles, ButtonBlockProps } from '@/types/builder';

export interface ButtonBlockComponentProps {
    props: ButtonBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}



function renderButtonIcon(icon: ButtonBlockProps['icon']): ReactNode {
    switch (icon) {
        case 'arrow':
            return <ArrowRight className="w-4 h-4 shrink-0" />;
        case 'cart':
            return <ShoppingCart className="w-4 h-4 shrink-0" />;
        case 'phone':
            return <Phone className="w-4 h-4 shrink-0" />;
        case 'whatsapp':
            return <MessageCircle className="w-4 h-4 shrink-0" />;
        case 'sparkles':
            return <Sparkles className="w-4 h-4 shrink-0" />;
        default:
            return null;
    }
}

export function ButtonBlock({ props, styles = {}, isEditor = false }: ButtonBlockComponentProps) {
    const sizeClasses =
        {
            sm: 'px-4 py-2 text-sm',
            md: 'px-6 py-2.5 text-base',
            lg: 'px-8 py-3 text-lg font-semibold',
            xl: 'px-10 py-4 text-xl font-bold',
        }[props.size || 'lg'] || 'px-8 py-3 text-lg font-semibold';

    const containerAlign =
        {
            left: 'justify-start',
            center: 'justify-center',
            right: 'justify-end',
        }[props.align || 'center'] || 'justify-center';

    const widthClass = props.width === 'full' ? 'w-full' : 'inline-flex';
    const variant = props.variant || 'solid';
    const baseBg = props.backgroundColor || styles.buttonBgColor || 'var(--lc-primary, #16a34a)';
    const gradientEnd = props.gradientEndColor || `color-mix(in srgb, ${baseBg} 80%, #000000)`;
    const rawTextColor = props.textColor || styles.buttonTextColor || '#ffffff';
    const effectiveTextColor =
        variant === 'outline' && rawTextColor.toLowerCase() === '#ffffff' ? baseBg : rawTextColor;

    const btnStyle: CSSProperties = {
        backgroundColor: variant === 'solid' ? baseBg : 'transparent',
        backgroundImage:
            variant === 'gradient'
                ? `linear-gradient(135deg, ${baseBg}, ${gradientEnd})`
                : undefined,
        color: effectiveTextColor,
        borderColor: variant === 'outline' ? baseBg : undefined,
        borderWidth: variant === 'outline' ? '2px' : undefined,
        borderStyle: variant === 'outline' ? 'solid' : undefined,
        borderRadius: props.borderRadius || styles.buttonBorderRadius || '12px',
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        minHeight: styles.minHeight,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
    };

    const iconNode = renderButtonIcon(props.icon);
    const iconPosition = props.iconPosition || (props.icon === 'arrow' ? 'right' : 'left');
    const linkedProductId = Number(props.productId || 0);
    const href = safeCtaTarget(props.target?.trim() ? props.target : '#cod-checkout');

    const designVariant = (props.designVariant ?? '').trim();
    const isPillGlow = designVariant === 'pill-glow';
    const isSoftGlass = designVariant === 'soft-glass';
    const hasSheen = isPillGlow || isSoftGlass;

    if (isPillGlow) {
        btnStyle.borderRadius = !props.borderRadius || props.borderRadius === '12px' ? '9999px' : props.borderRadius;
        btnStyle.boxShadow = `0 0 22px color-mix(in srgb, ${baseBg} 45%, transparent)`;
    }
    if (isSoftGlass) {
        btnStyle.borderRadius = !props.borderRadius || props.borderRadius === '12px' ? '16px' : props.borderRadius;
        btnStyle.boxShadow = '0 8px 24px -10px rgba(2, 6, 23, 0.35)';
        btnStyle.borderStyle = 'solid';
        btnStyle.borderWidth = '1px';
        btnStyle.borderColor = 'rgba(255, 255, 255, 0.28)';
    }

    const handleProductOrderClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (isEditor || linkedProductId <= 0 || !href) return;

        window.dispatchEvent(
            new CustomEvent('landing-selection-updated', {
                detail: { productId: linkedProductId },
            })
        );

        if (href.startsWith('#')) {
            const targetEl = document.getElementById(href.slice(1));
            if (targetEl) {
                e.preventDefault();
                targetEl.scrollIntoView({ behavior: 'smooth' });
            }
        }
    };

    const innerContent = (
        <span className="inline-flex flex-col items-center justify-center leading-tight">
            <span className="inline-flex items-center justify-center gap-2">
                {iconNode && iconPosition === 'left' && iconNode}
                <span data-lc-inline="text">{props.text ?? 'Order Now'}</span>
                {iconNode && iconPosition === 'right' && iconNode}
            </span>
            {props.subText && (
                <span className="mt-0.5 text-[11px] font-medium opacity-90">{props.subText}</span>
            )}
        </span>
    );

    const sheenNode = hasSheen ? (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
    ) : null;

    const commonClasses = `lc-button ${sizeClasses} ${widthClass} items-center justify-center text-center font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 select-none transition-all duration-200 cursor-pointer ${
        hasSheen ? 'group relative overflow-hidden' : ''
    } ${props.pulseAnimation ? 'animate-pulse' : ''}`;

    return (
        <div
            className={`lc-block-root lc-button-wrapper flex ${containerAlign} my-2 w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0`}
        >
            {isEditor ? (
                <button type="button" style={btnStyle} data-lc-el="button" className={commonClasses}>
                    {sheenNode}
                    {innerContent}
                </button>
            ) : (
                <a
                    href={href || undefined}
                    aria-disabled={!href || undefined}
                    style={btnStyle}
                    data-lc-el="button"
                    data-lc-order-product-id={href && linkedProductId > 0 ? linkedProductId : undefined}
                    onClick={handleProductOrderClick}
                    className={commonClasses}
                >
                    {sheenNode}
                    {innerContent}
                </a>
            )}
        </div>
    );
}
