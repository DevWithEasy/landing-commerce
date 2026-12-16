import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';

const output = new URL('../../node_modules/.cache/drag-placement-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { resolveDragPlacement, dragPlacementFromEvent } from './resources/js/Builder/dragPlacement'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore'; export { MAX_BLOCK_DEPTH } from './resources/js/Builder/treeRules'; export { applyTemplateChoice } from './resources/js/Builder/applyTemplate';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { resolveDragPlacement: place, dragPlacementFromEvent, useBuilderStore: store, MAX_BLOCK_DEPTH, applyTemplateChoice } = await import(output.href);
const block = (id, type = 'TextBlock', children) => ({ id, type, props: {}, styles: {}, ...(children ? { children } : {}) });
const reset = blocks => store.getState().setAst({ version: 1, settings: {}, blocks });
const state = () => store.getState();
const ids = blocks => blocks.map(b => b.id);

test('preview placement and actual same-parent moves agree before and after, including end', () => {
    for (const [target, ratio, expected] of [['c', .1, ['b','a','c']], ['c', .9, ['b','c','a']], ['a', .9, ['a','b','c']], ['canvas_end_drop', .5, ['b','c','a']]]) {
        reset(['a','b','c'].map(id => block(id)));
        const placement = place(state().ast.blocks, { id: 'a' }, target, ratio);
        state().moveBlock('a', placement.parentId, placement.index);
        assert.deepEqual(ids(state().ast.blocks), expected);
    }
});

test('nested container enter, exit and root-only section placement share the same targets', () => {
    const root = block('root', 'ContainerBlock', [block('child')]);
    reset([root, block('tail')]);
    let p = place(state().ast.blocks, { id: 'tail' }, 'container_drop_root', .5);
    assert.equal(p.position, 'inside'); assert.equal(p.parentId, 'root');
    state().moveBlock('tail', p.parentId, p.index); assert.deepEqual(ids(state().ast.blocks[0].children), ['child', 'tail']);
    p = place(state().ast.blocks, { id: 'child' }, 'root', .95);
    assert.equal(p.position, 'after'); state().moveBlock('child', p.parentId, p.index);
    assert.deepEqual(ids(state().ast.blocks), ['root', 'child']);
    p = place(state().ast.blocks, { id: 'preset', source: 'section-preset' }, 'tail', .1);
    assert.equal(p.parentId, null); assert.equal(p.markerId, 'root'); assert.equal(p.index, 0);
    p = place(state().ast.blocks, { id: 'preset', source: 'section-preset' }, 'tail', .9);
    assert.equal(p.index, 1); assert.equal(p.position, 'after');
});

test('pointer coordinates rather than dragged card center determine the shown placement', () => {
    const roots = [block('a'), block('b')];
    const event = { active: { id: 'a', data: { current: {} }, rect: { current: { translated: { left: 0, top: 0, width: 20, height: 20 }, initial: null } } }, over: { id: 'b', rect: { left: 0, top: 100, width: 100, height: 100 } }, activatorEvent: { clientX: 20, clientY: 180 }, delta: { x: 0, y: 0 } };
    assert.equal(dragPlacementFromEvent(roots, event).position, 'after');
});

test('invalid parent, cyclic move and nesting overflow preserve AST, selection and history', () => {
    assert.equal(MAX_BLOCK_DEPTH, 5);
    const nested = block('one', 'ContainerBlock', [block('two', 'ContainerBlock', [block('three', 'ContainerBlock', [block('four', 'ContainerBlock', [block('five', 'ContainerBlock')])])])]);
    reset([nested, block('other')]); state().setSelectedBlockId('other');
    const original = state().ast; const history = state().history; const selected = state().selectedBlockId;
    for (const parent of ['missing', 'other', 'five']) {
        assert.equal(state().addBlock(block('new'), parent), false);
        assert.strictEqual(state().ast, original); assert.strictEqual(state().history, history); assert.equal(state().selectedBlockId, selected); assert.ok(state().operationError);
    }
    state().moveBlock('one', 'two', 0); assert.strictEqual(state().ast, original);
    state().moveBlock('other', 'missing', 0); assert.strictEqual(state().ast, original);
    const p = place(state().ast.blocks, { id: 'other' }, 'container_drop_five', .5); assert.ok(p.error);
    assert.equal(state().addBlocks([block('x'), block('bad', 'ContainerBlock', [nested])]), false);
    assert.strictEqual(state().ast, original);
    let closed = false;
    assert.equal(applyTemplateChoice([block('too-deep', 'ContainerBlock', [nested])], 'replace', { hasContent: () => false, confirmReplace: () => true, replace: state().replaceBlocks, append: state().addBlocks, close: () => { closed = true; } }), false);
    assert.equal(closed, false); assert.strictEqual(state().ast, original);
});

test('duplicate, delete and undo preserve selected descendants and no-op moves do not create history', () => {
    reset([block('root', 'ContainerBlock', [block('child')]), block('other')]);
    state().setSelectedBlockId('child'); state().removeBlock('root');
    assert.equal(state().selectedBlockId, null); assert.ok(state().lastDeleted);
    state().undo(); assert.equal(state().selectedBlockId, 'child'); assert.deepEqual(ids(state().ast.blocks), ['root', 'other']);
    state().duplicateBlock('root'); assert.equal(state().ast.blocks.length, 3);
    assert.notEqual(state().ast.blocks[0].children[0].id, state().ast.blocks[1].children[0].id);
    const index = state().historyIndex; state().moveBlock('root', null, 0); assert.equal(state().historyIndex, index);
    state().reorderBlocks(0, -1); assert.equal(state().historyIndex, index);
});
