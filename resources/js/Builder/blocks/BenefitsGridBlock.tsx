import {
    Award,
    CheckCircle2,
    Clock,
    Flame,
    Headphones,
    HeartHandshake,
    Leaf,
    Lock,
    Package,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Star,
    ThumbsUp,
    Truck,
    Zap,
} from 'lucide-react';
import type { CSSProperties, ComponentType } from 'react';
import type { BenefitsGridBlockProps, BlockStyles } from '@/types/builder';

export interface BenefitsGridBlockComponentProps {
    props: BenefitsGridBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

const ICON_COMPONENTS: Record<string, ComponentType<{ className?: string; style?: CSSProperties }>> = {
    ShieldCheck,
    Truck,
    RotateCcw,
    Award,
    Clock,
    ThumbsUp,
    HeartHandshake,
    Sparkles,
    CheckCircle2,
    Zap,
    Star,
    Lock,
    Headphones,
    Package,
    Leaf,
    Flame,
};

export const BENEFIT_ICON_OPTIONS = Object.keys(ICON_COMPONENTS);

export function BenefitsGridBlock({ props, styles = {} }: BenefitsGridBlockComponentProps) {
    const variant = (props.designVariant ?? '').trim();
    const isBentoSoft = variant === 'bento-soft';
    const isAccentTop = variant === 'accent-top';
    const isGlass = variant === 'glass';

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

    const columns = props.columns || 3;
    const layout = props.layout || 'centered';
    const isIconLeft = layout === 'icon-left';
    const isMinimal = layout === 'minimal';

    const gridColsClass =
        columns === 4
            ? 'grid-cols-1 @min-[640px]:grid-cols-2 @min-[800px]:grid-cols-4'
            : columns === 2
              ? 'grid-cols-1 @min-[640px]:grid-cols-2'
              : 'grid-cols-1 @min-[768px]:grid-cols-3';

    const cardStyle: CSSProperties = isMinimal
        ? {}
        : {
              backgroundColor: isGlass ? 'rgba(255, 255, 255, 0.7)' : props.cardBgColor || '#ffffff',
              borderColor: isGlass ? 'rgba(255, 255, 255, 0.4)' : props.cardBorderColor || '#f1f5f9',
              ...(isAccentTop ? { borderTop: '3px solid var(--lc-primary, #16a34a)' } : {}),
          };

    const iconBoxStyle: CSSProperties = {
        backgroundColor: props.iconBgColor || undefined,
        color: props.iconColor || undefined,
    };

    const titleStyle: CSSProperties = {
        color: props.titleColor || undefined,
    };

    const textStyle: CSSProperties = {
        color: props.textColor || undefined,
    };

    const sectionTitleStyle: CSSProperties = {
        color: props.sectionTitleColor || undefined,
    };

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-12">
            <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {props.title && (
                    <div className="text-center mb-10">
                        <h2
                            data-lc-el="title"
                            style={sectionTitleStyle}
                            className="text-2xl @min-[640px]:text-3xl font-extrabold text-gray-900 tracking-tight"
                        >
                            {props.title}
                        </h2>
                    </div>
                )}

                <div className={`grid gap-6 ${gridColsClass}`}>
                    {props.items?.map((item) => {
                        const IconComp =
                            (item.icon && ICON_COMPONENTS[item.icon]) || Sparkles;

                        return (
                            <div
                                key={item.id}
                                data-lc-el="card"
                                style={cardStyle}
                                className={
                                    isMinimal
                                        ? 'p-4 flex flex-col items-center text-center'
                                        : isIconLeft
                                          ? `rounded-2xl p-5 border shadow-sm transition-shadow flex items-start gap-4 text-left ${isGlass ? 'bg-white/70 backdrop-blur-md border-white/40 hover:shadow-lg hover:-translate-y-1 duration-200' : isBentoSoft ? 'hover:shadow-md hover:-translate-y-1 duration-200' : 'hover:shadow-md'}`
                                          : `rounded-2xl p-6 border shadow-sm transition-shadow flex flex-col items-center text-center ${isGlass ? 'bg-white/70 backdrop-blur-md border-white/40 hover:shadow-lg hover:-translate-y-1 duration-200' : isBentoSoft ? 'hover:shadow-md hover:-translate-y-1 duration-200' : 'hover:shadow-md'}`
                                }
                            >
                                <div
                                    data-lc-el="icon"
                                    style={iconBoxStyle}
                                    className={`${
                                        isIconLeft ? 'p-3 shrink-0' : 'p-3.5 mb-4'
                                    } ${isBentoSoft || isGlass ? 'rounded-full ring-1' : 'rounded-2xl'} flex items-center justify-center ${
                                        !props.iconBgColor ? (isGlass ? 'bg-white/70 ring-white/60' : isBentoSoft ? 'bg-primary-50 ring-primary-200/60' : 'bg-primary-50') : ''
                                    } ${!props.iconColor ? 'text-primary-600' : ''}`}
                                >
                                    <IconComp className={isIconLeft ? 'w-6 h-6' : 'w-8 h-8'} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 data-lc-inline={`items:${item.id}:title`}
                                        data-lc-el="card-title"
                                        style={titleStyle}
                                        className="text-lg font-bold text-gray-900 mb-1.5"
                                    >
                                        {item.title}
                                    </h3>
                                    <p data-lc-inline={`items:${item.id}:description`}
                                        data-lc-el="card-text"
                                        style={textStyle}
                                        className="text-sm text-gray-600 leading-relaxed"
                                    >
                                        {item.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
