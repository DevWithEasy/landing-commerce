import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const dom = new JSDOM('<!doctype html><div id="root"></div>');
globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.HTMLElement = dom.window.HTMLElement; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.performance.getEntriesByType = () => [];
const out = new URL('../../node_modules/.cache/preset-sidebar-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { LeftSidebar } from './resources/js/Builder/components/LeftSidebar'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out.pathname });
const { LeftSidebar, useBuilderStore } = await import(out.href); const { DndContext } = await import('@dnd-kit/core'); const h = React.createElement;
const definitions = Object.fromEntries(['ContainerBlock','HeadingBlock','DividerBlock','ImageTextBlock','DeliveryPaymentBlock','ProductSpecificationsBlock','SizeGuideBlock','BusinessContactBlock','FooterBlock','ImageGalleryBlock','DeliveryReturnPolicyBlock'].map(type => [type, { type, defaultProps: {}, defaultStyles: {} }]));
test('ready sections match Basic block cards and remain searchable and clickable', async () => {
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const complete = Object.fromEntries(Object.entries(definitions).map(([key, value]) => [key, { ...value, name: key, category: 'Basic', icon: 'Box', description: '' }]));
    useBuilderStore.getState().setAst({ version: 1, blocks: [] }); const added = [];
    try {
        await act(async () => root.render(h(DndContext, {}, h(LeftSidebar, { blockDefinitions: complete, products: [], onAddBlock: () => {}, onAddSection: id => added.push(id) }))));
        const heading = [...document.querySelectorAll('span')].find(el => el.textContent === 'Ready sections · তৈরি সেকশন');
        const group = heading.parentElement; const ready = group.querySelector('button');
        const basic = [...document.querySelectorAll('button')].find(el => el.textContent.trim() === 'ContainerBlock');
        assert.ok(ready && basic); assert.equal(ready.parentElement.className, basic.parentElement.className); assert.match(ready.parentElement.className, /grid-cols-3/);
        assert.equal(ready.className, basic.className); assert.ok(ready.querySelector('svg')); assert.equal(ready.querySelector('svg').getAttribute('aria-hidden'), 'true');
        assert.match(ready.getAttribute('aria-label'), /ছবি ও বর্ণনা/); assert.match(ready.title, /Native block: ImageTextBlock/);
        assert.doesNotMatch(ready.textContent, /Native block/); await act(async () => ready.click()); assert.deepEqual(added, ['image-text']);
        const input = document.querySelector('[aria-label="Search blocks or sections"]'); assert.ok(input);
        const setValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
        await act(async () => { setValue.call(input, 'ফেরত'); input.dispatchEvent(new dom.window.Event('input', { bubbles: true })); });
        assert.match(document.body.textContent, /ডেলিভারি ও রিটার্ন নীতি/); assert.doesNotMatch(document.body.textContent, /ছবির গ্যালারি/);
        await act(async () => { setValue.call(input, 'no-such-section'); input.dispatchEvent(new dom.window.Event('input', { bubbles: true })); });
        assert.match(document.body.textContent, /কোনো block বা section পাওয়া যায়নি/);
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.HTMLElement; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
