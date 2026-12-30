import type { Block } from '@/types/builder';
import { cloneBlockWithFreshIds, findBlockInTree, findParentInTree, useBuilderStore } from './stores/useBuilderStore';
import { hasSafeTreeShape, placementError } from './treeRules';

const STORAGE_KEY = 'lc_builder_copied_block';
let copiedInThisTab: string | null = null;

// PHP stores an empty object as [], so an empty list is fine for props and styles.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !(Array.isArray(value) && value.length > 0);

/** Blocks from storage or the server are only used when they have the shape and types this builder knows. */
export function usableBlock(value: unknown, knownTypes: readonly string[]): Block | null {
    const valid = (candidate: unknown): boolean =>
        isRecord(candidate)
        && typeof candidate.id === 'string'
        && knownTypes.includes(String(candidate.type))
        && isRecord(candidate.props)
        && (candidate.styles == null || isRecord(candidate.styles))
        && (candidate.children == null || (Array.isArray(candidate.children) && candidate.children.every(valid)));
    return valid(value) && hasSafeTreeShape(value as Block) ? (value as Block) : null;
}

/** Keep a block for pasting on this page or, through browser storage, on any other landing page. */
export function copyBlock(id: string): boolean {
    const block = findBlockInTree(useBuilderStore.getState().ast.blocks, id);
    if (!block) return false;
    copiedInThisTab = JSON.stringify(block);
    try {
        localStorage.setItem(STORAGE_KEY, copiedInThisTab);
    } catch {
        // Private mode or full storage: copying still works inside this tab.
    }
    return true;
}

export function copiedBlock(knownTypes: readonly string[]): Block | null {
    let stored = copiedInThisTab;
    try {
        stored = localStorage.getItem(STORAGE_KEY) ?? copiedInThisTab;
    } catch {
        // Use the copy kept in memory.
    }
    if (!stored) return null;
    try {
        return usableBlock(JSON.parse(stored), knownTypes);
    } catch {
        return null;
    }
}

/** Paste after the given (or selected) block; when it is too deep there, after the whole section. */
export function pasteBlock(knownTypes: readonly string[], afterId?: string | null): boolean {
    const copied = copiedBlock(knownTypes);
    if (!copied) return false;
    const { ast, selectedBlockId, addBlock } = useBuilderStore.getState();
    const target = afterId ?? selectedBlockId;
    const location = target ? findParentInTree(ast.blocks, target) : null;
    const fresh = cloneBlockWithFreshIds(copied);
    if (!location) return addBlock(fresh, null);
    const parentId = location.parent?.id ?? null;
    if (parentId && placementError(ast.blocks, fresh, parentId)) {
        const root = ast.blocks.findIndex((block) => findBlockInTree([block], parentId));
        return addBlock(fresh, null, root + 1);
    }
    return addBlock(fresh, parentId, location.index + 1);
}
