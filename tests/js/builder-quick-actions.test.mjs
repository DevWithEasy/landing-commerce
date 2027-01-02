import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const output = new URL('../../node_modules/.cache/builder-quick-actions-test.mjs', import.meta.url);
await build({
    stdin: { contents: `export { default as Editor } from './resources/js/Pages/Admin/Builder/Editor'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore'; export { usableBlock, pasteBlock, copyBlock } from './resources/js/Builder/blockClipboard'; export { inlineTargetAt, inlineValuePatch } from './resources/js/Builder/inlineTargets';`, resolveDir: resolve('.'), sourcefile: 'quick-entry.ts', loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output),
    plugins: [{ name: 'stub', setup(b) {
        b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
        b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: `import React from 'react'; export const Head = () => null; export const router = { on: () => () => {} }; export const usePage = () => ({ props: {} }); export const Link = ({ children, href }) => React.createElement('a', { href }, children);`, loader: 'jsx', resolveDir: resolve('.') }));
    } }],
});
const { Editor, useBuilderStore, usableBlock, pasteBlock, copyBlock, inlineValuePatch } = await import(output.href);
const state = () => useBuilderStore.getState();
const text = (id, content = id) => ({ id, type: 'TextBlock', props: { content }, styles: {} });
const types = ['TextBlock', 'ContainerBlock', 'FaqBlock', 'HeadingBlock'];
const definitions = Object.fromEntries(types.map((type) => [type, { type, name: type, icon: 'Type', category: 'Basic', defaultProps: {}, defaultStyles: {} }]));

async function openEditor(blocks, run) {
    const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement, HTMLTextAreaElement: dom.window.HTMLTextAreaElement, Element: dom.window.Element, Node: dom.window.Node, localStorage: dom.window.localStorage, requestAnimationFrame: (fn) => setTimeout(fn, 0), IS_REACT_ACT_ENVIRONMENT: true });
    Object.defineProperty(dom.window.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(value) { this.textContent = value; } });
    dom.window.confirm = () => true;
    const requests = []; let sections = [];
    globalThis.fetch = async (url, options = {}) => {
        requests.push({ url, method: options.method ?? 'GET', body: options.body ? JSON.parse(options.body) : null });
        if (url === '/admin/saved-sections' && options.method === 'POST') { sections = [{ id: 7, ...JSON.parse(options.body) }]; return { ok: true, status: 201, json: async () => ({ section: sections[0] }) }; }
        if (url === '/admin/saved-sections') return { ok: true, status: 200, json: async () => ({ sections }) };
        return { ok: true, status: 200, json: async () => ({}) };
    };
    const ast = { version: 1, blocks };
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const press = async (key, options = {}, target = document.body) => { const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }); await act(async () => target.dispatchEvent(event)); return event; };
    const select = (id) => act(async () => state().setSelectedBlockId(id));
    const button = (label) => [...document.querySelectorAll('button')].find((el) => el.textContent.includes(label));
    try {
        await act(async () => root.render(React.createElement(Editor, { landingPage: { id: 3, title: 'P', slug: 'p', status: 'draft', revisions: [] }, initialAst: ast, blockDefinitions: definitions, products: [] })));
        await run({ press, select, button, requests, dom });
    } finally { await act(async () => root.unmount()); dom.window.close(); }
}
const ids = () => state().ast.blocks.map((block) => block.props.content);

test('keyboard copies, pastes, cuts, duplicates, moves and deletes the selected block', () => openEditor([text('A'), text('B')], async ({ press, select }) => {
    await select('A'); await press('c', { ctrlKey: true }); await select('B'); await press('v', { ctrlKey: true });
    assert.deepEqual(ids(), ['A', 'B', 'A']); assert.notEqual(state().ast.blocks[2].id, 'A');
    await press('ArrowUp', { altKey: true }); assert.deepEqual(ids(), ['A', 'A', 'B']);
    await select('B'); await press('d', { ctrlKey: true }); assert.deepEqual(ids(), ['A', 'A', 'B', 'B']);
    await press('Delete'); assert.deepEqual(ids(), ['A', 'A', 'B']);
    await press('z', { ctrlKey: true }); assert.deepEqual(ids(), ['A', 'A', 'B', 'B']);
    await select('A'); await press('x', { ctrlKey: true }); assert.deepEqual(ids(), ['A', 'B', 'B']);
    await select('B'); await press('Escape'); assert.equal(state().selectedBlockId, null);
    await press('Delete'); assert.deepEqual(ids(), ['A', 'B', 'B'], 'nothing selected, nothing deleted');
}));

test('shortcuts leave text fields alone', () => openEditor([text('A')], async ({ press, select }) => {
    const input = document.createElement('input'); document.body.append(input);
    await select('A');
    for (const [key, options] of [['Delete', {}], ['Backspace', {}], ['x', { ctrlKey: true }], ['d', { ctrlKey: true }]]) {
        const event = await press(key, options, input); assert.equal(event.defaultPrevented, false);
    }
    assert.deepEqual(ids(), ['A']);
}));

test('copied blocks from storage are checked, and a paste that is too deep goes after the section', () => openEditor([], async () => {
    assert.equal(usableBlock({ id: 'x', type: 'ScriptBlock', props: {} }, types), null);
    assert.equal(usableBlock({ id: 'x', type: 'TextBlock', props: {}, children: [text('child')] }, types), null);
    assert.ok(usableBlock({ id: 'x', type: 'TextBlock', props: [], styles: [] }, types), 'PHP sends empty objects as lists');
    localStorage.setItem('lc_builder_copied_block', '{broken'); assert.equal(pasteBlock(types), false);

    const box = (id, children) => ({ id, type: 'ContainerBlock', props: {}, styles: {}, children });
    await act(async () => state().setAst({ version: 1, blocks: [box('1', [box('2', [box('3', [box('4', [text('deep')])])])]), box('pair', [text('inside')])] }));
    await act(async () => { copyBlock('pair'); pasteBlock(types, 'deep'); });
    assert.deepEqual(state().ast.blocks.map((block) => block.children[0].props.content ?? block.id), ['1', 'inside', 'inside']);
}));

test('text inside repeated items is edited in place', () => openEditor([{ id: 'faq', type: 'FaqBlock', props: { title: 'Questions', items: [{ id: 'q1', question: 'How long?', answer: 'Two days' }, { id: 'q2', question: 'Return?', answer: 'Yes' }] }, styles: {} }], async ({ dom }) => {
    const target = document.querySelector('[data-lc-inline="items:q2:question"]');
    dom.window.Element.prototype.getBoundingClientRect = function () { return this === target ? { left: 10, right: 90, top: 10, bottom: 30, width: 80, height: 20 } : { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; };
    await act(async () => target.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true, clientX: 20, clientY: 20 })));
    const textbox = document.querySelector('[role="textbox"]'); assert.equal(textbox, target);
    textbox.textContent = 'Can I return it?';
    await act(async () => textbox.blur());
    assert.deepEqual(state().ast.blocks[0].props.items.map((item) => item.question), ['How long?', 'Can I return it?']);
    assert.equal(state().ast.blocks[0].props.items[1].answer, 'Yes');
    assert.equal(inlineValuePatch(state().ast.blocks[0].props, 'items:gone:question', 'x'), null);
}));

test('a block is saved as a section and inserted again with a new id', () => openEditor([text('A', 'Reusable')], async ({ requests, button }) => {
    await act(async () => state().setSectionToSave('A'));
    const form = document.querySelector('[aria-labelledby="save-section-title"] form'); assert.ok(form);
    await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
    const saved = requests.find((request) => request.method === 'POST' && request.url === '/admin/saved-sections');
    assert.equal(saved.body.block.props.content, 'Reusable'); assert.equal(document.querySelector('[aria-labelledby="save-section-title"]'), null);
    await act(async () => { await new Promise((done) => setTimeout(done, 0)); });
    await act(async () => state().setSelectedBlockId(null));
    const add = document.querySelector('button[title="Add to page"]'); assert.ok(add, button('My sections')?.textContent);
    await act(async () => add.click());
    assert.deepEqual(ids(), ['Reusable', 'Reusable']); assert.notEqual(state().ast.blocks[1].id, 'A');
}));
