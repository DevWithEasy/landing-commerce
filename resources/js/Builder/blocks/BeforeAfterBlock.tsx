import { MoveHorizontal } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import type { BeforeAfterBlockProps, BlockStyles } from '@/types/builder';

export interface BeforeAfterBlockComponentProps {
    props: BeforeAfterBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function BeforeAfterBlock({ props, styles = {} }: BeforeAfterBlockComponentProps) {
    const initialPosition = Math.min(90, Math.max(10, Number(props.initialPosition ?? 50)));
    const [position, setPosition] = useState<number>(initialPosition);

    useEffect(() => {
        setPosition(initialPosition);
    }, [initialPosition]);

    const accentColor = props.accentColor || 'var(--lc-primary, #16a34a)';
    const beforeLabel = props.beforeLabel || 'আগে';
    const afterLabel = props.afterLabel || 'পরে';
    const aspectClass =
        props.aspectRatio === '4:3'
            ? 'aspect-4/3'
            : props.aspectRatio === '1:1'
              ? 'aspect-square'
              : 'aspect-video';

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
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
    };

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-10">
            <div className="max-w-5xl mx-auto px-4 @min-[640px]:px-6">
                {(props.title || props.subtitle) && (
                    <div className="text-center max-w-2xl mx-auto mb-8">
                        {props.title && (
                            <h2
                                data-lc-el="title"
                                className="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight"
                            >
                                {props.title}
                            </h2>
                        )}
                        {props.subtitle && (
                            <p
                                data-lc-el="subtitle"
                                className="mt-2 text-sm @min-[640px]:text-base text-slate-600"
                            >
                                {props.subtitle}
                            </p>
                        )}
                    </div>
                )}

                <div
                    data-lc-el="slider"
                    className={`relative w-full rounded-2xl overflow-hidden shadow-xl border border-slate-200 select-none bg-slate-900 ${aspectClass}`}
                >
                    {/* After Layer (Full Base) */}
                    {props.afterImageUrl ? (
                        <img
                            src={props.afterImageUrl}
                            alt={afterLabel}
                            draggable={false}
                            className="absolute inset-0 w-full h-full object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-end pr-6 @min-[640px]:pr-14 bg-gradient-to-br from-primary-50 to-primary-100 text-primary-900 font-bold text-sm @min-[640px]:text-base">
                            <span className="rounded-lg bg-white/80 px-3 py-1.5 shadow-xs">{afterLabel} (After)</span>
                        </div>
                    )}

                    {/* Before Layer (Clipped Overlay) */}
                    <div
                        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
                        className="absolute inset-0"
                    >
                        {props.beforeImageUrl ? (
                            <img
                                src={props.beforeImageUrl}
                                alt={beforeLabel}
                                draggable={false}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-start pl-6 @min-[640px]:pl-14 bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700 font-bold text-sm @min-[640px]:text-base">
                                <span className="rounded-lg bg-white/80 px-3 py-1.5 shadow-xs">{beforeLabel} (Before)</span>
                            </div>
                        )}
                    </div>

                    {/* Labels */}
                    <span
                        data-lc-el="before-label"
                        className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-slate-900/75 text-white text-xs font-bold backdrop-blur-xs pointer-events-none"
                    >
                        {beforeLabel}
                    </span>
                    <span
                        data-lc-el="after-label"
                        style={{ backgroundColor: accentColor }}
                        className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full text-white text-xs font-bold shadow-sm pointer-events-none"
                    >
                        {afterLabel}
                    </span>

                    {/* Divider Line & Handle */}
                    <div
                        aria-hidden="true"
                        style={{ left: `${position}%` }}
                        className="absolute inset-y-0 z-10 w-0.5 bg-white shadow-md pointer-events-none -translate-x-1/2"
                    >
                        <div
                            style={{ backgroundColor: accentColor }}
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-white shadow-lg ring-4 ring-white/80 flex items-center justify-center"
                        >
                            <MoveHorizontal className="w-5 h-5" />
                        </div>
                    </div>

                    {/* Accessible Range Slider */}
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={position}
                        aria-label={`${beforeLabel} / ${afterLabel} comparison slider`}
                        onChange={(e) => setPosition(Number(e.target.value))}
                        className="absolute inset-0 z-20 w-full h-full opacity-0 cursor-ew-resize m-0"
                    />
                </div>
            </div>
        </section>
    );
}
