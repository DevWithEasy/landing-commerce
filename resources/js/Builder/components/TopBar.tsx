import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    History,
    LayoutTemplate,
    Loader2,
    Monitor,
    Redo2,
    Save,
    Smartphone,
    Sparkles,
    Tablet,
    Undo2,
} from 'lucide-react';
import { useBuilderStore } from '../stores/useBuilderStore';
import type { LandingPageData, ViewportMode } from '@/types';
import { setAdminLanguage, useAdminLanguage } from '@/Shared/i18n/adminLanguage';

export interface TopBarProps {
    landingPage: LandingPageData;
    isSaving: boolean;
    saveSuccess: string | null;
    saveError: string | null;
    onSave: () => void;
    onOpenRevisions?: () => void;
    onOpenTemplates?: () => void;
    onOpenAi: () => void;
    onOpenPublish?: () => void;
    hasUnsavedChanges?: boolean;
    savedRevisionNumber?: number | null;
    hasUnpublishedDraft?: boolean;
}

export function TopBar({
    landingPage,
    isSaving,
    saveSuccess,
    saveError,
    onSave,
    onOpenRevisions,
    onOpenTemplates,
    onOpenAi,
    onOpenPublish,
    hasUnsavedChanges = false,
    savedRevisionNumber,
    hasUnpublishedDraft = false,
}: TopBarProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const { viewport, setViewport, undo, redo, canUndo, canRedo } = useBuilderStore();
    const viewports: Array<{ mode: ViewportMode; label: string; icon: typeof Monitor }> = [
        { mode: 'desktop', label: bn ? 'ডেস্কটপ' : 'Desktop', icon: Monitor },
        { mode: 'tablet', label: bn ? 'ট্যাবলেট প্রিভিউ' : 'Tablet preview', icon: Tablet },
        { mode: 'mobile', label: bn ? 'মোবাইল প্রিভিউ' : 'Mobile preview', icon: Smartphone },
    ];
    const draftStatus = hasUnsavedChanges ? (bn ? 'অসংরক্ষিত পরিবর্তন' : 'Unsaved changes')
        : hasUnpublishedDraft ? (bn ? `খসড়া #${savedRevisionNumber} প্রকাশিত নয়` : `Draft #${savedRevisionNumber} not live`)
        : savedRevisionNumber ? (bn ? `সংরক্ষিত #${savedRevisionNumber}` : `Saved #${savedRevisionNumber}`) : (bn ? 'সংরক্ষিত নয়' : 'Not saved');
    const iconButton = 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition focus-visible:outline-2 focus-visible:outline-primary-600';

    return (
        <header className="relative z-30 shrink-0 border-b border-gray-200 bg-white shadow-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 px-2 py-2 sm:px-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-3 lg:px-6">
                {/* Page identity and the saved-draft preview. */}
                <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <Link href="/admin/landing-pages" title={bn ? 'ল্যান্ডিং পেজে ফিরে যান' : 'Back to Landing Pages'} aria-label={bn ? 'ল্যান্ডিং পেজে ফিরে যান' : 'Back to Landing Pages'}
                        className={`${iconButton} text-gray-500 hover:bg-gray-100 hover:text-gray-900`}>
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-gray-900" title={landingPage.title}>{landingPage.title}</span>
                            <span className={`hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase sm:inline-flex ${landingPage.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
                                {bn ? ({ published: 'প্রকাশিত', draft: 'খসড়া', archived: 'আর্কাইভ' }[landingPage.status] || landingPage.status) : landingPage.status}
                            </span>
                        </div>
                        <div className="flex min-w-0 items-center gap-1.5 text-[10px] leading-tight">
                            <span className="min-w-0 truncate font-semibold text-amber-700" title={draftStatus}>{draftStatus}</span>
                            <a href={`/p/${landingPage.slug}?preview=1`} target="_blank" rel="noreferrer"
                                title={bn ? 'সর্বশেষ সংরক্ষিত খসড়া নতুন ট্যাবে খুলুন। আগে পরিবর্তন সংরক্ষণ করুন।' : 'Open the latest saved draft in a new tab. Save changes first.'}
                                aria-label={bn ? 'সংরক্ষিত খসড়ার প্রিভিউ নতুন ট্যাবে খুলুন' : 'Open saved draft preview in a new tab'}
                                className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary-700 hover:underline">
                                <ExternalLink aria-hidden="true" className="h-3 w-3" /><span className="hidden sm:inline">{bn ? 'প্রিভিউ' : 'Preview'}</span>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Save and publish remain visible even on narrow screens. */}
                <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1.5 lg:col-start-3">
                    {onOpenPublish && <button type="button" onClick={onOpenPublish} disabled={isSaving}
                        title={bn ? 'প্রকাশনার চেকলিস্ট দেখুন' : 'Review the publish checklist'} aria-label={bn ? 'প্রকাশনার চেকলিস্ট' : 'Publish checklist'}
                        className="h-8 rounded-md border border-primary-700 bg-white px-2 text-xs font-bold text-primary-700 hover:bg-primary-50 disabled:opacity-50 sm:px-3">
                        {bn ? 'প্রকাশ করুন' : 'Publish'}
                    </button>}
                    <button type="button" onClick={onSave} disabled={isSaving} aria-label={isSaving ? (bn ? 'খসড়া সংরক্ষণ হচ্ছে' : 'Saving draft') : (bn ? 'খসড়া সংরক্ষণ করুন' : 'Save Draft')}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-primary-600 px-2 text-xs font-bold text-white shadow-sm hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-70 sm:px-3">
                        {isSaving ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Save aria-hidden="true" className="h-4 w-4" />}
                        <span>{isSaving ? (bn ? 'সংরক্ষণ হচ্ছে' : 'Saving') : (bn ? 'সংরক্ষণ' : 'Save')}<span className="hidden sm:inline">{isSaving ? '…' : (bn ? ' খসড়া' : ' Draft')}</span></span>
                    </button>
                </div>

                {/* A second compact row on small screens; a single row on desktop. */}
                <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center justify-between gap-1 sm:gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1" aria-label={bn ? 'বিল্ডার টুলস' : 'Builder tools'}>
                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <div className="flex items-center rounded-lg bg-gray-100 p-0.5" aria-label={bn ? 'ইতিহাস নিয়ন্ত্রণ' : 'History controls'}>
                            <button type="button" onClick={undo} disabled={!canUndo()} title={bn ? 'পূর্বাবস্থায় ফেরান (Ctrl+Z)' : 'Undo (Ctrl+Z)'} aria-label={bn ? 'পূর্বাবস্থায় ফেরান' : 'Undo'}
                                className={`${iconButton} ${canUndo() ? 'text-gray-700 hover:bg-white' : 'cursor-not-allowed text-gray-300'}`}><Undo2 aria-hidden="true" className="h-4 w-4" /></button>
                            <button type="button" onClick={redo} disabled={!canRedo()} title={bn ? 'পুনরায় করুন (Ctrl+Y)' : 'Redo (Ctrl+Y)'} aria-label={bn ? 'পুনরায় করুন' : 'Redo'}
                                className={`${iconButton} ${canRedo() ? 'text-gray-700 hover:bg-white' : 'cursor-not-allowed text-gray-300'}`}><Redo2 aria-hidden="true" className="h-4 w-4" /></button>
                        </div>
                        <div className="flex items-center rounded-lg bg-gray-100 p-0.5" aria-label={bn ? 'ডিভাইস প্রিভিউ' : 'Device preview'}>
                            {viewports.map((vp) => {
                                const Icon = vp.icon;
                                const active = viewport === vp.mode;
                                return <button key={vp.mode} type="button" onClick={() => setViewport(vp.mode)} title={vp.label} aria-label={vp.label} aria-pressed={active}
                                    className={`${iconButton} 2xl:w-auto 2xl:gap-1 2xl:px-2 ${active ? 'bg-white text-primary-700 shadow-xs' : 'text-gray-600 hover:bg-white hover:text-gray-900'}`}>
                                    <Icon aria-hidden="true" className="h-4 w-4" /><span className="hidden text-xs font-semibold 2xl:inline">{bn ? ({ desktop: 'ডেস্কটপ', tablet: 'ট্যাবলেট', mobile: 'মোবাইল' }[vp.mode]) : vp.mode.charAt(0).toUpperCase() + vp.mode.slice(1)}</span>
                                </button>;
                            })}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        <label className="sr-only" htmlFor="builder-language">{bn ? 'অ্যাডমিন ভাষা' : 'Admin language'}</label>
                        <select id="builder-language" value={language} onChange={(event) => setAdminLanguage(event.target.value === 'bn' ? 'bn' : 'en')}
                            className="h-8 max-w-24 rounded-md border border-slate-300 bg-white px-1 text-xs font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-primary-600">
                            <option value="en">English</option><option value="bn">বাংলা</option>
                        </select>
                        {onOpenRevisions && <button type="button" onClick={onOpenRevisions} title={bn ? 'সংস্করণের ইতিহাস' : 'Revision history'} aria-label={`${bn ? 'সংস্করণ' : 'Revisions'} (${landingPage.revisions?.length ?? 0})`}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-gray-700 hover:bg-gray-100">
                            <History aria-hidden="true" className="h-4 w-4" /><span className="hidden xl:inline">{bn ? 'সংস্করণ' : 'Revisions'} ({landingPage.revisions?.length ?? 0})</span>
                        </button>}
                        {onOpenTemplates && <button type="button" onClick={onOpenTemplates} title={bn ? 'টেমপ্লেট' : 'Templates'} aria-label={bn ? 'টেমপ্লেট' : 'Templates'}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                            <LayoutTemplate aria-hidden="true" className="h-4 w-4 text-primary-600" /><span className="hidden xl:inline">{bn ? 'টেমপ্লেট' : 'Templates'}</span>
                        </button>}
                        <button type="button" onClick={onOpenAi} title={bn ? 'AI দিয়ে তৈরি করুন' : 'Generate with AI'} aria-label={bn ? 'AI দিয়ে তৈরি করুন' : 'Generate with AI'}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-violet-600 px-2 text-xs font-bold text-white hover:bg-violet-700">
                            <Sparkles aria-hidden="true" className="h-4 w-4" /><span className="hidden xl:inline">{bn ? 'AI দিয়ে তৈরি করুন' : 'Generate with AI'}</span>
                        </button>
                    </div>
                </div>
            </div>
            {(saveSuccess || saveError) && <div className="border-t border-gray-100 px-3 py-1 text-xs sm:px-4">
                {saveError ? <p role="alert" className="break-words font-semibold text-rose-700">{saveError}</p> : <p role="status" className="flex items-center gap-1 break-words font-semibold text-emerald-700"><CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{saveSuccess}</p>}
            </div>}
        </header>
    );
}
