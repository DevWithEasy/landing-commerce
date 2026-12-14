import { ArrowRight, MessageCircle, Phone, ShoppingCart, Sparkles } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { BlockStyles, ButtonBlockProps } from '@/types/builder';

export interface ButtonBlockComponentProps {
    props: ButtonBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function sanitizeHref(raw: string | undefined, fallback: string): string {
    const value = (raw || '').trim();
    if (!value) {
        return fallback;
    }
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
    const baseBg = props.backgroundColor || styles.buttonBgColor || '#16a34a';
    const gradientEnd = props.gradientEndColor || '#059669';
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
    const href = sanitizeHref(props.target, '#cod-checkout');

    const handleProductOrderClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (isEditor || linkedProductId <= 0) return;

        window.dispatchEvent(
            new CustomEvent('landing-selection-updated', {
                detail: { productId: linkedProductId },
            })
        );

        if (href.startsWith('#')) {
            const targetEl = document.getElementById(href.slice(1)) || document.getElementById('cod-checkout');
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
                <span>{props.text || 'Order Now — Cash on Delivery'}</span>
                {iconNode && iconPosition === 'right' && iconNode}
            </span>
            {props.subText && (
                <span className="mt-0.5 text-[11px] font-medium opacity-90">{props.subText}</span>
            )}
        </span>
    );

    const commonClasses = `lc-button ${sizeClasses} ${widthClass} items-center justify-center text-center font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 select-none transition-all duration-200 cursor-pointer ${
        props.pulseAnimation ? 'animate-pulse' : ''
    }`;

    return (
        <div
            className={`lc-block-root lc-button-wrapper flex ${containerAlign} my-2 w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0`}
        >
            {isEditor ? (
                <button type="button" style={btnStyle} data-lc-el="button" className={commonClasses}>
                    {innerContent}
                </button>
            ) : (
                <a
                    href={href}
                    style={btnStyle}
                    data-lc-el="button"
                    data-lc-order-product-id={linkedProductId > 0 ? linkedProductId : undefined}
                    onClick={handleProductOrderClick}
                    className={commonClasses}
                >
                    {innerContent}
                </a>
            )}
        </div>
    );
}
