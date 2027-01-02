import { ArrowRight, Flame, Gift, Sparkles, Tag, Truck } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { AnnouncementBarBlockProps, BlockStyles } from '@/types/builder';

export interface AnnouncementBarBlockComponentProps {
    props: AnnouncementBarBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function sanitizeHref(raw: string | undefined, fallback: string): string {
    const value = (raw || '').trim();
    if (!value) return fallback;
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

function renderAnnouncementIcon(icon: AnnouncementBarBlockProps['icon']): ReactNode {
    switch (icon) {
        case 'sparkles':
            return <Sparkles className="w-5 h-5 shrink-0 opacity-95" />;
        case 'truck':
            return <Truck className="w-5 h-5 shrink-0 opacity-95" />;
        case 'flame':
            return <Flame className="w-5 h-5 shrink-0 opacity-95" />;
        case 'tag':
            return <Tag className="w-5 h-5 shrink-0 opacity-95" />;
        case 'gift':
            return <Gift className="w-5 h-5 shrink-0 opacity-95" />;
        default:
            return null;
    }
}

export function AnnouncementBarBlock({
    props,
    styles = {},
    isEditor = false,
}: AnnouncementBarBlockComponentProps) {
    const bgColor = props.backgroundColor || '#0f172a';
    const textColor = props.textColor || '#ffffff';
    const badgeBg = props.badgeBgColor || 'var(--lc-primary, #16a34a)';
    const badgeText = props.badgeTextColor || '#ffffff';

    const inlineStyles: CSSProperties = {
        ...(styles.background
            ? { background: styles.background }
            : { backgroundColor: styles.backgroundColor || bgColor }),
        color: styles.color || textColor,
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

    const alignClass =
        props.align === 'left'
            ? 'justify-start text-left'
            : props.align === 'right'
              ? 'justify-end text-right'
              : 'justify-center text-center';

    const iconNode = renderAnnouncementIcon(props.icon);
    const linkHref = sanitizeHref(props.linkUrl, '#cod-checkout');

    return (
        <div
            style={inlineStyles}
            className="lc-block-root lc-ann-shine w-full py-2.5 px-4 transition-colors"
        >
            <div
                className={`max-w-7xl mx-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 ${alignClass}`}
                style={{ fontSize: props.fontSize || '13px' }}
            >
                {props.badgeText && (
                    <span data-lc-inline="badgeText"
                        data-lc-el="badge"
                        style={{ backgroundColor: badgeBg, color: badgeText }}
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider shrink-0"
                    >
                        {props.badgeText}
                    </span>
                )}

                <span
                    data-lc-el="message"
                    className="inline-flex items-center gap-2 font-semibold leading-snug"
                >
                    {iconNode}
                    <span data-lc-inline="message">
                        {props.message ||
                            'সারাদেশে ফ্রি ডেলিভারি • হাতে পেয়ে চেক করে মূল্য পরিশোধ করুন!'}
                    </span>
                </span>

                {props.linkText &&
                    (isEditor ? (
                        <span
                            data-lc-el="link"
                            className="inline-flex items-center gap-1 font-bold underline decoration-2 underline-offset-4 opacity-95 cursor-pointer shrink-0"
                        >
                            <span data-lc-inline="linkText">{props.linkText}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                    ) : (
                        <a
                            href={linkHref}
                            data-lc-el="link"
                            className="inline-flex items-center gap-1 font-bold underline decoration-2 underline-offset-4 opacity-95 hover:opacity-100 shrink-0"
                        >
                            <span data-lc-inline="linkText">{props.linkText}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                    ))}
            </div>
        </div>
    );
}
