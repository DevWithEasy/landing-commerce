import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/inline-editing-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { Canvas } from './resources/js/Builder/components/Canvas'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'inline-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { Canvas, useBuilderStore, setAdminLanguage } = await import(output.href);
const { DndContext } = await import('@dnd-kit/core');
const h = React.createElement;

test('nested canvas text editing commits once, supports undo/redo and Escape', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    Object.defineProperty(dom.window.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(value) { this.textContent = value; } });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const block = { id: 'text', type: 'TextBlock', props: { content: 'Original' }, styles: {} };
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'container', type: 'ContainerBlock', props: {}, styles: {}, children: [block] }] });
    useBuilderStore.getState().setSelectedBlockId('text');
    try {
        await act(async () => root.render(h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {} }))));
        const edit = () => [...document.querySelectorAll('button')].find(el => el.textContent === 'Edit text');
        await act(async () => edit().click());
        let textbox = document.querySelector('[role="textbox"][aria-label="Edit text"]');
        assert.equal(document.activeElement, textbox);
        textbox.textContent = 'New\nparagraph';
        await act(async () => setAdminLanguage('bn'));
        assert.equal(document.querySelector('[aria-label="লেখা সম্পাদনা করুন"]'), textbox);
        assert.equal(textbox.textContent, 'New\nparagraph');
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.content, 'Original');
        await act(async () => setAdminLanguage('en'));
        assert.equal(document.querySelector('[aria-label="Edit text"]'), textbox);
        await act(async () => textbox.blur());
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.content, 'New\nparagraph');
        await act(async () => useBuilderStore.getState().undo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.content, 'Original');
        await act(async () => useBuilderStore.getState().redo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.content, 'New\nparagraph');
        await act(async () => edit().click()); textbox = document.querySelector('[role="textbox"][aria-label="Edit text"]'); textbox.textContent = 'Discard';
        await act(async () => textbox.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })));
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.content, 'New\nparagraph');
        assert.equal(document.querySelector('[data-lc-el="text"]').textContent, 'New\nparagraph');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('heading double click, keyboard commit and quick controls keep nested selection', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    Object.defineProperty(dom.window.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(value) { this.textContent = value; } });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const children = [{ id: 'head', type: 'HeadingBlock', props: { text: 'Heading' }, styles: {} }, { id: 'button', type: 'ButtonBlock', props: { text: 'Buy', target: '#cod-checkout' }, styles: {} }, { id: 'image', type: 'ImageBlock', props: { imageUrl: '' }, styles: {} }];
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'container', type: 'ContainerBlock', props: {}, styles: {}, children }] });
    try {
        await act(async () => root.render(h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {} }))));
        const wrapper = id => document.querySelector(`[data-lc-block-id="${id}"]`);
        await act(async () => wrapper('head').dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true })));
        const textbox = document.querySelector('[role="textbox"][aria-label="Edit heading"]'); assert.ok(textbox); assert.equal(useBuilderStore.getState().selectedBlockId, 'head');
        textbox.textContent = '';
        await act(async () => textbox.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
        assert.equal(useBuilderStore.getState().ast.blocks[0].children[0].props.text, '');
        assert.equal(wrapper('head').querySelector('[data-lc-el="title"]').textContent, '');
        await act(async () => wrapper('button').click());
        const quick = [...wrapper('button').querySelectorAll('button')].find(el => el.textContent === 'Text & link'); assert.ok(quick);
        await act(async () => quick.click());
        assert.ok([...wrapper('button').querySelectorAll('label')].some(el => el.textContent.includes('Button destination')));
        await act(async () => wrapper('image').click());
        assert.ok([...wrapper('image').querySelectorAll('button')].some(el => el.textContent === 'Replace image'));
        await act(async () => useBuilderStore.getState().setViewport('mobile'));
        assert.equal(useBuilderStore.getState().selectedBlockId, 'image');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('canvas exposes keyboard-operable nesting, nearby section and delete undo controls', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'container', type: 'ContainerBlock', props: {}, styles: {}, children: [{ id: 'child', type: 'TextBlock', props: { content: 'Hello' }, styles: {} }] }] });
    useBuilderStore.getState().setSelectedBlockId('child'); let anchor = null;
    try {
        await act(async () => root.render(h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {}, onAddSectionNear(id) { anchor = id; } }))));
        const find = text => [...document.querySelectorAll('button')].find(el => el.textContent === text);
        await act(async () => find('+ Add Section').click()); assert.equal(anchor, 'container');
        assert.ok(find('Parent')); assert.ok(find('Move out'));
        const before = JSON.stringify(useBuilderStore.getState().ast);
        await act(async () => setAdminLanguage('bn'));
        assert.ok(find('+ সেকশন যোগ করুন')); assert.ok(find('বাইরে নিন'));
        assert.ok(document.querySelector('[aria-label="Block মুছুন"]'));
        assert.equal(JSON.stringify(useBuilderStore.getState().ast), before);
        await act(async () => setAdminLanguage('en'));
        await act(async () => find('Move out').click()); assert.deepEqual(useBuilderStore.getState().ast.blocks.map(b => b.id), ['container', 'child']);
        const deleteButton = document.querySelector('[aria-label="Delete Block"]'); assert.ok(deleteButton);
        await act(async () => deleteButton.click()); assert.equal(useBuilderStore.getState().ast.blocks.length, 1);
        await act(async () => find('Undo delete').click()); assert.equal(useBuilderStore.getState().ast.blocks.length, 2); assert.equal(useBuilderStore.getState().selectedBlockId, 'child');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('responsive preview keeps per-device widths and zoom across device switches', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'text', type: 'TextBlock', props: { content: 'Hello' }, styles: {} }] });
    useBuilderStore.getState().setViewport('mobile');
    try {
        await act(async () => root.render(h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {} }))));
        let width = document.querySelector('#preview-width');
        const props = width[Object.keys(width).find(key => key.startsWith('__reactProps$'))];
        await act(async () => props.onChange({ target: { value: '420' } }));
        await act(async () => width.dispatchEvent(new dom.window.FocusEvent('focusout', { bubbles: true })));
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent === '100%').click());
        assert.equal(document.querySelector('[data-lc-device]').getAttribute('data-lc-preview-width'), '420');
        await act(async () => useBuilderStore.getState().setViewport('tablet'));
        await act(async () => useBuilderStore.getState().setViewport('mobile'));
        assert.equal(document.querySelector('[data-lc-device]').getAttribute('data-lc-preview-width'), '420');
        assert.equal([...document.querySelectorAll('button')].find(el => el.textContent === '100%').getAttribute('aria-pressed'), 'true');
        assert.ok(document.body.textContent.includes('Check mobile'));
        const snapshot = JSON.stringify(useBuilderStore.getState().ast);
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent === 'Check mobile').click());
        assert.match(document.body.textContent, /No obvious issues found/);
        await act(async () => setAdminLanguage('bn'));
        assert.match(document.body.textContent, /মোবাইল প্রিভিউ/); assert.match(document.body.textContent, /কোনো স্পষ্ট সমস্যা পাওয়া যায়নি/);
        assert.ok(document.querySelector('[aria-label="প্রিভিউর Width রিসেট করুন"]')); assert.equal(document.querySelector('label[for="preview-width"]').textContent, 'Width');
        assert.equal(document.querySelector('[data-lc-device]').getAttribute('data-lc-preview-width'), '420');
        assert.equal([...document.querySelectorAll('button')].find(el => el.textContent === '100%').getAttribute('aria-pressed'), 'true');
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent === 'প্রকৃত ভিউ').click());
        assert.ok([...document.querySelectorAll('button')].find(el => el.textContent === 'প্রকৃত ভিউ বন্ধ করুন').getAttribute('aria-pressed') === 'true');
        await act(async () => setAdminLanguage('en'));
        assert.equal([...document.querySelectorAll('button')].find(el => el.textContent === 'Exit Real View').getAttribute('aria-pressed'), 'true');
        assert.equal(document.querySelector('[data-lc-device]').getAttribute('data-lc-preview-width'), '420');
        assert.equal(JSON.stringify(useBuilderStore.getState().ast), snapshot);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});

test('block deleted undo toast auto-dismisses after timeout and supports manual dismiss without losing TopBar undo', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    await act(async () => setAdminLanguage('en'));
    useBuilderStore.getState().setAst({
        version: 1,
        settings: {},
        blocks: [
            { id: 'b1', type: 'TextBlock', props: { content: 'First' }, styles: {} },
            { id: 'b2', type: 'TextBlock', props: { content: 'Second' }, styles: {} },
        ],
    });

    const origWindowSetTimeout = dom.window.setTimeout;
    const origWindowClearTimeout = dom.window.clearTimeout;
    let scheduledFn = null;
    let scheduledMs = null;

    try {
        await act(async () => root.render(h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {} }))));

        dom.window.setTimeout = (fn, ms) => {
            if (ms === 5000) {
                scheduledFn = fn;
                scheduledMs = ms;
            }
            return origWindowSetTimeout(fn, ms);
        };
        dom.window.clearTimeout = (id) => origWindowClearTimeout(id);

        await act(async () => useBuilderStore.getState().removeBlock('b1'));
        assert.match(document.body.textContent, /Block deleted\./);
        assert.equal(scheduledMs, 5000, 'Schedules a 5s auto-dismiss timer when a block is deleted');

        // Trigger the 5s auto-dismiss callback -> banner vanishes, TopBar Undo remains available
        await act(async () => {
            scheduledFn();
        });
        assert.doesNotMatch(document.body.textContent, /Block deleted\./);
        assert.equal(useBuilderStore.getState().canUndo(), true, 'TopBar Undo still works after banner dismisses');

        // Delete second block and dismiss manually via close button
        await act(async () => useBuilderStore.getState().removeBlock('b2'));
        assert.match(document.body.textContent, /Block deleted\./);
        const dismissBtn = document.querySelector('[aria-label="Dismiss delete notice"]');
        assert.ok(dismissBtn);
        await act(async () => dismissBtn.click());
        assert.doesNotMatch(document.body.textContent, /Block deleted\./);
    } finally {
        dom.window.setTimeout = origWindowSetTimeout;
        dom.window.clearTimeout = origWindowClearTimeout;
        await act(async () => root.unmount());
        dom.window.close();
    }
});
