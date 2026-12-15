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
    const { viewport, setViewport, undo, redo, canUndo, canRedo } = useBuilderStore();
    const viewports: Array<{ mode: ViewportMode; label: string; icon: typeof Monitor }> = [
        { mode: 'desktop', label: 'Desktop', icon: Monitor },
        { mode: 'tablet', label: 'Tablet preview', icon: Tablet },
        { mode: 'mobile', label: 'Mobile preview', icon: Smartphone },
    ];
    const draftStatus = hasUnsavedChanges ? 'Unsaved changes'
        : hasUnpublishedDraft ? `Draft #${savedRevisionNumber} not live`
        : savedRevisionNumber ? `Saved #${savedRevisionNumber}` : 'Not saved';
    const iconButton = 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition focus-visible:outline-2 focus-visible:outline-primary-600';

    return (
        <header className="relative z-30 shrink-0 border-b border-gray-200 bg-white shadow-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 px-2 py-2 sm:px-4 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-3 lg:px-6">
                {/* Page identity and the saved-draft preview. */}
                <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <Link href="/admin/landing-pages" title="Back to Landing Pages" aria-label="Back to Landing Pages"
                        className={`${iconButton} text-gray-500 hover:bg-gray-100 hover:text-gray-900`}>
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-gray-900" title={landingPage.title}>{landingPage.title}</span>
                            <span className={`hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase sm:inline-flex ${landingPage.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
                                {landingPage.status}
                            </span>
                        </div>
                        <div className="flex min-w-0 items-center gap-1.5 text-[10px] leading-tight">
                            <span className="min-w-0 truncate font-semibold text-amber-700" title={draftStatus}>{draftStatus}</span>
                            <a href={`/p/${landingPage.slug}?preview=1`} target="_blank" rel="noreferrer"
                                title="Open the latest saved draft in a new tab. Save changes first."
                                aria-label="Open saved draft preview in a new tab"
                                className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary-700 hover:underline">
                                <ExternalLink aria-hidden="true" className="h-3 w-3" /><span className="hidden sm:inline">Preview</span>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Save and publish remain visible even on narrow screens. */}
                <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1.5 lg:col-start-3">
                    {onOpenPublish && <button type="button" onClick={onOpenPublish} disabled={isSaving}
                        title="Review the publish checklist" aria-label="Publish checklist"
                        className="h-8 rounded-md border border-primary-700 bg-white px-2 text-xs font-bold text-primary-700 hover:bg-primary-50 disabled:opacity-50 sm:px-3">
                        Publish
                    </button>}
                    <button type="button" onClick={onSave} disabled={isSaving} aria-label={isSaving ? 'Saving draft' : 'Save Draft'}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-primary-600 px-2 text-xs font-bold text-white shadow-sm hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-70 sm:px-3">
                        {isSaving ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Save aria-hidden="true" className="h-4 w-4" />}
                        <span>{isSaving ? 'Saving' : 'Save'}<span className="hidden sm:inline">{isSaving ? '…' : ' Draft'}</span></span>
                    </button>
                </div>

                {/* A second compact row on small screens; a single row on desktop. */}
                <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center justify-between gap-1 sm:gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1" aria-label="Builder tools">
                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        <div className="flex items-center rounded-lg bg-gray-100 p-0.5" aria-label="History controls">
                            <button type="button" onClick={undo} disabled={!canUndo()} title="Undo (Ctrl+Z)" aria-label="Undo"
                                className={`${iconButton} ${canUndo() ? 'text-gray-700 hover:bg-white' : 'cursor-not-allowed text-gray-300'}`}><Undo2 aria-hidden="true" className="h-4 w-4" /></button>
                            <button type="button" onClick={redo} disabled={!canRedo()} title="Redo (Ctrl+Y)" aria-label="Redo"
                                className={`${iconButton} ${canRedo() ? 'text-gray-700 hover:bg-white' : 'cursor-not-allowed text-gray-300'}`}><Redo2 aria-hidden="true" className="h-4 w-4" /></button>
                        </div>
                        <div className="flex items-center rounded-lg bg-gray-100 p-0.5" aria-label="Device preview">
                            {viewports.map((vp) => {
                                const Icon = vp.icon;
                                const active = viewport === vp.mode;
                                return <button key={vp.mode} type="button" onClick={() => setViewport(vp.mode)} title={vp.label} aria-label={vp.label} aria-pressed={active}
                                    className={`${iconButton} 2xl:w-auto 2xl:gap-1 2xl:px-2 ${active ? 'bg-white text-primary-700 shadow-xs' : 'text-gray-600 hover:bg-white hover:text-gray-900'}`}>
                                    <Icon aria-hidden="true" className="h-4 w-4" /><span className="hidden text-xs font-semibold 2xl:inline">{vp.mode.charAt(0).toUpperCase() + vp.mode.slice(1)}</span>
                                </button>;
                            })}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        {onOpenRevisions && <button type="button" onClick={onOpenRevisions} title="Revision history" aria-label={`Revisions (${landingPage.revisions?.length ?? 0})`}
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-gray-700 hover:bg-gray-100">
                            <History aria-hidden="true" className="h-4 w-4" /><span className="hidden xl:inline">Revisions ({landingPage.revisions?.length ?? 0})</span>
                        </button>}
                        {onOpenTemplates && <button type="button" onClick={onOpenTemplates} title="Templates" aria-label="Templates"
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                            <LayoutTemplate aria-hidden="true" className="h-4 w-4 text-primary-600" /><span className="hidden xl:inline">Templates</span>
                        </button>}
                        <button type="button" onClick={onOpenAi} title="Generate with AI" aria-label="Generate with AI"
                            className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-violet-600 px-2 text-xs font-bold text-white hover:bg-violet-700">
                            <Sparkles aria-hidden="true" className="h-4 w-4" /><span className="hidden xl:inline">Generate with AI</span>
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
