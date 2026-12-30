import { create } from 'zustand';
import { placementError } from '../treeRules';
import type { Product } from '@/types';
import type { Block, BlockProps, BlockStyles, BuilderCategorySummary, LandingPageFunnelSettings, PageAst } from '@/types/builder';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

// Recursive Tree Utilities

export function cloneBlockWithFreshIds(block: Block): Block {
    const suffix =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID().slice(0, 8)
            : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    return {
        ...block,
        id: `blk_${suffix}`,
        props: JSON.parse(JSON.stringify(block.props || {})) as BlockProps,
        styles: JSON.parse(JSON.stringify(block.styles || {})) as BlockStyles,
        children: block.children ? block.children.map(cloneBlockWithFreshIds) : undefined,
    };
}

export function findBlockInTree(blocks: Block[], id: string): Block | null {
    for (const b of blocks) {
        if (b.id === id) return b;
        if (b.children && b.children.length > 0) {
            const found = findBlockInTree(b.children, id);
            if (found) return found;
        }
    }
    return null;
}

export function findParentInTree(
    blocks: Block[],
    id: string,
    parent: Block | null = null
): { parent: Block | null; index: number } | null {
    for (let i = 0; i < blocks.length; i++) {
        if (blocks[i].id === id) {
            return { parent, index: i };
        }
        if (blocks[i].children && blocks[i].children!.length > 0) {
            const res = findParentInTree(blocks[i].children!, id, blocks[i]);
            if (res) return res;
        }
    }
    return null;
}

export function isDescendant(blocks: Block[], parentId: string, targetId: string): boolean {
    const parent = findBlockInTree(blocks, parentId);
    if (!parent || !parent.children) return false;
    return !!findBlockInTree(parent.children, targetId);
}

export function updateBlockPropsInTree(
    blocks: Block[],
    id: string,
    props: Partial<BlockProps>
): Block[] {
    return blocks.map((b) => {
        if (b.id === id) {
            return { ...b, props: { ...b.props, ...props } };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: updateBlockPropsInTree(b.children, id, props) };
        }
        return b;
    });
}

export function updateBlockStylesInTree(
    blocks: Block[],
    id: string,
    styles: Partial<BlockStyles>
): Block[] {
    return blocks.map((b) => {
        if (b.id === id) {
            return { ...b, styles: { ...b.styles, ...styles } };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: updateBlockStylesInTree(b.children, id, styles) };
        }
        return b;
    });
}

export function setBlockStylesInTree(
    blocks: Block[],
    id: string,
    styles: BlockStyles
): Block[] {
    return blocks.map((b) => {
        if (b.id === id) {
            return { ...b, styles };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: setBlockStylesInTree(b.children, id, styles) };
        }
        return b;
    });
}

export function removeBlockFromTree(blocks: Block[], id: string): Block[] {
    return blocks
        .filter((b) => b.id !== id)
        .map((b) => {
            if (b.children && b.children.length > 0) {
                return { ...b, children: removeBlockFromTree(b.children, id) };
            }
            return b;
        });
}

export function addBlockToTree(
    blocks: Block[],
    block: Block,
    parentId?: string | null,
    index?: number
): Block[] {
    if (!parentId) {
        const next = [...blocks];
        if (typeof index === 'number' && index >= 0 && index <= next.length) {
            next.splice(index, 0, block);
        } else {
            next.push(block);
        }
        return next;
    }

    return blocks.map((b) => {
        if (b.id === parentId) {
            const children = [...(b.children || [])];
            if (typeof index === 'number' && index >= 0 && index <= children.length) {
                children.splice(index, 0, block);
            } else {
                children.push(block);
            }
            return { ...b, children };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: addBlockToTree(b.children, block, parentId, index) };
        }
        return b;
    });
}

export function replaceTargetInTree(
    blocks: Block[],
    targetId: string,
    replacements: Block[]
): { blocks: Block[]; replaced: boolean } {
    let replaced = false;
    const next: Block[] = [];

    for (const block of blocks) {
        if (block.id === targetId) {
            next.push(...replacements);
            replaced = true;
            continue;
        }

        if (block.children && block.children.length > 0 && !replaced) {
            const childResult = replaceTargetInTree(block.children, targetId, replacements);
            if (childResult.replaced) {
                next.push({ ...block, children: childResult.blocks });
                replaced = true;
                continue;
            }
        }

        next.push(block);
    }

    return { blocks: next, replaced };
}

export function addBlocksToTree(
    blocks: Block[],
    newBlocks: Block[],
    parentId: string,
    index?: number
): Block[] {
    return blocks.map((b) => {
        if (b.id === parentId) {
            const children = [...(b.children || [])];
            if (typeof index === 'number' && index >= 0 && index <= children.length) {
                children.splice(index, 0, ...newBlocks);
            } else {
                children.push(...newBlocks);
            }
            return { ...b, children };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: addBlocksToTree(b.children, newBlocks, parentId, index) };
        }
        return b;
    });
}

function collectBlockIds(blocks: Block[], ids: Set<string> = new Set<string>()): Set<string> {
    for (const block of blocks) {
        ids.add(block.id);
        if (block.children && block.children.length > 0) {
            collectBlockIds(block.children, ids);
        }
    }
    return ids;
}

function cloneBlockWithUniqueId(block: Block, usedIds: Set<string>): Block {
    let id = block.id;
    if (!id || usedIds.has(id)) {
        do {
            id = `blk_ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        } while (usedIds.has(id));
    }
    usedIds.add(id);

    return {
        ...block,
        id,
        children: block.children?.map((child) => cloneBlockWithUniqueId(child, usedIds)),
    };
}

export function reorderBlocksInTree(
    blocks: Block[],
    startIndex: number,
    endIndex: number,
    parentId?: string | null
): Block[] {
    if (!parentId) {
        const next = [...blocks];
        const [moved] = next.splice(startIndex, 1);
        next.splice(endIndex, 0, moved);
        return next;
    }

    return blocks.map((b) => {
        if (b.id === parentId && b.children) {
            const nextChildren = [...b.children];
            const [moved] = nextChildren.splice(startIndex, 1);
            nextChildren.splice(endIndex, 0, moved);
            return { ...b, children: nextChildren };
        }
        if (b.children && b.children.length > 0) {
            return { ...b, children: reorderBlocksInTree(b.children, startIndex, endIndex, parentId) };
        }
        return b;
    });
}

export function moveBlockInTree(
    blocks: Block[],
    activeId: string,
    targetParentId: string | null,
    targetIndex?: number
): Block[] {
    if (activeId === targetParentId || (targetParentId && isDescendant(blocks, activeId, targetParentId))) {
        return blocks;
    }

    const blockToMove = findBlockInTree(blocks, activeId);
    const location = findParentInTree(blocks, activeId);
    if (!blockToMove || !location || placementError(blocks, blockToMove, targetParentId)) return blocks;
    const sameParent = (location.parent?.id ?? null) === targetParentId;
    const remaining = targetParentId ? (findBlockInTree(blocks, targetParentId)?.children?.length ?? 0) : blocks.length;
    const index = typeof targetIndex === 'number' ? Math.max(0, Math.min(targetIndex, remaining - (sameParent ? 1 : 0))) : remaining - (sameParent ? 1 : 0);
    if (sameParent && index === location.index) return blocks;
    const treeWithoutMoved = removeBlockFromTree(blocks, activeId);
    return addBlockToTree(treeWithoutMoved, blockToMove, targetParentId, index);
}

export interface BuilderState {
    ast: PageAst;
    selectedBlockId: string | null;
    viewport: ViewportMode;
    pageProductId: number | null;
    pageProductIds: number[];
    funnelSettings: LandingPageFunnelSettings | null;
    themePrimaryColor: string | null;
    themeFontFamily: string | null;
    availableProducts: Product[];
    history: PageAst[];
    historyIndex: number;
    operationError: string | null;
    lastDeleted: { after: PageAst; id: string; selectedId: string | null } | null;
    copiedStyles: BlockStyles | null;
    /** Block chosen for "Save as section"; the editor asks for its name. */
    sectionToSave: string | null;
    setSectionToSave: (id: string | null) => void;
    clearOperationError: () => void;
    clearLastDeleted: () => void;

    /** Open a document: starts a fresh undo history. */
    setAst: (ast: PageAst) => void;
    /** Replace the open document, e.g. with an older draft, as one undoable step. */
    loadAst: (ast: PageAst) => void;
    setSelectedBlockId: (id: string | null) => void;
    setViewport: (viewport: ViewportMode) => void;
    setPageProductId: (id: number | null) => void;
    setPageProductIds: (ids: number[]) => void;
    setFunnelSettings: (settings: LandingPageFunnelSettings | null) => void;
    setThemePrimaryColor: (color: string | null) => void;
    setThemeFontFamily: (font: string | null) => void;
    setAvailableProducts: (products: Product[]) => void;
    availableCategories: BuilderCategorySummary[];
    setAvailableCategories: (categories: BuilderCategorySummary[]) => void;

    // Block manipulations
    addBlock: (block: Block, parentId?: string | null, index?: number) => boolean;
    addBlocks: (blocks: Block[], parentId?: string | null, index?: number) => boolean;
    replaceBlocks: (blocks: Block[]) => boolean;
    replaceTargetWithBlocks: (targetBlockId: string, blocks: Block[]) => boolean;
    updateBlockProps: (id: string, props: Partial<BlockProps>) => void;
    updateBlockStyles: (id: string, styles: Partial<BlockStyles>) => void;
    setBlockStyles: (id: string, styles: BlockStyles) => void;
    copyBlockStyles: (id: string) => boolean;
    pasteBlockStyles: (id: string) => boolean;
    resetBlockStyles: (id: string) => void;
    removeBlock: (id: string) => void;
    duplicateBlock: (id: string) => void;
    reorderBlocks: (startIndex: number, endIndex: number, parentId?: string | null) => void;
    moveBlock: (activeId: string, targetParentId: string | null, targetIndex?: number) => void;

    // Queries
    findBlock: (id: string) => Block | null;
    findParent: (id: string) => { parent: Block | null; index: number } | null;

    // Page Settings manipulation
    updatePageSettings: (settings: Partial<import('@/types/builder').PageSettings>) => void;

    // History actions
    undo: () => void;
    redo: () => void;
    canUndo: () => boolean;
    canRedo: () => boolean;
}

const TYPING_PAUSE_MS = 1000;
let lastEdit: { ast: PageAst; key: string; at: number } | null = null;

/** Values that change bit by bit while typing or dragging, unlike a toggle or an added list item. */
function isContinuousChange(before: unknown, after: unknown): boolean {
    if (Array.isArray(before) && Array.isArray(after)) return before.length === after.length;
    if (typeof after === 'boolean' || typeof before === 'boolean') return false;
    return true;
}

/** Record an edit, folding a quick run of changes to the same field into one undo step. */
function recordEdit(
    state: Pick<BuilderState, 'ast' | 'history' | 'historyIndex'>,
    ast: PageAst,
    target: string,
    before: object | undefined,
    after: object | undefined
): Pick<BuilderState, 'ast' | 'history' | 'historyIndex'> {
    const old = (before ?? {}) as Record<string, unknown>;
    const next = (after ?? {}) as Record<string, unknown>;
    const changed = [...new Set([...Object.keys(old), ...Object.keys(next)])].filter((key) => old[key] !== next[key]).sort();
    const key = changed.length > 0 && changed.every((name) => isContinuousChange(old[name], next[name]))
        ? `${target}:${changed.join(',')}`
        : '';
    const now = Date.now();
    const continues = key !== '' && lastEdit !== null && lastEdit.key === key && lastEdit.ast === state.ast
        && now - lastEdit.at < TYPING_PAUSE_MS && state.historyIndex > 0;
    const history = [...state.history.slice(0, state.historyIndex + (continues ? 0 : 1)), ast];
    lastEdit = { ast, key, at: now };
    return { ast, history, historyIndex: history.length - 1 };
}

const DEFAULT_AST: PageAst = {
    version: 1,
    settings: {
        primaryColor: '#16a34a',
        primaryColorSource: 'theme',
        fontFamily: '',
        containerMaxWidth: '1200px',
    },
    blocks: [],
};

export const useBuilderStore = create<BuilderState>((set, get) => ({
    ast: DEFAULT_AST,
    selectedBlockId: null,
    viewport: 'desktop',
    pageProductId: null,
    pageProductIds: [],
    funnelSettings: null,
    themePrimaryColor: null,
    themeFontFamily: null,
    availableProducts: [],
    availableCategories: [],
    history: [DEFAULT_AST],
    historyIndex: 0,
    operationError: null,
    lastDeleted: null,
    copiedStyles: null,
    sectionToSave: null,
    setSectionToSave: (sectionToSave: string | null) => set({ sectionToSave }),
    clearOperationError: () => set({ operationError: null }),
    clearLastDeleted: () => set({ lastDeleted: null }),

    setFunnelSettings: (funnelSettings: LandingPageFunnelSettings | null) => set({ funnelSettings }),
    setThemePrimaryColor: (themePrimaryColor: string | null) => set({ themePrimaryColor }),
    setThemeFontFamily: (themeFontFamily: string | null) => set({ themeFontFamily }),

    setPageProductId: (productId: number | null) =>
        set({ pageProductId: productId, pageProductIds: productId ? [productId] : [] }),
    setPageProductIds: (productIds: number[]) => {
        const clean = [...new Set(productIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
        set({ pageProductIds: clean, pageProductId: clean[0] ?? null });
    },
    setAvailableProducts: (products: Product[]) => set({ availableProducts: products }),
    setAvailableCategories: (categories: BuilderCategorySummary[]) =>
        set({ availableCategories: categories }),

    setAst: (ast: PageAst) => {
        set({
            ast,
            history: [ast],
            historyIndex: 0,
            selectedBlockId: null,
            operationError: null,
            lastDeleted: null,
        });
    },

    loadAst: (ast: PageAst) => {
        const { history, historyIndex } = get();
        const newHistory = [...history.slice(0, historyIndex + 1), ast];
        set({
            ast,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            selectedBlockId: null,
            operationError: null,
            lastDeleted: null,
        });
    },

    setSelectedBlockId: (id: string | null) => {
        set({ selectedBlockId: id });
    },

    setViewport: (viewport: ViewportMode) => {
        set({ viewport });
    },

    replaceBlocks: (blocks: Block[]) => {
        const error = blocks.map(block => placementError([], block, null)).find(Boolean);
        if (error) { set({ operationError: error }); return false; }
        const { ast, history, historyIndex } = get();
        const usedIds = new Set<string>();
        const normalizedBlocks = blocks.map((block) => cloneBlockWithUniqueId(block, usedIds));
        const newAst: PageAst = { ...ast, blocks: normalizedBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);
        set({ ast: newAst, selectedBlockId: null, history: newHistory, historyIndex: newHistory.length - 1, operationError: null });
        return true;
    },

    replaceTargetWithBlocks: (targetBlockId: string, blocks: Block[]) => {
        if (blocks.length === 0) return false;

        const { ast, history, historyIndex } = get();
        const parentInfo = findParentInTree(ast.blocks, targetBlockId);
        if (!parentInfo) {
            set({ operationError: 'Target block could not be found on the canvas.' });
            return false;
        }

        const parentId = parentInfo.parent ? parentInfo.parent.id : null;
        const error = blocks.map((block) => placementError(ast.blocks, block, parentId)).find(Boolean);
        if (error) {
            set({ operationError: error });
            return false;
        }

        const usedIds = collectBlockIds(ast.blocks);
        const normalizedBlocks = blocks.map((block) => cloneBlockWithUniqueId(block, usedIds));
        const result = replaceTargetInTree(ast.blocks, targetBlockId, normalizedBlocks);
        if (!result.replaced) {
            set({ operationError: 'Target block could not be found on the canvas.' });
            return false;
        }

        const newAst: PageAst = { ...ast, blocks: result.blocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            selectedBlockId: normalizedBlocks[0]?.id ?? null,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            operationError: null,
        });
        return true;
    },

    addBlock: (block: Block, parentId?: string | null, index?: number) => {
        const { ast, history, historyIndex } = get();
        const error = placementError(ast.blocks, block, parentId ?? null);
        if (error) { set({ operationError: error }); return false; }
        const unique = cloneBlockWithUniqueId(block, collectBlockIds(ast.blocks));
        const newBlocks = addBlockToTree(ast.blocks, unique, parentId, index);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            selectedBlockId: unique.id,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            operationError: null,
        });
        return true;
    },

    addBlocks: (blocks: Block[], parentId?: string | null, index?: number) => {
        if (blocks.length === 0) return true;

        const { ast, history, historyIndex } = get();
        const error = blocks.map(block => placementError(ast.blocks, block, parentId ?? null)).find(Boolean);
        if (error) { set({ operationError: error }); return false; }
        const usedIds = collectBlockIds(ast.blocks);
        const normalizedBlocks = blocks.map((block) => cloneBlockWithUniqueId(block, usedIds));

        const targetParent = parentId ? findBlockInTree(ast.blocks, parentId) : null;
        const isNestedLayout =
            targetParent?.type === 'ContainerBlock' || targetParent?.type === 'GridBlock';
        let newBlocks: Block[];
        if (isNestedLayout) {
            newBlocks = addBlocksToTree(ast.blocks, normalizedBlocks, targetParent.id, index);
        } else {
            newBlocks = [...ast.blocks];
            const insertAt =
                typeof index === 'number' && index >= 0 && index <= newBlocks.length
                    ? index
                    : newBlocks.length;
            newBlocks.splice(insertAt, 0, ...normalizedBlocks);
        }

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            selectedBlockId: normalizedBlocks[0]?.id ?? null,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            operationError: null,
        });
        return true;
    },

    updateBlockProps: (id: string, props: Partial<BlockProps>) => {
        const { ast } = get();
        const newBlocks = updateBlockPropsInTree(ast.blocks, id, props);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        set(recordEdit(get(), newAst, `props:${id}`, findBlockInTree(ast.blocks, id)?.props, findBlockInTree(newBlocks, id)?.props));
    },

    updateBlockStyles: (id: string, styles: Partial<BlockStyles>) => {
        const { ast } = get();
        const newBlocks = updateBlockStylesInTree(ast.blocks, id, styles);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        set(recordEdit(get(), newAst, `styles:${id}`, findBlockInTree(ast.blocks, id)?.styles, findBlockInTree(newBlocks, id)?.styles));
    },

    setBlockStyles: (id: string, styles: BlockStyles) => {
        const { ast } = get();
        const newBlocks = setBlockStylesInTree(ast.blocks, id, styles);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        set(recordEdit(get(), newAst, `styles:${id}`, findBlockInTree(ast.blocks, id)?.styles, styles));
    },

    copyBlockStyles: (id: string) => {
        const block = findBlockInTree(get().ast.blocks, id);
        if (!block) return false;
        const cloned = JSON.parse(JSON.stringify(block.styles || {})) as BlockStyles;
        delete cloned.anchorId;
        set({ copiedStyles: cloned });
        return true;
    },

    pasteBlockStyles: (id: string) => {
        const { ast, copiedStyles, history, historyIndex } = get();
        if (!copiedStyles) return false;
        const target = findBlockInTree(ast.blocks, id);
        if (!target) return false;

        const cloned = JSON.parse(JSON.stringify(copiedStyles)) as BlockStyles;
        delete cloned.anchorId;
        if (target.styles?.anchorId) {
            cloned.anchorId = target.styles.anchorId;
        }
        const newBlocks = setBlockStylesInTree(ast.blocks, id, cloned);
        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
        return true;
    },

    resetBlockStyles: (id: string) => {
        const { ast, history, historyIndex } = get();
        const target = findBlockInTree(ast.blocks, id);
        if (!target) return;

        const newBlocks = setBlockStylesInTree(ast.blocks, id, {});
        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
    },

    updatePageSettings: (settings: Partial<import('@/types/builder').PageSettings>) => {
        const { ast } = get();
        const newSettings = { ...(ast.settings || {}), ...settings };
        const newAst: PageAst = { ...ast, settings: newSettings };
        set(recordEdit(get(), newAst, 'page', ast.settings, newSettings));
    },

    removeBlock: (id: string) => {
        const { ast, history, historyIndex, selectedBlockId } = get();
        const removed = findBlockInTree(ast.blocks, id);
        if (!removed) return;
        const newBlocks = removeBlockFromTree(ast.blocks, id);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            selectedBlockId: selectedBlockId && findBlockInTree([removed], selectedBlockId) ? null : selectedBlockId,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            lastDeleted: { after: newAst, id, selectedId: selectedBlockId },
            operationError: null,
        });
    },

    duplicateBlock: (id: string) => {
        const { ast, history, historyIndex } = get();
        const target = findBlockInTree(ast.blocks, id);
        const location = findParentInTree(ast.blocks, id);
        if (!target || !location) return;
        const error = placementError(ast.blocks, target, location.parent?.id ?? null);
        if (error) { set({ operationError: error }); return; }

        const cloned = cloneBlockWithFreshIds(target);
        const newBlocks = addBlockToTree(
            ast.blocks,
            cloned,
            location.parent ? location.parent.id : null,
            location.index + 1
        );

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            selectedBlockId: cloned.id,
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
    },

    reorderBlocks: (startIndex: number, endIndex: number, parentId?: string | null) => {
        const { ast, history, historyIndex } = get();
        const parent = parentId ? findBlockInTree(ast.blocks, parentId) : null;
        if (parentId && !parent) return;
        const siblings = parent ? (parent.children || []) : ast.blocks;
        if (startIndex === endIndex || startIndex < 0 || endIndex < 0 || startIndex >= siblings.length || endIndex >= siblings.length) return;
        const newBlocks = reorderBlocksInTree(ast.blocks, startIndex, endIndex, parentId);

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
    },

    moveBlock: (activeId: string, targetParentId: string | null, targetIndex?: number) => {
        const { ast, history, historyIndex } = get();
        const block = findBlockInTree(ast.blocks, activeId);
        if (!block) { set({ operationError: 'সরানোর block পাওয়া যায়নি।' }); return; }
        const error = placementError(ast.blocks, block, targetParentId);
        if (error) { set({ operationError: error }); return; }
        const newBlocks = moveBlockInTree(ast.blocks, activeId, targetParentId, targetIndex);
        if (newBlocks === ast.blocks) return;

        const newAst: PageAst = { ...ast, blocks: newBlocks };
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newAst);

        set({
            ast: newAst,
            history: newHistory,
            historyIndex: newHistory.length - 1,
            operationError: null,
        });
    },

    findBlock: (id: string) => findBlockInTree(get().ast.blocks, id),
    findParent: (id: string) => findParentInTree(get().ast.blocks, id),

    undo: () => {
        const { ast, history, historyIndex, lastDeleted, selectedBlockId } = get();
        if (historyIndex > 0) {
            const nextIndex = historyIndex - 1;
            const restored = history[nextIndex];
            const selected = lastDeleted?.after === ast ? lastDeleted.selectedId : selectedBlockId;
            set({
                ast: restored,
                selectedBlockId: selected && findBlockInTree(restored.blocks, selected) ? selected : null,
                lastDeleted: null,
                operationError: null,
                historyIndex: nextIndex,
            });
        }
    },

    redo: () => {
        const { history, historyIndex } = get();
        if (historyIndex < history.length - 1) {
            const nextIndex = historyIndex + 1;
            const nextAst = history[nextIndex];
            const selected = get().selectedBlockId;
            set({
                ast: nextAst,
                selectedBlockId: selected && findBlockInTree(nextAst.blocks, selected) ? selected : null,
                lastDeleted: null,
                operationError: null,
                historyIndex: nextIndex,
            });
        }
    },

    canUndo: () => get().historyIndex > 0,
    canRedo: () => get().historyIndex < get().history.length - 1,
}));
