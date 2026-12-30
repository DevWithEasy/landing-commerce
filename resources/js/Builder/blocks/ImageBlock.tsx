import { ImageIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, ImageBlockProps } from '@/types/builder';

export interface ImageBlockComponentProps {
    props: ImageBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function ImageBlock({ props, styles = {} }: ImageBlockComponentProps) {
    const figureStyle: CSSProperties = {
        backgroundColor: props.imageUrl ? styles.backgroundColor : undefined,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom || '8px',
        minHeight: styles.minHeight,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
    };
    const ratio = ['1/1', '4/3', '16/9'].includes(props.aspectRatio || '') ? props.aspectRatio : undefined;
    // The saved width and corners belong to the picture, so alignment has room to work.
    const frameStyle: CSSProperties = { maxWidth: styles.maxWidth || '100%', width: ratio ? '100%' : undefined };
    const imageStyle: CSSProperties = {
        borderRadius: styles.borderRadius || '8px',
        ...(ratio ? { width: '100%', aspectRatio: ratio, objectFit: 'cover' } : {}),
    };

    const alignClass = {
        left: 'items-start',
        center: 'items-center',
        right: 'items-end',
    }[props.align || 'center'] || 'items-center';

    return (
        <figure style={figureStyle} className={`lc-block-root lc-image flex flex-col ${alignClass} my-2 w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0`}>
            {props.imageUrl ? (
                <div className="lc-image-frame" style={frameStyle}>
                    <img
                        src={props.imageUrl}
                        alt={props.altText || ''}
                        data-lc-el="image"
                        style={imageStyle}
                        className="max-w-full h-auto object-contain shadow-xs"
                    />
                    {props.caption && (
                        <figcaption
                            data-lc-el="caption"
                            className="mt-2 text-center text-xs text-gray-500"
                        >
                            {props.caption}
                        </figcaption>
                    )}
                </div>
            ) : (
                <div
                    style={{
                        minHeight: styles.minHeight || '300px',
                        borderRadius: styles.borderRadius || '16px',
                        backgroundColor: styles.backgroundColor || '#e2e8f0',
                    }}
                    className="w-full border border-slate-300/70 flex flex-col items-center justify-center p-6 text-slate-500 transition-colors"
                >
                    <ImageIcon className="w-10 h-10 mb-2 opacity-60" />
                    <span className="text-xs font-semibold text-slate-600">
                        {props.altText || 'এখানে ছবি যোগ করুন'}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-1">
                        ডান পাশের প্যানেল থেকে ছবি দিন। ছবি না দিলে ক্রেতা এই অংশ দেখবেন না।
                    </span>
                </div>
            )}
        </figure>
    );
}
