import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/categories' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, FormData: dom.window.FormData, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/category-language-test.mjs');
await build({ stdin: { contents: `export { default as CategoryIndex } from './resources/js/Pages/Admin/Categories/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(args) }, get(...args) { globalThis.requests.push(args) }, delete(...args) { globalThis.requests.push(args) } }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:'super_admin'}},flash:{}}});` })); } }] });
const { CategoryIndex } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const props = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];

test('category language switch preserves create/edit/delete workflows and submitted data', async () => {
    globalThis.requests = [];
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [], current_page: 1, last_page: 1, total: 0 }) });
    const category = { id: 5, name: 'Customer Category', slug: 'custom', parent_id: null, description: '', sort_order: 0, is_active: true, image_url: null, products_count: 2 };
    const data = { categories: { data: [category], total: 1, per_page: 15, from: 1, to: 1, links: [] }, rootCategories: [category], filters: {} };
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(CategoryIndex, data)));
        const select = document.getElementById('admin-language');
        await act(async () => button('Add Category').click());
        const name = document.querySelector('input[required]');
        await act(async () => props(name).onChange({ target: { value: 'New name' } }));
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(name.value, 'New name'); assert.match(document.body.textContent, /ক্যাটাগরির নাম/);
        await act(async () => button('মিডিয়া লাইব্রেরি').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
        const parent = document.querySelector('[aria-labelledby="category-create-heading"]');
        const picker = document.querySelector('[role=dialog][aria-label="মিডিয়া লাইব্রেরি থেকে ক্যাটাগরির ছবি বাছুন"]');
        assert.ok(parent); assert.ok(picker); assert.match(picker.textContent, /কোনো ছবি পাওয়া যায়নি/);
        assert.equal(document.activeElement.getAttribute('aria-label'), 'বন্ধ করুন');
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key:'Escape', bubbles:true })));
        assert.equal(document.querySelector('[role=dialog][aria-label="মিডিয়া লাইব্রেরি থেকে ক্যাটাগরির ছবি বাছুন"]'), null);
        assert.ok(document.querySelector('[aria-labelledby="category-create-heading"]'));
        assert.equal(name.value, 'New name');
        await act(async () => props(name.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests[0][0], '/admin/categories'); assert.equal(requests[0][1].get('name'), 'New name');
        await act(async () => requests[0][2].onFinish());
        await act(async () => button('বাতিল').click());
        await act(async () => document.querySelector('[title="ক্যাটাগরি সম্পাদনা"]').click());
        assert.match(document.body.textContent, /ক্যাটাগরি সম্পাদনা: Customer Category/);
        await act(async () => button('বাতিল').click());
        await act(async () => document.querySelector('[title="ক্যাটাগরি মুছুন"]').click());
        assert.match(document.body.textContent, /Customer Category/);
        await act(async () => button('মুছে ফেলা নিশ্চিত করুন').click());
        assert.equal(requests.at(-1)[0], '/admin/categories/5');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
