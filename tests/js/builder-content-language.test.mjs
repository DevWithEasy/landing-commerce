import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/builder-content-language.mjs');
await build({ stdin: { contents: `export { DeliveryPaymentInspector } from './resources/js/Builder/components/inspector/DeliveryPaymentInspector'; export { ProductSpecificationsInspector } from './resources/js/Builder/components/inspector/ProductSpecificationsInspector'; export { DeliveryReturnPolicyInspector } from './resources/js/Builder/components/inspector/DeliveryReturnPolicyInspector'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out });
const { DeliveryPaymentInspector, ProductSpecificationsInspector, DeliveryReturnPolicyInspector, setAdminLanguage } = await import(`file://${out}`);
const h = React.createElement;

test('delivery, specification and policy controls translate without rewriting merchant content', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const initial = [
        { title: 'Shipping', items: [{ id: 'a', title: 'Dhaka', description: 'Two days', visible: true }] },
        { title: 'Product', specRows: [{ id: 's', label: 'Fabric', value: 'Cotton', visible: true }] },
        { deliveryText: 'Actual delivery terms', deliveryLink: 'javascript:bad', returnText: 'Actual return terms' },
    ];
    let values;
    function App() { const [state, setState] = useState(initial); values = state; const change = index => (key, value) => setState(prev => prev.map((item, i) => i === index ? { ...item, [key]: value } : item)); return h(React.Fragment, null, h(DeliveryPaymentInspector, { props: state[0], onChange: change(0) }), h(ProductSpecificationsInspector, { props: state[1], onChange: change(1) }), h(DeliveryReturnPolicyInspector, { props: state[2], onChange: change(2) })); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Information (1)').click());
        await act(async () => button('Specifications (1)').click());
        await act(async () => button('Delivery policy').click());
        assert.match(document.querySelector('[role=alert]').textContent, /safe URL/);
        const before = JSON.stringify(values);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(values), before);
        assert.equal(document.querySelector('[aria-label="বৈশিষ্ট্য 1-এর নাম"]').value, 'Fabric');
        assert.equal(document.querySelector('[aria-label="তথ্য 1-এর বিবরণ"]').value, 'Two days');
        assert.match(document.querySelector('[role=alert]').textContent, /নিরাপদ URL/);
        await act(async () => document.querySelector('[aria-label="তথ্য 1 সরান"]').click());
        assert.equal(values[0].items.length, 0); assert.equal(values[1].specRows[0].value, 'Cotton'); assert.equal(values[2].deliveryText, 'Actual delivery terms');
        await act(async () => setAdminLanguage('en')); assert.ok(button('Specifications (1)'));
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
