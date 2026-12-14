import type { CSSProperties } from 'react';
import type { BlockStyles, DividerBlockProps } from '@/types/builder';

export interface DividerBlockComponentProps {
    props: DividerBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function DividerBlock({
    props,
    styles = {},
    isEditor = false,
}: DividerBlockComponentProps) {
    const lineStyle = props.lineStyle || 'solid';
    const color = props.color || '#e2e8f0';
    const thickness = Math.min(8, Math.max(1, Number(props.thickness ?? 1)));
    const widthPercent = Math.min(100, Math.max(10, Number(props.widthPercent ?? 100)));
    const spacingY = Math.min(120, Math.max(4, Number(props.spacingY ?? 24)));
    const align = props.align || 'center';
    const label = (props.label || '').trim();
    const labelColor = props.labelColor || '#64748b';

    const justifyClass =
        align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';

    const wrapperStyle: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        paddingTop: styles.paddingTop || `${spacingY}px`,
        paddingBottom: styles.paddingBottom || `${spacingY}px`,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
    };

    const renderLine = () => {
        if (lineStyle === 'gradient') {
            return (
                <div
                    data-lc-el="line"
                    style={{
                        height: `${thickness}px`,
                        backgroundImage: `linear-gradient(90deg, transparent, ${color}, transparent)`,
                    }}
                    className="flex-1 w-full rounded-full"
                />
            );
        }

        return (
            <div
                data-lc-el="line"
                style={{
                    borderTopWidth: `${thickness}px`,
                    borderTopStyle: lineStyle === 'none' ? 'solid' : lineStyle,
                    borderTopColor: color,
                }}
                className="flex-1 w-full"
            />
        );
    };

    return (
        <div
            style={wrapperStyle}
            className="lc-block-root w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0"
        >
            {lineStyle === 'none' ? (
                <div
                    aria-hidden="true"
                    className={
                        isEditor
                            ? 'w-full border border-dashed border-slate-200/80 rounded py-0.5 text-center text-[10px] font-medium text-slate-400 select-none'
                            : 'w-full'
                    }
                >
                    {isEditor ? `Spacer (${spacingY * 2}px)` : null}
                </div>
            ) : (
                <div className={`w-full flex items-center ${justifyClass}`}>
                    <div
                        style={{ width: `${widthPercent}%` }}
                        className="flex items-center gap-3"
                    >
                        {renderLine()}
                        {label && (
                            <>
                                <span
                                    data-lc-el="label"
                                    style={{ color: labelColor }}
                                    className="text-xs font-semibold uppercase tracking-wider shrink-0 px-1"
                                >
                                    {label}
                                </span>
                                {renderLine()}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
