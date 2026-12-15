import type { DragEndEvent, DragMoveEvent, DragOverEvent } from '@dnd-kit/core';
import type { Block, BlockType } from '@/types/builder';
import { findBlockInTree, findParentInTree } from './stores/useBuilderStore';
import { findBlockPath, placementError } from './treeRules';

export type DragPlacement = {
    parentId: string | null; index: number; markerId: string | null;
    position: 'before' | 'after' | 'inside' | 'end'; error: string | null;
};

/** Calculate the same visual marker and insertion position used on drop. */
export function resolveDragPlacement(blocks: Block[], active: { id: string; source?: string; blockType?: BlockType }, overId: string, ratio: number): DragPlacement | null {
    const moving = active.source === 'palette' ? { id: `__new_${active.blockType}`, type: active.blockType, props: {}, styles: {} } as Block
        : active.source === 'section-preset' ? null : findBlockInTree(blocks, active.id);
    if (!moving && active.source !== 'section-preset') return null;
    const after = ratio >= 0.5;
    if (overId === 'canvas_end_drop') {
        const error = moving ? placementError(blocks, moving, null) : null;
        const current = moving ? findParentInTree(blocks, moving.id) : null;
        return { parentId: null, index: blocks.length - (current && !current.parent ? 1 : 0), markerId: null, position: 'end', error };
    }
    const isContainerDrop = overId.startsWith('container_drop_');
    const targetId = isContainerDrop ? overId.slice('container_drop_'.length) : overId;
    const target = findBlockInTree(blocks, targetId);
    const location = findParentInTree(blocks, targetId);
    if (!target || !location) return null;
    if (active.source === 'section-preset') {
        const root = findBlockPath(blocks, targetId)?.[0];
        if (!root) return null;
        const rootIndex = blocks.findIndex(block => block.id === root.id);
        return { parentId: null, index: rootIndex + (after ? 1 : 0), markerId: root.id, position: after ? 'after' : 'before', error: null };
    }
    const isContainer = target.type === 'ContainerBlock' || target.type === 'GridBlock';
    const inside = isContainer && ratio > 0.2 && ratio < 0.8;
    const parentId = inside ? target.id : location.parent?.id ?? null;
    let index = inside ? (target.children?.length || 0) : location.index + (after ? 1 : 0);
    const old = moving ? findParentInTree(blocks, moving.id) : null;
    if (old && (old.parent?.id ?? null) === parentId && old.index < index) index--;
    const error = moving ? placementError(blocks, moving, parentId) : null;
    return { parentId, index, markerId: target.id, position: inside ? 'inside' : after ? 'after' : 'before', error };
}

export function dragPlacementFromEvent(blocks: Block[], event: DragMoveEvent | DragOverEvent | DragEndEvent): DragPlacement | null {
    if (!event.over) return null;
    const data = event.active.data.current as { source?: string; blockType?: BlockType } | undefined;
    const overId = String(event.over.id);
    const id = overId.startsWith('container_drop_') ? overId.slice('container_drop_'.length) : overId;
    const info = findParentInTree(blocks, id);
    const horizontal = info?.parent?.type === 'ContainerBlock' && (info.parent.props as { direction?: string }).direction === 'row';
    const movingRect = event.active.rect.current.translated || event.active.rect.current.initial;
    const rect = event.over.rect;
    const size = horizontal ? rect.width : rect.height;
    const activator = event.activatorEvent;
    const pointer = 'clientX' in activator && 'clientY' in activator && typeof activator.clientX === 'number' && typeof activator.clientY === 'number'
        ? { x: activator.clientX + event.delta.x, y: activator.clientY + event.delta.y }
        : 'touches' in activator && (activator as TouchEvent).touches?.[0]
          ? { x: (activator as TouchEvent).touches[0].clientX + event.delta.x, y: (activator as TouchEvent).touches[0].clientY + event.delta.y }
          : null;
    const center = pointer ? (horizontal ? pointer.x : pointer.y)
        : movingRect ? (horizontal ? movingRect.left + movingRect.width / 2 : movingRect.top + movingRect.height / 2)
        : (horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2);
    const start = horizontal ? rect.left : rect.top;
    const ratio = size > 0 ? (center - start) / size : 0.5;
    return resolveDragPlacement(blocks, { id: String(event.active.id), source: data?.source, blockType: data?.blockType }, overId, ratio);
}
