import { useDndMonitor, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Box,
    ChevronDown,
    ChevronUp,
    Copy,
    GripVertical,
    Layers,
    Plus,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { ContainerBlock } from '../blocks/ContainerBlock';
import { GridBlock } from '../blocks/GridBlock';
import { renderAstBlock } from '../blocks';
import { useBuilderStore } from '../stores/useBuilderStore';
import { clampPreviewWidth, DEVICE_DESIGN_WIDTHS, PREVIEW_WIDTH_LIMITS, previewScale } from '../previewSizing';
import {
    DEVICE_LABELS,
    buildElementStyleCss,
    buildRootStyleCss,
    getBlockScopeClass,
    getBlockWrapperStyle,
    resolveBlocksForViewport,
} from '../styleSystem';
import type {
    Block,
    BlockDefinition,
    BlockType,
    ContainerBlockProps,
    GridBlockProps,
} from '@/types';

export interface CanvasProps {
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onAddBlockToContainer?: (containerId: string) => void;
}

export function Canvas({ blockDefinitions, onAddBlockToContainer }: CanvasProps) {
    const {
        ast,
        viewport,
        selectedBlockId,
        setSelectedBlockId,
        removeBlock,
        duplicateBlock,
        reorderBlocks,
    } = useBuilderStore();
    const { setNodeRef: setEndDropRef, isOver: isEndDropOver } = useDroppable({
        id: 'canvas_end_drop',
    });
    const [isDragging, setIsDragging] = useState(false);
    const [availableWidth, setAvailableWidth] = useState(0);
    const [surfaceHeight, setSurfaceHeight] = useState(0);
    const [previewWidths, setPreviewWidths] = useState({ ...DEVICE_DESIGN_WIDTHS });
    const [widthDraft, setWidthDraft] = useState(String(DEVICE_DESIGN_WIDTHS[viewport]));
    const [fitPreview, setFitPreview] = useState(true);
    const viewportMeasureRef = useRef<HTMLDivElement>(null);
    const surfaceRef = useRef<HTMLDivElement>(null);

    useDndMonitor({
        onDragStart: () => setIsDragging(true),
        onDragEnd: () => setIsDragging(false),
        onDragCancel: () => setIsDragging(false),
    });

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
    const pageFontFamily = settings.fontFamily || "'Inter', sans-serif";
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

    const canvasStyle: CSSProperties = {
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
        <main
            className="flex-1 h-full min-h-0 min-w-0 w-full bg-slate-100/90 overflow-auto p-4 sm:p-6 pb-28"
            onClick={() => setSelectedBlockId(null)}
        >
            <div className="sticky top-0 z-40 mx-auto mb-5 flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs text-slate-600 shadow-sm" onClick={(event) => event.stopPropagation()}>
                <span className="font-bold text-slate-800">{DEVICE_LABELS[viewport]} preview</span>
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
                    title="Reset preview width" aria-label="Reset preview width" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><RotateCcw className="h-3.5 w-3.5" /></button>
                <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
                <div className="inline-flex rounded-md bg-slate-100 p-0.5" aria-label="Preview zoom">
                    <button type="button" onClick={() => setFitPreview(true)} aria-pressed={fitPreview} className={`rounded px-2 py-1 font-semibold ${fitPreview ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'}`}>Fit</button>
                    <button type="button" onClick={() => setFitPreview(false)} aria-pressed={!fitPreview} className={`rounded px-2 py-1 font-semibold ${!fitPreview ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'}`}>100%</button>
                </div>
                <span className="text-[10px] text-slate-400" aria-live="polite">{Math.round(scale * 100)}% zoom</span>
            </div>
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
                    className={`relative ${viewportClasses}`}
                    onClick={(e) => e.stopPropagation()}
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
                            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                                <Layers className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="font-bold text-gray-700 text-base">
                                Your canvas is empty
                            </h3>
                            <p className="text-xs text-gray-500 max-w-sm mt-1">
                                Drag a section or container from the block palette on the left, or
                                click one to insert it here.
                            </p>
                        </div>
                    ) : (
                        <SortableContext
                            items={blocks.map((b) => b.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="divide-y divide-gray-100">
                                {blocks.map((block, index) => (
                                    <SortableBlockWrapper
                                        key={block.id}
                                        block={block}
                                        parentId={null}
                                        index={index}
                                        totalBlocks={blocks.length}
                                        depth={0}
                                        viewport={viewport}
                                        isSelected={selectedBlockId === block.id}
                                        selectedBlockId={selectedBlockId}
                                        blockDefinitions={blockDefinitions}
                                        onSelect={(id) => setSelectedBlockId(id)}
                                        onRemove={(id) => removeBlock(id)}
                                        onDuplicate={(id) => duplicateBlock(id)}
                                        onMoveUp={(idx, pId) =>
                                            idx > 0 && reorderBlocks(idx, idx - 1, pId)
                                        }
                                        onMoveDown={(idx, total, pId) =>
                                            idx < total - 1 && reorderBlocks(idx, idx + 1, pId)
                                        }
                                        onAddBlockToContainer={onAddBlockToContainer}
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
                            Drop here to add the block at the end of the page
                        </div>
                    )}
                </div>
            </div>
        </main>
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
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
    onDuplicate: (id: string) => void;
    onMoveUp: (index: number, parentId: string | null) => void;
    onMoveDown: (index: number, total: number, parentId: string | null) => void;
    onAddBlockToContainer?: (containerId: string) => void;
}

function SortableBlockWrapper({
    block,
    parentId,
    index,
    totalBlocks,
    depth = 0,
    viewport,
    isSelected,
    selectedBlockId,
    blockDefinitions,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddBlockToContainer,
}: SortableBlockWrapperProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: block.id,
        data: { block, parentId },
    });

    const isContainer = block.type === 'ContainerBlock' || block.type === 'GridBlock';
    const children = block.children || [];
    const blockDefinition = blockDefinitions[block.type];
    const scopeClass = getBlockScopeClass(block.id);
    const elementStyleCss = buildElementStyleCss(block.id, block.styles, viewport);
    const rootStyleCss = buildRootStyleCss(block);

    const style: CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
        ...getBlockWrapperStyle(block.styles),
    };

    const handleActionClick = (e: MouseEvent, action: () => void) => {
        e.stopPropagation();
        action();
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            data-lc-block-scope={scopeClass}
            data-lc-block-id={block.id}
            onClick={(e) => {
                e.stopPropagation();
                onSelect(block.id);
            }}
            className={`relative group transition-all cursor-pointer ${
                isSelected
                    ? 'ring-2 ring-primary-500 ring-offset-2 z-20'
                    : 'hover:ring-1 hover:ring-primary-300'
            } ${isContainer ? 'p-1.5 rounded-xl border border-dashed border-gray-200 hover:border-primary-400' : ''}`}
        >
            {(rootStyleCss || elementStyleCss) && <style>{rootStyleCss}{'\n'}{elementStyleCss}</style>}

            {/* Elementor-style Hover Label for Unselected Blocks */}
            {!isSelected && (
                <div className="pointer-events-none absolute -top-2.5 left-3 z-20 rounded bg-slate-800/90 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                    {blockDefinition?.name || block.type}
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
                        title="Drag to Reorder"
                    >
                        <GripVertical className="h-3.5 w-3.5" />
                    </button>

                    <span className="flex items-center gap-1 px-1.5 text-[11px] font-semibold text-slate-100">
                        {isContainer && <Box className="h-3 w-3 text-primary-400" />}
                        {blockDefinition?.name || block.type}
                    </span>

                    {isContainer && onAddBlockToContainer && (
                        <button
                            type="button"
                            onClick={(e) =>
                                handleActionClick(e, () => onAddBlockToContainer(block.id))
                            }
                            className="flex items-center gap-0.5 rounded px-1.5 py-1 text-[10px] font-semibold text-primary-300 hover:bg-slate-800 hover:text-white"
                            title="Add Child Block to Container"
                        >
                            <Plus className="h-3 w-3" />
                            <span>Add</span>
                        </button>
                    )}

                    <div className="mx-0.5 h-3.5 w-px bg-slate-700" />

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onDuplicate(block.id))}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                        title="Duplicate Block"
                    >
                        <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onMoveUp(index, parentId))}
                        disabled={index === 0}
                        className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                        title="Move Up"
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
                        title="Move Down"
                    >
                        <ChevronDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={(e) => handleActionClick(e, () => onRemove(block.id))}
                        className="rounded p-1 text-rose-300 hover:bg-rose-900/50 hover:text-rose-100"
                        title="Delete Block"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            {/* Block Content Component */}
            {isContainer ? (
                <ContainerWrapper
                    block={block}
                    childrenBlocks={children}
                    selectedBlockId={selectedBlockId}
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
                <div data-lc-preview-content className="pointer-events-none select-none">{renderAstBlock(block, true)}</div>
            )}
        </div>
    );
}

interface ContainerWrapperProps {
    block: Block;
    childrenBlocks: Block[];
    selectedBlockId: string | null;
    depth: number;
    viewport: import('@/types/builder').ViewportMode;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
    onDuplicate: (id: string) => void;
    onMoveUp: (index: number, parentId: string | null) => void;
    onMoveDown: (index: number, total: number, parentId: string | null) => void;
    onAddBlockToContainer?: (containerId: string) => void;
}

function ContainerWrapper({
    block,
    childrenBlocks,
    selectedBlockId,
    depth,
    viewport,
    blockDefinitions,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddBlockToContainer,
}: ContainerWrapperProps) {
    const { setNodeRef: setDropRef, isOver } = useDroppable({
        id: `container_drop_${block.id}`,
        data: { containerId: block.id },
    });

    const hasChildren = childrenBlocks.length > 0;
    const isGrid = block.type === 'GridBlock';

    const renderChild = (child: Block, childIdx: number) => (
        <SortableBlockWrapper
            key={child.id}
            block={child}
            parentId={block.id}
            index={childIdx}
            totalBlocks={childrenBlocks.length}
            depth={depth + 1}
            viewport={viewport}
            isSelected={selectedBlockId === child.id}
            selectedBlockId={selectedBlockId}
            blockDefinitions={blockDefinitions}
            onSelect={onSelect}
            onRemove={onRemove}
            onDuplicate={onDuplicate}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onAddBlockToContainer={onAddBlockToContainer}
        />
    );

    if (isGrid) {
        return (
            <GridBlock
                props={block.props as unknown as GridBlockProps}
                styles={block.styles}
                children={childrenBlocks}
                isEditor={true}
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
                    ) : (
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
                                Grid is empty
                            </span>
                            <span className="mt-0.5 text-[11px] opacity-80">
                                Drag widgets here or click to add a child block
                            </span>
                        </div>
                    )
                }
            />
        );
    }

    return (
        <ContainerBlock
            props={block.props as unknown as ContainerBlockProps}
            styles={block.styles}
            children={childrenBlocks}
            isEditor={true}
            onAddChild={() => onAddBlockToContainer?.(block.id)}
            renderChildren={() => (
                <div
                    ref={setDropRef}
                    className={`w-full transition-colors rounded-lg ${
                        isOver ? 'bg-primary-50/50 ring-2 ring-primary-400' : ''
                    }`}
                >
                    {hasChildren ? (
                        <SortableContext
                            items={childrenBlocks.map((c) => c.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="w-full space-y-2">
                                {childrenBlocks.map(renderChild)}
                            </div>
                        </SortableContext>
                    ) : (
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
                            <span className="text-xs font-bold">Container is empty</span>
                            <span className="text-[11px] opacity-80 mt-0.5">
                                Drag widgets here or click to add
                            </span>
                        </div>
                    )}
                </div>
            )}
        />
    );
}
