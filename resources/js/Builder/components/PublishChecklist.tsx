import { useEffect, useRef } from 'react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { ChecklistIssue } from '../publishChecklist';

export function PublishChecklist({ issues, dirty, revisionNumber, isPublishing, error, onClose, onSelectBlock, onReviewMobile, onPublish }: {
    issues: ChecklistIssue[]; dirty: boolean; revisionNumber: number | null; isPublishing: boolean; error: string | null;
    onClose: () => void; onSelectBlock: (id: string) => void; onReviewMobile: () => void; onPublish: () => void;
}) {
    const bn = useAdminLanguage() === 'bn';
    const dialog = useRef<HTMLDivElement>(null);
    const close = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        close.current?.focus();
        const key = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isPublishing) { onClose(); return; }
            if (event.key !== 'Tab' || !dialog.current) return;
            const buttons = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled])')];
            if (!buttons.length) return;
            const index = buttons.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); buttons[buttons.length - 1].focus(); }
            else if (!event.shiftKey && (index < 0 || index === buttons.length - 1)) { event.preventDefault(); buttons[0].focus(); }
        };
        document.addEventListener('keydown', key);
        return () => { document.removeEventListener('keydown', key); previous?.focus(); };
    }, [onClose, isPublishing]);
    return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
        <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="publish-checklist-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 text-slate-900 shadow-xl">
            <div className="flex justify-between gap-3"><h2 id="publish-checklist-title" className="text-lg font-bold">{bn ? 'প্রকাশের আগে যাচাই' : 'Review before publishing'}</h2><button ref={close} type="button" disabled={isPublishing} onClick={onClose} aria-label={bn ? 'চেকলিস্ট বন্ধ করুন' : 'Close checklist'} title={bn ? 'চেকলিস্ট বন্ধ করুন' : 'Close checklist'} className="font-bold">✕</button></div>
            <p className="mt-2 text-sm">{dirty ? (bn ? 'পেজে অসংরক্ষিত পরিবর্তন আছে। আগে খসড়া সংরক্ষণ করুন।' : 'There are unsaved changes. Save the draft first.') : revisionNumber ? (bn ? `সংরক্ষিত খসড়া #${revisionNumber} প্রকাশ করা হবে।` : `Saved draft #${revisionNumber} will be published.`) : (bn ? 'প্রথমে খসড়া সংরক্ষণ করুন।' : 'Save a draft first.')} {bn ? 'সংরক্ষণ বা পুরোনো খসড়া ফেরালে প্রকাশিত পেজ বদলায় না।' : 'Saving or restoring a draft does not change the published page.'}</p>
            <p className="mt-2 text-xs text-slate-600">{bn ? 'পণ্যের তথ্য, checkout fields ও অন্যান্য global/page settings আলাদাভাবে বদলালে সেগুলো live-এও প্রভাব ফেলতে পারে।' : 'Changes made separately to product details, checkout fields and other global or page settings may also affect the live page.'}</p>
            <div className="mt-4 max-h-72 space-y-2 overflow-auto" aria-live="polite">
                {issues.length === 0 ? <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-800">{bn ? 'এই সীমিত যাচাইয়ে কোনো সতর্কতা নেই।' : 'No warnings in this limited check.'}</p> : issues.map(issue => <div key={issue.id} className="rounded border border-amber-200 bg-amber-50 p-2 text-sm text-amber-950"><span>{issue.message}</span>{issue.blockId && <button type="button" onClick={() => onSelectBlock(issue.blockId!)} className="ml-2 font-bold underline">{bn ? 'ব্লক দেখুন' : 'View block'}</button>}{issue.id === 'mobile' && <button type="button" onClick={onReviewMobile} className="ml-2 font-bold underline">{bn ? 'মোবাইল প্রিভিউ' : 'Mobile preview'}</button>}</div>)}
            </div>
            <p className="mt-2 text-xs text-slate-500">{bn ? 'সতর্কতাগুলো পরামর্শ, সম্পূর্ণ content বা accessibility audit নয়। প্রকাশের সিদ্ধান্ত আপনার।' : 'Warnings are advisory, not a complete content or accessibility audit. The decision to publish is yours.'}</p>
            {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
            <div className="mt-4 flex justify-end gap-2"><button type="button" disabled={isPublishing} onClick={onClose} className="rounded border border-slate-300 px-3 py-2 text-sm">{bn ? 'ফিরে যান' : 'Back'}</button><button type="button" disabled={dirty || !revisionNumber || isPublishing} onClick={onPublish} className="rounded bg-primary-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40">{isPublishing ? (bn ? 'প্রকাশ হচ্ছে…' : 'Publishing…') : (bn ? 'নিশ্চিত করে প্রকাশ করুন' : 'Confirm and publish')}</button></div>
        </div>
    </div>;
}
