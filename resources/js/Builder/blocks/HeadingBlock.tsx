import type { CSSProperties, JSX } from 'react';
import type { BlockStyles, HeadingBlockProps } from '@/types/builder';

export interface HeadingBlockComponentProps {
    props: HeadingBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function HeadingBlock({ props, styles = {}, isEditor }: HeadingBlockComponentProps) {
    const allowedTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
    type ValidTag = (typeof allowedTags)[number];
    const rawTag = (props.tag?.toLowerCase() || 'h2') as ValidTag;
    const Tag: keyof JSX.IntrinsicElements = allowedTags.includes(rawTag) ? rawTag : 'h2';

    const isAutoWidth = styles.width === 'auto';

    const inlineStyles: CSSProperties = {
        color: styles.color || props.color,
        fontSize: styles.fontSize || props.fontSize,
        fontWeight: styles.fontWeight || props.fontWeight,
        fontStyle: styles.fontStyle,
        textDecoration: styles.textDecoration,
        textAlign: props.align || styles.textAlign || 'left',
        margin: styles.margin,
        marginTop: styles.marginTop,
        marginBottom: styles.margin ? undefined : (styles.marginBottom ?? '8px'),
        minHeight: styles.minHeight,
        padding: styles.padding,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        backgroundColor: styles.backgroundColor,
        borderRadius: styles.borderRadius,
        width: styles.width,
    };

    const alignClass = {
        left: 'text-left',
        center: 'text-center',
        right: 'text-right',
    }[props.align || 'left'] || 'text-left';

    return (
        <div
            className={
                isAutoWidth
                    ? 'inline-block w-auto'
                    : 'w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0 [.lc-row-container_&]:w-auto [.lc-row-container_&]:mx-0'
            }
        >
            <Tag
                style={inlineStyles}
                data-lc-el="title"
                className={`lc-block-root lc-heading ${isEditor ? 'min-h-[1em]' : ''} font-bold tracking-tight ${alignClass} break-words ${isAutoWidth ? 'w-auto' : 'w-full [.lc-row-container_&]:w-auto'}`}
            >
                {props.text ?? ''}
            </Tag>
        </div>
    );
}
