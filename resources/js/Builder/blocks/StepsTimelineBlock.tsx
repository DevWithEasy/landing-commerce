import type { CSSProperties } from 'react';
import type { BlockStyles, StepsTimelineBlockProps } from '@/types/builder';

export interface StepsTimelineBlockComponentProps {
    props: StepsTimelineBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function StepsTimelineBlock({ props, styles = {} }: StepsTimelineBlockComponentProps) {
    const layout = props.layout || 'horizontal';
    const accentColor = props.accentColor || 'var(--lc-primary, #16a34a)';
    const cardBgColor = props.cardBgColor || '#ffffff';
    const cardBorderColor = props.cardBorderColor || '#e2e8f0';
    const titleColor = props.titleColor || '#0f172a';
    const textColor = props.textColor || '#475569';
    const steps = Array.isArray(props.steps) ? props.steps : [];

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

    const gridColsClass =
        steps.length <= 2
            ? 'grid-cols-1 @min-[640px]:grid-cols-2'
            : steps.length === 3
              ? 'grid-cols-1 @min-[768px]:grid-cols-3'
              : 'grid-cols-1 @min-[640px]:grid-cols-2 @min-[900px]:grid-cols-4';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-12">
            <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {(props.title || props.subtitle) && (
                    <div className="text-center max-w-2xl mx-auto mb-10">
                        {props.title && (
                            <h2
                                data-lc-el="title"
                                style={{ color: titleColor }}
                                className="text-2xl @min-[640px]:text-3xl font-extrabold tracking-tight"
                            >
                                {props.title}
                            </h2>
                        )}
                        {props.subtitle && (
                            <p
                                data-lc-el="subtitle"
                                style={{ color: textColor }}
                                className="mt-2.5 text-sm @min-[640px]:text-base leading-relaxed"
                            >
                                {props.subtitle}
                            </p>
                        )}
                    </div>
                )}

                {layout === 'vertical' ? (
                    <div className="max-w-3xl mx-auto relative">
                        <div
                            aria-hidden="true"
                            style={{ backgroundImage: `linear-gradient(180deg, ${accentColor}44, ${cardBorderColor})` }}
                            className="absolute left-5 top-5 bottom-5 w-0.5 rounded-full"
                        />
                        <div className="space-y-5">
                            {steps.map((step, index) => (
                                <div key={step.id || index} className="relative flex items-start gap-4">
                                    <div
                                        data-lc-el="step-number"
                                        style={{ backgroundColor: accentColor, color: '#ffffff' }}
                                        className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm shadow-md shrink-0"
                                    >
                                        {index + 1}
                                    </div>
                                    <div
                                        data-lc-el="card"
                                        style={{
                                            backgroundColor: cardBgColor,
                                            borderColor: cardBorderColor,
                                        }}
                                        className="relative flex-1 rounded-2xl border p-5 shadow-xs overflow-hidden"
                                    >
                                        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-3 text-4xl font-black leading-none select-none" style={{ color: accentColor, opacity: 0.07 }}>
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        {step.badge && (
                                            <span data-lc-inline={`steps:${step.id}:badge`}
                                                style={{
                                                    color: accentColor,
                                                    backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                                                }}
                                                className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2"
                                            >
                                                {step.badge}
                                            </span>
                                        )}
                                        <h3 data-lc-inline={`steps:${step.id}:title`}
                                            style={{ color: titleColor }}
                                            className="text-base font-bold leading-snug"
                                        >
                                            {step.title}
                                        </h3>
                                        {step.description && (
                                            <p data-lc-inline={`steps:${step.id}:description`}
                                                style={{ color: textColor }}
                                                className="mt-1.5 text-sm leading-relaxed"
                                            >
                                                {step.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : layout === 'cards' ? (
                    <div className={`grid gap-5 ${gridColsClass}`}>
                        {steps.map((step, index) => (
                            <div
                                key={step.id || index}
                                data-lc-el="card"
                                style={{
                                    backgroundColor: cardBgColor,
                                    borderColor: cardBorderColor,
                                    borderTopColor: accentColor,
                                }}
                                className="relative overflow-hidden rounded-2xl border border-t-4 p-6 shadow-sm flex flex-col"
                            >
                                <span aria-hidden="true" className="pointer-events-none absolute top-2 right-3 text-5xl font-black leading-none select-none" style={{ color: accentColor, opacity: 0.07 }}>
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <span data-lc-inline={`steps:${step.id}:badge`}
                                        data-lc-el="step-number"
                                        style={{
                                            color: accentColor,
                                            backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                                        }}
                                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold"
                                    >
                                        {step.badge || `Step ${String(index + 1).padStart(2, '0')}`}
                                    </span>
                                    <span
                                        style={{ color: accentColor }}
                                        className="text-xl font-black opacity-20 select-none"
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                </div>
                                <h3 data-lc-inline={`steps:${step.id}:title`}
                                    style={{ color: titleColor }}
                                    className="text-base font-bold mb-1.5"
                                >
                                    {step.title}
                                </h3>
                                {step.description && (
                                    <p data-lc-inline={`steps:${step.id}:description`}
                                        style={{ color: textColor }}
                                        className="text-sm leading-relaxed"
                                    >
                                        {step.description}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={`grid gap-6 ${gridColsClass}`}>
                        {steps.map((step, index) => (
                            <div
                                key={step.id || index}
                                data-lc-el="card"
                                className="relative flex flex-col items-center text-center px-2"
                            >
                                <span aria-hidden="true" className="pointer-events-none absolute top-2 right-3 text-5xl font-black leading-none select-none" style={{ color: accentColor, opacity: 0.07 }}>
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                {index < steps.length - 1 && (
                                    <div
                                        aria-hidden="true"
                                        style={{ backgroundImage: `linear-gradient(90deg, ${accentColor}44, ${cardBorderColor}, ${accentColor}44)` }}
                                        className="hidden @min-[900px]:block absolute top-6 left-[calc(50%+28px)] w-[calc(100%-32px)] h-0.5 rounded-full"
                                    />
                                )}
                                <div
                                    data-lc-el="step-number"
                                    style={{ backgroundColor: accentColor, color: '#ffffff' }}
                                    className="relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-lg shadow-md mb-4"
                                >
                                    {index + 1}
                                </div>
                                {step.badge && (
                                    <span data-lc-inline={`steps:${step.id}:badge`}
                                        style={{
                                            color: accentColor,
                                            backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                                        }}
                                        className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2"
                                    >
                                        {step.badge}
                                    </span>
                                )}
                                <h3 data-lc-inline={`steps:${step.id}:title`}
                                    style={{ color: titleColor }}
                                    className="text-base font-bold mb-1.5"
                                >
                                    {step.title}
                                </h3>
                                {step.description && (
                                    <p data-lc-inline={`steps:${step.id}:description`}
                                        style={{ color: textColor }}
                                        className="text-sm leading-relaxed max-w-xs"
                                    >
                                        {step.description}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
