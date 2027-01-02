import { safeContactPhone } from './businessContactLinks';
import { whatsappTarget } from './ctaLinks';
import { Mail, MessageCircle, MessageSquare, Phone, Send, X } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useBuilderStore } from '../stores/useBuilderStore';
import { resolveEffectivePagePrimaryColor } from '../styleSystem';
import type { BlockStyles, FloatingChatBlockProps } from '@/types/builder';

export interface FloatingChatBlockComponentProps {
    props: FloatingChatBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

interface ChatChannelItem {
    key: string;
    label: string;
    sublabel: string;
    href: string;
    bgColor: string;
    icon: 'phone' | 'whatsapp' | 'messenger' | 'telegram' | 'email';
}

function buildMessengerUrl(raw: string): string {
    const clean = raw.trim();
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean)) return clean;
    const handle = clean.replace(/^@/, '').replace(/^(?:m\.me\/|fb\.com\/|facebook\.com\/)/i, '');
    return handle ? `https://m.me/${encodeURIComponent(handle)}` : '';
}

function buildTelegramUrl(raw: string): string {
    const clean = raw.trim();
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean)) return clean;
    const handle = clean.replace(/^@/, '').replace(/^t\.me\//i, '');
    return handle ? `https://t.me/${encodeURIComponent(handle)}` : '';
}

export function FloatingChatBlock({
    props,
    styles = {},
    isEditor = false,
}: FloatingChatBlockComponentProps) {
    const pageSettings = useBuilderStore((state) => state.ast.settings);
    const themePrimaryColor = useBuilderStore((state) => state.themePrimaryColor);
    const [isOpen, setIsOpen] = useState<boolean>(Boolean(props.defaultOpen) || isEditor);

    const isLeft = props.position === 'bottom-left';
    const primaryColor =
        props.primaryColor || resolveEffectivePagePrimaryColor(pageSettings, themePrimaryColor);
    const buttonLabel = (props.buttonLabel ?? 'কথা বলুন').trim();
    const greetingTitle = props.greetingTitle || 'সাহায্য প্রয়োজন?';
    const greetingSubtitle =
        props.greetingSubtitle || 'যেকোনো মাধ্যমে সরাসরি আমাদের সাথে যোগাযোগ করুন';
    const pulse = props.pulseAnimation !== false;

    const channels: ChatChannelItem[] = [];

    if (props.showCall !== false && (props.phoneNumber || '').trim() !== '') {
        const cleanPhone = safeContactPhone(props.phoneNumber);
        if (cleanPhone) {
            channels.push({
                key: 'call',
                label: props.callLabel || 'সরাসরি কল করুন',
                sublabel: cleanPhone,
                href: `tel:${cleanPhone}`,
                bgColor: '#0f172a',
                icon: 'phone',
            });
        }
    }

    if (props.showWhatsApp !== false && (props.whatsappNumber || '').trim() !== '') {
        const waHref = whatsappTarget(props.whatsappNumber, props.whatsappMessage);
        if (waHref) {
            channels.push({
                key: 'whatsapp',
                label: props.whatsappLabel || 'WhatsApp মেসেজ',
                sublabel: 'তাৎক্ষণিক রিপ্লাই',
                href: waHref,
                bgColor: '#16a34a',
                icon: 'whatsapp',
            });
        }
    }

    if (props.showMessenger !== false && (props.messengerUsername || '').trim() !== '') {
        const mUrl = buildMessengerUrl(props.messengerUsername || '');
        if (mUrl) {
            channels.push({
                key: 'messenger',
                label: props.messengerLabel || 'Messenger চ্যাট',
                sublabel: 'Facebook ইনবক্স',
                href: mUrl,
                bgColor: '#0084ff',
                icon: 'messenger',
            });
        }
    }

    if (props.showTelegram && (props.telegramUsername || '').trim() !== '') {
        const tUrl = buildTelegramUrl(props.telegramUsername || '');
        if (tUrl) {
            channels.push({
                key: 'telegram',
                label: props.telegramLabel || 'Telegram চ্যাট',
                sublabel: 'সরাসরি মেসেজ',
                href: tUrl,
                bgColor: '#0284c7',
                icon: 'telegram',
            });
        }
    }

    if (props.showEmail && (props.emailAddress || '').trim() !== '') {
        const email = (props.emailAddress || '').trim();
        channels.push({
            key: 'email',
            label: props.emailLabel || 'ইমেইল করুন',
            sublabel: email,
            href: `mailto:${email}`,
            bgColor: '#475569',
            icon: 'email',
        });
    }

    const renderChannelIcon = (icon: ChatChannelItem['icon']) => {
        switch (icon) {
            case 'phone':
                return <Phone className="h-4 w-4 text-white" />;
            case 'whatsapp':
                return <MessageCircle className="h-4 w-4 text-white" />;
            case 'messenger':
                return <MessageSquare className="h-4 w-4 text-white" />;
            case 'telegram':
                return <Send className="h-4 w-4 text-white" />;
            case 'email':
                return <Mail className="h-4 w-4 text-white" />;
        }
    };

    const rootStyle: CSSProperties = {
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
    };

    const triggerContent = (
        <div className={`flex flex-col ${isLeft ? 'items-start' : 'items-end'} gap-3`}>
            {isOpen && (
                <div
                    data-lc-el="panel"
                    className="w-72 overflow-hidden rounded-2xl border border-white/50 bg-white/92 backdrop-blur-md shadow-2xl"
                >
                    <div
                        className="px-4 py-3 text-white"
                        style={{ backgroundColor: primaryColor }}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-extrabold leading-tight">{greetingTitle}</p>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                aria-label="Close chat menu"
                                className="rounded-full p-1 text-white/85 hover:bg-white/15 cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <p className="mt-1 inline-flex rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] text-white/95 leading-snug">
                            {greetingSubtitle}
                        </p>
                    </div>

                    <div className="p-2.5 space-y-1.5">
                        {channels.length === 0 ? (
                            <p className="py-3 text-center text-xs text-slate-400">
                                Inspector থেকে কমপক্ষে ১টি চ্যানেল চালু করুন।
                            </p>
                        ) : (
                            channels.map((ch) => (
                                <a
                                    key={ch.key}
                                    data-lc-el="item"
                                    href={isEditor ? undefined : ch.href}
                                    target={ch.href.startsWith('http') ? '_blank' : undefined}
                                    rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                                    onClick={isEditor ? (e) => e.preventDefault() : undefined}
                                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 min-h-11 transition hover:border-slate-200 hover:bg-slate-100"
                                >
                                    <span
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-xs"
                                        style={{ backgroundColor: ch.bgColor }}
                                    >
                                        {renderChannelIcon(ch.icon)}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs font-bold text-slate-900">
                                            {ch.label}
                                        </span>
                                        <span className="block truncate text-[10.5px] text-slate-500">
                                            {ch.sublabel}
                                        </span>
                                    </span>
                                </a>
                            ))
                        )}
                    </div>
                </div>
            )}

            <button
                type="button"
                data-lc-el="trigger"
                onClick={() => setIsOpen((prev) => !prev)}
                style={{ backgroundColor: primaryColor }}
                className={`relative inline-flex items-center gap-2 rounded-full px-4 py-3 min-h-11 text-xs font-bold text-white shadow-xl transition hover:opacity-95 active:scale-95 cursor-pointer ${
                    pulse && !isOpen ? 'ring-4 ring-black/10' : ''
                }`}
            >
                {isOpen ? (
                    <X className="h-5 w-5 shrink-0" />
                ) : (
                    <MessageCircle className="h-5 w-5 shrink-0" />
                )}
                {buttonLabel && <span>{buttonLabel}</span>}
            </button>
        </div>
    );

    if (isEditor) {
        return (
            <div
                style={rootStyle}
                className="lc-block-root w-full px-4 py-3"
            >
                <div
                    className={`mx-auto flex max-w-7xl ${
                        isLeft ? 'justify-start' : 'justify-end'
                    }`}
                >
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Floating Chat Widget ({isLeft ? 'Bottom Left' : 'Bottom Right'} on live page)
                        </span>
                        {triggerContent}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className={`lc-block-root fixed bottom-5 z-40 ${isLeft ? 'left-5' : 'right-5'}`}
        >
            {triggerContent}
        </div>
    );
}
