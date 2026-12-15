import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/product-index-language-test.mjs');
await build({ stdin: { contents: `export { default as ProductIndex } from './resources/js/Pages/Admin/Products/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,preserveScroll,preserveState,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post', ...args]) }, get(...args) { globalThis.requests.push(['get', ...args]) }, delete(...args) { globalThis.requests.push(['delete', ...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { ProductIndex } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const item = { id: 7, title: 'Custom Product', slug: 'custom-product', images: [], regular_price: '1200', sale_price: null, has_variants: true, variants: [{ stock_quantity: 4 }], status: 'active' };
const props = { products: { data: [item], total: 1, per_page: 15, from: 1, to: 1, links: [] }, stats: { total: 1, active: 1, low_stock: 1, out_of_stock: 0 }, filters: {} };

test('product list switches language without altering filter, duplicate or delete operations', async () => {
    globalThis.requests = []; const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(ProductIndex, props)));
        assert.match(document.body.textContent, /Products & Inventory/); assert.match(document.body.textContent, /৳1200.00/);
        const search = document.querySelector('input[type=text]');
        await act(async () => reactProps(search).onChange({ target: { value: 'SKU-123' } }));
        const language = document.getElementById('admin-language');
        await act(async () => { language.value = 'bn'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(search.value, 'SKU-123'); assert.match(document.body.textContent, /কম স্টক \(৪\)/);
        assert.match(document.body.textContent, /৳১২০০.০০/); assert.match(document.body.textContent, /Custom Product/);
        await act(async () => reactProps(search.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests[0][1], '/admin/products'); assert.equal(requests[0][2].search, 'SKU-123');
        const status = document.querySelector('[aria-label="পণ্যের অবস্থা"]');
        await act(async () => { status.value = 'draft'; status.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(requests.at(-1)[2].status, 'draft');
        await act(async () => button('অনুলিপি').click());
        assert.equal(requests.at(-1)[1], '/admin/products/7/duplicate');
        await act(async () => requests.at(-1)[3].onFinish());
        await act(async () => document.querySelector('[aria-label="পণ্য মুছুন: Custom Product"]').click());
        assert.match(document.querySelector('[role=dialog]').textContent, /Custom Product/);
        await act(async () => { language.value = 'en'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.querySelector('[role=dialog]').textContent, /Delete/);
        await act(async () => button('Delete Product').click());
        assert.equal(requests.at(-1)[0], 'delete'); assert.equal(requests.at(-1)[1], '/admin/products/7');
        await act(async () => requests.at(-1)[2].onFinish());
        await act(async () => root.render(React.createElement(ProductIndex, { ...props, products: { ...props.products, data: [] } })));
        assert.match(document.body.textContent, /No products found/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
