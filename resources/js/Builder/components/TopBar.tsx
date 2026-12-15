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

    return (
        <header className="h-16 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between z-30 select-none shadow-xs">
            {/* Left: Back Link & Page Metadata */}
            <div className="flex items-center space-x-3 sm:space-x-4">
                <Link
                    href="/admin/landing-pages"
                    className="inline-flex items-center text-xs font-semibold text-gray-500 hover:text-gray-900 transition p-1.5 rounded-lg hover:bg-gray-100"
                    title="Back to Landing Pages"
                >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    <span className="hidden sm:inline">Landing Pages</span>
                </Link>

                <div className="h-4 w-px bg-gray-200" />

                <div>
                    <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm sm:text-base text-gray-900 truncate max-w-[140px] sm:max-w-xs">
                            {{ title: landingPage.title }.title}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium uppercase tracking-wide ${
                            landingPage.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                            {landingPage.status}
                        </span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-gray-400 -mt-0.5">
                        <span>Slug: /p/{landingPage.slug}</span>
                        <span className="font-semibold text-amber-700">{hasUnsavedChanges ? 'Unsaved changes' : hasUnpublishedDraft ? `Draft #${savedRevisionNumber} not live` : savedRevisionNumber ? `Saved #${savedRevisionNumber}` : 'Not saved'}</span>
                        <a
                            href={`/p/${landingPage.slug}?preview=1`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center text-primary-600 hover:text-primary-700 hover:underline font-medium ml-1"
                            title="Open preview in new tab"
                        >
                            <ExternalLink className="w-3 h-3 mr-0.5" />
                            <span>Preview</span>
                        </a>
                    </div>
                </div>
            </div>

            {/* Center: Viewport Switcher & History Actions */}
            <div className="flex items-center space-x-1 sm:space-x-3">
                {/* Undo / Redo */}
                <div className="flex items-center bg-gray-100 p-0.5 rounded-lg">
                    <button
                        type="button"
                        onClick={undo}
                        disabled={!canUndo()}
                        className={`p-1.5 rounded-md transition ${
                            canUndo()
                                ? 'text-gray-700 hover:bg-white hover:shadow-xs cursor-pointer'
                                : 'text-gray-300 cursor-not-allowed'
                        }`}
                        title="Undo (Ctrl+Z)"
                    >
                        <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={redo}
                        disabled={!canRedo()}
                        className={`p-1.5 rounded-md transition ${
                            canRedo()
                                ? 'text-gray-700 hover:bg-white hover:shadow-xs cursor-pointer'
                                : 'text-gray-300 cursor-not-allowed'
                        }`}
                        title="Redo (Ctrl+Y)"
                    >
                        <Redo2 className="w-4 h-4" />
                    </button>
                </div>

                <div className="h-4 w-px bg-gray-200 hidden sm:block" />

                {/* Viewport Modes */}
                <div className="flex items-center bg-gray-100 p-0.5 rounded-lg">
                    {viewports.map((vp) => {
                        const Icon = vp.icon;
                        const isActive = viewport === vp.mode;
                        return (
                            <button
                                key={vp.mode}
                                type="button"
                                onClick={() => setViewport(vp.mode)}
                                className={`flex items-center px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-semibold transition ${
                                    isActive
                                        ? 'bg-white text-primary-700 shadow-xs'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                                title={vp.label}
                                aria-label={vp.label}
                                aria-pressed={isActive}
                            >
                                <Icon className="w-4 h-4 sm:mr-1.5" />
                                <span className="hidden md:inline">
                                    {vp.mode.charAt(0).toUpperCase() + vp.mode.slice(1)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Right: Feedback & Save Action */}
            <div className="flex items-center space-x-3">
                {saveSuccess && (
                    <div className="hidden sm:inline-flex items-center text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        <span>{saveSuccess}</span>
                    </div>
                )}

                {saveError && (
                    <div
                        className="hidden sm:inline-flex items-center text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200 max-w-[200px] truncate"
                        title={saveError}
                    >
                        <span>{saveError}</span>
                    </div>
                )}

                {onOpenRevisions && (
                    <button
                        type="button"
                        onClick={onOpenRevisions}
                        className="inline-flex items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition cursor-pointer"
                        title="View revision history and restore snapshots"
                    >
                        <History className="w-4 h-4 mr-1.5 text-gray-500" />
                        <span>Revisions ({landingPage.revisions?.length ?? 0})</span>
                    </button>
                )}

                {onOpenTemplates && (
                    <button
                        type="button"
                        onClick={onOpenTemplates}
                        className="inline-flex items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                        title="Insert a ready-made high-converting BD COD page template"
                    >
                        <LayoutTemplate className="w-4 h-4 sm:mr-1.5 text-primary-600" />
                        <span className="hidden sm:inline">Templates</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={onOpenAi}
                    className="inline-flex items-center justify-center px-3 py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 shadow-sm transition cursor-pointer"
                    title="Generate an editable design with your own Gemini API key"
                >
                    <Sparkles className="w-4 h-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Generate with AI</span>
                </button>

                {onOpenPublish && <button type="button" onClick={onOpenPublish} disabled={isSaving} className="rounded-lg border border-primary-700 bg-white px-3 py-2 text-xs font-bold text-primary-700 disabled:opacity-50">প্রকাশের চেকলিস্ট</button>}
                <button
                    type="button"
                    onClick={onSave}
                    disabled={isSaving}
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 active:scale-98 shadow-sm transition disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                            <span>Saving...</span>
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4 mr-1.5" />
                            <span>Save Draft</span>
                        </>
                    )}
                </button>
            </div>
        </header>
    );
}
