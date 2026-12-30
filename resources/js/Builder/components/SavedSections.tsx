import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { Block, BlockDefinition, BlockType } from '@/types/builder';
import { usableBlock } from '../blockClipboard';
import { blockLabel } from '../blockLabels';

interface SavedSection {
    id: number;
    name: string;
    block: unknown;
}

const headers = () => ({
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-CSRF-TOKEN': document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '',
});

async function failureMessage(response: Response): Promise<string | null> {
    const data = (await response.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null;
    return Object.values(data?.errors ?? {}).flat()[0] ?? data?.message ?? null;
}

interface SavedSectionsProps {
    blockDefinitions: Record<BlockType, BlockDefinition>;
    /** Changes after a section is saved, so an open list shows it. */
    version: number;
    onInsert: (block: Block) => void;
}

export function SavedSections({ blockDefinitions, version, onInsert }: SavedSectionsProps) {
    const bn = useAdminLanguage() === 'bn';
    const [open, setOpen] = useState(false);
    const [sections, setSections] = useState<SavedSection[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => { if (version > 0) setOpen(true); }, [version]);

    useEffect(() => {
        if (!open) return;
        let current = true;
        setFailed(false);
        fetch('/admin/saved-sections', { headers: headers() })
            .then(async (response) => {
                if (!response.ok) throw new Error('failed');
                const data = (await response.json()) as { sections: SavedSection[] };
                if (current) setSections(data.sections);
            })
            .catch(() => { if (current) setFailed(true); });
        return () => { current = false; };
    }, [open, version]);

    const remove = async (section: SavedSection) => {
        if (!window.confirm(bn ? `“${section.name}” মুছবেন? যেসব পেজে এটি আগে বসানো হয়েছে, সেগুলো বদলাবে না।` : `Delete “${section.name}”? Pages that already use it will not change.`)) return;
        try {
            const response = await fetch(`/admin/saved-sections/${section.id}`, { method: 'DELETE', headers: headers() });
            if (!response.ok) throw new Error('failed');
            setSections((list) => list?.filter((item) => item.id !== section.id) ?? null);
        } catch {
            setFailed(true);
        }
    };

    return (
        <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="rounded-md border border-slate-200 bg-white p-2 text-xs text-slate-700">
            <summary className="cursor-pointer font-bold">{bn ? 'আমার সেকশন' : 'My sections'}</summary>
            <div className="mt-2 space-y-1.5">
                {failed && <p role="alert" className="text-rose-700">{bn ? 'সেকশনের কাজটি করা যায়নি। আবার চেষ্টা করুন।' : 'Something went wrong with your sections. Please try again.'}</p>}
                {!failed && sections === null && <p className="text-slate-500">{bn ? 'লোড হচ্ছে…' : 'Loading…'}</p>}
                {sections?.length === 0 && <p className="leading-relaxed text-slate-500">{bn ? 'এখনো কিছু সেভ করা নেই। পেজের কোনো ব্লকে ডান-ক্লিক করে “সেকশন হিসেবে সেভ” বেছে নিন।' : 'Nothing saved yet. Right-click a block on the page and choose “Save as section”.'}</p>}
                {sections?.map((section) => {
                    const block = usableBlock(section.block, Object.keys(blockDefinitions));
                    return (
                        <div key={section.id} className="flex items-center gap-1 rounded-md border border-slate-200">
                            <button
                                type="button"
                                disabled={!block}
                                onClick={() => { if (block) onInsert(block); }}
                                title={bn ? 'পেজে যোগ করুন' : 'Add to page'}
                                className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left hover:bg-primary-50 disabled:opacity-50"
                            >
                                <span className="block truncate font-semibold text-slate-800">{section.name}</span>
                                <span className="block truncate text-[10px] text-slate-500">{block ? blockLabel(block.type, blockDefinitions[block.type]?.name ?? block.type, bn) : (bn ? 'এই সংস্করণে ব্যবহার করা যাবে না' : 'Not supported in this version')}</span>
                            </button>
                            <button type="button" onClick={() => void remove(section)} aria-label={bn ? `${section.name} মুছুন` : `Delete ${section.name}`} className="p-2 text-slate-400 hover:text-rose-600">
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </details>
    );
}

export function SaveSectionModal({ block, defaultName, onClose, onSaved }: { block: Block; defaultName: string; onClose: () => void; onSaved: () => void }) {
    const bn = useAdminLanguage() === 'bn';
    const [name, setName] = useState(defaultName);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const dialog = useAdminDialogFocus(true, () => { if (!busy) onClose(); });

    const save = async () => {
        setBusy(true);
        setError(null);
        const fallback = bn ? 'সেকশন সেভ করা যায়নি। আবার চেষ্টা করুন।' : 'Could not save the section. Please try again.';
        try {
            const response = await fetch('/admin/saved-sections', { method: 'POST', headers: headers(), body: JSON.stringify({ name: name.trim(), block }) });
            if (response.ok) { onSaved(); return; }
            setError((await failureMessage(response)) ?? fallback);
        } catch {
            setError(fallback);
        }
        setBusy(false);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
            <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="save-section-title" tabIndex={-1} className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
                <h2 id="save-section-title" className="text-base font-bold text-slate-900">{bn ? 'সেকশন সেভ করুন' : 'Save section'}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{bn ? 'বাম পাশের “আমার সেকশন” থেকে এটি যেকোনো ল্যান্ডিং পেজে বসাতে পারবেন।' : 'You can add it to any landing page from “My sections” on the left.'}</p>
                <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
                    <label className="mt-4 block text-xs font-semibold text-slate-700">{bn ? 'নাম' : 'Name'}
                        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </label>
                    {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
                    <div className="mt-4 flex justify-end gap-2">
                        <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">{bn ? 'বাতিল' : 'Cancel'}</button>
                        <button type="submit" disabled={busy || name.trim() === ''} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? (bn ? 'সেভ হচ্ছে…' : 'Saving…') : (bn ? 'সেভ করুন' : 'Save')}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
