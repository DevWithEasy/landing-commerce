import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const block = new URL('../../node_modules/.cache/policy-test.mjs', import.meta.url);
const inspector = new URL('../../node_modules/.cache/policy-inspector-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/DeliveryReturnPolicyBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(block) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/DeliveryReturnPolicyInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspector) }),
]);
const { DeliveryReturnPolicyBlock } = await import(block.href); const { DeliveryReturnPolicyInspector } = await import(inspector.href); const h = React.createElement;

test('policy block shows only actual visible merchant terms and safe links', () => {
    const props = { title: 'Our policies', policyLayout: 'full', accentColor: '#e11d48', deliveryTitle: 'Delivery', deliveryText: 'Details provided by merchant.', deliveryLink: '/delivery-policy', deliveryLinkLabel: 'Read delivery', returnTitle: 'Returns', returnText: 'Contact us first.', returnLink: 'https://example.com/return?x=1&y=2', returnLinkLabel: 'Read returns' };
    const html = renderToStaticMarkup(h(DeliveryReturnPolicyBlock, { props }));
    assert.match(html, /lc-policy-full/); assert.match(html, /Details provided by merchant/); assert.match(html, /href="\/delivery-policy" aria-label="Delivery: Read delivery"/);
    assert.match(html, /href="https:\/\/example.com\/return\?x=1&amp;y=2"/); assert.match(html, /background-color:#e11d48/);
    const hidden = renderToStaticMarkup(h(DeliveryReturnPolicyBlock, { props: { ...props, policyLayout: 'compact', showDelivery: false, returnText: '', returnLink: 'javascript:alert(1)' } }));
    assert.doesNotMatch(hidden, /Details provided|<article|href="javascript:/);
    const empty = renderToStaticMarkup(h(DeliveryReturnPolicyBlock, { props: { deliveryTitle: 'Delivery', returnTitle: 'Returns' } }));
    assert.doesNotMatch(empty, /<article|Delivery|Returns/);
    const unsafe = renderToStaticMarkup(h(DeliveryReturnPolicyBlock, { props: { deliveryTitle: '<script>bad</script>', deliveryText: '<img src=x>', deliveryLink: '//evil.com', accentColor: 'red;display:none' } }));
    assert.match(unsafe, /&lt;script&gt;bad/); assert.match(unsafe, /&lt;img src=x&gt;/); assert.doesNotMatch(unsafe, /<script>|<img src=x>|href=|red;display:none/);
});

test('policy inspector separates visibility, layout and warns on unsafe URL', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let latest;
    function App() { const [props, setProps] = useState({ deliveryLink: 'javascript:bad', returnText: 'Real return policy' }); latest = props; return h(DeliveryReturnPolicyInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) }); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        const layout = document.querySelector('[aria-label="Layout"]');
        await act(async () => { layout.value = 'compact'; layout.dispatchEvent(new dom.window.Event('change', { bubbles: true })); }); assert.equal(latest.policyLayout, 'compact');
        await act(async () => button('Delivery policy').click()); assert.ok(document.querySelector('[role="alert"]'));
        const toggle = [...document.querySelectorAll('label')].find(label => label.textContent.includes('Show delivery policy')).querySelector('input');
        await act(async () => toggle.click()); assert.equal(latest.showDelivery, false); assert.equal(latest.returnText, 'Real return policy');
        await act(async () => button('Return policy').click());
        assert.ok(document.querySelector('[aria-label="Return terms"]'));
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
