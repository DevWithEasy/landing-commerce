import type { Block } from '@/types/builder';

/** Keep replacement decisions at the editor boundary, including empty canvases. */
export function applyTemplateChoice(
    blocks: Block[],
    mode: 'replace' | 'append',
    actions: {
        hasContent: () => boolean;
        confirmReplace: () => boolean;
        replace: (blocks: Block[]) => boolean | void;
        append: (blocks: Block[]) => boolean | void;
        close: () => void;
    },
): boolean {
    if (mode === 'replace') {
        if (actions.hasContent() && !actions.confirmReplace()) return false;
        if (actions.replace(blocks) === false) return false;
    } else {
        if (actions.append(blocks) === false) return false;
    }
    actions.close();
    return true;
}
