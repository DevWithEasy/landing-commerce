import type { CSSProperties } from 'react';
import type { BlockStyles, TextBlockProps } from '@/types/builder';

export interface TextBlockComponentProps {
    props: TextBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function TextBlock({ props, styles = {} }: TextBlockComponentProps) {
    const isAutoWidth = styles.width === 'auto';

    const inlineStyles: CSSProperties = {
        color: styles.color || props.color,
        fontSize: styles.fontSize || props.fontSize,
        fontWeight: styles.fontWeight,
        fontStyle: styles.fontStyle,
        textDecoration: styles.textDecoration,
        lineHeight: styles.lineHeight || props.lineHeight || '1.6',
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
        justify: 'text-justify',
    }[props.align || 'left'] || 'text-left';

    return (
        <div
            className={
                isAutoWidth
                    ? 'inline-block w-auto'
                    : 'w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0 [.lc-row-container_&]:w-auto [.lc-row-container_&]:mx-0'
            }
        >
            <div
                style={inlineStyles}
                data-lc-el="text"
                className={`lc-block-root lc-text text-base ${alignClass} whitespace-pre-line break-words ${isAutoWidth ? 'w-auto' : 'w-full [.lc-row-container_&]:w-auto'}`}
            >
                {props.content || 'Write your paragraph or product description here.'}
            </div>
        </div>
    );
}
