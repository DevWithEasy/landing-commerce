import { formatAdminDate } from '@/Shared/i18n/adminDate';
import {
    CheckCircle2,
    Clock,
    History,
    Layers,
    RotateCcw,
    User,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useBuilderStore } from '../stores/useBuilderStore';
import type { EditorFeedback } from '../editorFeedback';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { LandingPageData, LandingPageRevisionSummary } from '@/types';

export interface RevisionsDrawerProps {
    isOpen: boolean;
    landingPage: LandingPageData;
    onClose: () => void;
    onRestored?: (message: EditorFeedback) => void;
}

export function RevisionsDrawer({
    isOpen,
    landingPage,
    onClose,
    onRestored,
}: RevisionsDrawerProps) {
    const bn = useAdminLanguage() === 'bn';
    const { loadAst } = useBuilderStore();
    const [restoreError, setRestoreError] = useState(false);
    const dialog = useRef<HTMLElement>(null);
    const close = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        if (!isOpen) return;
        setRestoreError(false);
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        close.current?.focus();
        const key = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return; }
            if (event.key !== 'Tab' || !dialog.current) return;
            const controls = [...dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex="-1"])')];
            if (!controls.length) return;
            const index = controls.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); controls[controls.length - 1].focus(); }
            else if (!event.shiftKey && (index < 0 || index === controls.length - 1)) { event.preventDefault(); controls[0].focus(); }
        };
        document.addEventListener('keydown', key);
        return () => { document.removeEventListener('keydown', key); if (previous?.isConnected) previous.focus(); };
    }, [isOpen]);


    if (!isOpen) return null;

    const revisions: LandingPageRevisionSummary[] = landingPage.revisions || [];
    const activeRevisionId = landingPage.published_revision_id;

    // Handle 1: Quick restore directly into builder canvas
    const handleRestoreToCanvas = (rev: LandingPageRevisionSummary) => {
        if (!rev.ast_content) {
            setRestoreError(true);
            return;
        }

        if (
            window.confirm(
                bn ? `খসড়া #${rev.revision_number} পেজে আনবেন? বর্তমান অসংরক্ষিত পরিবর্তন প্রতিস্থাপিত হবে।` : `Load draft #${rev.revision_number} into the page? Current unsaved changes will be replaced.`
            )
        ) {
            loadAst(rev.ast_content);
            if (onRestored) {
                onRestored({
                    bn: `খসড়া #${rev.revision_number} পেজে আনা হয়েছে। খসড়া সংরক্ষণ করে যাচাইয়ের পর প্রকাশ করুন।`,
                    en: `Draft #${rev.revision_number} loaded into the page. Save the draft and review it before publishing.`,
                });
            }
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden select-none">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-gray-900/40 backdrop-blur-xs transition-opacity"
                onClick={onClose}
            />

            <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                <aside ref={dialog} role="dialog" aria-modal="true" aria-labelledby="revision-title" className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
                    {/* Drawer Header */}
                    <div className="p-4 sm:p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/80">
                        <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                                <History className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 id="revision-title" className="text-sm font-bold text-gray-900">
                                    {bn ? 'পূর্বের খসড়া' : 'Previous drafts'}
                                </h3>
                                <p className="text-[11px] text-gray-500">
                                    {revisions.length} {bn ? 'টি সংরক্ষিত সংস্করণ' : 'saved revisions'}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            ref={close}
                            aria-label={bn ? 'পূর্বের খসড়া বন্ধ করুন' : 'Close previous drafts'}
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Error Notice */}
                    {restoreError && (
                        <div role="alert" className="p-3 bg-rose-50 border-b border-rose-200 text-xs text-rose-700 font-medium">
                            {bn ? 'এই খসড়ায় কোনো তথ্য নেই।' : 'This draft has no content.'}
                        </div>
                    )}

                    {/* Revisions List */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                        {revisions.length === 0 ? (
                            <div className="text-center py-12 text-gray-400 text-xs">
                                <Clock className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                                <p>{bn ? 'এখনো কোনো খসড়া সংরক্ষণ করা হয়নি। পেজে কাজ করে খসড়া সংরক্ষণ করুন।' : 'No drafts have been saved yet. Edit the page and save a draft.'}</p>
                            </div>
                        ) : (
                            revisions.map((rev) => {
                                const isCurrentLive = landingPage.status === 'published' && rev.id === activeRevisionId;
                                const blockCount = rev.ast_content?.blocks?.length || 0;
                                const formattedDate = formatAdminDate(
                                    rev.created_at, bn ? 'bn-BD' : 'en',
                                    {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    }
                                );

                                return (
                                    <div
                                        key={rev.id}
                                        className={`rounded-xl border p-4 transition-all bg-white shadow-xs ${
                                            isCurrentLive
                                                ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10'
                                                : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center space-x-2">
                                                <span className="font-extrabold text-sm text-gray-900">
                                                    {bn ? 'খসড়া' : 'Draft'} #{rev.revision_number}
                                                </span>
                                                {rev.is_autosave && <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{bn ? 'অটোসেভ' : 'Autosave'}</span>}
                                                {isCurrentLive && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                                        <CheckCircle2 className="w-3 h-3 mr-1" />
                                                        {bn ? 'বর্তমানে প্রকাশিত' : 'Currently live'}
                                                    </span>
                                                )}
                                            </div>

                                            <span className="inline-flex items-center text-[11px] text-gray-500 font-medium bg-gray-100 px-2 py-0.5 rounded-md">
                                                <Layers className="w-3 h-3 mr-1 text-gray-400" />
                                                {blockCount} {bn ? 'টি ব্লক' : 'blocks'}
                                            </span>
                                        </div>

                                        <div className="space-y-1 text-xs text-gray-500 mb-3">
                                            <div className="flex items-center space-x-1.5">
                                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                                <span>{formattedDate}</span>
                                            </div>
                                            <div className="flex items-center space-x-1.5">
                                                <User className="w-3.5 h-3.5 text-gray-400" />
                                                <span>{rev.created_by || (bn ? 'স্টোর অ্যাডমিন' : 'Store Administrator')}</span>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="pt-2 border-t border-gray-100 flex items-center justify-end space-x-2">
                                            <button
                                                type="button"
                                                onClick={() => handleRestoreToCanvas(rev)}
                                                className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition cursor-pointer"
                                                title={bn ? 'এই খসড়া পেজে আনুন' : 'Load this draft into the page'}
                                            >
                                                <RotateCcw className="w-3.5 h-3.5 mr-1" />
                                                <span>{bn ? 'পেজে আনুন' : 'Load into page'}</span>
                                            </button>

                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
