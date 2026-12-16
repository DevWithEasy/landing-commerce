import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/shipping-methods' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/shipping-language-test.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/Shipping/Methods';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post',...args]) }, put(...args) { globalThis.requests.push(['put',...args]) }, delete(...args) { globalThis.requests.push(['delete',...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { Page } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
const reactProps = el => el[Object.keys(el).find(k => k.startsWith('__reactProps$'))];
const switchTo = async value => act(async () => { const el = document.getElementById('admin-language'); el.value = value; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
const change = async (id, value) => act(async () => reactProps(document.getElementById(id)).onChange({ target: { value } }));

test('shipping language switching preserves form values and create, edit, toggle and delete requests', async () => {
    globalThis.requests = []; let confirmation = '';
    globalThis.confirm = message => { confirmation = message; return true; };
    const method = { id: 4, name: 'Custom Delivery', code: 'custom', zone_code: 'inside_dhaka', rate: '75.50', delivery_time: 'Custom time', description: 'Customer note', is_active: true, is_default: true, sort_order: 3 };
    const data = { methods: [method], zones: [{ id: 2, code: 'inside_dhaka', name: 'Stored Zone Name' }] };
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(Page, data)));
        await switchTo('bn');
        for (const text of ['Custom Delivery', 'Customer note', 'Custom time', '৳৭৫.৫০', 'ঢাকার ভেতরে']) assert.ok(document.body.textContent.includes(text));
        const opener = button('ডেলিভারি পদ্ধতি যোগ করুন'); opener.focus();
        await act(async () => opener.click());
        assert.match(document.querySelector('[role=dialog][aria-modal=true]').textContent, /ডেলিভারি পদ্ধতি তৈরি/);
        assert.equal(document.activeElement.getAttribute('aria-label'), 'বন্ধ করুন');
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape',bubbles:true})));
        assert.equal(document.querySelector('[role=dialog]'), null); assert.equal(document.activeElement, opener);
        await act(async () => opener.click());
        await change('shipping-name', 'New Method'); await change('shipping-code', 'new-code'); await change('shipping-rate', '115.25');
        await change('shipping-description', 'Keep this note');
        const zone = document.getElementById('shipping-zone'); await act(async () => { zone.value = 'inside_dhaka'; zone.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(zone.textContent, /Stored Zone Name/);
        await switchTo('en'); assert.equal(document.getElementById('shipping-name').value, 'New Method'); assert.equal(zone.value, 'inside_dhaka');
        assert.match(document.querySelector('[role=dialog]').textContent, /Shipping Charge \(৳\)/);
        await act(async () => reactProps(document.querySelector('[role=dialog] form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[1], '/admin/shipping-methods');
        assert.deepEqual(requests.at(-1)[2], { name: 'New Method', code: 'new-code', zone_code: 'inside_dhaka', rate: 115.25, delivery_time: '24-48 hours', description: 'Keep this note', is_active: true, is_default: false, sort_order: 0 });
        await act(async () => requests.at(-1)[3].onError({}));
        await switchTo('bn'); assert.match(document.querySelector('[role=dialog]').textContent, /ডেলিভারি পদ্ধতি তৈরি করা যায়নি/);
        await act(async () => requests.at(-1)[3].onError({ name: 'Server error unchanged' }));
        await switchTo('en'); assert.match(document.querySelector('[role=dialog]').textContent, /Server error unchanged/);
        await act(async () => { requests.at(-1)[3].onFinish(); requests.at(-1)[3].onSuccess(); });
        await act(async () => document.querySelector('[aria-label="Edit Method: Custom Delivery"]').click());
        assert.equal(document.getElementById('shipping-description').value, 'Customer note');
        await switchTo('bn'); await change('shipping-name', 'Edited Delivery');
        await act(async () => reactProps(document.querySelector('[role=dialog] form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[0], 'put'); assert.equal(requests.at(-1)[1], '/admin/shipping-methods/4'); assert.equal(requests.at(-1)[2].name, 'Edited Delivery'); assert.equal(requests.at(-1)[2].sort_order, 3);
        await act(async () => { requests.at(-1)[3].onFinish(); requests.at(-1)[3].onSuccess(); });
        await act(async () => button('সক্রিয়').click()); assert.equal(requests.at(-1)[1], '/admin/shipping-methods/4/toggle');
        await act(async () => document.querySelector('[aria-label="পদ্ধতি মুছুন: Custom Delivery"]').click());
        assert.match(confirmation, /Custom Delivery/); assert.match(confirmation, /ইতিহাস অক্ষত/); assert.equal(requests.at(-1)[0], 'delete'); assert.equal(requests.at(-1)[1], '/admin/shipping-methods/4');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
