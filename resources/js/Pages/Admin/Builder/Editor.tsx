import { editorFeedbackText, type EditorFeedback } from '@/Builder/editorFeedback';
import { applyTemplateChoice } from '@/Builder/applyTemplate';
import { followCheckoutThemeInAst } from '@/Builder/blocks/codCheckoutDesign';
import { syncDefaultProductInBlockTree } from '@/Builder/blocks/commerceComboHelpers';
import { sectionInsertionIndex } from '@/Builder/presets/sectionInsertion';
import { dragPlacementFromEvent } from '@/Builder/dragPlacement';
import { findBlockPath } from '@/Builder/treeRules';
import { buildSectionPreset, SECTION_PRESETS, type SectionPresetId } from '@/Builder/presets/sectionPresets';
import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    pointerWithin,
    useSensor,
    useSensors,
    type CollisionDetection,
    type DragEndEvent,
    type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Head, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AiGenerateModal, type AiEditingTarget } from '@/Builder/components/AiGenerateModal';
import { Canvas } from '@/Builder/components/Canvas';
import { LeftSidebar } from '@/Builder/components/LeftSidebar';
import { RevisionsDrawer } from '@/Builder/components/RevisionsDrawer';
import { TemplatesModal } from '@/Builder/components/TemplatesModal';
import { SaveSectionModal } from '@/Builder/components/SavedSections';
import { TopBar } from '@/Builder/components/TopBar';
import { copyBlock, pasteBlock } from '@/Builder/blockClipboard';
import { PublishChecklist } from '@/Builder/components/PublishChecklist';
import { buildPublishChecklist } from '@/Builder/publishChecklist';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { blockLabel } from '@/Builder/blockLabels';
import {
    cloneBlockWithFreshIds,
    findBlockInTree,
    findParentInTree,
    useBuilderStore,
} from '@/Builder/stores/useBuilderStore';
import type { Block, BlockType, BuilderEditorProps, LandingPageRevisionSummary } from '@/types';

const AUTOSAVE_DELAY = 5000;
const AUTOSAVE_RETRY_DELAY = 30000;
const csrfToken = () => document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';

export default function Editor({
    landingPage,
    initialAst: savedAst,
    blockDefinitions,
    themeTokens,
    products,
    categories,
    ai = { configured: false, enabled: false, model: null },
}: BuilderEditorProps) {
    const bn = useAdminLanguage() === 'bn';
    // Older checkout blocks stored an earlier theme colour; let them follow the active one.
    const initialAst = useMemo(() => followCheckoutThemeInAst(savedAst), [savedAst]);
    const {
        ast,
        setAst,
        setPageProductIds,
        setFunnelSettings,
        setThemePrimaryColor,
        setThemeFontFamily,
        setAvailableProducts,
        setAvailableCategories,
        addBlock,
        addBlocks,
        replaceBlocks,
        replaceTargetWithBlocks,
        moveBlock,
        undo,
        redo,
        canUndo,
        canRedo,
        selectedBlockId,
        setSelectedBlockId,
        viewport,
        setViewport,
    } = useBuilderStore();

    const [pageState, setPageState] = useState(landingPage);
    const [savedSignature, setSavedSignature] = useState(() => JSON.stringify(initialAst));
    const [savedRevision, setSavedRevision] = useState<LandingPageRevisionSummary | null>(landingPage.revisions?.[0] ?? null);
    const savedRevisionId = useRef(landingPage.revisions?.[0]?.id ?? 0);
    const saveGuard = useRef(false);
    const manualSaveQueued = useRef(false);
    const leaveWithoutSaving = useRef(false);
    const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'failed'>('idle');
    const [autosaveRetry, setAutosaveRetry] = useState(0);
    const [autosaveBlocked, setAutosaveBlocked] = useState(false);
    const [checklistOpen, setChecklistOpen] = useState(false);
    const closeChecklist = useCallback(() => setChecklistOpen(false), []);
    const [publishing, setPublishing] = useState(false);
    const [publishError, setPublishError] = useState<EditorFeedback | null>(null);
    const [reviewedAst, setReviewedAst] = useState<BuilderEditorProps['initialAst'] | null>(null);
    const dirty = JSON.stringify(ast) !== savedSignature;
    const issues = useMemo(() => buildPublishChecklist(ast, products, reviewedAst === ast, bn ? 'bn' : 'en'), [ast, products, reviewedAst, bn]);
    useEffect(() => { if (viewport === 'mobile') setReviewedAst(ast); }, [viewport, ast]);

    const [loadedAst, setLoadedAst] = useState<BuilderEditorProps['initialAst'] | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState<EditorFeedback | null>(null);
    const [saveError, setSaveError] = useState<EditorFeedback | null>(null);
    const [isRevisionsOpen, setIsRevisionsOpen] = useState(false);
    const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
    const closeTemplates = useCallback(() => setIsTemplatesOpen(false), []);
    const [isAiOpen, setIsAiOpen] = useState(false);
    const [aiEditingTarget, setAiEditingTarget] = useState<AiEditingTarget | null>(null);
    const operationError = useBuilderStore((state) => state.operationError);
    const sectionToSaveId = useBuilderStore((state) => state.sectionToSave);
    const setSectionToSave = useBuilderStore((state) => state.setSectionToSave);
    const sectionToSave = sectionToSaveId ? findBlockInTree(ast.blocks, sectionToSaveId) : null;
    const [savedSectionsVersion, setSavedSectionsVersion] = useState(0);
    const [targetContainerId, setTargetContainerId] = useState<string | null>(null);
    const [sectionAnchorId, setSectionAnchorId] = useState<string | null>(null);
    const [paletteRequest, setPaletteRequest] = useState(0);
    const [sectionDragId, setSectionDragId] = useState<SectionPresetId | null>(null);
    const [paletteDragType, setPaletteDragType] = useState<BlockType | null>(null);

    // Draggable left panel width with localStorage persistence
    const [leftWidth, setLeftWidth] = useState<number>(() => {
        try {
            const saved = localStorage.getItem('lc_builder_left_width');
            return saved ? Math.max(280, Math.min(540, Number(saved))) : 340;
        } catch {
            return 340;
        }
    });

    const [isResizingLeft, setIsResizingLeft] = useState(false);
    const [smallScreenPane, setSmallScreenPane] = useState<'panel' | 'canvas'>('canvas');

    // Mouse drag handler for resizing left panel
    const startResizingLeft = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizingLeft(true);
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isResizingLeft) {
                const newWidth = Math.max(280, Math.min(540, e.clientX));
                setLeftWidth(newWidth);
                try {
                    localStorage.setItem('lc_builder_left_width', String(newWidth));
                } catch {
                    // ignore
                }
            }
        };

        const handleMouseUp = () => {
            if (isResizingLeft) setIsResizingLeft(false);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };

        if (isResizingLeft) {
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizingLeft]);

    // Initialize the document independently: product/category refreshes must never
    // reset unsaved canvas changes back to the original revision.
    useEffect(() => {
        setAst(initialAst);
        setLoadedAst(initialAst);
    }, [initialAst, setAst]);

    const linkedProductIds = useMemo(() => {
        if (Array.isArray(landingPage.product_ids) && landingPage.product_ids.length > 0) {
            return landingPage.product_ids.map((id) => Number(id)).filter((id) => id > 0);
        }
        return landingPage.product_id ? [landingPage.product_id] : [];
    }, [landingPage.product_id, landingPage.product_ids]);

    useEffect(() => {
        setPageProductIds(linkedProductIds);
    }, [linkedProductIds, setPageProductIds]);

    useEffect(() => {
        setFunnelSettings(landingPage.funnel_settings ?? null);
    }, [landingPage.funnel_settings, setFunnelSettings]);

    useEffect(() => {
        setThemePrimaryColor(themeTokens?.primaryColor ?? null);
        setThemeFontFamily(themeTokens?.bodyFont ?? null);
    }, [themeTokens?.primaryColor, themeTokens?.bodyFont, setThemePrimaryColor, setThemeFontFamily]);

    useEffect(() => {
        setAvailableProducts(products as unknown as import('@/types').Product[]);
    }, [products, setAvailableProducts]);

    useEffect(() => {
        setAvailableCategories(categories ?? []);
    }, [categories, setAvailableCategories]);

    // Save the canvas as a draft. Autosaves stay quiet and replace each other on the server.
    const saveDraft = useCallback(async (autosave: boolean) => {
        if (publishing) return;
        if (saveGuard.current) {
            // Never drop a Save click because an autosave happens to be running.
            if (!autosave) manualSaveQueued.current = true;
            return;
        }
        saveGuard.current = true;
        if (!autosave && document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) document.activeElement.blur();
        const savedAst = useBuilderStore.getState().ast;
        if (autosave) {
            setAutosaveStatus('saving');
        } else {
            setIsSaving(true);
            setSaveSuccess(null);
        }
        setSaveError(null);
        let failed = true;
        let offline = false;

        try {
            const response = await fetch(`/admin/landing-pages/${landingPage.id}/revisions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                body: JSON.stringify({ ast: savedAst, base_revision_id: savedRevisionId.current, ...(autosave ? { autosave: true } : {}) }),
            });

            const data = (await response.json()) as {
                success?: boolean;
                message?: string;
                errors?: Record<string, string[]>;
                revision?: {
                    id: number;
                    revision_number: number;
                    is_autosave?: boolean;
                    created_by: string | null;
                    created_at: string;
                };
                published_revision_id?: number | null;
            };

            if (!response.ok) {
                if ([401, 403, 409, 419].includes(response.status)) setAutosaveBlocked(true);
                else if (response.status >= 500) offline = true;
                // Half-finished input is normal while working, so only a real save explains it.
                if (autosave && (response.status === 422 || response.status >= 500)) return;
                if (data.errors) {
                    const firstMsg = Object.values(data.errors).flat()[0];
                    setSaveError(firstMsg ? { en: 'Could not save', bn: 'সংরক্ষণ করা যায়নি', detail: firstMsg } : { en: 'Could not save. Check the block information.', bn: 'সংরক্ষণ করা যায়নি। ব্লকের তথ্য যাচাই করুন।' });
                } else {
                    setSaveError(data.message ? { en: 'Could not save', bn: 'সংরক্ষণ করা যায়নি', detail: data.message } : { en: 'Could not save. Please try again.', bn: 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।' });
                }
                return;
            }

            failed = false;
            setAutosaveBlocked(false);
            if (data.revision) {
                const newRev: LandingPageRevisionSummary = {
                    id: data.revision.id,
                    landing_page_id: landingPage.id,
                    revision_number: data.revision.revision_number,
                    is_autosave: autosave,
                    ast_content: savedAst,
                    created_by: data.revision.created_by,
                    created_at: data.revision.created_at || new Date().toISOString(),
                };
                savedRevisionId.current = newRev.id;
                setSavedRevision(newRev);
                setSavedSignature(JSON.stringify(savedAst));
                setPageState(current => ({ ...current, revisions: [newRev, ...(current.revisions || []).filter((rev, index) => !(index === 0 && rev.is_autosave && rev.id !== current.published_revision_id))] }));
            }

            if (!autosave) setSaveSuccess({ en: 'Draft saved; it has not been published yet.', bn: 'খসড়া সংরক্ষিত হয়েছে; এখনো প্রকাশ করা হয়নি।' });
            setTimeout(() => setSaveSuccess(null), 3500);

            // Auto-reload open live preview tabs
            try {
                if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
                    const ch = new BroadcastChannel(`lc_preview_${landingPage.id}`);
                    ch.postMessage({ type: 'RELOAD_PREVIEW', pageId: landingPage.id, timestamp: Date.now() });
                    ch.close();
                }
            } catch { /* Preview reload is best effort. */ }
            try {
                localStorage.setItem(`lc_preview_reload_${landingPage.id}`, String(Date.now()));
            } catch { /* Preview reload is best effort. */ }
        } catch {
            offline = true;
            if (!autosave) setSaveError({ en: 'Could not save. Check your internet connection and try again.', bn: 'সংরক্ষণ করা যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।' });
        } finally {
            saveGuard.current = false;
            setAutosaveStatus(failed ? 'failed' : 'idle');
            if (offline) setAutosaveRetry((count) => count + 1);
            else if (!failed) setAutosaveRetry(0);
            if (!autosave) setIsSaving(false);
            const saveAgain = autosave && manualSaveQueued.current;
            manualSaveQueued.current = false;
            if (saveAgain) void saveDraft(false);
        }
    }, [landingPage.id, publishing]);
    const handleSave = useCallback(() => { void saveDraft(false); }, [saveDraft]);

    // Autosave after a short pause in editing; retry more slowly when the server cannot be reached.
    useEffect(() => {
        if (!dirty || loadedAst !== initialAst || autosaveBlocked || isSaving || publishing) return;
        const timer = window.setTimeout(() => void saveDraft(true), autosaveRetry > 0 ? AUTOSAVE_RETRY_DELAY : AUTOSAVE_DELAY);
        return () => window.clearTimeout(timer);
    }, [ast, dirty, loadedAst, initialAst, autosaveBlocked, autosaveRetry, isSaving, publishing, saveDraft, savedRevision?.id]);

    // Shortcuts for the selected block; they stay out of text fields, menus and dialogs.
    const handleBlockShortcut = useCallback((e: KeyboardEvent) => {
        const target = e.target instanceof Element ? e.target : null;
        if (e.defaultPrevented || e.repeat || target?.closest('input, textarea, select, [contenteditable]') || document.querySelector('[role="dialog"], [role="menu"]')) return;
        const store = useBuilderStore.getState();
        const id = store.selectedBlockId;
        const key = e.key.toLowerCase();
        const modifier = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;

        if (modifier && key === 'v') {
            if (pasteBlock(Object.keys(blockDefinitions))) e.preventDefault();
            return;
        }
        if (!id) return;
        if (modifier && (key === 'c' || key === 'x')) {
            // Leave the browser's own copy alone when some text is selected.
            if (window.getSelection()?.toString() || !copyBlock(id)) return;
            e.preventDefault();
            if (key === 'x') store.removeBlock(id);
            setSaveSuccess({ en: 'Block copied. Press Ctrl+V to paste it on this or another page.', bn: 'ব্লক কপি হয়েছে। এই বা অন্য পেজে বসাতে Ctrl+V চাপুন।' });
            setTimeout(() => setSaveSuccess(null), 3500);
        } else if (modifier && key === 'd') {
            e.preventDefault();
            store.duplicateBlock(id);
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (key === 'delete' || key === 'backspace')) {
            e.preventDefault();
            store.removeBlock(id);
        } else if (e.altKey && !e.ctrlKey && !e.metaKey && (key === 'arrowup' || key === 'arrowdown')) {
            e.preventDefault();
            const location = store.findParent(id);
            if (location) store.reorderBlocks(location.index, location.index + (key === 'arrowup' ? -1 : 1), location.parent?.id ?? null);
        } else if (key === 'escape') {
            store.setSelectedBlockId(null);
        }
    }, [blockDefinitions]);

    const handlePublish = async () => {
        if (publishing || saveGuard.current || !savedRevision || JSON.stringify(useBuilderStore.getState().ast) !== savedSignature) return;
        setPublishing(true);
        setPublishError(null);
        try {
            const response = await fetch(`/admin/landing-pages/${landingPage.id}/publish`, {
                method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrfToken() },
                body: JSON.stringify({ revision_id: savedRevision.id }),
            });
            const data = await response.json() as { message?: string; published_revision_id?: number };
            if (!response.ok) { setPublishError(data.message || { en: 'Could not publish.', bn: 'প্রকাশ করা যায়নি।' }); return; }
            setPageState(current => ({ ...current, status: 'published', published_revision_id: data.published_revision_id ?? savedRevision.id, revisions: current.revisions?.map(rev => rev.id === savedRevision.id ? { ...rev, is_autosave: false } : rev) }));
            setChecklistOpen(false);
            setSaveSuccess({ en: `Published revision #${savedRevision.revision_number}.`, bn: `সংস্করণ #${savedRevision.revision_number} প্রকাশিত হয়েছে।` });
        } catch { setPublishError({ en: 'Connection lost. Check whether the page was published before trying again.', bn: 'সংযোগ বিচ্ছিন্ন হয়েছে। পেজটি প্রকাশ হয়েছে কি না যাচাই করে আবার চেষ্টা করুন।' }); }
        finally { setPublishing(false); }
    };

    // Global keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const isModifier = e.ctrlKey || e.metaKey;

            if (isModifier && e.key.toLowerCase() === 's') {
                e.preventDefault();
                handleSave();
            } else if (isModifier && (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLElement && (e.target.isContentEditable || !!e.target.closest('[contenteditable="true"], [contenteditable="plaintext-only"]'))))) {
                return; // Let the browser undo/redo within the focused editor.
            } else if (isModifier && e.key.toLowerCase() === 'z') {
                if (e.shiftKey) {
                    e.preventDefault();
                    if (canRedo()) redo();
                } else {
                    e.preventDefault();
                    if (canUndo()) undo();
                }
            } else if (isModifier && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                if (canRedo()) redo();
            } else {
                handleBlockShortcut(e);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleSave, handleBlockShortcut, undo, redo, canUndo, canRedo]);

    // Warn about unsaved changes on browser close or navigation away
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (JSON.stringify(useBuilderStore.getState().ast) !== savedSignature) {
                e.preventDefault();
                e.returnValue = '';
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [savedSignature]);

    // In-app links do not trigger beforeunload, so ask before they discard recent changes.
    useEffect(() => router.on('before', (event) => {
        if (event.detail.visit.prefetch || JSON.stringify(useBuilderStore.getState().ast) === savedSignature) return;
        if (!window.confirm(bn ? 'শেষ পরিবর্তনগুলো এখনো সংরক্ষিত হয়নি। সংরক্ষণ না করেই বের হবেন?' : 'Your latest changes are not saved yet. Leave without saving?')) {
            event.preventDefault();
            return;
        }
        leaveWithoutSaving.current = true;
    }), [savedSignature, bn]);

    // Browser Back cannot be paused, so keep the latest changes as an autosave on the way out.
    const latest = useRef({ savedSignature, autosaveBlocked });
    latest.current = { savedSignature, autosaveBlocked };
    useEffect(() => () => {
        const current = useBuilderStore.getState().ast;
        if (leaveWithoutSaving.current || latest.current.autosaveBlocked || saveGuard.current || JSON.stringify(current) === latest.current.savedSignature) return;
        void fetch(`/admin/landing-pages/${landingPage.id}/revisions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': csrfToken() },
            body: JSON.stringify({ ast: current, base_revision_id: savedRevisionId.current, autosave: true }),
        }).catch(() => undefined);
    }, [landingPage.id]);

    // Configure sensors for drag and drop
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Handle drag start so palette drags show a floating preview.
    const handleDragStart = (event: DragStartEvent) => {
        const data = event.active.data.current as
            { source?: string; blockType?: BlockType; presetId?: SectionPresetId } | undefined;

        if (data?.source === 'section-preset' && data.presetId) setSectionDragId(data.presetId);
        if (data?.source === 'palette' && data.blockType) {
            setPaletteDragType(data.blockType);
        }
    };

    const handleDragCancel = () => {
        setSectionDragId(null);
        setPaletteDragType(null);
    };

    const createBlock = (blockType: BlockType): Block | null => {
        const def = blockDefinitions[blockType];

        if (!def) {
            return null;
        }

        const uniqueSuffix = Math.random().toString(36).substring(2, 8);
        const blockPrefix = blockType.toLowerCase().replace('block', '');
        const newBlockId = `blk_${blockPrefix}_${uniqueSuffix}`;

        let initialProps = { ...def.defaultProps };

        // Pre-fill target product(s) for commerce blocks
        if (blockType === 'ProductSelectorBlock' || blockType === 'CodCheckoutBlock') {
            const defaultProdIds = linkedProductIds.length > 0
                ? linkedProductIds
                : (products[0]?.id ? [products[0].id] : []);
            initialProps = {
                ...initialProps,
                productId: defaultProdIds[0] ?? 0,
                productIds: defaultProdIds,
            };
        }

        const isContainer = blockType === 'ContainerBlock' || blockType === 'GridBlock';

        return {
            id: newBlockId,
            type: blockType,
            props: initialProps,
            styles: { ...def.defaultStyles },
            children: isContainer ? [] : undefined,
        };
    };

    const insertBlock = (blockType: BlockType, parentId: string | null, index?: number) => {
        const newBlock = createBlock(blockType);

        if (!newBlock) {
            return;
        }

        addBlock(newBlock, parentId, index);
    };

    // Ready sections are inserted at page level so their nested blocks stay within AST depth limits.
    const insertSection = (id: SectionPresetId, index?: number) => {
        const built = buildSectionPreset(id, blockDefinitions);
        const [block] = syncDefaultProductInBlockTree([built], linkedProductIds);
        if (addBlock(block, null, index)) {
            // Select the purpose-built content block so its controls open immediately.
            setSelectedBlockId(block.children?.[block.children.length - 1]?.id ?? block.id);
            setSectionAnchorId(null);
        }
    };
    const handleAddSavedSection = (block: Block) => {
        const [copy] = syncDefaultProductInBlockTree([cloneBlockWithFreshIds(block)], linkedProductIds);
        const current = useBuilderStore.getState();
        if (addBlock(copy, null, sectionInsertionIndex(current.ast.blocks, sectionAnchorId || current.selectedBlockId, true))) setSectionAnchorId(null);
    };
    const handleAddSection = (id: SectionPresetId) => {
        const current = useBuilderStore.getState();
        insertSection(id, sectionInsertionIndex(current.ast.blocks, sectionAnchorId || current.selectedBlockId, true));
    };

    // Handle drag end reordering, cross-container moving and palette drops.
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        const activeData = active.data.current as
            { source?: string; blockType?: BlockType; presetId?: SectionPresetId } | undefined;
        const paletteType = activeData?.source === 'palette' ? activeData.blockType : null;

        setPaletteDragType(null);
        setSectionDragId(null);

        if (!over) {
            return;
        }

        const placement = dragPlacementFromEvent(useBuilderStore.getState().ast.blocks, event);
        if (!placement) return;
        if (placement.error) {
            useBuilderStore.setState({ operationError: placement.error });
            return;
        }
        if (activeData?.source === 'section-preset' && activeData.presetId) {
            insertSection(activeData.presetId, placement.index);
        } else if (paletteType) {
            insertBlock(paletteType, placement.parentId, placement.index);
        } else {
            moveBlock(String(active.id), placement.parentId, placement.index);
        }
    };

    // Clear targetContainerId automatically if the container block was removed
    useEffect(() => {
        if (targetContainerId && (!findBlockInTree(ast.blocks, targetContainerId) || (selectedBlockId && selectedBlockId !== targetContainerId))) {
            setTargetContainerId(null);
        }
    }, [ast.blocks, targetContainerId, selectedBlockId]);
    useEffect(() => {
        if (sectionAnchorId && !findBlockInTree(ast.blocks, sectionAnchorId)) setSectionAnchorId(null);
    }, [ast.blocks, sectionAnchorId]);

    // Prefer the deepest target under the pointer; an outside pointer is not a drop.
    const customCollisionDetection: CollisionDetection = useCallback((args) => {
        const collisions = pointerWithin(args);
        if (collisions.length) {
            return [...collisions].sort((a, b) => {
                const depth = (id: string) => {
                    if (id === 'canvas_end_drop') return 0;
                    const blockId = id.startsWith('container_drop_') ? id.slice('container_drop_'.length) : id;
                    return findBlockPath(ast.blocks, blockId)?.length ?? -1;
                };
                const difference = depth(String(b.id)) - depth(String(a.id));
                if (difference) return difference;
                return Number(String(b.id).startsWith('container_drop_')) - Number(String(a.id).startsWith('container_drop_'));
            });
        }
        return args.pointerCoordinates ? [] : closestCenter(args);
    }, [ast.blocks]);

    // Add a block from the palette. Clicking inserts relative to the current
    // selection (or into the selected container) unless explicit root (`null`) is chosen.
    const handleAddBlock = (blockType: BlockType, targetParentId?: string | null) => {
        if (targetParentId === null) {
            const insertIndex = selectedBlockId
                ? sectionInsertionIndex(ast.blocks, selectedBlockId, true)
                : undefined;
            insertBlock(blockType, null, insertIndex);
            return;
        }

        const explicitTarget = targetParentId ?? targetContainerId;

        if (explicitTarget) {
            const existingContainer = findBlockInTree(ast.blocks, explicitTarget);
            if (
                existingContainer &&
                (existingContainer.type === 'ContainerBlock' ||
                    existingContainer.type === 'GridBlock')
            ) {
                insertBlock(blockType, explicitTarget, undefined);
                return;
            }
            setTargetContainerId(null);
        }

        if (selectedBlockId) {
            const selectedBlock = findBlockInTree(ast.blocks, selectedBlockId);
            const selectedInfo = findParentInTree(ast.blocks, selectedBlockId);

            if (selectedBlock && selectedInfo) {
                if (selectedBlock.type === 'ContainerBlock' || selectedBlock.type === 'GridBlock') {
                    insertBlock(blockType, selectedBlock.id, undefined);
                    return;
                }

                insertBlock(
                    blockType,
                    selectedInfo.parent ? selectedInfo.parent.id : null,
                    selectedInfo.index + 1
                );
                return;
            }
        }

        insertBlock(blockType, null, undefined);
    };

    const handleOpenAiForNew = () => {
        setAiEditingTarget(null);
        setIsAiOpen(true);
    };

    const handleEditBlockWithAi = (blockId: string) => {
        const block = findBlockInTree(useBuilderStore.getState().ast.blocks, blockId);
        if (!block) return;

        const blockDef = blockDefinitions[block.type];
        const label = blockLabel(block.type, blockDef?.name || block.type, bn);
        setAiEditingTarget({
            blockId: block.id,
            mode: block.type === 'HtmlBlock' ? 'html' : 'blocks',
            blocks: [block],
            label,
        });
        setIsAiOpen(true);
    };

    const handleInsertAiDesign = (generatedBlocks: Block[]) => {
        // Insert the reviewed design below the currently selected section (or at page end if none selected).
        const syncedBlocks = syncDefaultProductInBlockTree(generatedBlocks, linkedProductIds);
        const current = useBuilderStore.getState();
        const targetIndex = current.selectedBlockId
            ? sectionInsertionIndex(current.ast.blocks, current.selectedBlockId, true)
            : undefined;
        if (addBlocks(syncedBlocks, null, targetIndex)) {
            setAiEditingTarget(null);
            setIsAiOpen(false);
            return;
        }
        return useBuilderStore.getState().operationError || (bn ? 'ডিজাইন যোগ করা যায়নি।' : 'Could not add the design.');
    };

    const handleReplaceAiDesign = (targetBlockId: string, generatedBlocks: Block[]) => {
        const syncedBlocks = syncDefaultProductInBlockTree(generatedBlocks, linkedProductIds);
        if (replaceTargetWithBlocks(targetBlockId, syncedBlocks)) {
            setAiEditingTarget(null);
            setIsAiOpen(false);
            return;
        }
        return useBuilderStore.getState().operationError || (bn ? 'ডিজাইন আপডেট করা যায়নি।' : 'Could not update the design.');
    };

    const handleApplyTemplate = (templateBlocks: Block[], mode: 'replace' | 'append') => {
        applyTemplateChoice(templateBlocks, mode, {
            hasContent: () => useBuilderStore.getState().ast.blocks.length > 0,
            confirmReplace: () => window.confirm(bn ? 'এই টেমপ্লেট দিলে ক্যানভাসের বর্তমান সব ব্লক প্রতিস্থাপিত হবে, অসংরক্ষিত কাজসহ। পেজের সেটিংস থাকবে এবং Undo দিয়ে আগের ক্যানভাস ফেরানো যাবে। চালিয়ে যাবেন?' : 'Applying this template will replace all current canvas blocks, including unsaved work. Page settings remain, and Undo can restore the previous canvas. Continue?'),
            replace: replaceBlocks,
            append: (blocks) => addBlocks(blocks, null),
            close: () => setIsTemplatesOpen(false),
        });
    };

    return (
        <>
            <Head title={`${bn ? 'বিল্ডার' : 'Builder'} - ${landingPage.title}`} />

            <div
                className="h-screen flex flex-col bg-slate-100 overflow-hidden font-sans"
                style={themeTokens?.bodyFont ? { fontFamily: themeTokens.bodyFont } : undefined}
            >
                {/* Header TopBar */}
                <TopBar
                    landingPage={pageState}
                    isSaving={isSaving || publishing}
                    hasUnsavedChanges={dirty}
                    autosaveStatus={autosaveStatus}
                    savedRevisionNumber={savedRevision?.revision_number ?? null}
                    hasUnpublishedDraft={!!savedRevision && (pageState.status !== 'published' || pageState.published_revision_id !== savedRevision.id)}
                    saveSuccess={editorFeedbackText(saveSuccess, bn)}
                    saveError={editorFeedbackText(saveError, bn)}
                    onSave={handleSave}
                    onOpenPublish={() => { if (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) document.activeElement.blur(); setPublishError(null); setChecklistOpen(true); }}
                    onOpenRevisions={() => setIsRevisionsOpen(true)}
                    onOpenTemplates={() => setIsTemplatesOpen(true)}
                    onOpenAi={handleOpenAiForNew}
                />

                {/* Main 2-Column Elementor-Style Workspace (Unified Left Panel + Full-Width Canvas) */}
                <DndContext
                    sensors={sensors}
                    collisionDetection={customCollisionDetection}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragCancel={handleDragCancel}
                >
                    <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
                        <div className="flex shrink-0 gap-2 border-b border-slate-200 bg-white px-3 py-2 md:hidden" aria-label={bn ? 'কাজের জায়গার ভিউ' : 'Workspace view'}>
                            <button type="button" aria-pressed={smallScreenPane === 'panel'} onClick={() => setSmallScreenPane('panel')} className="rounded border border-slate-300 px-3 py-1 text-xs font-bold aria-pressed:bg-primary-700 aria-pressed:text-white">{bn ? 'ব্লক ও সেটিংস' : 'Blocks & Settings'}</button>
                            <button type="button" aria-pressed={smallScreenPane === 'canvas'} onClick={() => setSmallScreenPane('canvas')} className="rounded border border-slate-300 px-3 py-1 text-xs font-bold aria-pressed:bg-primary-700 aria-pressed:text-white">{bn ? 'ক্যানভাস' : 'Canvas'}</button>
                        </div>
                        <div className="flex min-h-0 flex-1 overflow-hidden">
                        <div className={`${smallScreenPane === 'panel' ? 'flex' : 'hidden'} w-full min-w-0 md:flex md:w-auto`}>
                        <LeftSidebar
                            width={leftWidth}
                            blockDefinitions={blockDefinitions}
                            products={products}
                            onAddBlock={handleAddBlock}
                            onAddSection={handleAddSection}
                            targetContainerId={targetContainerId}
                            onClearTargetContainer={() => { setTargetContainerId(null); setSelectedBlockId(null); }}
                            onEnterContainer={(id) => { setTargetContainerId(id); setSectionAnchorId(null); }}
                            paletteRequest={paletteRequest}
                            sectionAnchorId={sectionAnchorId}
                            onClearSectionAnchor={() => setSectionAnchorId(null)}
                            savedSectionsVersion={savedSectionsVersion}
                            onAddSavedSection={handleAddSavedSection}
                        />

                        </div>
                        {/* Left Panel Resize Handle (Mouse Drag) */}
                        <div
                            onMouseDown={startResizingLeft}
                            title={bn ? 'প্যানেলের প্রস্থ পরিবর্তন করতে টানুন' : 'Drag to resize panel'}
                            className="hidden md:flex w-1.5 hover:w-2 bg-transparent hover:bg-primary-500/30 active:bg-primary-600 transition-all cursor-col-resize items-center justify-center relative select-none z-20 shrink-0 group"
                        >
                            <div className="w-0.5 h-8 bg-gray-300 group-hover:bg-primary-600 rounded-full transition-colors" />
                        </div>

                        <div className={`${smallScreenPane === 'canvas' ? 'flex' : 'hidden'} min-w-0 flex-1 md:flex`}>
                        {loadedAst === initialAst && <Canvas
                            blockDefinitions={blockDefinitions}
                            themeTokens={themeTokens}
                            onOpenTemplates={() => setIsTemplatesOpen(true)}
                            onOpenAi={handleOpenAiForNew}
                            onEditWithAi={handleEditBlockWithAi}
                            onAddSectionNear={(id) => { setSmallScreenPane('panel'); setSectionAnchorId(id); setTargetContainerId(null); setPaletteRequest((count) => count + 1); }}
                            onAddBlockToContainer={(containerId) => {
                                setSmallScreenPane('panel');
                                setSelectedBlockId(containerId);
                                setTargetContainerId(containerId);
                                setSectionAnchorId(null);
                                setPaletteRequest((count) => count + 1);
                            }}
                        />}
                        </div>
                        </div>
                    </div>

                    <DragOverlay dropAnimation={null}>
                        {sectionDragId ? (
                            <div className="rounded-xl border-2 border-primary-400 bg-white px-3 py-2 text-xs font-bold shadow-xl">{(() => { const preset = SECTION_PRESETS.find(item => item.id === sectionDragId); return bn ? preset?.label : preset?.name; })()}</div>
                        ) : paletteDragType && blockDefinitions[paletteDragType] ? (
                            <div className="flex items-center gap-2 rounded-xl border-2 border-primary-400 bg-white px-3 py-2 text-xs font-extrabold text-primary-800 shadow-2xl">
                                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-50 text-primary-700">
                                    <Plus className="h-3.5 w-3.5" />
                                </span>
                                {blockLabel(paletteDragType, blockDefinitions[paletteDragType].name, bn)}
                            </div>
                        ) : null}
                    </DragOverlay>
                </DndContext>

                {sectionToSave && (
                    <SaveSectionModal
                        block={sectionToSave}
                        defaultName={blockLabel(sectionToSave.type, blockDefinitions[sectionToSave.type]?.name || sectionToSave.type, bn)}
                        onClose={() => setSectionToSave(null)}
                        onSaved={() => {
                            setSectionToSave(null);
                            setSavedSectionsVersion((count) => count + 1);
                            setSaveSuccess({ en: 'Section saved in “My sections”.', bn: 'সেকশন “আমার সেকশন”-এ সেভ হয়েছে।' });
                            setTimeout(() => setSaveSuccess(null), 3500);
                        }}
                    />
                )}

                {/* Slide-over Revisions & Restore Drawer */}
                <RevisionsDrawer
                    isOpen={isRevisionsOpen}
                    landingPage={pageState}
                    onClose={() => setIsRevisionsOpen(false)}
                    onRestored={(msg) => {
                        setSaveSuccess(msg);
                        setTimeout(() => setSaveSuccess(null), 4000);
                    }}
                />

                {checklistOpen && <PublishChecklist issues={issues} dirty={dirty} revisionNumber={savedRevision?.revision_number ?? null} isPublishing={publishing} error={editorFeedbackText(publishError, bn)} onClose={closeChecklist} onPublish={handlePublish} onReviewMobile={() => { setSmallScreenPane('canvas'); setViewport('mobile'); setChecklistOpen(false); }} onSelectBlock={(id) => { setSelectedBlockId(id); setSmallScreenPane('panel'); setChecklistOpen(false); requestAnimationFrame(() => { const element = [...document.querySelectorAll<HTMLElement>('[data-lc-block-id]')].find(node => node.dataset.lcBlockId === id); element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }); }} />}

                <TemplatesModal
                    isOpen={isTemplatesOpen}
                    onClose={closeTemplates}
                    blockDefinitions={blockDefinitions}
                    hasCanvasContent={ast.blocks.length > 0}
                    defaultProductId={landingPage.product_id || 0}
                    products={products}
                    operationError={operationError}
                    onApplyTemplate={handleApplyTemplate}
                />

                <AiGenerateModal
                    isOpen={isAiOpen}
                    onClose={() => { setIsAiOpen(false); setAiEditingTarget(null); }}
                    onInsert={handleInsertAiDesign}
                    onReplace={handleReplaceAiDesign}
                    editingTarget={aiEditingTarget}
                    landingPageId={landingPage.id}
                    aiConfig={ai}
                />
            </div>
        </>
    );
}
