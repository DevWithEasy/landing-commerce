import type { Block } from '@/types/builder';

// Must match PageAstValidator::MAX_NESTING_DEPTH (root is level 1).
export const MAX_BLOCK_DEPTH = 5;
export const NESTING_ERROR = `এখানে বসানো যাবে না: সর্বোচ্চ ${MAX_BLOCK_DEPTH} স্তর এবং শুধু Container বা Grid-এর ভেতরে block রাখা যায়।`;
export const INVALID_PARENT_ERROR = 'গন্তব্যটি পাওয়া যায়নি বা এটি Container/Grid নয়।';
export const CYCLE_ERROR = 'কোনো block নিজের বা নিজের ভেতরের block-এর মধ্যে রাখা যায় না।';

export function blockDepth(block: Block): number {
    return 1 + Math.max(0, ...(block.children || []).map(blockDepth));
}

export function findBlockPath(blocks: Block[], id: string, path: Block[] = []): Block[] | null {
    for (const block of blocks) {
        const next = [...path, block];
        if (block.id === id) return next;
        const found = findBlockPath(block.children || [], id, next);
        if (found) return found;
    }
    return null;
}

export function hasSafeTreeShape(block: Block): boolean {
    const children = block.children || [];
    return (children.length === 0 || block.type === 'ContainerBlock' || block.type === 'GridBlock') && children.every(hasSafeTreeShape);
}

export function placementError(blocks: Block[], moving: Block, parentId: string | null): string | null {
    if (!hasSafeTreeShape(moving)) return INVALID_PARENT_ERROR;
    const path = parentId ? findBlockPath(blocks, parentId) : [];
    if (!path) return INVALID_PARENT_ERROR;
    if (path.some(block => block.id === moving.id)) return CYCLE_ERROR;
    const parent = path[path.length - 1];
    if (parent && parent.type !== 'ContainerBlock' && parent.type !== 'GridBlock') return INVALID_PARENT_ERROR;
    return path.length + blockDepth(moving) > MAX_BLOCK_DEPTH ? NESTING_ERROR : null;
}
