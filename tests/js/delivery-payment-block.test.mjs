import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

const out = new URL('../../node_modules/.cache/delivery-payment-test.mjs', import.meta.url);
const inspectorOut = new URL('../../node_modules/.cache/delivery-payment-inspector-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/DeliveryPaymentBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(out) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/DeliveryPaymentInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(inspectorOut) }),
]);
const { DeliveryPaymentBlock } = await import(out.href);
const { DeliveryPaymentInspector } = await import(inspectorOut.href);
const h = React.createElement;
const entries = [
    { id: 'a', title: 'Delivery', description: 'Dhaka only', visible: true },
    { id: 'b', title: 'Payment', description: 'Cash', visible: false },
    { id: 'c', title: 'Fees', description: '', visible: true },
];

test('preview and public markup use real visible information and safe theme colors', () => {
    const props = { title: 'Our terms', displayLayout: 'cards', accentColor: '#e11d48', items: entries };
    const publicHtml = renderToStaticMarkup(h(DeliveryPaymentBlock, { props }));
    const editorHtml = renderToStaticMarkup(h(DeliveryPaymentBlock, { props, isEditor: true }));
    assert.match(publicHtml, /Dhaka only/);
    assert.doesNotMatch(publicHtml, /Cash|Fees|তথ্য লিখুন/);
    assert.match(editorHtml, /Fees/);
    assert.match(editorHtml, /তথ্য লিখুন/);
    assert.match(publicHtml, /lc-delivery-payment-cards/);
    assert.match(publicHtml, /background-color:#e11d48/);
    assert.match(renderToStaticMarkup(h(DeliveryPaymentBlock, { props: { ...props, displayLayout: 'list', accentColor: 'red;position:fixed' } })), /lc-delivery-payment-list/);
    assert.doesNotMatch(renderToStaticMarkup(h(DeliveryPaymentBlock, { props: { ...props, accentColor: 'red;position:fixed' } })), /red;position:fixed/);
});

test('inspector adds, reorders, hides and removes information', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.getElementById('root');
    const root = createRoot(container);
    let latest;
    function App() {
        const [props, setProps] = useState({ title: 'Terms', items: entries.slice(0, 2) });
        latest = props;
        return h(DeliveryPaymentInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) });
    }
    const findButton = text => [...container.querySelectorAll('button')].find(button => button.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => findButton('Information').click());
        await act(async () => findButton('Add information').click());
        assert.equal(latest.items.length, 3);
        await act(async () => container.querySelector('[aria-label="Move item 2 up"]').click());
        assert.equal(latest.items[0].id, 'b');
        await act(async () => [...container.querySelectorAll('label')].find(label => label.textContent.includes('Show item 1')).querySelector('input').click());
        assert.equal(latest.items[0].visible, true);
        await act(async () => container.querySelector('[aria-label="Remove item 1"]').click());
        assert.equal(latest.items.length, 2);
        assert.equal(latest.items[0].id, 'a');
    } finally {
        await act(async () => root.unmount()); dom.window.close();
        delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});

test('published renderer and preview expose matching style hooks and layout', () => {
    const blade = readFileSync('resources/views/builder/blocks/delivery-payment.blade.php', 'utf8');
    const react = readFileSync('resources/js/Builder/blocks/DeliveryPaymentBlock.tsx', 'utf8');
    const hooks = s => [...new Set([...s.matchAll(/data-lc-el="([^"]+)"/g)].map(m => m[1]))].sort();
    assert.deepEqual(hooks(blade), hooks(react));
    for (const token of ['lc-delivery-payment-cards', 'lc-delivery-payment-list', 'min-width: 640px']) assert.ok(blade.includes(token) && react.includes(token));
});
