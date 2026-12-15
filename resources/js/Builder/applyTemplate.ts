import type { Block } from '@/types/builder';

/** Keep replacement decisions at the editor boundary, including empty canvases. */
export function applyTemplateChoice(
    blocks: Block[],
    mode: 'replace' | 'append',
    actions: {
        hasContent: () => boolean;
        confirmReplace: () => boolean;
        replace: (blocks: Block[]) => void;
        append: (blocks: Block[]) => void;
        close: () => void;
    },
): boolean {
    if (mode === 'replace') {
        if (actions.hasContent() && !actions.confirmReplace()) return false;
        actions.replace(blocks);
    } else {
        actions.append(blocks);
    }
    actions.close();
    return true;
}
