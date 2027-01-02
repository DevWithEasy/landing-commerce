import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/builder-safety-test.mjs', import.meta.url);
const stubs = ['Canvas', 'LeftSidebar', 'RevisionsDrawer', 'TemplatesModal', 'AiGenerateModal'];
await build({ stdin: { contents: `export { default as Editor } from './resources/js/Pages/Admin/Builder/Editor'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'safety-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output), plugins: [{ name: 'editor-stubs', setup(build) {
    build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
    build.onResolve({ filter: /^@\/Builder\/components\// }, args => { const name = args.path.split('/').pop(); return stubs.includes(name) ? { path: name, namespace: 'stub' } : null; });
    build.onLoad({ filter: /.*/, namespace: 'stub' }, args => args.path === 'inertia' ? { contents: `import React from 'react'; export const Head = () => null; export const router = { on: (_name, handler) => { globalThis.beforeVisit = handler; return () => {}; } }; export const Link = ({ children, href, ...props }) => React.createElement('a', { href, ...props }, children);`, loader: 'jsx', resolveDir: resolve('.') } : { contents: `export const ${args.path} = () => null;`, loader: 'jsx' });
} }] });
const { Editor, useBuilderStore } = await import(output.href);
const state = () => useBuilderStore.getState();
const doc = (content) => ({ version: 1, blocks: [{ id: 't', type: 'TextBlock', props: { content }, styles: {} }] });

test('a burst of typing is one undo step; a pause, another field or a toggle starts a new one', (t) => {
    let now = 1000; t.mock.method(Date, 'now', () => now);
    state().setAst(doc('A'));
    for (const content of ['AB', 'ABC', 'ABCD']) { now += 100; state().updateBlockProps('t', { content }); }
    assert.equal(state().history.length, 2);
    now += 5000; state().updateBlockProps('t', { content: 'ABCDE' });
    now += 100; state().updateBlockProps('t', { size: 'lg' });
    now += 100; state().updateBlockProps('t', { bold: true });
    now += 100; state().updateBlockProps('t', { bold: false });
    assert.equal(state().history.length, 6);
    for (let i = 0; i < 4; i += 1) state().undo();
    assert.equal(state().ast.blocks[0].props.content, 'ABCD');
    now += 100; state().updateBlockProps('t', { content: 'ABCDX' }); state().undo();
    assert.equal(state().ast.blocks[0].props.content, 'ABCD', 'typing after undo is its own step');
    state().undo(); assert.equal(state().ast.blocks[0].props.content, 'A');
});

test('loading an older draft can be undone', () => {
    state().setAst(doc('Current')); state().updateBlockProps('t', { content: 'Edited' });
    state().loadAst(doc('Old')); assert.equal(state().ast.blocks[0].props.content, 'Old');
    state().undo(); assert.equal(state().ast.blocks[0].props.content, 'Edited');
    state().undo(); assert.equal(state().ast.blocks[0].props.content, 'Current');
});

async function openEditor(run) {
    const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
    const timers = new Map(); let timerId = 0; const requests = []; let nextId = 20; const replies = [];
    dom.window.setTimeout = (fn, ms) => { timers.set(++timerId, { fn, ms }); return timerId; };
    dom.window.clearTimeout = (id) => timers.delete(id);
    globalThis.fetch = async (url, options) => {
        const body = JSON.parse(options.body); requests.push({ url, body });
        const reply = replies.shift(); if (reply === 'offline') throw new Error('offline');
        if (reply) return { ok: false, status: reply, json: async () => ({ message: `error ${reply}` }) };
        nextId += 1; return { ok: true, status: 201, json: async () => ({ revision: { id: nextId, revision_number: 2, created_by: 'A', created_at: '2026-12-30T00:00:00Z' } }) };
    };
    const page = { id: 3, title: 'P', slug: 'p', status: 'published', published_revision_id: 11, revisions: [{ id: 11, landing_page_id: 3, revision_number: 1, ast_content: doc('Original'), created_by: 'A', created_at: '2026-12-29T00:00:00Z' }] };
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const unmount = () => act(async () => root.unmount());
    const autosaveTimer = (ms) => [...timers].find(([, timer]) => timer.ms === ms);
    const fire = async (ms) => { const [id, timer] = autosaveTimer(ms); timers.delete(id); await act(async () => { await timer.fn(); }); };
    const edit = (content) => act(async () => state().updateBlockProps('t', { content }));
    try {
        await act(async () => root.render(React.createElement(Editor, { landingPage: page, initialAst: doc('Original'), blockDefinitions: {}, products: [] })));
        await run({ requests, replies, autosaveTimer, fire, edit, unmount });
    } finally { await unmount(); dom.window.close(); }
}

test('edits autosave quietly and later saves build on the autosave', () => openEditor(async ({ requests, autosaveTimer, fire, edit }) => {
    assert.equal(autosaveTimer(5000), undefined);
    await edit('One'); await fire(5000);
    assert.equal(requests.length, 1); assert.equal(requests[0].body.autosave, true); assert.equal(requests[0].body.base_revision_id, 11);
    assert.doesNotMatch(document.body.textContent, /Draft saved; it has not been published yet/);
    assert.equal(autosaveTimer(5000), undefined, 'nothing left to save');
    await edit('Two'); await fire(5000); assert.equal(requests[1].body.base_revision_id, 21);
}));

test('autosave retries when offline and stops on a conflict', () => openEditor(async ({ requests, replies, autosaveTimer, fire, edit }) => {
    replies.push('offline', 409);
    await edit('One'); await fire(5000); assert.match(document.body.textContent, /autosave failed/);
    await fire(30000); assert.equal(requests.length, 2);
    await edit('Two'); assert.equal(autosaveTimer(5000), undefined); assert.equal(autosaveTimer(30000), undefined);
}));

test('leaving with unsaved changes asks first; browser Back keeps them', async () => {
    const visit = () => { let stopped = false; globalThis.beforeVisit({ detail: { visit: {} }, preventDefault: () => { stopped = true; } }); return stopped; };
    await openEditor(async ({ requests, edit, unmount }) => {
        let asked = 0; window.confirm = () => { asked += 1; return false; };
        assert.equal(visit(), false); assert.equal(asked, 0);
        await edit('Changed'); assert.equal(visit(), true); assert.equal(asked, 1);
        await unmount(); assert.equal(requests.length, 1); assert.equal(requests[0].body.ast.blocks[0].props.content, 'Changed'); assert.equal(requests[0].body.autosave, true);
    });
    await openEditor(async ({ requests, edit, unmount }) => {
        window.confirm = () => true; await edit('Discard me'); assert.equal(visit(), false);
        await unmount(); assert.equal(requests.length, 0);
    });
});

test('landing order form reports InitiateCheckout once, only for real shopper input', () => {
    const blade = readFileSync('resources/views/builder/blocks/cod-checkout.blade.php', 'utf8');
    const start = blade.indexOf('var checkoutTracked = false;'); const end = blade.indexOf('// Silent Incomplete Order', start);
    const dom = new JSDOM('<form><div id="cod-items-container"><input name="items[0][variant_id]" value="7"><input name="items[0][quantity]" value="2"></div></form>');
    const handlers = {}; const form = dom.window.document.querySelector('form'); form.addEventListener = (name, fn) => { handlers[name] = fn; };
    const calls = []; const fake = { fbq: (...args) => calls.push(args), gtag: (...args) => calls.push(args), ttq: { track: (...args) => calls.push(args) } };
    new Function('form', 'window', 'currentSubtotal', 'getBumpPrice', 'getDiscount', 'getShippingRate', blade.slice(start, end))(form, fake, 200, () => 10, () => 20, () => 60);
    handlers.change({ isTrusted: false }); assert.equal(calls.length, 0);
    handlers.focusin({ isTrusted: true }); handlers.change({ isTrusted: true }); assert.equal(calls.length, 3);
    assert.deepEqual(calls[0].slice(0, 3), ['track', 'InitiateCheckout', { content_type: 'product', content_ids: ['7'], num_items: 2, value: 250, currency: 'BDT' }]);
});
