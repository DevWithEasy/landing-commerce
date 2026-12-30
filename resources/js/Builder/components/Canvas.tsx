import { useDndMonitor, useDroppable } from '@dnd-kit/core';
import {
    SortableContext,
    horizontalListSortingStrategy,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Box,
    Check,
    ChevronDown,
    ChevronUp,
    ClipboardCopy,
    ClipboardPaste,
    Copy,
    Eye,
    EyeOff,
    GripVertical,
    Grip,
    Layers,
    Plus,
    RotateCcw,
    Save,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { BuilderStartChoices } from './BuilderStartChoices';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { MediaPickerModal } from './MediaPickerModal';
import { CtaDestinationControl } from './CtaDestinationControl';
import { resolveEffectivePagePrimaryColor } from '../styleSystem';
import { ContainerBlock } from '../blocks/ContainerBlock';
import { GridBlock } from '../blocks/GridBlock';
import { renderAstBlock } from '../blocks';
import { findBlockInTree, findParentInTree, useBuilderStore } from '../stores/useBuilderStore';
import { dragPlacementFromEvent, type DragPlacement } from '../dragPlacement';
import { CYCLE_ERROR, INVALID_PARENT_ERROR, MAX_BLOCK_DEPTH, NESTING_ERROR } from '../treeRules';
import { blockLabel } from '../blockLabels';
import { copiedBlock, copyBlock, pasteBlock } from '../blockClipboard';
import { hasInlineText, inlineTargetAt, inlineTargetsIn, inlineValuePatch, readInlineValue, type InlineTarget } from '../inlineTargets';
import { inspectMobilePreview, type MobileWarning } from '../mobileDiagnostics';
import { resizedWidthPercent, setDeviceBlockWidth } from '../resizeBlockWidth';
import { clampPreviewWidth, DEVICE_DESIGN_WIDTHS, PREVIEW_WIDTH_LIMITS, previewScale } from '../previewSizing';
import {
    DEVICE_LABELS,
    buildElementStyleCss,
    buildRootStyleCss,
    getBlockScopeClass,
    getBlockWrapperStyle,
    resolveBlocksForViewport,
    sanitizeAnchorId,
} from '../styleSystem';
import type {
    Block,
    BlockDefinition,
    BlockType,
    BuilderThemeTokens,
    ContainerBlockProps,
    GridBlockProps,
} from '@/types';

const canvasErrorLabel = (message: string, bn: boolean) => bn ? message : ({ [NESTING_ERROR]: `Cannot place here: nesting is limited to ${MAX_BLOCK_DEPTH} levels and only Container or Grid may contain blocks.`, [INVALID_PARENT_ERROR]: 'The destination was not found or is not a Container/Grid.', [CYCLE_ERROR]: 'A block cannot be placed inside itself or its descendants.', 'সরানোর block পাওয়া যায়নি।': 'The block to move was not found.' } as Record<string, string>)[message] ?? message;

const DragPlacementContext = createContext<DragPlacement | null>(null);

export interface CanvasProps {
    blockDefinitions: Record<BlockType, BlockDefinition>;
    themeTokens?: BuilderThemeTokens;
    onAddBlockToContainer?: (containerId: string) => void;
    onOpenTemplates: () => void;
    onOpenAi: () => void;
    onEditWithAi?: (blockId: string) => void;
    onAddSectionNear?: (rootId: string) => void;
}

export function Canvas({ blockDefinitions, themeTokens, onAddBlockToContainer, onOpenTemplates, onOpenAi, onEditWithAi, onAddSectionNear }: CanvasProps) {
    const bn = useAdminLanguage() === 'bn';
    const [showStartChoices, setShowStartChoices] = useState(true);
    const {
        ast,
        viewport,
        selectedBlockId,
        setSelectedBlockId,
        removeBlock,
        duplicateBlock,
        reorderBlocks,
        lastDeleted,
        operationError,
        clearOperationError,
        clearLastDeleted,
        undo,
    } = useBuilderStore();
    const { setNodeRef: setEndDropRef, isOver: isEndDropOver } = useDroppable({
        id: 'canvas_end_drop',
    });
    const [isDragging, setIsDragging] = useState(false);
    const [placement, setPlacement] = useState<DragPlacement | null>(null);
    const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
    const [cleanView, setCleanView] = useState(false);
    const [availableWidth, setAvailableWidth] = useState(0);
    const [surfaceHeight, setSurfaceHeight] = useState(0);
    const [previewWidths, setPreviewWidths] = useState({ ...DEVICE_DESIGN_WIDTHS });
    const [widthDraft, setWidthDraft] = useState(String(DEVICE_DESIGN_WIDTHS[viewport]));
    const [fitPreview, setFitPreview] = useState(true);
    const [mobileWarnings, setMobileWarnings] = useState<MobileWarning[] | null>(null);
    const viewportMeasureRef = useRef<HTMLDivElement>(null);
    const surfaceRef = useRef<HTMLDivElement>(null);

    useDndMonitor({
        onDragStart: () => setIsDragging(true),
        onDragMove: (event) => setPlacement(dragPlacementFromEvent(useBuilderStore.getState().ast.blocks, event)),
        onDragOver: (event) => setPlacement(dragPlacementFromEvent(useBuilderStore.getState().ast.blocks, event)),
        onDragEnd: () => { setIsDragging(false); setPlacement(null); },
        onDragCancel: () => { setIsDragging(false); setPlacement(null); },
    });

    useEffect(() => {
        if (!lastDeleted) {
            return;
        }

        const timer = window.setTimeout(() => {
            clearLastDeleted();
        }, 5000);

        return () => window.clearTimeout(timer);
    }, [lastDeleted, clearLastDeleted]);

    useEffect(() => {
        const element = viewportMeasureRef.current;

        if (!element || typeof ResizeObserver === 'undefined') {
            return;
        }

        const observer = new ResizeObserver((entries) => {
            const width = entries[0]?.contentRect.width ?? 0;
            setAvailableWidth(width);
        });

        observer.observe(element);
        setAvailableWidth(element.clientWidth);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const element = surfaceRef.current;

        if (!element || typeof ResizeObserver === 'undefined') {
            return;
        }

        const syncHeight = () => setSurfaceHeight(element.offsetHeight);
        const observer = new ResizeObserver(syncHeight);

        observer.observe(element);
        syncHeight();

        return () => observer.disconnect();
    }, [viewport]);

    useEffect(() => {
        setWidthDraft(String(previewWidths[viewport]));
    }, [viewport, previewWidths]);

    useEffect(() => { setMobileWarnings(null); }, [ast, viewport, previewWidths, fitPreview, availableWidth]);

    const applyWidth = () => {
        const next = widthDraft.trim() === '' ? DEVICE_DESIGN_WIDTHS[viewport] : clampPreviewWidth(viewport, Number(widthDraft));
        setPreviewWidths((current) => ({ ...current, [viewport]: next }));
        setWidthDraft(String(next));
    };

    const blocks = useMemo(
        () => resolveBlocksForViewport(ast.blocks || [], viewport),
        [ast.blocks, viewport]
    );
    const settings = ast.settings || {};
    const rawPageFont = typeof settings.fontFamily === 'string' ? settings.fontFamily.trim() : '';
    const hasExplicitPageFont = rawPageFont !== '' && rawPageFont !== 'Inter';
    const themeDefaultFont = themeTokens?.bodyFont || "'Hind Siliguri', 'Inter', sans-serif";
    const pageFontFamily = hasExplicitPageFont ? rawPageFont : themeDefaultFont;
    const pageBgColor = settings.backgroundColor || '#ffffff';

    const designWidth = previewWidths[viewport];
    const scale = previewScale(availableWidth, designWidth, fitPreview);
    const isScaledDown = scale < 1;
    const scaledHeight = surfaceHeight > 0 ? surfaceHeight * scale : 0;

    // The outline is outside the design surface: 768px means 768px of content,
    // not 768px including a simulated device border.
    const viewportClasses = {
        desktop: 'shadow-lg ring-1 ring-slate-300',
        tablet: 'shadow-xl ring-4 ring-slate-700',
        mobile: 'shadow-xl ring-4 ring-slate-800',
    }[viewport];

    const effectivePrimaryColor = resolveEffectivePagePrimaryColor(settings, themeTokens?.primaryColor);
    const canvasStyle: CSSProperties & Record<string, string | number | undefined> = {
        '--primary-color': effectivePrimaryColor,
        // Universal `--lc-*` theme tokens — must mirror show.blade.php exactly so
        // the Editor Canvas and published page render with zero drift.
        '--lc-primary': effectivePrimaryColor,
        '--lc-primary-soft': themeTokens?.primarySoft || 'color-mix(in srgb, var(--lc-primary) 12%, #ffffff)',
        '--lc-surface': themeTokens?.surfaceColor || '#ffffff',
        '--lc-page-bg': themeTokens?.pageBgColor || pageBgColor,
        '--lc-ink': themeTokens?.inkColor || '#1c1917',
        '--lc-muted': themeTokens?.mutedColor || '#78716c',
        '--lc-heading-font': hasExplicitPageFont ? pageFontFamily : themeTokens?.headingFont || themeDefaultFont,
        '--lc-body-font': pageFontFamily,
        '--font-sans': pageFontFamily,
        '--font-serif': pageFontFamily,
        fontFamily: pageFontFamily,
        backgroundColor: pageBgColor,
        containerType: 'inline-size',
        width: `${designWidth}px`,
        minHeight: 'calc(100vh - 12rem)',
        ...(isScaledDown
            ? {
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  marginLeft: `-${designWidth / 2}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
              }
            : {
                  position: 'relative',
                  marginLeft: 'auto',
                  marginRight: 'auto',
              }),
    };

    return (
        <DragPlacementContext.Provider value={placement}>
        <main
            className="flex-1 h-full min-h-0 min-w-0 w-full bg-slate-100/90 flex flex-col overflow-hidden"
            onClick={() => setSelectedBlockId(null)}
        >
            <div className="shrink-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs px-4 py-2" onClick={(event) => event.stopPropagation()}>
                {(operationError || (lastDeleted && lastDeleted.after === ast) || (isDragging && placement)) && !cleanView && (
                    <div className="mx-auto mb-2 flex max-w-2xl items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow" role={operationError ? 'alert' : 'status'}>
                        {operationError ? (
                            <>
                                <span>{canvasErrorLabel(operationError, bn)}</span>
                                <button type="button" onClick={clearOperationError} className="font-bold">
                                    {bn ? 'বন্ধ করুন' : 'Dismiss'}
                                </button>
                            </>
                        ) : isDragging && placement ? (
                            <span>
                                {placement.error
                                    ? canvasErrorLabel(placement.error, bn)
                                    : placement.position === 'inside'
                                      ? bn
                                          ? 'এই Container-এর ভেতরে বসবে'
                                          : 'Place inside this Container'
                                      : placement.position === 'end'
                                        ? bn
                                            ? 'পেজের শেষে বসবে'
                                            : 'Place at the end of the page'
                                        : placement.position === 'before'
                                          ? bn
                                              ? 'নীল রেখার আগে বসবে'
                                              : 'Place before the blue line'
                                          : bn
                                            ? 'নীল রেখার পরে বসবে'
                                            : 'Place after the blue line'}
                            </span>
                        ) : (
                            <>
                                <span>{bn ? 'Block মুছে ফেলা হয়েছে।' : 'Block deleted.'}</span>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={undo} className="font-bold text-primary-700 underline">
                                        {bn ? 'মুছে ফেলা ফেরান' : 'Undo delete'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={clearLastDeleted}
                                        aria-label={bn ? 'বার্তাটি বন্ধ করুন' : 'Dismiss delete notice'}
                                        title={bn ? 'বন্ধ করুন' : 'Dismiss'}
                                        className="rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
                <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 shadow-2xs">
                <span className="font-bold text-slate-800">{bn ? ({ desktop: 'ডেস্কটপ', tablet: 'ট্যাবলেট', mobile: 'মোবাইল' }[viewport]) : DEVICE_LABELS[viewport]} {bn ? 'প্রিভিউ' : 'preview'}</span>
                <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                <label htmlFor="preview-width" className="font-medium">Width</label>
                <div className="flex items-center overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-primary-500">
                    <input id="preview-width" type="number" inputMode="numeric"
                        min={PREVIEW_WIDTH_LIMITS[viewport].min} max={PREVIEW_WIDTH_LIMITS[viewport].max}
                        value={widthDraft} onChange={(event) => setWidthDraft(event.target.value)}
                        onBlur={applyWidth} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                        className="h-7 w-16 border-0 bg-transparent px-2 py-0 text-right text-xs text-slate-800 focus:ring-0" />
                    <span className="pr-2 text-[10px] text-slate-400">px</span>
                </div>
                <button type="button" onClick={() => { setPreviewWidths((current) => ({ ...current, [viewport]: DEVICE_DESIGN_WIDTHS[viewport] })); setWidthDraft(String(DEVICE_DESIGN_WIDTHS[viewport])); }}
                    title={bn ? 'প্রিভিউর Width রিসেট করুন' : 'Reset preview width'} aria-label={bn ? 'প্রিভিউর Width রিসেট করুন' : 'Reset preview width'} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><RotateCcw className="h-3.5 w-3.5" /></button>
                <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                <div className="inline-flex rounded-md bg-slate-100 p-0.5" aria-label={bn ? 'প্রিভিউ জুম' : 'Preview zoom'}>
                    <button type="button" onClick={() => setFitPreview(true)} aria-pressed={fitPreview} className={`rounded px-2 py-1 font-semibold ${fitPreview ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'}`}>{bn ? 'ফিট' : 'Fit'}</button>
                    <button type="button" onClick={() => setFitPreview(false)} aria-pressed={!fitPreview} className={`rounded px-2 py-1 font-semibold ${!fitPreview ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'}`}>100%</button>
                </div>
                <span className="text-[10px] text-slate-400" aria-live="polite">{Math.round(scale * 100)}% {bn ? 'জুম' : 'zoom'}</span>
                <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                <button
                    type="button"
                    onClick={() => {
                        setCleanView((prev) => !prev);
                        if (!cleanView) {
                            setHoveredBlockId(null);
                            setSelectedBlockId(null);
                        }
                    }}
                    aria-pressed={cleanView}
                    title={cleanView ? (bn ? 'এডিটরের Border ও হ্যান্ডেল দেখান' : 'Show editor outlines and handles') : (bn ? 'প্রকৃত ভিউ দেখতে এডিটরের Border লুকান' : 'Hide editor outlines for real live view')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        cleanView
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                >
                    {cleanView ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{cleanView ? (bn ? 'প্রকৃত ভিউ বন্ধ করুন' : 'Exit Real View') : (bn ? 'প্রকৃত ভিউ' : 'Real View')}</span>
                </button>
            </div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 pt-6 pb-28">
            {viewport === 'mobile' && !cleanView && (
                <div className="mx-auto mb-4 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950" onClick={event => event.stopPropagation()}>
                    <div className="flex flex-wrap items-center justify-between gap-2"><span>{bn ? 'মোবাইল প্রিভিউ: ছোট CTA বা পেজের বাইরে চলে যাওয়া অংশ পরীক্ষা করুন।' : 'Mobile preview: check for small CTAs or content extending beyond the page.'}</span><button type="button" className="rounded border border-amber-500 bg-white px-2 py-1 font-bold" onClick={() => setMobileWarnings(surfaceRef.current ? inspectMobilePreview(surfaceRef.current, scale) : [])}>{bn ? 'মোবাইল পরীক্ষা করুন' : 'Check mobile'}</button></div>
                    {mobileWarnings && <div role="status" className="mt-2 space-y-1">
                        {mobileWarnings.length === 0 ? <p>{bn ? 'পরীক্ষিত CTA বা অংশে কোনো স্পষ্ট সমস্যা পাওয়া যায়নি।' : 'No obvious issues found in the checked CTAs or content.'}</p> : mobileWarnings.map(warning => <button type="button" key={`${warning.blockId}-${warning.kind}`} onClick={() => { setSelectedBlockId(warning.blockId); const wrapper = [...(surfaceRef.current?.querySelectorAll<HTMLElement>('[data-lc-block-id]') || [])].find(el => el.dataset.lcBlockId === warning.blockId); wrapper?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }} className="block text-left font-semibold underline">{warning.kind === 'small-cta' ? (bn ? 'CTA ৪৪ × ৪৪ px-এর ছোট হতে পারে' : 'CTA may be smaller than 44 × 44 px') : (bn ? 'অংশ পেজের বাইরে যেতে পারে' : 'Content may extend beyond the page')} · {bn ? 'ব্লক' : 'Block'} {warning.blockId}</button>)}
                        <p className="text-[10px]">{bn ? 'এটি বর্তমান প্রিভিউর আনুমানিক মাপ, সব সমস্যা ধরা পড়ে না। বাস্তব মোবাইল ও প্রকাশিত পেজেও যাচাই করুন।' : 'These are approximate measurements of the current preview and may not catch every issue. Also check on a real mobile device and the published page.'}</p>
                    </div>}
                </div>
            )}
            {blocks.length === 0 && !cleanView && showStartChoices && (
                <div className="mx-auto mb-5 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" onClick={(event) => event.stopPropagation()}>
                    <BuilderStartChoices onTemplates={onOpenTemplates} onAi={onOpenAi} onBlank={() => setShowStartChoices(false)} />
                </div>
            )}
            <div
                ref={viewportMeasureRef}
                className="relative w-full"
                style={{
                    height: isScaledDown && scaledHeight > 0 ? `${scaledHeight}px` : undefined,
                    minHeight: 'calc(100vh - 12rem)',
                    minWidth: !fitPreview ? `${designWidth}px` : undefined,
                }}
            >
                <div
                    ref={surfaceRef}
                    style={canvasStyle}
                    className={`lc-theme-scope relative ${viewportClasses}`}
                    onClick={(e) => e.stopPropagation()}
                    onMouseLeave={() => setHoveredBlockId(null)}
                    data-lc-device={viewport}
                    data-lc-preview-width={designWidth}
                    data-lc-scale={scale.toFixed(3)}
                >
                    {blocks.length === 0 ? (
                        <div
                            ref={setEndDropRef}
                            className={`flex min-h-[400px] flex-col items-center justify-center p-8 text-center transition-colors ${
                                isEndDropOver
                                    ? 'bg-primary-50/60 text-primary-700 ring-2 ring-inset ring-primary-400'
                                    : 'text-gray-400'
                            }`}
                        >
                            {showStartChoices && !cleanView ? (
                                <p className="text-sm text-slate-500">{bn ? 'এখানে ব্লক টেনে আনুন বা উপরে একটি শুরুর পথ বেছে নিন।' : 'Drag a block here or choose a starting point above.'}</p>
                            ) : !cleanView ? (
                                <>
                                    <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4"><Layers className="w-8 h-8 text-gray-400" /></div>
                                    <h3 className="font-bold text-gray-700 text-base">{bn ? 'আপনার ক্যানভাস খালি' : 'Your canvas is empty'}</h3>
                                    <p className="text-xs text-gray-500 max-w-sm mt-1">{bn ? 'বাম পাশ থেকে সেকশন বা ব্লক টেনে আনুন অথবা ক্লিক করে যোগ করুন।' : 'Drag sections or blocks from the left panel, or click to add them.'}</p>
                                    <button type="button" onClick={() => setShowStartChoices(true)} className="mt-4 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">{bn ? 'শুরুর অপশন দেখুন' : 'Show starting options'}</button>
                                </>
                            ) : null}
                        </div>
                    ) : (
                        <SortableContext
                            items={blocks.map((b) => b.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div>
                                {blocks.map((block, index) => (
                                    <SortableBlockWrapper
                                        key={block.id}
                                        block={block}
                                        parentId={null}
                                        index={index}
                                        totalBlocks={blocks.length}
                                        depth={0}
                                        viewport={viewport}
                                        isSelected={!cleanView && selectedBlockId === block.id}
                                        selectedBlockId={cleanView ? null : selectedBlockId}
                                        hoveredBlockId={cleanView ? null : hoveredBlockId}
                                        cleanView={cleanView}
                                        onHover={setHoveredBlockId}
                                        blockDefinitions={blockDefinitions}
                                        onSelect={(id) => {
                                            if (!cleanView) setSelectedBlockId(id);
                                        }}
                                        onRemove={(id) => removeBlock(id)}
                                        onDuplicate={(id) => duplicateBlock(id)}
                                        onMoveUp={(idx, pId) =>
                                            idx > 0 && reorderBlocks(idx, idx - 1, pId)
                                        }
                                        onMoveDown={(idx, total, pId) =>
                                            idx < total - 1 && reorderBlocks(idx, idx + 1, pId)
                                        }
                                        onAddBlockToContainer={onAddBlockToContainer}
                                        onAddSectionNear={onAddSectionNear}
                                        onEditWithAi={onEditWithAi}
                                    />
                                ))}
                            </div>
                        </SortableContext>
                    )}

                    {blocks.length > 0 && (
                        <div
                            ref={setEndDropRef}
                            className={`mx-3 my-2 flex items-center justify-center rounded-xl border-2 border-dashed text-[11px] font-bold transition-all ${
                                isEndDropOver
                                    ? 'min-h-[52px] border-primary-600 bg-primary-50 text-primary-800'
                                    : isDragging
                                      ? 'min-h-[44px] border-primary-300 bg-primary-50/40 text-primary-600'
                                      : 'min-h-[16px] border-transparent text-transparent'
                            }`}
                        >
                            {bn ? 'পেজের শেষে Block যোগ করতে এখানে ছাড়ুন' : 'Drop here to add the block at the end of the page'}
                        </div>
                    )}
                </div>
            </div>
            </div>
        </main>
        </DragPlacementContext.Provider>
    );
}

interface SortableBlockWrapperProps {
    block: Block;
    parentId: string | null;
    index: number;
    totalBlocks: number;
    depth?: number;
    viewport: import('@/types/builder').ViewportMode;
    isSelected: boolean;
    selectedBlockId: string | null;
    hoveredBlockId: string | null;
    cleanView: boolean;
    onHover: (id: string | null) => void;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
    onDuplicate: (id: string) => void;
    onMoveUp: (index: number, parentId: string | null) => void;
    onMoveDown: (index: number, total: number, parentId: string | null) => void;
    onAddBlockToContainer?: (containerId: string) => void;
    onAddSectionNear?: (rootId: string) => void;
    onEditWithAi?: (blockId: string) => void;
}

const menuItemClass = 'flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40';

function SortableBlockWrapper({
    block,
    parentId,
    index,
    totalBlocks,
    depth = 0,
    viewport,
    isSelected,
    selectedBlockId,
    hoveredBlockId,
    cleanView,
    onHover,
    blockDefinitions,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddBlockToContainer,
    onAddSectionNear,
    onEditWithAi,
}: SortableBlockWrapperProps) {
    const bn = useAdminLanguage() === 'bn';
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: block.id,
        data: { block, parentId },
    });

    const dropPlacement = useContext(DragPlacementContext);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const resizeRef = useRef<{ pointerId: number; startX: number; startPercent: number; parentWidth: number; scale: number; latest: number; viewport: typeof viewport; alignment?: string } | null>(null);
    const [liveWidth, setLiveWidth] = useState<number | null>(null);
    const [inlineEditTarget, setInlineEditTarget] = useState<InlineTarget | null>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
    const contextMenuRef = useRef<HTMLDivElement | null>(null);
    const [imagePickerOpen, setImagePickerOpen] = useState(false);
    const [buttonControlsOpen, setButtonControlsOpen] = useState(false);
    const [copiedStyleToast, setCopiedStyleToast] = useState(false);
    const hasCopiedStyle = useBuilderStore((state) => state.copiedStyles !== null);
    const copyBlockStyles = useBuilderStore((state) => state.copyBlockStyles);
    const pasteBlockStyles = useBuilderStore((state) => state.pasteBlockStyles);
    const resetBlockStyles = useBuilderStore((state) => state.resetBlockStyles);

    const editMainText = () => setInlineEditTarget(inlineTargetsIn(block, wrapperRef.current)[0] ?? null);

    useEffect(() => {
        if (!contextMenu) return;
        const closeOnOutside = (event: globalThis.MouseEvent) => {
            if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
                setContextMenu(null);
            }
        };
        const closeOnEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setContextMenu(null);
        };
        document.addEventListener('mousedown', closeOnOutside);
        document.addEventListener('keydown', closeOnEsc);
        return () => {
            document.removeEventListener('mousedown', closeOnOutside);
            document.removeEventListener('keydown', closeOnEsc);
        };
    }, [contextMenu]);

    useEffect(() => {
        if (!inlineEditTarget || !isSelected || cleanView) return;
        const { path } = inlineEditTarget;
        const element = inlineTargetsIn(block, wrapperRef.current).find((target) => target.path === path)?.element;
        if (!element) return;
        // An empty field can show a built-in fallback; start from what the page shows.
        const displayed = element.textContent ?? '';
        const original = readInlineValue(block.props, path) || displayed;
        const button = element.closest('button');
        let cancelled = false;
        let finished = false;
        element.textContent = original;
        element.setAttribute('contenteditable', 'plaintext-only');
        element.setAttribute('role', 'textbox');
        element.setAttribute('aria-label', bn ? inlineEditTarget.labelBn : inlineEditTarget.labelEn);
        element.setAttribute('aria-multiline', inlineEditTarget.multiline ? 'true' : 'false');
        element.style.cursor = 'text';
        element.style.whiteSpace = 'pre-wrap';
        element.focus();
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(element);
        range.collapse(false);
        selection?.removeAllRanges();
        selection?.addRange(range);
        const finish = () => {
            if (finished) return;
            finished = true;
            const value = element.innerText.replace(/\r\n?/g, '\n');
            if (cancelled || value === original) element.textContent = displayed;
            const store = useBuilderStore.getState();
            const current = findBlockInTree(store.ast.blocks, block.id);
            const patch = !cancelled && current && value !== original ? inlineValuePatch(current.props, path, value) : null;
            if (patch) store.updateBlockProps(block.id, patch);
            setInlineEditTarget(null);
        };
        const keydown = (event: KeyboardEvent) => {
            if (event.isComposing) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                cancelled = true;
                element.blur();
            } else if (event.key === 'Enter' && !inlineEditTarget.multiline) {
                event.preventDefault();
                element.blur();
            } else if (event.key === ' ' && button) {
                // Inside a <button>, the browser would press it instead of typing a space.
                event.preventDefault();
                document.execCommand('insertText', false, ' ');
            }
        };
        const keepButtonClosed = (event: Event) => event.preventDefault();
        const paste = (event: ClipboardEvent) => {
            event.preventDefault();
            const text = event.clipboardData?.getData('text/plain') ?? '';
            document.execCommand('insertText', false, !inlineEditTarget.multiline ? text.replace(/[\r\n]+/g, ' ') : text);
        };
        element.addEventListener('blur', finish);
        element.addEventListener('keydown', keydown);
        element.addEventListener('paste', paste);
        button?.addEventListener('keyup', keepButtonClosed);
        return () => {
            finish();
            element.removeEventListener('blur', finish);
            element.removeEventListener('keydown', keydown);
            element.removeEventListener('paste', paste);
            button?.removeEventListener('keyup', keepButtonClosed);
            element.removeAttribute('contenteditable');
            element.removeAttribute('role');
            element.removeAttribute('aria-label');
            element.removeAttribute('aria-multiline');
            element.style.cursor = '';
            element.style.whiteSpace = '';
        };
    // Snapshot the value when editing starts; other store changes must not reset the caret.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [inlineEditTarget, isSelected, cleanView, block.id, block.type]);


    useEffect(() => {
        if (!inlineEditTarget || !isSelected || cleanView) return;
        const element = wrapperRef.current?.querySelector<HTMLElement>('[contenteditable]');
        element?.setAttribute('aria-label', bn ? inlineEditTarget.labelBn : inlineEditTarget.labelEn);
    }, [bn, inlineEditTarget, isSelected, cleanView]);

    useEffect(() => {
        resizeRef.current = null;
        setLiveWidth(null);
    }, [viewport]);

    const commitWidth = (percent: number, device: typeof viewport) => {
        const store = useBuilderStore.getState();
        const current = findBlockInTree(store.ast.blocks, block.id);
        if (!current) return;
        store.setBlockStyles(block.id, setDeviceBlockWidth(current.styles || {}, device, `${percent}%`));
    };

    const measureResize = () => {
        const element = wrapperRef.current;
        if (!element || element.offsetWidth <= 0) return null;
        const rect = element.getBoundingClientRect();
        const scale = rect.width / element.offsetWidth;
        if (!Number.isFinite(scale) || scale <= 0) return null;
        // A grid item's containing block is its track, not the entire grid.
        // Measure 100% in place rather than guessing from the parent element.
        const originalWidth = element.style.width;
        const originalTransition = element.style.transition;
        element.style.transition = 'none';
        element.style.width = '100%';
        const parentWidth = element.getBoundingClientRect().width / scale;
        element.style.width = originalWidth;
        element.style.transition = originalTransition;
        if (!Number.isFinite(parentWidth) || parentWidth <= 0) return null;
        return { parentWidth, scale, startPercent: Math.min(100, Math.max(1, rect.width / scale / parentWidth * 100)) };
    };

    const startResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const metrics = measureResize();
        if (!metrics) return;
        onSelect(block.id);
        event.currentTarget.focus();
        resizeRef.current = { pointerId: event.pointerId, startX: event.clientX, ...metrics, latest: metrics.startPercent, viewport, alignment: block.styles?.selfAlign };
        setLiveWidth(metrics.startPercent);
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const moveResize = (event: ReactPointerEvent<HTMLButtonElement>) => {
        const session = resizeRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        session.latest = resizedWidthPercent(session.startPercent, event.clientX - session.startX, session.parentWidth, session.scale, session.alignment);
        setLiveWidth(session.latest);
    };

    const endResize = (event: ReactPointerEvent<HTMLButtonElement>, commit: boolean) => {
        const session = resizeRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        resizeRef.current = null;
        setLiveWidth(null);
        if (commit && Math.abs(session.latest - session.startPercent) >= 0.1) commitWidth(session.latest, session.viewport);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    };

    const keyboardResize = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'Escape' && resizeRef.current) {
            event.preventDefault();
            event.stopPropagation();
            resizeRef.current = null;
            setLiveWidth(null);
            return;
        }
        if (resizeRef.current || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const metrics = measureResize();
        if (!metrics) return;
        onSelect(block.id);
        const delta = (event.key === 'ArrowRight' ? 1 : -1) * (event.shiftKey ? 10 : 1);
        const next = Math.round(Math.min(100, Math.max(1, metrics.startPercent + delta)) * 10) / 10;
        if (Math.abs(next - metrics.startPercent) >= 0.1) commitWidth(next, viewport);
    };

    const isContainer = block.type === 'ContainerBlock' || block.type === 'GridBlock';
    const children = block.children || [];
    const blockDefinition = blockDefinitions[block.type];
    const scopeClass = getBlockScopeClass(block.id);
    const elementStyleCss = buildElementStyleCss(block.id, block.styles, viewport);
    const rootStyleCss = buildRootStyleCss(block);

    const style: CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition: liveWidth !== null ? 'none' : transition,
        opacity: isDragging ? 0.35 : 1,
        ...getBlockWrapperStyle(block.styles),
        ...(liveWidth !== null ? { width: `${liveWidth}%` } : {}),
    };

    const handleActionClick = (e: MouseEvent, action: () => void) => {
        e.stopPropagation();
        action();
    };

    const isDirectHover = !cleanView && hoveredBlockId === block.id;
    const isAutoWidthChild = block.styles?.width === 'auto';
    const customAnchorId = sanitizeAnchorId(block.styles?.anchorId);

    return (
        <div
            ref={(node) => { wrapperRef.current = node; setNodeRef(node); }}
            id={customAnchorId}
            style={style}
            data-lc-block-scope={scopeClass}
            data-lc-block-id={block.id}
            onDoubleClick={(e) => {
                if (cleanView || (e.target as HTMLElement).closest('[contenteditable]')) return;
                const target = inlineTargetAt(block, wrapperRef.current, e.clientX, e.clientY);
                if (target) {
                    e.stopPropagation();
                    onSelect(block.id);
                    setInlineEditTarget(target);
                }
            }}
            onContextMenu={(e) => {
                if (cleanView) return;
                e.preventDefault();
                e.stopPropagation();
                onSelect(block.id);
                setContextMenu({ x: e.clientX, y: e.clientY });
            }}
            onMouseOver={(e) => {
                if (cleanView) return;
                e.stopPropagation();
                onHover(block.id);
            }}
            onClick={(e) => {
                if (cleanView) return;
                e.stopPropagation();
                onSelect(block.id);
            }}
            className={`relative ${cleanView ? '' : 'cursor-pointer'} ${
                isAutoWidthChild ? 'w-auto' : '[.lc-row-container>*>&]:w-auto'
            } ${liveWidth !== null ? 'transition-none' : 'transition-shadow'} ${
                isSelected
                    ? 'outline-2 -outline-offset-2 outline-primary-500 z-20'
                    : isDirectHover
                      ? 'outline-1 -outline-offset-1 outline-primary-400/90 z-10'
                      : ''
            }`}
        >
            {!cleanView && dropPlacement?.markerId === block.id && (
                <div aria-hidden="true" data-drop-position={dropPlacement.position} className={`pointer-events-none absolute z-50 ${dropPlacement.position === 'inside' ? 'inset-0 rounded ring-4 ring-inset' : '[.lc-row-container>*>&]:inset-y-0 [.lc-row-container>*>&]:h-auto [.lc-row-container>*>&]:w-1 h-1 left-0 right-0 ' + (dropPlacement.position === 'before' ? 'top-0 [.lc-row-container>*>&]:left-0' : 'bottom-0 [.lc-row-container>*>&]:left-auto [.lc-row-container>*>&]:right-0')} ${dropPlacement.error ? 'bg-rose-500/30 ring-rose-500' : 'bg-primary-500/30 ring-primary-500'}`}>
                    <span className={`absolute left-1 top-0 rounded px-1 text-[10px] font-bold text-white ${dropPlacement.error ? 'bg-rose-700' : 'bg-primary-700'}`}>{dropPlacement.error ? (bn ? 'এখানে রাখা যাবে না' : 'Cannot place here') : dropPlacement.position === 'inside' ? (bn ? 'ভেতরে' : 'Inside') : dropPlacement.position === 'before' ? (bn ? 'আগে' : 'Before') : (bn ? 'পরে' : 'After')}</span>
                </div>
            )}
            {!cleanView && depth === 0 && onAddSectionNear && (isSelected || isDirectHover || !!(selectedBlockId && findBlockInTree(block.children || [], selectedBlockId))) && !isDragging && (
                <button type="button" onClick={(event) => { event.stopPropagation(); onAddSectionNear(block.id); }} aria-label={bn ? `${blockLabel(block.type, blockDefinition?.name || block.type, true)}-এর পরে সেকশন যোগ করুন` : `Add section after ${blockLabel(block.type, blockDefinition?.name || block.type, bn)}`} className="absolute -bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-primary-700 px-2 py-1 text-[10px] font-bold text-white shadow hover:bg-primary-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">{bn ? '+ সেকশন যোগ করুন' : '+ Add Section'}</button>
            )}

            {(rootStyleCss || elementStyleCss) && <style>{rootStyleCss}{'\n'}{elementStyleCss}</style>}

            {!cleanView && (isSelected || isDirectHover || liveWidth !== null) && (
                <button
                    type="button"
                    onPointerDown={startResize}
                    onPointerMove={moveResize}
                    onPointerUp={(event) => endResize(event, true)}
                    onPointerCancel={(event) => endResize(event, false)}
                    onLostPointerCapture={(event) => endResize(event, false)}
                    onKeyDown={keyboardResize}
                    onClick={(event) => event.stopPropagation()}
                    aria-label={bn ? `${blockLabel(block.type, blockDefinition?.name || block.type, true)}-এর ${viewport} Width বদলাতে বাম ও ডান arrow key ব্যবহার করুন।` : `Resize ${blockLabel(block.type, blockDefinition?.name || block.type, bn)} width for ${viewport}. Use left and right arrow keys.`}
                    title={bn ? 'Width বদলাতে টানুন · Arrow key দিয়ে সমন্বয় · Shift-এ 10% · Esc বাতিল' : 'Drag to resize width · Arrow keys adjust · Shift for 10% · Esc to cancel'}
                    className="absolute -bottom-2 -right-2 z-40 flex h-5 w-5 touch-none items-center justify-center rounded border border-white bg-primary-600 text-white shadow-md hover:bg-primary-700 focus:outline-2 focus:outline-offset-2 focus:outline-primary-700"
                >
                    <Grip className="h-3 w-3" />
                </button>
            )}
            {liveWidth !== null && (
                <span className="pointer-events-none absolute -bottom-7 right-0 z-40 rounded bg-slate-900 px-2 py-1 text-[10px] font-bold text-white" aria-live="polite">
                    {liveWidth.toFixed(1)}% · {viewport}
                </span>
            )}

            {/* Single-Target Hover Label (only on the directly hovered block) */}
            {!cleanView && !isSelected && isDirectHover && (
                <div className="pointer-events-none absolute -top-2.5 left-2 z-30 rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                    {blockLabel(block.type, blockDefinition?.name || block.type, bn)}
                </div>
            )}

            {/* Quick Action Floating Toolbar for Selected Block */}
            {isSelected && (
                <div
                    className="absolute -top-3.5 right-3 z-30 flex select-none items-center space-x-0.5 rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow-xl ring-1 ring-white/15"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        {...attributes}
                        {...listeners}
                        className="cursor-grab rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white active:cursor-grabbing"
                        title={bn ? 'ক্রম বদলাতে টানুন' : 'Drag to Reorder'} aria-label={bn ? `${blockLabel(block.type, blockDefinition?.name || block.type, true)}-এর ক্রম বদলাতে টানুন` : `Drag ${blockDefinition?.name || block.type} to reorder`}
                    >
                        <GripVertical className="h-3.5 w-3.5" />
                    </button>

                    <span className="flex items-center gap-1 px-1.5 text-[11px] font-semibold text-slate-100">
                        {isContainer && <Box className="h-3 w-3 text-primary-400" />}
                        {blockLabel(block.type, blockDefinition?.name || block.type, bn)}
                    </span>

                    {parentId && <button type="button" onClick={() => onSelect(parentId)} className="rounded px-1.5 py-1 hover:bg-slate-700" title={bn ? 'Parent Container নির্বাচন করুন' : 'Select parent container'}>Parent</button>}
                    {parentId && <button type="button" onClick={() => { const store = useBuilderStore.getState(); const parent = findParentInTree(store.ast.blocks, parentId); if (parent) store.moveBlock(block.id, parent.parent?.id ?? null, parent.index + 1); }} className="rounded px-1.5 py-1 hover:bg-slate-700" title={bn ? 'Parent Container-এর বাইরে পরে সরান' : 'Move outside parent, after its container'}>{bn ? 'বাইরে নিন' : 'Move out'}</button>}
                    {isContainer && children.length > 0 && <button type="button" onClick={() => onSelect(children[0].id)} className="rounded px-1.5 py-1 hover:bg-slate-700" title={bn ? 'প্রথম Child নির্বাচন করুন' : 'Select first child'}>{bn ? 'ভেতরে যান' : 'Enter'}</button>}
                    {isContainer && depth + 1 >= MAX_BLOCK_DEPTH && <span className="px-1 text-[10px] text-amber-300" title={bn ? 'সর্বোচ্চ nesting সীমায় পৌঁছেছে' : 'Maximum nesting depth reached'}>{bn ? 'সর্বোচ্চ গভীরতা' : 'Max depth'}</span>}
                    {(block.type === 'HeadingBlock' || block.type === 'TextBlock') && (
                        <button type="button" onClick={editMainText} className="rounded px-1.5 py-1 hover:bg-slate-700" title={bn ? 'Canvas-এ সরাসরি সম্পাদনা করুন' : 'Edit directly on canvas'}>{bn ? 'লেখা সম্পাদনা' : 'Edit text'}</button>
                    )}
                    {block.type === 'ImageBlock' && (
                        <button type="button" onClick={() => setImagePickerOpen(true)} className="rounded px-1.5 py-1 hover:bg-slate-700">{bn ? 'ছবি বদলান' : 'Replace image'}</button>
                    )}
                    {block.type === 'ButtonBlock' && (
                        <button type="button" onClick={() => setButtonControlsOpen((open) => !open)} aria-expanded={buttonControlsOpen} className="rounded px-1.5 py-1 hover:bg-slate-700">{bn ? 'লেখা ও লিংক' : 'Text & link'}</button>
                    )}
                    {isContainer && onAddBlockToContainer && (
                        <button
                            type="button"
                            onClick={(e) =>
                                handleActionClick(e, () => onAddBlockToContainer(block.id))
                            }
                            className="flex items-center gap-0.5 rounded px-1.5 py-1 text-[10px] font-semibold text-primary-300 hover:bg-slate-800 hover:text-white"
                            title={bn ? 'Container-এ Child Block যোগ করুন' : 'Add Child Block to Container'}
                        >
                            <Plus className="h-3 w-3" />
                            <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                        </button>
                    )}

                    {onEditWithAi && (
                        <button
                            type="button"
                            onClick={(e) => handleActionClick(e, () => onEditWithAi(block.id))}
                            className="flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold text-violet-300 hover:bg-slate-800 hover:text-white"
                            title={bn ? 'AI দিয়ে এই ডিজাইন পরিবর্তন করুন' : 'Refine this design with AI'}
                            aria-label={bn ? 'AI দিয়ে এই ডিজাইন পরিবর্তন করুন' : 'Refine this design with AI'}
                        >
                            <Sparkles className="h-3 w-3" />
                            <span>{bn ? 'AI এডিট' : 'AI Edit'}</span>
                        </button>
                    )}

                    <div className="mx-0.5 h-3.5 w-px bg-slate-700" />

                    <button
                        type="button"
                        onClick={(e) =>
                            handleActionClick(e, () => {
                                if (copyBlockStyles(block.id)) {
                                    setCopiedStyleToast(true);
                                    setTimeout(() => setCopiedStyleToast(false), 1200);
                                }
                            })
                        }
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                        title={bn ? 'ব্লকের স্টাইল কপি করুন' : 'Copy Style'}
                        aria-label={bn ? 'ব্লকের স্টাইল কপি করুন' : 'Copy Style'}
                    >
                        {copiedStyleToast ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                    </button>

                    {hasCopiedStyle && (
                        <button
                            type="button"
                            onClick={(e) => handleActionClick(e, () => pasteBlockStyles(block.id))}
                            className="rounded p-1 text-amber-300 hover:bg-slate-800 hover:text-white"
                            title={bn ? 'কপি করা স্টাইল পেস্ট করুন' : 'Paste Style'}
                            aria-label={bn ? 'কপি করা স্টাইল পেস্ট করুন' : 'Paste Style'}
                        >
                            <ClipboardPaste className="h-3.5 w-3.5" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onDuplicate(block.id))}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                        title={bn ? 'Block কপি করুন' : 'Duplicate Block'} aria-label={bn ? 'Block কপি করুন' : 'Duplicate Block'}
                    >
                        <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onMoveUp(index, parentId))}
                        disabled={index === 0}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        title={bn ? 'ওপরে নিন' : 'Move Up'} aria-label={bn ? 'ওপরে নিন' : 'Move Up'}
                    >
                        <ChevronUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={(e) =>
                            handleActionClick(e, () => onMoveDown(index, totalBlocks, parentId))
                        }
                        disabled={index === totalBlocks - 1}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        title={bn ? 'নিচে নিন' : 'Move Down'} aria-label={bn ? 'নিচে নিন' : 'Move Down'}
                    >
                        <ChevronDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onRemove(block.id))}
                        className="rounded p-1 text-rose-300 hover:bg-rose-900/50 hover:text-rose-100"
                        title={bn ? 'Block মুছুন' : 'Delete Block'} aria-label={bn ? 'Block মুছুন' : 'Delete Block'}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            {isSelected && buttonControlsOpen && block.type === 'ButtonBlock' && (
                <div className="absolute right-2 top-5 z-40 w-64 space-y-2 rounded-lg bg-white p-3 text-slate-900 shadow-xl ring-1 ring-slate-200" onClick={(event) => event.stopPropagation()}>
                    <label className="block text-xs font-semibold">{bn ? 'বাটনের লেখা' : 'Button text'}
                        <input className="mt-1 w-full rounded border-slate-300 text-sm" value={String((block.props as unknown as Record<string, unknown>).text ?? '')} onChange={(event) => useBuilderStore.getState().updateBlockProps(block.id, { text: event.target.value })} />
                    </label>
                    <CtaDestinationControl value={String((block.props as unknown as Record<string, unknown>).target ?? '')} onChange={(target) => useBuilderStore.getState().updateBlockProps(block.id, { target })} />
                    <p className="text-[10px] text-slate-500">{bn ? 'পণ্যের সঙ্গে যুক্ত বাটনে পণ্যের নির্বাচন অপরিবর্তিত থাকে।' : 'Product-linked buttons retain their product selection.'}</p>
                </div>
            )}
            {imagePickerOpen && <MediaPickerModal open onClose={() => setImagePickerOpen(false)} onSelect={(item) => { useBuilderStore.getState().updateBlockProps(block.id, { imageUrl: item.url }); setImagePickerOpen(false); }} language={bn ? 'bn' : 'en'} title={bn ? 'ছবি পরিবর্তন করুন' : 'Replace image'} />}

            {contextMenu && !cleanView && (
                <div
                    ref={contextMenuRef}
                    role="menu"
                    aria-label={bn ? 'ব্লক কনটেক্সট মেনু' : 'Block context menu'}
                    style={{
                        left: typeof window !== 'undefined' ? Math.min(contextMenu.x, Math.max(12, window.innerWidth - 210)) : contextMenu.x,
                        top: typeof window !== 'undefined' ? Math.min(contextMenu.y, Math.max(12, window.innerHeight - 440)) : contextMenu.y,
                    }}
                    className="fixed z-50 w-48 rounded-lg border border-slate-200 bg-white py-1.5 text-xs text-slate-700 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="border-b border-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {blockLabel(block.type, blockDefinition?.name || block.type, bn)}
                    </div>
                    {hasInlineText(block.type) && (
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                editMainText();
                                setContextMenu(null);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100"
                        >
                            <span>{bn ? 'সরাসরি লেখা সম্পাদনা' : 'Edit inline text'}</span>
                        </button>
                    )}
                    <button type="button" role="menuitem" onClick={() => { copyBlock(block.id); setContextMenu(null); }} className={menuItemClass}>
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        <span className="flex-1">{bn ? 'ব্লক কপি করুন' : 'Copy block'}</span><kbd className="text-[10px] text-slate-400">Ctrl+C</kbd>
                    </button>
                    <button type="button" role="menuitem" disabled={!copiedBlock(Object.keys(blockDefinitions))} onClick={() => { pasteBlock(Object.keys(blockDefinitions), block.id); setContextMenu(null); }} className={menuItemClass}>
                        <ClipboardPaste className="h-3.5 w-3.5 text-slate-500" />
                        <span className="flex-1">{bn ? 'এর পরে পেস্ট করুন' : 'Paste after this'}</span><kbd className="text-[10px] text-slate-400">Ctrl+V</kbd>
                    </button>
                    <button type="button" role="menuitem" onClick={() => { useBuilderStore.getState().setSectionToSave(block.id); setContextMenu(null); }} className={`${menuItemClass} border-b border-slate-100`}>
                        <Save className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'সেকশন হিসেবে সেভ' : 'Save as section'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            copyBlockStyles(block.id);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100"
                    >
                        <ClipboardCopy className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'স্টাইল কপি করুন' : 'Copy Style'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={!hasCopiedStyle}
                        onClick={() => {
                            pasteBlockStyles(block.id);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ClipboardPaste className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'স্টাইল পেস্ট করুন' : 'Paste Style'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onDuplicate(block.id);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100"
                    >
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'ডুপ্লিকেট করুন' : 'Duplicate'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={index === 0}
                        onClick={() => {
                            onMoveUp(index, parentId);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'ওপরে সরান' : 'Move Up'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        disabled={index === totalBlocks - 1}
                        onClick={() => {
                            onMoveDown(index, totalBlocks, parentId);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'নিচে সরান' : 'Move Down'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            resetBlockStyles(block.id);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-1.5 text-left hover:bg-slate-100"
                    >
                        <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                        <span>{bn ? 'সব স্টাইল রিসেট করুন' : 'Reset Styles'}</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onRemove(block.id);
                            setContextMenu(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{bn ? 'মুছুন' : 'Delete'}</span>
                    </button>
                </div>
            )}

            {/* Block Content Component */}
            {isContainer ? (
                <ContainerWrapper
                    block={block}
                    childrenBlocks={children}
                    selectedBlockId={selectedBlockId}
                    hoveredBlockId={hoveredBlockId}
                    cleanView={cleanView}
                    onHover={onHover}
                    depth={depth}
                    viewport={viewport}
                    blockDefinitions={blockDefinitions}
                    onSelect={onSelect}
                    onRemove={onRemove}
                    onDuplicate={onDuplicate}
                    onMoveUp={onMoveUp}
                    onMoveDown={onMoveDown}
                    onAddBlockToContainer={onAddBlockToContainer}
                />
            ) : (
                <div data-lc-preview-content className={cleanView || inlineEditTarget ? '' : 'pointer-events-none select-none'}>{renderAstBlock(block, !cleanView)}</div>
            )}
        </div>
    );
}

interface ContainerWrapperProps {
    block: Block;
    childrenBlocks: Block[];
    selectedBlockId: string | null;
    hoveredBlockId: string | null;
    cleanView: boolean;
    onHover: (id: string | null) => void;
    depth: number;
    viewport: import('@/types/builder').ViewportMode;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
    onDuplicate: (id: string) => void;
    onMoveUp: (index: number, parentId: string | null) => void;
    onMoveDown: (index: number, total: number, parentId: string | null) => void;
    onAddBlockToContainer?: (containerId: string) => void;
    onEditWithAi?: (blockId: string) => void;
}

function ContainerWrapper({
    block,
    childrenBlocks,
    selectedBlockId,
    hoveredBlockId,
    cleanView,
    onHover,
    depth,
    viewport,
    blockDefinitions,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddBlockToContainer,
    onEditWithAi,
}: ContainerWrapperProps) {
    const bn = useAdminLanguage() === 'bn';
    const { setNodeRef: setDropRef, isOver } = useDroppable({
        id: `container_drop_${block.id}`,
        data: { containerId: block.id },
    });

    const hasChildren = childrenBlocks.length > 0;
    const isGrid = block.type === 'GridBlock';
    const containerProps = block.props as unknown as ContainerBlockProps;
    const isRowContainer = !isGrid && containerProps.direction === 'row';

    const renderChild = (child: Block, childIdx: number) => (
        <SortableBlockWrapper
            key={child.id}
            block={child}
            parentId={block.id}
            index={childIdx}
            totalBlocks={childrenBlocks.length}
            depth={depth + 1}
            viewport={viewport}
            isSelected={!cleanView && selectedBlockId === child.id}
            selectedBlockId={selectedBlockId}
            hoveredBlockId={hoveredBlockId}
            cleanView={cleanView}
            onHover={onHover}
            blockDefinitions={blockDefinitions}
            onSelect={onSelect}
            onRemove={onRemove}
            onDuplicate={onDuplicate}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onAddBlockToContainer={onAddBlockToContainer}
            onEditWithAi={onEditWithAi}
        />
    );

    if (isGrid) {
        return (
            <GridBlock
                props={block.props as unknown as GridBlockProps}
                styles={block.styles}
                children={childrenBlocks}
                isEditor={!cleanView}
                onAddChild={() => onAddBlockToContainer?.(block.id)}
                dropRef={setDropRef}
                renderChildren={() =>
                    hasChildren ? (
                        <SortableContext
                            items={childrenBlocks.map((c) => c.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {childrenBlocks.map(renderChild)}
                        </SortableContext>
                    ) : cleanView ? null : (
                        <div
                            onClick={(e) => {
                                e.stopPropagation();
                                onAddBlockToContainer?.(block.id);
                            }}
                            style={{ gridColumn: '1 / -1' }}
                            className={`flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                                isOver
                                    ? 'border-primary-500 bg-primary-100/60 text-primary-900'
                                    : 'border-primary-300/80 bg-primary-50/40 text-primary-700 hover:bg-primary-50/70'
                            }`}
                        >
                            <Box className="mb-1.5 h-5 w-5 opacity-70" />
                            <span className="flex items-center gap-1 text-xs font-bold">
                                <Plus className="h-3.5 w-3.5" />
                                {bn ? 'Grid খালি আছে' : 'Grid is empty'}
                            </span>
                            <span className="mt-0.5 text-[11px] opacity-80">
                                {bn ? 'Widget এখানে টানুন অথবা Child Block যোগ করতে ক্লিক করুন' : 'Drag widgets here or click to add a child block'}
                            </span>
                        </div>
                    )
                }
            />
        );
    }

    return (
        <ContainerBlock
            props={containerProps}
            styles={block.styles}
            children={childrenBlocks}
            isEditor={!cleanView}
            onAddChild={() => onAddBlockToContainer?.(block.id)}
            dropRef={setDropRef}
            isDropOver={!cleanView && isOver}
            renderChildren={() =>
                hasChildren ? (
                    <SortableContext
                        items={childrenBlocks.map((c) => c.id)}
                        strategy={
                            isRowContainer
                                ? horizontalListSortingStrategy
                                : verticalListSortingStrategy
                        }
                    >
                        {childrenBlocks.map(renderChild)}
                    </SortableContext>
                ) : cleanView ? null : (
                    <div
                        onClick={(e) => {
                            e.stopPropagation();
                            onAddBlockToContainer?.(block.id);
                        }}
                        className={`w-full min-h-[90px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-colors ${
                            isOver
                                ? 'border-primary-500 bg-primary-100/60 text-primary-900'
                                : 'border-primary-300 bg-primary-50/40 hover:bg-primary-50 text-primary-700'
                        }`}
                    >
                        <Box className="w-5 h-5 mb-1 opacity-70" />
                        <span className="text-xs font-bold">{bn ? 'Container খালি আছে' : 'Container is empty'}</span>
                        <span className="text-[11px] opacity-80 mt-0.5">
                            {bn ? 'Widget এখানে টানুন অথবা যোগ করতে ক্লিক করুন' : 'Drag widgets here or click to add'}
                        </span>
                    </div>
                )
            }
        />
    );
}
