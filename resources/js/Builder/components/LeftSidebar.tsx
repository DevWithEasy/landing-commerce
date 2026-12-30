import {
    AlignLeft,
    BarChart3,
    Box,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Clock,
    Code,
    Columns2,
    FileText,
    Heading,
    HelpCircle,
    Image as ImageIcon,
    Images,
    LayoutGrid,
    Layers,
    ListChecks,
    ListOrdered,
    Megaphone,
    MessageCircle,
    Minus,
    MousePointerClick,
    Package,
    Phone,
    Plus,
    Quote,
    Search,
    Settings,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    SplitSquareHorizontal,
    Square,
    Star,
    Tag,
    Trash2,
    Truck,
    Type,
    Video,
    X,
} from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import type { ComponentType, MouseEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { findBlockInTree, findParentInTree, useBuilderStore } from '../stores/useBuilderStore';
import type { Block, BlockDefinition, BlockType } from '@/types';
import { Inspector } from './Inspector';
import { searchSectionPresets, type SectionPreset, type SectionPresetId } from '../presets/sectionPresets';
import { PageSettingsInspector } from './PageSettingsInspector';
import { SavedSections } from './SavedSections';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { blockLabel, categoryLabel } from '../blockLabels';

// Map icon strings to Lucide icon components safely
const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
    Sparkles,
    Package,
    ShoppingBag,
    ShieldCheck,
    Star,
    Video,
    HelpCircle,
    ChevronDown,
    Clock,
    Layers,
    Code,
    Box,
    Type,
    ImageIcon,
    Images,
    Square,
    Heading,
    AlignLeft,
    ListChecks,
    MousePointerClick,
    LayoutGrid,
    Quote,
    Tag,
    CheckCircle2,
    Columns2,
    Megaphone,
    MessageCircle,
    Minus,
    ListOrdered,
    Phone,
    BarChart3,
    SplitSquareHorizontal,
    Truck,
};

function countAllBlocks(blocks: Block[]): number {
    return blocks.reduce((acc, b) => acc + 1 + (b.children ? countAllBlocks(b.children) : 0), 0);
}

export interface LeftSidebarProps {
    blockDefinitions: Record<BlockType, BlockDefinition>;
    products: Array<{
        id: number;
        title: string;
        slug: string;
        regular_price: string | number;
        sale_price: string | number | null;
    }>;
    onAddBlock: (blockType: BlockType, targetParentId?: string | null) => void;
    onAddSection: (id: SectionPresetId) => void;
    width?: number;
    targetContainerId?: string | null;
    onClearTargetContainer?: () => void;
    onEnterContainer?: (id: string) => void;
    paletteRequest?: number;
    sectionAnchorId?: string | null;
    onClearSectionAnchor?: () => void;
    savedSectionsVersion?: number;
    onAddSavedSection?: (block: Block) => void;
}

type PanelMode = 'palette' | 'layers' | 'inspector' | 'page_settings';

export function LeftSidebar({
    blockDefinitions,
    products,
    onAddBlock,
    onAddSection,
    width,
    targetContainerId,
    onClearTargetContainer,
    onEnterContainer,
    paletteRequest = 0,
    sectionAnchorId,
    onClearSectionAnchor,
    savedSectionsVersion = 0,
    onAddSavedSection,
}: LeftSidebarProps) {
    const bn = useAdminLanguage() === 'bn';
    const [panelMode, setPanelMode] = useState<PanelMode>('palette');
    const [widgetSearch, setWidgetSearch] = useState('');
    const [insertAtRoot, setInsertAtRoot] = useState(false);
    const { ast, selectedBlockId, setSelectedBlockId, removeBlock, reorderBlocks } =
        useBuilderStore();

    const blocks = ast.blocks || [];
    const totalCount = countAllBlocks(blocks);
    const selectedBlock = selectedBlockId ? findBlockInTree(blocks, selectedBlockId) : null;
    const selectedDef = selectedBlock ? blockDefinitions[selectedBlock.type] : null;
    const selectedParentInfo = selectedBlockId ? findParentInTree(blocks, selectedBlockId) : null;
    const selectedIsContainer = selectedBlock?.type === 'ContainerBlock' || selectedBlock?.type === 'GridBlock';
    const nestedTargetId = targetContainerId || (selectedIsContainer ? selectedBlock?.id : selectedParentInfo?.parent?.id) || null;

    useEffect(() => {
        if (targetContainerId) {
            setInsertAtRoot(false);
        }
    }, [targetContainerId]);

    useEffect(() => {
        if (!nestedTargetId && insertAtRoot) {
            setInsertAtRoot(false);
        }
    }, [nestedTargetId, insertAtRoot]);

    // Automatically open widget controls in the left panel when a widget is selected on canvas
    const prevSelectedIdRef = useRef<string | null>(selectedBlockId);
    useEffect(() => {
        if (selectedBlockId && selectedBlockId !== prevSelectedIdRef.current) {
            setPanelMode('inspector');
        } else if (!selectedBlockId && prevSelectedIdRef.current) {
            setPanelMode((prev) => (prev === 'inspector' ? 'palette' : prev));
        }
        prevSelectedIdRef.current = selectedBlockId;
    }, [selectedBlockId]);

    useEffect(() => { if (paletteRequest > 0) setPanelMode('palette'); }, [paletteRequest]);

    // Group available blocks by category (with optional search filter)
    const normalizedSearch = widgetSearch.trim().toLowerCase();
    const matchingPresets = searchSectionPresets(widgetSearch);
    const categorizedBlocks: Record<string, BlockDefinition[]> = {};
    Object.values(blockDefinitions).forEach((def) => {
        if (
            normalizedSearch &&
            !def.name.toLowerCase().includes(normalizedSearch) &&
            !blockLabel(def.type, def.name, true).toLowerCase().includes(normalizedSearch) &&
            !categoryLabel(def.category || 'General', true).toLowerCase().includes(normalizedSearch) &&
            !(def.category || '').toLowerCase().includes(normalizedSearch)
        ) {
            return;
        }
        const cat = def.category || 'General';
        if (!categorizedBlocks[cat]) {
            categorizedBlocks[cat] = [];
        }
        categorizedBlocks[cat].push(def);
    });

    const CATEGORY_PRIORITY: Record<string, number> = {
        layout: 0,
        basic: 1,
    };

    const orderedCategories = Object.entries(categorizedBlocks).sort(([a], [b]) => {
        const pa = CATEGORY_PRIORITY[a.toLowerCase()] ?? 99;
        const pb = CATEGORY_PRIORITY[b.toLowerCase()] ?? 99;
        return pa - pb;
    });

    const headerTitle =
        panelMode === 'inspector' && selectedBlock
            ? (bn ? `${blockLabel(selectedBlock.type, selectedDef?.name || selectedBlock.type, true)} সম্পাদনা` : `Edit ${selectedDef?.name || selectedBlock.type}`)
            : panelMode === 'layers'
              ? (bn ? `ব্লকের তালিকা (${totalCount})` : `Navigator (${totalCount})`)
              : panelMode === 'page_settings'
                ? (bn ? 'পেজ সেটিংস' : 'Page Settings')
                : (bn ? 'এলিমেন্টস' : 'Elements');

    return (
        <aside
            style={{ width: width ? `${width}px` : undefined }}
            className="w-80 sm:w-88 max-w-full shrink-0 bg-white border-r border-gray-200 flex flex-col h-full min-h-0 select-none transition-[width] duration-75"
        >
            {/* Elementor-Style Unified Left Panel Header */}
            <div className="flex items-center justify-between border-b border-gray-200 bg-slate-900 text-white px-2.5 py-2 shrink-0">
                <button
                    type="button"
                    onClick={() => setPanelMode('palette')}
                    title={bn ? 'ব্লক ও সেকশন' : 'Blocks and sections'} aria-label={bn ? 'ব্লক ও সেকশন' : 'Blocks and sections'} aria-pressed={panelMode === 'palette'}
                    className={`p-1.5 rounded-md transition-colors ${
                        panelMode === 'palette'
                            ? 'bg-white/15 text-white'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                >
                    <LayoutGrid className="w-4 h-4" />
                </button>

                <div className="min-w-0 flex-1 px-2 text-center">
                    <span className="block truncate text-xs font-bold tracking-wide">
                        {headerTitle}
                    </span>
                </div>

                <div className="flex items-center gap-0.5">
                    <button
                        type="button"
                        onClick={() =>
                            setPanelMode(panelMode === 'layers' ? 'palette' : 'layers')
                        }
                        title={`${bn ? 'ব্লকের তালিকা' : 'Navigator'} (${totalCount})`} aria-label={`${bn ? 'ব্লকের তালিকা' : 'Navigator'} (${totalCount})`} aria-pressed={panelMode === 'layers'}
                        className={`p-1.5 rounded-md transition-colors ${
                            panelMode === 'layers'
                                ? 'bg-white/15 text-white'
                                : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                    >
                        <Layers className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            setPanelMode(
                                panelMode === 'page_settings'
                                    ? selectedBlock
                                        ? 'inspector'
                                        : 'palette'
                                    : 'page_settings'
                            )
                        }
                        title={bn ? 'পেজ সেটিংস' : 'Page settings'} aria-label={bn ? 'পেজ সেটিংস' : 'Page settings'} aria-pressed={panelMode === 'page_settings'}
                        className={`p-1.5 rounded-md transition-colors ${
                            panelMode === 'page_settings'
                                ? 'bg-white/15 text-white'
                                : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                    {panelMode === 'inspector' && selectedBlock && (
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedBlockId(null);
                                setPanelMode('palette');
                            }}
                            title={bn ? 'নির্বাচন বাতিল' : 'Clear selection'} aria-label={bn ? 'ব্লকের নির্বাচন বাতিল' : 'Clear block selection'}
                            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Nested Container / Insert-at-Root Placement Banner */}
            {(targetContainerId || nestedTargetId) && panelMode === 'palette' && (
                <div className={`border-b px-3.5 py-2 flex items-center justify-between gap-2 text-xs shrink-0 ${
                    insertAtRoot
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-primary-50 border-primary-200 text-primary-900'
                }`}>
                    <div className="flex items-center space-x-1.5 font-semibold truncate">
                        <Box className={`w-3.5 h-3.5 shrink-0 ${insertAtRoot ? 'text-emerald-600' : 'text-primary-600'}`} />
                        <span className="truncate">
                            {insertAtRoot
                                ? (bn ? 'পেজের মূল স্তরে যোগ হচ্ছে' : 'Adding at Page Root')
                                : `${bn ? 'ভেতরে যোগ হচ্ছে' : 'Adding inside'} · #${(targetContainerId || nestedTargetId || '').slice(-4)}`}
                        </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                if (insertAtRoot) {
                                    setInsertAtRoot(false);
                                } else {
                                    setInsertAtRoot(true);
                                    onClearTargetContainer?.();
                                }
                            }}
                            aria-pressed={insertAtRoot}
                            aria-label={insertAtRoot ? (bn ? 'আবার কনটেইনারের ভেতরে যোগ করুন' : 'Insert in Container') : (bn ? 'পেজের মূল স্তরে যোগ করুন' : 'Insert at Root')}
                            className={`rounded px-2 py-0.5 text-[10px] font-bold transition ${
                                insertAtRoot
                                    ? 'bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                                    : 'bg-primary-600 text-white hover:bg-primary-700'
                            }`}
                        >
                            {insertAtRoot
                                ? (bn ? 'ভেতরে নিন' : 'Use Container')
                                : (bn ? 'মূল স্তরে যোগ' : 'Insert at Root')}
                        </button>
                        {targetContainerId && onClearTargetContainer && (
                            <button
                                type="button"
                                onClick={onClearTargetContainer}
                                className="text-primary-600 hover:text-primary-900 p-0.5 rounded hover:bg-primary-100"
                                title={bn ? 'কনটেইনার থেকে বের হয়ে পেজে যোগ করুন' : 'Exit container / add to page root'}
                                aria-label={bn ? 'কনটেইনার থেকে বের হয়ে পেজে যোগ করুন' : 'Exit container and add to page root'}
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            )}

            {sectionAnchorId && panelMode === 'palette' && (
                <div className="flex items-center justify-between gap-2 border-b border-primary-200 bg-primary-50 px-3 py-2 text-xs text-primary-900" role="status">
                    <span>{bn ? 'এই সেকশনের পরে একটি নতুন সেকশন বেছে নিন।' : 'Choose a new section to add after this section.'}</span>
                    <button type="button" onClick={onClearSectionAnchor} className="font-bold underline">{bn ? 'বাতিল' : 'Cancel'}</button>
                </div>
            )}

            {/* Mode 1: Block Palette (Elements) */}
            {panelMode === 'palette' && (
                <div className="flex-1 flex flex-col min-h-0">
                    <div className="p-2.5 border-b border-gray-100 bg-gray-50/70 shrink-0">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={widgetSearch}
                                onChange={(e) => setWidgetSearch(e.target.value)}
                                placeholder={bn ? 'ব্লক বা সেকশন খুঁজুন' : 'Search blocks or sections'}
                                aria-label={bn ? 'ব্লক বা সেকশন খুঁজুন' : 'Search blocks or sections'}
                                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
                            />
                            {widgetSearch && (
                                <button
                                    type="button"
                                    onClick={() => setWidgetSearch('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    title={bn ? 'অনুসন্ধান মুছুন' : 'Clear search'} aria-label={bn ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="lc-panel-scroll flex-1 overflow-y-auto p-2.5 space-y-3">
                        <p className="rounded-md bg-primary-50/70 px-2 py-1.5 text-[10px] font-medium leading-snug text-primary-800">
                            {bn ? 'ব্লক বা সেকশন যোগ করতে ক্লিক করুন, অথবা পেজে টেনে আনুন। ব্লক নির্বাচন করলে তার লেখা ও ডিজাইন বদলাতে পারবেন।' : 'Click to add a block or section, or drag it onto the page. Select a block to edit its content and design.'}
                        </p>
                        <details className="rounded-md border border-slate-200 bg-white p-2 text-xs text-slate-700">
                            <summary className="cursor-pointer font-bold">{bn ? 'পেজ তৈরির সহজ নির্দেশনা' : 'Page building guide'}</summary>
                            <ol className="mt-2 list-decimal space-y-1 pl-4 leading-relaxed">
                                <li>{bn ? 'টেমপ্লেট, AI বা খালি পেজ বেছে নিন। এখানে ক্লিক করে ব্লক যোগ করতে পারেন।' : 'Choose a template, AI or a blank page. Click here to add blocks.'}</li>
                                <li>{bn ? 'পেজে ব্লক নির্বাচন করে বাম পাশ থেকে লেখা, ছবি, রং ও লিংক বদলান। ছোট পর্দায় উপরের “ব্লক ও সেটিংস” ও “ক্যানভাস” দিয়ে পাল্টান।' : 'Select a block on the page to edit its text, images, colors and links on the left. On small screens, switch between Blocks & Settings and Canvas above.'}</li>
                                <li>{bn ? 'খসড়া সংরক্ষণ করুন। উপরের ডেস্কটপ, ট্যাবলেট ও মোবাইল দিয়ে ডিজাইন দেখুন; আলাদা প্রিভিউতে সর্বশেষ সংরক্ষিত খসড়া দেখায়।' : 'Save the draft. Review the design using Desktop, Tablet and Mobile above; the separate preview shows the last saved draft.'}</li>
                                <li>{bn ? 'প্রকাশের চেকলিস্ট দেখুন, নিজের তথ্য যাচাই করে নিশ্চিত করে প্রকাশ করুন। শুধু সংরক্ষণ করলে পেজ প্রকাশ হয় না।' : 'Review the publishing checklist, verify your information and confirm publication. Saving alone does not publish the page.'}</li>
                                <li>{bn ? 'লেখায় ডাবল-ক্লিক করলে পেজেই বদলানো যায়। শর্টকাট: Ctrl+C কপি, Ctrl+X কাট, Ctrl+V পেস্ট (অন্য পেজেও), Ctrl+D ডুপ্লিকেট, Delete মুছুন, Alt+↑/↓ সরান, Ctrl+Z ফেরান, Esc নির্বাচন বাতিল।' : 'Double-click text to edit it on the page. Shortcuts: Ctrl+C copy, Ctrl+X cut, Ctrl+V paste (on other pages too), Ctrl+D duplicate, Delete remove, Alt+↑/↓ move, Ctrl+Z undo, Esc deselect.'}</li>
                            </ol>
                        </details>
                        {onAddSavedSection && normalizedSearch === '' && <SavedSections blockDefinitions={blockDefinitions} version={savedSectionsVersion} onInsert={onAddSavedSection} />}
                        {(sectionAnchorId || normalizedSearch !== '') && matchingPresets.length > 0 && (
                            <div className="space-y-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{bn ? 'তৈরি সেকশন' : 'Ready sections'}</span>
                                <p className="text-[10px] leading-relaxed text-slate-500">{bn ? 'প্রস্তুত সেকশন পেজের মূল স্তরে যোগ হয়। ক্লিক বা drag করুন; আলাদা heading ও native block সম্পাদনা করুন। Footer-এ heading-এর বদলে divider আছে।' : 'Ready sections are added at the page root. Click or drag; edit their heading and native blocks separately. The footer has a divider instead of a heading.'}</p>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {matchingPresets.map((preset) => (
                                        <SectionPresetItem key={preset.id} preset={preset} definition={blockDefinitions[preset.blockType]} onAdd={onAddSection} />
                                    ))}
                                </div>
                            </div>
                        )}
                        {orderedCategories.length === 0 && matchingPresets.length === 0 ? (
                            <div className="text-center py-8 text-xs text-gray-400">
                                {bn ? 'কোনো ব্লক বা সেকশন পাওয়া যায়নি' : 'No blocks or sections found'}: "{widgetSearch}".
                            </div>
                        ) : (
                            orderedCategories.map(([category, defs]) => (
                                <div key={category} className="space-y-1.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                        {categoryLabel(category, bn)}
                                    </span>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {defs.map((def) => (
                                            <PaletteItem
                                                key={def.type}
                                                definition={def}
                                                targetContainerId={targetContainerId}
                                                insertAtRoot={insertAtRoot}
                                                onAddBlock={onAddBlock}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Mode 2: Navigator (Layers Tree) */}
            {panelMode === 'layers' && (
                <div className="lc-panel-scroll flex-1 overflow-y-auto p-3 space-y-1">
                    {blocks.length === 0 ? (
                        <div className="text-center py-12 px-4 text-gray-400">
                            <Layers className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-xs font-semibold">{bn ? 'এখনো কোনো ব্লক যোগ করা হয়নি।' : 'No blocks added yet.'}</p>
                            <p className="text-[11px] text-gray-400 mt-1">
                                {bn ? 'পেজে ব্লক যোগ করতে উপরের গ্রিড আইকনে ক্লিক করুন।' : 'Click the grid icon above to insert widgets into your page.'}
                            </p>
                        </div>
                    ) : (
                        blocks.map((block, idx) => (
                            <LayerTreeItem
                                key={block.id}
                                block={block}
                                parentId={null}
                                index={idx}
                                totalSiblings={blocks.length}
                                depth={0}
                                selectedBlockId={selectedBlockId}
                                blockDefinitions={blockDefinitions}
                                onSelect={(id) => {
                                    setSelectedBlockId(id);
                                    setPanelMode('inspector');
                                }}
                                onRemove={(id) => removeBlock(id)}
                                onMoveUp={(i, pId) => i > 0 && reorderBlocks(i, i - 1, pId)}
                                onMoveDown={(i, total, pId) =>
                                    i < total - 1 && reorderBlocks(i, i + 1, pId)
                                }
                                onAddChild={(containerId) => {
                                    setSelectedBlockId(containerId);
                                    onEnterContainer?.(containerId);
                                    setPanelMode('palette');
                                }}
                            />
                        ))
                    )}
                </div>
            )}

            {/* Mode 3: Active Widget Inspector */}
            {panelMode === 'inspector' && selectedBlock && (
                <Inspector
                    embedded
                    blockDefinitions={blockDefinitions}
                    products={products}
                />
            )}

            {/* Mode 4: Global Page Settings */}
            {panelMode === 'page_settings' && (
                <PageSettingsInspector
                    embedded
                    hasSelectedBlock={!!selectedBlock}
                    onBackToBlock={() =>
                        setPanelMode(selectedBlock ? 'inspector' : 'palette')
                    }
                />
            )}
        </aside>
    );
}

const presetDescriptions: Record<SectionPresetId, string> = {
    'image-text': 'Present product features with an image, text and an optional button.',
    'delivery-payment': 'Enter actual delivery areas, times, charges and payment details.',
    specifications: 'Describe product materials, sizes and other specifications in a table or cards.',
    'size-guide': 'Add your own measurement table, instructions and optional image.',
    contact: 'Provide actual business name, address, phone, email and social links.',
    footer: 'Add brand, copyright, contact and policy links in a footer.',
    gallery: 'Create a responsive grid with images and alt text.',
    policy: 'Add your delivery and return terms and safe policy links.',
    'brand-strip': 'Add approved logos and alt text; no partnership claims are added automatically.',
    audience: 'Describe in your own words who the product is suitable for.',
};

const paletteTileClass = 'group relative flex min-h-[64px] w-full cursor-grab flex-col items-center justify-center gap-1.5 rounded border border-slate-200 bg-white px-1.5 py-2 text-center transition-all hover:border-primary-400 hover:shadow-sm active:cursor-grabbing';
const paletteIconClass = 'h-5 w-5 shrink-0 stroke-[1.5] text-slate-600 transition-colors group-hover:text-primary-600';
const paletteLabelClass = 'line-clamp-2 text-[10px] font-medium leading-tight text-slate-700 transition-colors group-hover:text-primary-700';

export function SectionPresetItem({ preset, definition, onAdd }: { preset: SectionPreset; definition?: BlockDefinition; onAdd: (id: SectionPresetId) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `section_${preset.id}`, data: { source: 'section-preset', presetId: preset.id },
    });
    const pointerStart = useRef<{ x: number; y: number } | null>(null);
    const IconComponent = definition ? ICON_MAP[definition.icon] || FileText : FileText;
    return (
        <button ref={setNodeRef} type="button" {...attributes} {...listeners}
            onPointerDownCapture={(event) => { pointerStart.current = { x: event.clientX, y: event.clientY }; }}
            onClick={(event) => {
                const start = pointerStart.current;
                pointerStart.current = null;
                if (event.detail !== 0 && start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;
                onAdd(preset.id);
            }}
            title={bn ? `${preset.label}: ${preset.description}` : `${preset.name}: ${presetDescriptions[preset.id]} Click or drag to add this section.`}
            aria-label={bn ? `${preset.label} — ${preset.name}` : preset.name}
            className={`${paletteTileClass} ${isDragging ? 'opacity-40' : ''}`}>
            <IconComponent aria-hidden="true" className={paletteIconClass} />
            <span className={paletteLabelClass}>{bn ? preset.label : preset.name}</span>
        </button>
    );
}

interface PaletteItemProps {
    definition: BlockDefinition;
    targetContainerId?: string | null;
    insertAtRoot?: boolean;
    onAddBlock: (blockType: BlockType, targetParentId?: string | null) => void;
}

function PaletteItem({ definition, targetContainerId, insertAtRoot = false, onAddBlock }: PaletteItemProps) {
    const bn = useAdminLanguage() === 'bn';
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `palette_${definition.type}`,
        data: {
            source: 'palette',
            blockType: definition.type,
        },
    });
    const IconComponent = ICON_MAP[definition.icon] || FileText;
    const pointerStart = useRef<{ x: number; y: number } | null>(null);

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        const start = pointerStart.current;
        pointerStart.current = null;

        // PointerSensor requires a 5px movement to start a drag. Suppress the
        // click that follows a real drag so a block is never inserted twice.
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
            return;
        }

        onAddBlock(definition.type, insertAtRoot ? null : (targetContainerId || undefined));
    };

    return (
        <button
            ref={setNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            onPointerDownCapture={(event) => {
                pointerStart.current = { x: event.clientX, y: event.clientY };
            }}
            onClick={handleClick}
            title={bn ? `${blockLabel(definition.type, definition.name, true)} — ক্যানভাসে টানুন বা ক্লিক করে যোগ করুন।` : `${definition.name} - ${definition.description}\nDrag onto the canvas or click to insert.`}
            className={`${paletteTileClass} ${isDragging ? 'opacity-40' : ''}`}
        >
            <IconComponent className={paletteIconClass} />
            <span className={paletteLabelClass}>
                {blockLabel(definition.type, definition.name, bn)}
            </span>
        </button>
    );
}

interface LayerTreeItemProps {
    block: Block;
    parentId: string | null;
    index: number;
    totalSiblings: number;
    depth: number;
    selectedBlockId: string | null;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
    onMoveUp: (index: number, parentId: string | null) => void;
    onMoveDown: (index: number, total: number, parentId: string | null) => void;
    onAddChild?: (containerId: string) => void;
}

function LayerTreeItem({
    block,
    parentId,
    index,
    totalSiblings,
    depth,
    selectedBlockId,
    blockDefinitions,
    onSelect,
    onRemove,
    onMoveUp,
    onMoveDown,
    onAddChild,
}: LayerTreeItemProps) {
    const bn = useAdminLanguage() === 'bn';
    const [isCollapsed, setIsCollapsed] = useState(false);
    const def = blockDefinitions[block.type];
    const IconComponent = def ? ICON_MAP[def.icon] || FileText : FileText;
    const name = blockLabel(block.type, def?.name || block.type, bn);
    const isSelected = selectedBlockId === block.id;
    const isContainer = block.type === 'ContainerBlock' || block.type === 'GridBlock';
    const children = block.children || [];

    return (
        <div className="space-y-1">
            <div
                role="button" tabIndex={0} aria-label={bn ? `${name} নির্বাচন করুন, স্তর ${depth + 1}` : `Select ${name}, level ${depth + 1}`}
                onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect(block.id); } }}
                onClick={() => onSelect(block.id)}
                style={{ paddingLeft: `${Math.max(6, depth * 14 + 6)}px` }}
                className={`flex items-center justify-between py-1.5 pr-1.5 rounded-lg border text-xs cursor-pointer transition ${
                    isSelected
                        ? 'bg-primary-50 border-primary-500 text-primary-900 font-semibold shadow-xs'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
            >
                <div className="flex items-center space-x-1.5 min-w-0 flex-1 mr-1">
                    {isContainer && children.length > 0 ? (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsCollapsed(!isCollapsed);
                            }}
                            aria-expanded={!isCollapsed} aria-label={bn ? `${name} ${isCollapsed ? 'প্রসারিত করুন' : 'সংকুচিত করুন'}` : `${isCollapsed ? 'Expand' : 'Collapse'} ${name}`}
                            className="p-0.5 text-gray-400 hover:text-gray-700 rounded"
                        >
                            {isCollapsed ? (
                                <ChevronRight className="w-3 h-3" />
                            ) : (
                                <ChevronDown className="w-3 h-3" />
                            )}
                        </button>
                    ) : (
                        <div className="w-3" />
                    )}

                    <IconComponent
                        className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-primary-600' : 'text-gray-400'
                        }`}
                    />

                    <span className="truncate text-[11px]">{name}</span>

                    {isContainer && (
                        <span className="text-[10px] text-gray-400 font-mono shrink-0">
                            ({children.length})
                        </span>
                    )}
                </div>

                <div
                    className="flex items-center space-x-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                >
                    {isContainer && onAddChild && (
                        <button
                            type="button"
                            onClick={() => onAddChild(block.id)}
                            className="p-1 rounded text-primary-600 hover:bg-primary-100"
                            title={bn ? 'চাইল্ড ব্লক যোগ করুন' : 'Add Child Block'}
                        >
                            <Plus className="w-3 h-3" />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => onMoveUp(index, parentId)}
                        disabled={index === 0}
                        className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 disabled:opacity-20 disabled:cursor-not-allowed"
                        title={bn ? 'উপরে নিন' : 'Move Up'}
                    >
                        <ChevronUp className="w-3 h-3" />
                    </button>

                    <button
                        type="button"
                        onClick={() => onMoveDown(index, totalSiblings, parentId)}
                        disabled={index === totalSiblings - 1}
                        className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 disabled:opacity-20 disabled:cursor-not-allowed"
                        title={bn ? 'নিচে নিন' : 'Move Down'}
                    >
                        <ChevronDown className="w-3 h-3" />
                    </button>

                    <button
                        type="button"
                        onClick={() => onRemove(block.id)}
                        className="p-1 rounded text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                        title={bn ? 'ব্লক মুছুন' : 'Delete Block'}
                    >
                        <Trash2 className="w-3 h-3" />
                    </button>
                </div>
            </div>

            {/* Render children recursively if container is open */}
            {isContainer && !isCollapsed && children.length > 0 && (
                <div className="space-y-1">
                    {children.map((child, childIdx) => (
                        <LayerTreeItem
                            key={child.id}
                            block={child}
                            parentId={block.id}
                            index={childIdx}
                            totalSiblings={children.length}
                            depth={depth + 1}
                            selectedBlockId={selectedBlockId}
                            blockDefinitions={blockDefinitions}
                            onSelect={onSelect}
                            onRemove={onRemove}
                            onMoveUp={onMoveUp}
                            onMoveDown={onMoveDown}
                            onAddChild={onAddChild}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
