import { Clock, MessageCircle, Phone } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { BlockStyles, WhatsAppCallCtaBlockProps } from '@/types/builder';

export interface WhatsAppCallCtaBlockComponentProps {
    props: WhatsAppCallCtaBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function sanitizeTelHref(raw: string | undefined): string {
    const cleaned = (raw || '').replace(/[^0-9+]/g, '');
    return cleaned ? `tel:${cleaned}` : '#';
}

function buildWhatsappHref(rawNumber: string | undefined, rawMessage: string | undefined): string {
    const digits = (rawNumber || '').replace(/[^0-9]/g, '');
    if (!digits) return '#';
    const msg = (rawMessage || '').trim();
    return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
}

export function WhatsAppCallCtaBlock({
    props,
    styles = {},
    isEditor = false,
}: WhatsAppCallCtaBlockComponentProps) {
    const layout = props.layout || 'card';
    const bgColor = props.bgColor || '#f0fdf4';
    const borderColor = props.borderColor || '#bbf7d0';
    const titleColor = props.titleColor || '#0f172a';
    const callBg = props.callButtonBgColor || '#0f172a';
    const waBg = props.whatsappButtonBgColor || '#16a34a';

    const hasPhone = Boolean((props.phoneNumber || '').replace(/[^0-9+]/g, ''));
    const hasWhatsapp = Boolean((props.whatsappNumber || '').replace(/[^0-9]/g, ''));
    const telHref = sanitizeTelHref(props.phoneNumber);
    const waHref = buildWhatsappHref(props.whatsappNumber, props.whatsappMessage);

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

    const actionButtons = (
        <div className="flex flex-wrap items-center justify-center gap-3">
            {hasPhone &&
                (isEditor ? (
                    <button
                        type="button"
                        data-lc-el="call-button"
                        style={{ backgroundColor: callBg, color: '#ffffff' }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 transition cursor-pointer"
                    >
                        <Phone className="w-4 h-4 shrink-0" />
                        <span>{props.callButtonLabel || props.phoneNumber || 'কল করুন'}</span>
                    </button>
                ) : (
                    <a
                        href={telHref}
                        data-lc-el="call-button"
                        style={{ backgroundColor: callBg, color: '#ffffff' }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 hover:-translate-y-0.5 transition"
                    >
                        <Phone className="w-4 h-4 shrink-0" />
                        <span>{props.callButtonLabel || props.phoneNumber || 'কল করুন'}</span>
                    </a>
                ))}

            {hasWhatsapp &&
                (isEditor ? (
                    <button
                        type="button"
                        data-lc-el="whatsapp-button"
                        style={{ backgroundColor: waBg, color: '#ffffff' }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 transition cursor-pointer"
                    >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>{props.whatsappButtonLabel || 'WhatsApp-এ মেসেজ দিন'}</span>
                    </button>
                ) : (
                    <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-lc-el="whatsapp-button"
                        style={{ backgroundColor: waBg, color: '#ffffff' }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 hover:-translate-y-0.5 transition"
                    >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>{props.whatsappButtonLabel || 'WhatsApp-এ মেসেজ দিন'}</span>
                    </a>
                ))}
        </div>
    );

    if (layout === 'compact') {
        return (
            <section style={inlineStyles} className="lc-block-root w-full py-6">
                <div className="max-w-5xl mx-auto px-4 @min-[640px]:px-6">
                    <div
                        data-lc-el="card"
                        style={{ backgroundColor: bgColor, borderColor }}
                        className="rounded-2xl border px-5 py-4 flex flex-col @min-[768px]:flex-row items-center justify-between gap-4 shadow-xs"
                    >
                        <div className="text-center @min-[768px]:text-left">
                            <p
                                data-lc-el="title"
                                style={{ color: titleColor }}
                                className="text-base font-extrabold"
                            >
                                {props.headline || 'সরাসরি কল বা WhatsApp-এ অর্ডার করুন'}
                            </p>
                            {props.availabilityNote && (
                                <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                                    <Clock className="w-3.5 h-3.5 shrink-0" />
                                    <span>{props.availabilityNote}</span>
                                </p>
                            )}
                        </div>
                        {actionButtons}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-10">
            <div className="max-w-4xl mx-auto px-4 @min-[640px]:px-6">
                <div
                    data-lc-el="card"
                    style={{ backgroundColor: bgColor, borderColor }}
                    className="rounded-3xl border-2 p-6 @min-[640px]:p-8 text-center shadow-sm"
                >
                    <h3
                        data-lc-el="title"
                        style={{ color: titleColor }}
                        className="text-xl @min-[640px]:text-2xl font-extrabold tracking-tight"
                    >
                        {props.headline || 'অর্ডার করতে বা যেকোনো প্রশ্নে সরাসরি কথা বলুন'}
                    </h3>

                    {props.subtitle && (
                        <p
                            data-lc-el="subtitle"
                            className="mt-2 text-sm @min-[640px]:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed"
                        >
                            {props.subtitle}
                        </p>
                    )}

                    <div className="mt-6">{actionButtons}</div>

                    {props.availabilityNote && (
                        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{props.availabilityNote}</span>
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
