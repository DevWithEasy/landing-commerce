import { CheckCircle2, LayoutTemplate, Plus, Replace, X } from 'lucide-react';
import { LANDING_PAGE_TEMPLATES, type LandingPageTemplate } from '../templates/landingPageTemplates';
import type { Block, BlockDefinition, BlockType } from '@/types/builder';

export interface TemplatesModalProps {
    isOpen: boolean;
    onClose: () => void;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    defaultProductId: number;
    onApplyTemplate: (blocks: Block[], mode: 'replace' | 'append') => void;
}

export function TemplatesModal({
    isOpen,
    onClose,
    blockDefinitions,
    defaultProductId,
    onApplyTemplate,
}: TemplatesModalProps) {
    if (!isOpen) return null;

    const handleApply = (template: LandingPageTemplate, mode: 'replace' | 'append') => {
        const blocks = template.buildBlocks(blockDefinitions, defaultProductId);
        onApplyTemplate(blocks, mode);
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <LayoutTemplate className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-extrabold text-slate-900">
                                Ready BD COD Page Templates
                            </h2>
                            <p className="text-xs text-slate-500">
                                ১ ক্লিকেই হাই-কনভার্টিং ল্যান্ডিং পেজ লোড করুন — আপনার সেটিংসের থিম কালার ও প্রোডাক্ট স্বয়ংক্রিয়ভাবে অ্যাপ্লাই হবে।
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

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
                                    <span>Replace Canvas</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleApply(tpl, 'append')}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Append Below</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
