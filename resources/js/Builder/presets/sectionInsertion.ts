import { findBlockInTree } from '../stores/useBuilderStore';
import type { Block } from '@/types/builder';

/** Presets are complete root sections: a nested drop resolves to its root ancestor. */
export function sectionInsertionIndex(blocks: Block[], targetId: string | null, after: boolean): number {
    if (!targetId || targetId === 'canvas_end_drop') return blocks.length;
    const id = targetId.startsWith('container_drop_') ? targetId.slice('container_drop_'.length) : targetId;
    const index = blocks.findIndex(root => root.id === id || Boolean(findBlockInTree(root.children ?? [], id)));
    return index < 0 ? blocks.length : index + (after ? 1 : 0);
}
