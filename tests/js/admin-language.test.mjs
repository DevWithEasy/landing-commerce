import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/admin-language-test.mjs');
await build({ stdin: { contents: `export { AdminLayout } from './resources/js/Layouts/AdminLayout';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const router = { post() {} }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:'super_admin'}},flash:{}}});` })); } }] });
const { AdminLayout } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');

test('admin language switcher translates sidebar, persists choice and responds to another tab', async () => {
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(AdminLayout, null, 'Content')));
        const select = document.getElementById('admin-language');
        assert.equal(select.value, 'en'); assert.match(document.body.textContent, /Products & Inventory/);
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(localStorageValue(), 'bn'); assert.match(document.body.textContent, /পণ্য ও ইনভেন্টরি/);
        assert.equal(document.querySelector('a[href="/admin/products"]').getAttribute('href'), '/admin/products');
        await act(async () => { dom.window.localStorage.setItem('admin-language', 'en'); dom.window.dispatchEvent(new dom.window.StorageEvent('storage', { key: 'admin-language' })); });
        assert.equal(select.value, 'en'); assert.match(document.body.textContent, /Products & Inventory/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
function localStorageValue() { return dom.window.localStorage.getItem('admin-language'); }
