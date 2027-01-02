import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { safeCtaTarget } from './ctaLinks';
import type { BlockStyles, FaqBlockProps } from '@/types/builder';

export interface FaqBlockComponentProps {
    props: FaqBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

export function FaqBlock({ props, styles = {} }: FaqBlockComponentProps) {
    const [openId, setOpenId] = useState<string | null>(props.items?.[0]?.id || null);
    const layout = props.layout === 'split' ? 'split' : props.layout === 'centered' ? 'centered' : '';
    const isSplit = layout === 'split';
    const isCentered = layout === 'centered';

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

    const toggleItem = (id: string) => {
        setOpenId((prev) => (prev === id ? null : id));
    };

    const helpTarget = safeCtaTarget(props.helpCardButtonTarget?.trim() ? props.helpCardButtonTarget : '#');

    const faqList = (
        <div className="space-y-3">
            {props.items?.map((item) => {
                const isOpen = openId === item.id;

                return (
                    <div
                        key={item.id}
                        data-lc-el="item"
                        className={`bg-white rounded-xl border overflow-hidden transition-all ${
                            isCentered && isOpen
                                ? 'border-primary-200 ring-1 ring-primary-100 shadow-sm bg-primary-50/30'
                                : 'border-slate-200 shadow-xs'
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() => toggleItem(item.id)}
                            data-lc-el="question"
                            className="w-full px-5 py-4 text-left font-bold text-sm @min-[640px]:text-base text-slate-900 flex items-center justify-between hover:bg-slate-50 transition-colors"
                        >
                            <span data-lc-inline={`items:${item.id}:question`}>{item.question}</span>
                            {isCentered ? (
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                                        isOpen ? 'bg-primary-100 text-primary-600' : 'bg-slate-100 text-slate-400'
                                    }`}
                                >
                                    <ChevronDown
                                        className={`w-4 h-4 transform transition-transform duration-200 ${
                                            isOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </span>
                            ) : (
                                <ChevronDown
                                    className={`w-5 h-5 text-slate-400 transform transition-transform duration-200 ${
                                        isOpen ? 'rotate-180 text-primary-600' : ''
                                    }`}
                                />
                            )}
                        </button>

                        {isOpen && (
                            <div data-lc-inline={`items:${item.id}:answer`}
                                data-lc-el="answer"
                                className="px-5 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100"
                            >
                                {item.answer}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );

    const headerBlock = (
        <div className={isSplit ? 'mb-6' : 'text-center mb-8'}>
            {isSplit ? (
                props.eyebrowText ? (
                    <div
                        data-lc-el="eyebrow"
                        className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] mb-3"
                        style={{ backgroundColor: 'color-mix(in srgb, var(--lc-primary, #16a34a) 12%, transparent)', color: 'var(--lc-primary, #16a34a)' }}
                    >
                        <span>{props.eyebrowText}</span>
                    </div>
                ) : null
            ) : (
                <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mx-auto mb-3">
                    <HelpCircle className="w-5 h-5" />
                </div>
            )}
            <h2
                data-lc-el="title"
                className={`font-extrabold text-slate-900 tracking-tight ${isSplit ? 'text-2xl @min-[640px]:text-3xl text-left' : 'text-2xl @min-[640px]:text-3xl'}`}
            >
                {props.title}
            </h2>
            {isSplit && props.subtitle && (
                <p data-lc-el="subtitle" className="mt-2 text-sm @min-[640px]:text-base text-slate-600">
                    {props.subtitle}
                </p>
            )}
        </div>
    );

    const helpCard = isSplit ? (
        <div data-lc-el="help-card" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-1 ring-primary-200/60">
                    <MessageCircle className="w-4 h-4" />
                </span>
                <h3 className="font-bold text-sm text-slate-900">{props.helpCardTitle || 'Need more help?'}</h3>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                {props.helpCardText || 'Chat with us on WhatsApp and we will be happy to help.'}
            </p>
            {props.helpCardButtonText && (
                <a
                    href={helpTarget || undefined}
                    aria-disabled={!helpTarget || undefined}
                    data-lc-el="help-button"
                    className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700 transition-colors"
                >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{props.helpCardButtonText}</span>
                </a>
            )}
        </div>
    ) : null;

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-12">
            {isSplit ? (
                <div className="w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-5 lg:sticky lg:top-6 self-start">
                            {headerBlock}
                            {helpCard}
                        </div>
                        <div className="lg:col-span-7">{faqList}</div>
                    </div>
                </div>
            ) : (
                <div className="w-full max-w-3xl mx-auto px-4 @min-[640px]:px-6 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
                    {props.title && headerBlock}
                    {faqList}
                </div>
            )}
        </section>
    );
}
