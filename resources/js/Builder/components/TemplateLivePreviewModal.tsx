import { Eye, Monitor, Plus, Replace, Smartphone, X } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { renderAstBlock } from '../blocks';
import { useBuilderStore } from '../stores/useBuilderStore';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { Product } from '@/types';
import type { Block } from '@/types/builder';

export interface TemplateLivePreviewAction {
    label: string;
    variant?: 'primary' | 'secondary';
    icon?: 'replace' | 'append' | 'select';
    onClick: () => void;
}

export interface TemplateLivePreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    badge?: string;
    subtitle?: string;
    blocks: Block[];
    primaryColor?: string;
    fontFamily?: string;
    products?: unknown[];
    actions?: TemplateLivePreviewAction[];
}

export default function TemplateLivePreviewModal({
    isOpen,
    onClose,
    title,
    badge,
    subtitle,
    blocks,
    primaryColor = '#16a34a',
    fontFamily,
    products,
    actions = [],
}: TemplateLivePreviewModalProps) {
    const bn = useAdminLanguage() === 'bn';
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
    const themeFontFamily = useBuilderStore((state) => state.themeFontFamily);
    const dialogRef = useAdminDialogFocus(isOpen, onClose);

    // Ensure commerce blocks (CodCheckoutBlock / ProductSelectorBlock) can resolve products
    // when opened outside the Builder Editor without disturbing an existing Editor product list.
    useEffect(() => {
        if (!isOpen || !products || products.length === 0) {
            return;
        }
        const store = useBuilderStore.getState();
        if (store.availableProducts.length > 0) {
            return;
        }
        store.setAvailableProducts(products as Product[]);
        return () => {
            useBuilderStore.getState().setAvailableProducts([]);
        };
    }, [isOpen, products]);

    const resolvedFontFamily =
        (fontFamily && fontFamily !== 'Inter' ? fontFamily : '') ||
        themeFontFamily ||
        'Hind Siliguri, Inter, sans-serif';

    const previewStyle = useMemo(
        () =>
            ({
                fontFamily: resolvedFontFamily,
                '--font-sans': resolvedFontFamily,
                '--font-serif': resolvedFontFamily,
                '--lc-body-font': resolvedFontFamily,
                '--lc-heading-font': resolvedFontFamily,
                '--lc-primary': primaryColor || '#16a34a',
            }) as CSSProperties,
        [resolvedFontFamily, primaryColor]
    );

    if (!isOpen) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-3 sm:p-5 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="template-live-preview-title"
                tabIndex={-1}
                className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <Eye className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h2
                                    id="template-live-preview-title"
                                    className="truncate text-sm sm:text-base font-extrabold text-slate-900"
                                >
                                    {title}
                                </h2>
                                {badge && (
                                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                        {badge}
                                    </span>
                                )}
                            </div>
                            {subtitle && (
                                <p className="truncate text-xs text-slate-500">{subtitle}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Desktop / Mobile Switcher */}
                        <div
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                            role="group"
                            aria-label={bn ? 'প্রিভিউ ডিভাইস' : 'Preview device'}
                        >
                            <button
                                type="button"
                                onClick={() => setViewport('desktop')}
                                aria-pressed={viewport === 'desktop'}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                    viewport === 'desktop'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Monitor className="h-3.5 w-3.5" />
                                <span>{bn ? 'ডেস্কটপ' : 'Desktop'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewport('mobile')}
                                aria-pressed={viewport === 'mobile'}
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                    viewport === 'mobile'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Smartphone className="h-3.5 w-3.5" />
                                <span>{bn ? 'মোবাইল' : 'Mobile'}</span>
                            </button>
                        </div>

                        {actions.map((action, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={action.onClick}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                                    action.variant === 'secondary'
                                        ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                        : 'bg-primary-600 text-white hover:bg-primary-700 shadow-xs'
                                }`}
                            >
                                {action.icon === 'replace' && <Replace className="h-3.5 w-3.5" />}
                                {action.icon === 'append' && <Plus className="h-3.5 w-3.5" />}
                                <span>{action.label}</span>
                            </button>
                        ))}

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={bn ? 'প্রিভিউ বন্ধ করুন' : 'Close preview'}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Live Scaled Canvas Viewport */}
                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
                    <div
                        className={`mx-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg transition-all duration-200 ${
                            viewport === 'mobile' ? 'max-w-[390px] ring-4 ring-slate-900/5' : 'max-w-5xl'
                        }`}
                    >
                        <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-400">
                            <span className="h-2 w-2 rounded-full bg-rose-300" />
                            <span className="h-2 w-2 rounded-full bg-amber-300" />
                            <span className="h-2 w-2 rounded-full bg-emerald-300" />
                            <span className="ml-2 font-mono truncate">
                                {bn ? 'লাইভ টেমপ্লেট প্রিভিউ' : 'Live Template Preview'} · {viewport === 'mobile' ? '390px' : 'Desktop'}
                            </span>
                        </div>

                        <div
                            style={previewStyle}
                            className="lc-theme-scope @container pointer-events-none select-none bg-white"
                        >
                            {blocks.length === 0 ? (
                                <p className="p-8 text-center text-sm text-slate-500">
                                    {bn ? 'এই টেমপ্লেটে কোনো ব্লক পাওয়া যায়নি।' : 'No blocks in this template.'}
                                </p>
                            ) : (
                                blocks.map((block) => renderAstBlock(block, true))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
