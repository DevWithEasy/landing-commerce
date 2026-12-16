import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products/create' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
URL.createObjectURL = () => 'blob:variant-preview';
const outfile = resolve('node_modules/.cache/product-variant-language-test.mjs');
await build({ stdin: { contents: `export { VariantGenerator } from './resources/js/Shared/VariantGenerator';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile });
const { VariantGenerator } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const h = React.createElement;
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];

test('variant language switch preserves generation data, bulk edits and image behavior', async () => {
    const root = createRoot(document.getElementById('root')); let variants;
    function Harness() {
        const [language, setLanguage] = useState('en'); const [rows, setRows] = useState([]); variants = rows;
        return h(React.Fragment, null, h('button', { onClick: () => setLanguage(v => v === 'en' ? 'bn' : 'en') }, 'Switch language'),
            h(VariantGenerator, { language, variants: rows, onChangeVariants: setRows, basePrice: '1250', baseSalePrice: '1000', productSlug: 'my-product' }));
    }
    try {
        await act(async () => root.render(h(Harness)));
        assert.match(document.body.textContent, /Variant Attributes Generator/);
        await act(async () => button('Generate Combinations Matrix').click());
        assert.equal(variants.length, 4); assert.equal(variants[0].sku, 'MYPRODUCT-BLACK-M');
        assert.deepEqual(variants[0].attributes, { Color: 'Black', Size: 'M' });
        assert.equal(variants[0].regular_price, '1250'); assert.match(document.querySelector('[role=status]').textContent, /Successfully generated 4/);
        await act(async () => button('Switch language').click());
        assert.match(document.querySelector('[role=status]').textContent, /৪টি ভ্যারিয়েন্ট/);
        assert.equal(variants[0].sku, 'MYPRODUCT-BLACK-M'); assert.equal(variants[0].name, 'Black / M');
        const bulkPrice = document.querySelector('[placeholder="সবগুলোর মূল্য ৳"]');
        await act(async () => reactProps(bulkPrice).onChange({ target: { value: '900' } }));
        await act(async () => button('মূল্য নির্ধারণ').click()); assert.ok(variants.every(v => v.regular_price === '900'));
        const bulkStock = document.querySelector('[placeholder="সবগুলোর স্টক"]');
        await act(async () => reactProps(bulkStock).onChange({ target: { value: '25' } }));
        await act(async () => button('স্টক নির্ধারণ').click()); assert.ok(variants.every(v => v.stock_quantity === 25));
        const row = document.querySelector('tbody tr'); const inputs = row.querySelectorAll('input');
        await act(async () => reactProps(inputs[2]).onChange({ target: { value: 'new-sku' } })); assert.equal(variants[0].sku, 'NEW-SKU');
        const file = new dom.window.File(['x'], 'black.png', { type: 'image/png' });
        await act(async () => reactProps(inputs[0]).onChange({ target: { files: [file] } }));
        assert.equal(variants[0].image_file, file); assert.equal(variants[1].image_file, file); assert.equal(variants[2].image_file, null);
        await act(async () => button('Switch language').click());
        assert.match(document.querySelector('[role=status]').textContent, /Successfully generated 4/);
        assert.equal(variants[0].sku, 'NEW-SKU'); assert.equal(variants[0].image_file, file);
        await act(async () => document.querySelector('[aria-label="Remove Image: Black / M"]').click());
        assert.equal(variants[0].remove_image, true); assert.equal(variants[1].image_file, file);
        await act(async () => document.querySelector('[aria-label="Remove variant: Black / M"]').click()); assert.equal(variants.length, 3);
        await act(async () => button('Add Single Variant').click()); assert.equal(variants.at(-1).name, 'Variant 4');
    } finally { await act(async () => root.unmount()); }
});


test('empty attribute validation follows selected language without changing attribute data', async () => {
    const root = createRoot(document.getElementById('root'));
    function Harness() {
        const [language, setLanguage] = useState('en'); const [rows, setRows] = useState([]);
        return h(React.Fragment, null, h('button', { onClick: () => setLanguage('bn') }, 'Switch language'),
            h(VariantGenerator, { language, variants: rows, onChangeVariants: setRows, basePrice: '10', baseSalePrice: null, productSlug: 'test' }));
    }
    try {
        await act(async () => root.render(h(Harness)));
        for (const label of ['Black', 'White', 'M', 'L']) await act(async () => document.querySelector(`[aria-label="Remove value: ${label}"]`).click());
        await act(async () => button('Generate Combinations Matrix').click());
        assert.match(document.querySelector('[role=alert]').textContent, /Please add at least one attribute/);
        await act(async () => button('Switch language').click());
        assert.match(document.querySelector('[role=alert]').textContent, /কমপক্ষে একটি অ্যাট্রিবিউট/);
        const attributeInputs = [...document.querySelectorAll('input[type=text]')];
        assert.ok(attributeInputs.some(input => input.value === 'Color')); assert.ok(attributeInputs.some(input => input.value === 'Size'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
