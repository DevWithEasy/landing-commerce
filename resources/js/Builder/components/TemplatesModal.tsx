import { useEffect, useRef } from 'react';
import { CheckCircle2, LayoutTemplate, Plus, Replace, X } from 'lucide-react';
import { LANDING_PAGE_TEMPLATES, type LandingPageTemplate } from '../templates/landingPageTemplates';
import type { Block, BlockDefinition, BlockType } from '@/types/builder';

export interface TemplatesModalProps {
    isOpen: boolean;
    onClose: () => void;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    defaultProductId: number;
    hasCanvasContent: boolean;
    operationError?: string | null;
    onApplyTemplate: (blocks: Block[], mode: 'replace' | 'append') => void;
}

export function TemplatesModal({
    isOpen,
    onClose,
    blockDefinitions,
    defaultProductId,
    hasCanvasContent,
    operationError,
    onApplyTemplate,
}: TemplatesModalProps) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!isOpen) return;
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        closeRef.current?.focus();
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { onClose(); return; }
            if (event.key !== 'Tab' || !dialogRef.current) return;
            const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
            if (focusable.length === 0) return;
            const index = focusable.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); focusable[focusable.length - 1].focus(); }
            else if (!event.shiftKey && (index === -1 || index === focusable.length - 1)) { event.preventDefault(); focusable[0].focus(); }
        };
        document.addEventListener('keydown', handleKey);
        return () => { document.removeEventListener('keydown', handleKey); previous?.focus(); };
    }, [isOpen, onClose]);
    if (!isOpen) return null;

    const handleApply = (template: LandingPageTemplate, mode: 'replace' | 'append') => {
        const blocks = template.buildBlocks(blockDefinitions, defaultProductId);
        onApplyTemplate(blocks, mode);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="templates-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                ref={dialogRef}
                className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {operationError && <div role="alert" className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800">{operationError}</div>}
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <LayoutTemplate className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 id="templates-title" className="text-base font-extrabold text-slate-900">
                                Ready BD COD Page Templates
                            </h2>
                            <p className="text-xs text-slate-500">
                                Template-এর লেখা, অফার ও শর্ত নিজের ব্যবসার তথ্য দিয়ে যাচাই করুন। পেজ সেটিংস অপরিবর্তিত থাকবে।
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        ref={closeRef}
                        aria-label="Close templates"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {hasCanvasContent && <p className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900">Replace করলে বর্তমান block বদলে যাবে; নিশ্চিত করতে বলা হবে। Append করলে আগের কাজের নিচে যোগ হবে।</p>}
                <div className="grid grid-cols-1 gap-4 overflow-y-auto p-6 md:grid-cols-3">
                    {LANDING_PAGE_TEMPLATES.map((tpl) => (
                        <div
                            key={tpl.id}
                            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-primary-300 hover:shadow-md"
                        >
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-[10px] font-bold text-primary-700">
                                    {tpl.badge}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-400">
                                    {tpl.sections.length} blocks
                                </span>
                            </div>

                            <h3 className="text-sm font-extrabold text-slate-900">{tpl.name}</h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                {tpl.description}
                            </p>

                            <div className="mt-3 rounded-xl bg-slate-50 p-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    Included Sections
                                </p>
                                <ul className="mt-1.5 space-y-1">
                                    {tpl.sections.map((sec) => (
                                        <li
                                            key={sec}
                                            className="flex items-center gap-1.5 text-[11px] text-slate-700"
                                        >
                                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                                            <span className="truncate">{sec}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="mt-auto pt-4 flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleApply(tpl, 'replace')}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-primary-700 cursor-pointer"
                                >
                                    <Replace className="h-3.5 w-3.5" />
                                    <span>{hasCanvasContent ? 'Replace Canvas' : 'Use Template'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleApply(tpl, 'append')}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>{hasCanvasContent ? 'Append Below' : 'Add to Canvas'}</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
