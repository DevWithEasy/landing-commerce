import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const out = new URL('../../node_modules/.cache/product-specifications-test.mjs', import.meta.url);
const inspectorOut = new URL('../../node_modules/.cache/product-specifications-inspector-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/ProductSpecificationsBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(out) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/ProductSpecificationsInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(inspectorOut) }),
]);
const { ProductSpecificationsBlock } = await import(out.href);
const { ProductSpecificationsInspector } = await import(inspectorOut.href);
const h = React.createElement;
const rows = [
    { id: 'a', label: 'Material', value: 'Cotton', visible: true },
    { id: 'b', label: 'Size', value: 'Large', visible: false },
    { id: 'c', label: 'Weight', value: '', visible: true },
];

test('table and card layouts present real visible values with accessible semantics', () => {
    const props = { title: 'Details', description: 'Product information', accentColor: '#e11d48', specLayout: 'table', specRows: rows };
    const publicHtml = renderToStaticMarkup(h(ProductSpecificationsBlock, { props }));
    const editorHtml = renderToStaticMarkup(h(ProductSpecificationsBlock, { props, isEditor: true }));
    assert.match(publicHtml, /<table aria-label="Details"/);
    assert.match(publicHtml, /<th scope="row"/);
    assert.match(publicHtml, /Cotton/);
    assert.doesNotMatch(publicHtml, /Large|Weight|খালি সারি/);
    assert.match(editorHtml, /Weight/);
    assert.match(editorHtml, /খালি সারি/);
    assert.match(publicHtml, /background-color:#e11d48/);
    const cardHtml = renderToStaticMarkup(h(ProductSpecificationsBlock, { props: { ...props, specLayout: 'cards', accentColor: 'red;display:none' } }));
    assert.match(cardHtml, /<dl class="lc-specifications-cards/);
    assert.match(cardHtml, /<dt/);
    assert.match(cardHtml, /<dd/);
    assert.doesNotMatch(cardHtml, /red;display:none/);
});

test('inspector adds, reorders, hides and removes specification rows', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.getElementById('root');
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(container);
    let latest;
    function App() {
        const [props, setProps] = useState({ title: 'Details', specRows: rows.slice(0, 2) });
        latest = props;
        return h(ProductSpecificationsInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) });
    }
    const button = text => [...container.querySelectorAll('button')].find(element => element.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Specifications').click());
        assert.ok(container.querySelector('[aria-label="Specification 1 name"]'));
        assert.ok(container.querySelector('[aria-label="Specification 1 value"]'));
        const labelInput = container.querySelector('[aria-label="Specification 1 name"]');
        const textarea = container.querySelector('[aria-label="Specification 1 value"]');
        const setValue = (element, value) => {
            const prototype = element.tagName === 'TEXTAREA' ? dom.window.HTMLTextAreaElement.prototype : dom.window.HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
            element.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
            element.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
        };
        await act(async () => { setValue(labelInput, 'Fabric'); });
        await act(async () => { setValue(textarea, 'Linen'); });
        assert.equal(latest.specRows[0].label, 'Fabric');
        assert.equal(latest.specRows[0].value, 'Linen');
        await act(async () => button('Add specification').click());
        assert.equal(latest.specRows.length, 3);
        await act(async () => container.querySelector('[aria-label="Move specification 2 up"]').click());
        assert.equal(latest.specRows[0].id, 'b');
        await act(async () => [...container.querySelectorAll('label')].find(label => label.textContent.includes('Show specification 1')).querySelector('input').click());
        assert.equal(latest.specRows[0].visible, true);
        await act(async () => container.querySelector('[aria-label="Remove specification 1"]').click());
        assert.equal(latest.specRows.length, 2);
        assert.equal(latest.specRows[0].id, 'a');
    } finally {
        await act(async () => root.unmount()); dom.window.close();
        delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});

test('published and preview sources share responsive layout and element hooks', () => {
    const blade = readFileSync('resources/views/builder/blocks/product-specifications.blade.php', 'utf8');
    const react = readFileSync('resources/js/Builder/blocks/ProductSpecificationsBlock.tsx', 'utf8');
    const hooks = s => [...new Set([...s.matchAll(/data-lc-el="([^"]+)"/g)].map(m => m[1]))].sort();
    assert.deepEqual(hooks(blade), hooks(react));
    for (const token of ['lc-specifications-cards', 'min-width: 640px', 'scope="row"', 'overflow-x-auto']) assert.ok(blade.includes(token) && react.includes(token));
});
