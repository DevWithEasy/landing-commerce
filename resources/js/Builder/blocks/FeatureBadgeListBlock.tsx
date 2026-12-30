import { Check, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, FeatureBadgeListBlockProps } from '@/types/builder';

export interface FeatureBadgeListBlockComponentProps {
    props: FeatureBadgeListBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function FeatureBadgeListBlock({
    props,
    styles = {},
}: FeatureBadgeListBlockComponentProps) {
    const items = Array.isArray(props.items) ? props.items : [];
    const layout = props.layout || 'vertical';
    const iconType = props.iconType || 'check';
    const pillStyle = props.pillStyle || 'none';
    const iconColor = props.iconColor || 'var(--lc-primary, #16a34a)';
    const textColor = props.textColor || '#1e293b';
    const pillBgColor = props.pillBgColor || 'var(--lc-primary-soft, #f0fdf4)';
    const fontSize = props.fontSize || '15px';
    const gap = props.gap || '10px';

    const listClass = {
        vertical: 'flex flex-col',
        horizontal: 'flex flex-row flex-wrap items-center',
        'grid-2': 'grid grid-cols-1 @min-[500px]:grid-cols-2',
    }[layout];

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

    const renderIcon = () => {
        const iconStyle: CSSProperties = { color: iconColor };
        switch (iconType) {
            case 'shield':
                return <ShieldCheck className="w-4 h-4 shrink-0" style={iconStyle} />;
            case 'truck':
                return <Truck className="w-4 h-4 shrink-0" style={iconStyle} />;
            case 'star':
                return <Star className="w-4 h-4 shrink-0 fill-current" style={iconStyle} />;
            case 'sparkles':
                return <Sparkles className="w-4 h-4 shrink-0" style={iconStyle} />;
            default:
                return <Check className="w-4 h-4 shrink-0 stroke-[2.75]" style={iconStyle} />;
        }
    };

    return (
        <div
            style={wrapperStyle}
            className="lc-block-root lc-feature-badges relative isolate overflow-hidden w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0"
        >
            <ul className={`list-none p-0 m-0 ${listClass}`} style={{ gap }}>
                {items.map((item) => (
                    <li
                        key={item.id}
                        data-lc-el="item"
                        className={`inline-flex items-center gap-2 ${
                            pillStyle === 'soft'
                                ? 'px-3 py-1.5 rounded-full'
                                : pillStyle === 'bordered'
                                  ? 'px-3 py-1.5 rounded-xl border border-slate-200'
                                  : ''
                        }`}
                        style={{
                            color: textColor,
                            fontSize,
                            backgroundColor: pillStyle !== 'none' ? pillBgColor : undefined,
                        }}
                    >
                        {renderIcon()}
                        <span data-lc-inline={`items:${item.id}:text`} className="font-medium leading-snug">{item.text}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
