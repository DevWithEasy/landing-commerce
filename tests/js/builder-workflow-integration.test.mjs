import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/builder-workflow-integration.mjs', import.meta.url);
await build({ stdin: { contents: `export { default as Editor } from './resources/js/Pages/Admin/Builder/Editor'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'workflow-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output), plugins: [{ name: 'inertia-test', setup(builder) {
    builder.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
    builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: `import React from 'react'; export const Head = () => null; export const Link = ({ children, href, ...props }) => React.createElement('a', { href, ...props }, children); export const usePage = () => ({ props: {} }); export const router = { visit() {}, get() {}, post() {} };`, loader: 'jsx', resolveDir: resolve('.') }));
} }] });
const { Editor, useBuilderStore } = await import(output.href);
const h = React.createElement;
const types = ['ContainerBlock','HeadingBlock','DividerBlock','HeroBlock','ProductSelectorBlock','ProductsBlock','ImageGalleryBlock','ImageTextBlock','ProductSpecificationsBlock','SizeGuideBlock','DeliveryPaymentBlock','DeliveryReturnPolicyBlock','CodCheckoutBlock','BusinessContactBlock','FooterBlock','TextBlock','HtmlBlock'];
const definitions = Object.fromEntries(types.map(type => [type, { type, name: type, category: 'Basic', defaultProps: {}, defaultStyles: {} }]));
const page = { id: 3, title: 'Test page', slug: 'test-page', status: 'draft', product_id: null, is_default: false, published_revision_id: null, revisions: [] };
function setup() {
    const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', { url: 'https://example.test', pretendToBeVisual: true });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, Window: dom.window.Window, HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement, HTMLTextAreaElement: dom.window.HTMLTextAreaElement, Element: dom.window.Element, Node: dom.window.Node, MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle.bind(dom.window), localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: callback => setTimeout(callback, 0) });
    dom.window.Range.prototype.getClientRects = () => [];
    dom.window.Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0, toJSON: () => ({}) });
    dom.window.confirm = () => true; return dom;
}
const find = text => [...document.querySelectorAll('button')].find(button => button.textContent.trim().includes(text));
const reactChange = (element, value) => element[Object.keys(element).find(key => key.startsWith('__reactProps$'))].onChange({ target: { value } });
const ast = () => useBuilderStore.getState().ast;

test('blank page, template insertion, editing, undo, device preview and save/publish work together', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const requests = [];
    const previousFetch = globalThis.fetch; globalThis.fetch = async (url, options) => { requests.push({ url, body: JSON.parse(options.body) }); return { ok: true, json: async () => url.endsWith('/publish') ? { published_revision_id: 21, message: 'Published' } : { revision: { id: 21, revision_number: 1, created_at: '2026-01-01T00:00:00Z' } } }; };
    try {
        await act(async () => root.render(h(Editor, { landingPage: page, initialAst: { version: 1, blocks: [] }, blockDefinitions: definitions, products: [], ai: { configured: true, enabled: true, model: null } })));
        assert.ok(find('Blank page')); await act(async () => find('Blank page').click()); assert.match(document.body.textContent, /Your canvas is empty/);
        const languageSelect = document.getElementById('builder-language');
        await act(async () => { languageSelect.value = 'bn'; languageSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.body.textContent, /আপনার ক্যানভাস খালি/); assert.equal(ast().blocks.length, 0);
        await act(async () => find('শুরুর অপশন দেখুন').click()); assert.ok(find('টেমপ্লেট দিয়ে শুরু'));
        await act(async () => { languageSelect.value = 'en'; languageSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.ok(find('Start with a template')); assert.equal(ast().blocks.length, 0);
        await act(async () => find('Start with a template').click());
        assert.ok(document.querySelector('[role=dialog]')); await act(async () => find('Use Template').click()); assert.equal(ast().blocks.length, 10);
        assert.equal(ast().blocks[0].type, 'HeroBlock');
        const lastBlock = ast().blocks.at(-1); await act(async () => useBuilderStore.getState().removeBlock(lastBlock.id)); assert.equal(ast().blocks.length, 9);
        await act(async () => document.querySelector('[aria-label="Undo"]').click()); assert.equal(ast().blocks.at(-1).id, lastBlock.id);
        await act(async () => useBuilderStore.getState().updateBlockProps(ast().blocks[0].id, { headline: 'আমার বাস্তব পণ্য' })); assert.equal(ast().blocks[0].props.headline, 'আমার বাস্তব পণ্য');
        await act(async () => document.querySelector('[aria-label="Undo"]').click()); assert.notEqual(ast().blocks[0].props.headline, 'আমার বাস্তব পণ্য');
        await act(async () => document.querySelector('[aria-label="Redo"]').click()); assert.equal(ast().blocks[0].props.headline, 'আমার বাস্তব পণ্য');
        const beforeLanguageSwitch = JSON.stringify(ast());
        const selector = document.getElementById('builder-language');
        await act(async () => { selector.value = 'bn'; selector.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(JSON.stringify(ast()), beforeLanguageSwitch); assert.ok(document.querySelector('[aria-label="খসড়া সংরক্ষণ করুন"]'));
        await act(async () => find('ব্লক ও সেটিংস').click()); assert.equal(find('ব্লক ও সেটিংস').getAttribute('aria-pressed'), 'true');
        await act(async () => find('ক্যানভাস').click()); assert.equal(find('ক্যানভাস').getAttribute('aria-pressed'), 'true');
        await act(async () => { selector.value = 'en'; selector.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(JSON.stringify(ast()), beforeLanguageSwitch);
        for (const [name, mode] of [['Tablet preview','tablet'], ['Mobile preview','mobile'], ['Desktop','desktop']]) { await act(async () => document.querySelector(`[aria-label="${name}"]`).click()); assert.ok(document.querySelector(`[data-lc-device="${mode}"]`)); }
        await act(async () => find('Save Draft').click()); assert.equal(requests[0].body.ast.blocks[0].props.headline, 'আমার বাস্তব পণ্য'); assert.equal(requests[0].body.base_revision_id, 0);
        await act(async () => find('Publish').click()); assert.equal(find('Confirm and publish').disabled, false);
        await act(async () => find('Confirm and publish').click()); assert.deepEqual(requests[1].body, { revision_id: 21 });
    } finally { globalThis.fetch = previousFetch; await act(async () => root.unmount()); dom.window.close(); }
});

test('both AI modes request, preview and insert generated blocks without replacing prior work', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const requests = [];
    const previousFetch = globalThis.fetch; globalThis.fetch = async (_url, options) => { const body = JSON.parse(options.body); requests.push(body); const block = body.mode === 'html' ? { id: 'ai-html', type: 'HtmlBlock', props: { html: '<p>Safe design</p>', css: '' }, styles: {} } : { id: 'ai-text', type: 'TextBlock', props: { content: 'Editable design' }, styles: {} }; return { ok: true, json: async () => ({ success: true, blocks: [block] }) }; };
    try {
        await act(async () => root.render(h(Editor, { landingPage: page, initialAst: { version: 1, blocks: [{ id: 'existing', type: 'TextBlock', props: { content: 'Existing' }, styles: {} }] }, blockDefinitions: definitions, products: [], ai: { configured: true, enabled: true, model: null } })));
        for (const mode of ['html', 'blocks']) {
            await act(async () => document.querySelector('[aria-label="Generate with AI"]').click());
            const dialog = document.querySelector('[role=dialog]'); assert.ok(dialog);
            if (mode === 'blocks') await act(async () => dialog.querySelector('input[value="blocks"]').click());
            await act(async () => reactChange(dialog.querySelector('textarea'), 'পণ্যের জন্য একটি আকর্ষণীয় ডিজাইন'));
            const selector = document.getElementById('builder-language');
            await act(async () => { selector.value = 'bn'; selector.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
            assert.equal(dialog.querySelector('textarea').value, 'পণ্যের জন্য একটি আকর্ষণীয় ডিজাইন'); assert.ok(dialog.querySelector(`input[value="${mode}"]`).checked);
            await act(async () => [...dialog.querySelectorAll('button')].find(button => button.textContent.includes('ডিজাইন তৈরি করুন')).click());
            assert.ok([...dialog.querySelectorAll('button')].some(button => button.textContent.includes('পেজে যোগ করুন')));
            await act(async () => { selector.value = 'en'; selector.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
            assert.equal(requests.at(-1).mode, mode); assert.ok([...dialog.querySelectorAll('button')].some(button => button.textContent.includes('Add to page')));
            await act(async () => [...dialog.querySelectorAll('button')].find(button => button.textContent.includes('Add to page')).click());
            assert.equal(ast().blocks[0].props.content, 'Existing'); assert.equal(ast().blocks.at(-1).type, mode === 'html' ? 'HtmlBlock' : 'TextBlock');
        }
        assert.equal(ast().blocks.length, 3);
    } finally { globalThis.fetch = previousFetch; await act(async () => root.unmount()); dom.window.close(); }
});


test('stale draft save reports error and does not discard edits or enable publishing', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const previousFetch = globalThis.fetch; let calls = 0;
    globalThis.fetch = async () => { calls++; return { ok: false, status: 409, json: async () => ({ message: 'Revision conflict. Reload before saving.' }) }; };
    try {
        await act(async () => root.render(h(Editor, { landingPage: page, initialAst: { version: 1, blocks: [{ id: 'a', type: 'TextBlock', props: { content: 'Before' }, styles: {} }] }, blockDefinitions: definitions, products: [] })));
        await act(async () => useBuilderStore.getState().updateBlockProps('a', { content: 'Unsaved customer edits' }));
        await act(async () => find('Save Draft').click()); assert.equal(calls, 1);
        assert.match(document.querySelector('[role=alert]').textContent, /Revision conflict/); assert.equal(ast().blocks[0].props.content, 'Unsaved customer edits');
        await act(async () => find('Publish').click()); assert.equal(find('Confirm and publish').disabled, true);
    } finally { globalThis.fetch = previousFetch; await act(async () => root.unmount()); dom.window.close(); }
});

test('loading an old revision into the editor never publishes it and requires a new draft save', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const requests = [];
    const previousFetch = globalThis.fetch; globalThis.fetch = async (url, options) => { requests.push({ url, body: JSON.parse(options.body) }); return { ok: true, json: async () => ({ revision: { id: 13, revision_number: 3, created_at: '2026-01-03' } }) }; };
    const oldAst = { version: 1, blocks: [{ id: 'old', type: 'TextBlock', props: { content: 'Old version' }, styles: {} }] };
    const currentAst = { version: 1, blocks: [{ id: 'current', type: 'TextBlock', props: { content: 'Current version' }, styles: {} }] };
    const revisions = [{ id: 12, revision_number: 2, ast_content: currentAst, created_at: '2026-01-02' }, { id: 11, revision_number: 1, ast_content: oldAst, created_at: '2026-01-01' }];
    try {
        await act(async () => root.render(h(Editor, { landingPage: { ...page, status: 'published', published_revision_id: 12, revisions }, initialAst: currentAst, blockDefinitions: definitions, products: [] })));
        await act(async () => find('Revisions (2)').click());
        const buttons = [...document.querySelector('[role=dialog]').querySelectorAll('button')].filter(button => button.textContent.includes('Load into page'));
        assert.equal(buttons.length, 2); await act(async () => buttons[1].click());
        assert.equal(ast().blocks[0].props.content, 'Old version'); assert.equal(requests.length, 0);
        await act(async () => find('Publish').click()); assert.equal(find('Confirm and publish').disabled, true);
        await act(async () => find('Back').click()); await act(async () => find('Save Draft').click());
        assert.equal(requests.length, 1); assert.equal(requests[0].body.base_revision_id, 12); assert.equal(requests[0].body.ast.blocks[0].props.content, 'Old version');
        assert.ok(requests.every(request => !request.url.endsWith('/publish')));
    } finally { globalThis.fetch = previousFetch; await act(async () => root.unmount()); dom.window.close(); }
});


test('template replacement confirmation follows builder language without mutating cancelled work', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const initial = { version: 1, blocks: [{ id: 'keep', type: 'TextBlock', props: { content: 'Merchant content' }, styles: {} }] };
    let confirmation = ''; dom.window.confirm = message => { confirmation = message; return false; };
    try {
        await act(async () => root.render(h(Editor, { landingPage: page, initialAst: initial, blockDefinitions: definitions, products: [] })));
        const before = JSON.stringify(ast());
        await act(async () => document.querySelector('[aria-label="Templates"]').click());
        await act(async () => find('Replace Canvas').click());
        assert.match(confirmation, /replace all current canvas blocks/); assert.equal(JSON.stringify(ast()), before);
        await act(async () => document.querySelector('[aria-label="Close templates"]').click());
        const select = document.getElementById('builder-language');
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        await act(async () => document.querySelector('[aria-label="টেমপ্লেট"]').click());
        await act(async () => find('ক্যানভাস প্রতিস্থাপন করুন').click());
        assert.match(confirmation, /বর্তমান সব ব্লক প্রতিস্থাপিত/); assert.equal(JSON.stringify(ast()), before);
        await act(async () => document.querySelector('[aria-label="টেমপ্লেট বন্ধ করুন"]').click());
        await act(async () => { select.value = 'en'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
