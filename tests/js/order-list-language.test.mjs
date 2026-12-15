import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/orders' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/order-list-language-test.mjs');
await build({ stdin: { contents: `export { default as OrderIndex } from './resources/js/Pages/Admin/Orders/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,preserveScroll,preserveState,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post',...args]) }, get(...args) { globalThis.requests.push(['get',...args]) }, delete(...args) { globalThis.requests.push(['delete',...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { OrderIndex } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const order = { id: 7, order_number: 'ORD-007', customer_name: 'Custom Customer', customer_phone: '01700000000', district: 'Feni', upazila: null, status: 'pending', payment_method: 'cod', payment_status: 'unpaid', total: '1200', created_at: '2026-01-02T12:00:00Z', items: [{ id: 1, product_title: 'User Product', variant_name: 'Navy', quantity: 2 }] };
const props = { orders: { data: [order], total: 1, per_page: 15, from: 1, to: 1, links: [] }, filters: { search: null, status: null, date_from: null, date_to: null }, statusCounts: { all: 1, pending: 1 }, allowedTransitions: { pending: ['processing'] } };
const language = () => document.getElementById('admin-language');
async function switchTo(value) { await act(async () => { language().value = value; language().dispatchEvent(new dom.window.Event('change', { bubbles: true })); }); }

test('order list language keeps filters, selection, bulk transitions and delete payloads intact', async () => {
    globalThis.requests = []; const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(OrderIndex, props)));
        assert.match(document.body.textContent, /Orders & Fulfillment/); assert.match(document.body.textContent, /৳1200.00/);
        const search = document.getElementById('order-search');
        await act(async () => reactProps(search).onChange({ target: { value: 'ORD-007' } }));
        await switchTo('bn');
        assert.equal(search.value, 'ORD-007'); assert.match(document.body.textContent, /অর্ডার ও ডেলিভারি ব্যবস্থাপনা/);
        for (const data of ['Custom Customer', 'ORD-007', 'User Product', '01700000000', 'Navy']) assert.ok(document.body.textContent.includes(data));
        assert.match(document.body.textContent, /৳১২০০.০০/); assert.match(document.body.textContent, /অপরিশোধিত/);
        await act(async () => reactProps(search.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[1], '/admin/orders'); assert.equal(requests.at(-1)[2].search, 'ORD-007');
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.trim().startsWith('অপেক্ষমাণ')).click());
        assert.equal(requests.at(-1)[2].status, 'pending');
        assert.match(document.querySelector('a[href^="/admin/orders/export"]').getAttribute('href'), /status=pending/);
        await act(async () => document.querySelector('[aria-label="অর্ডার বাছুন ORD-007"]').click());
        await act(async () => button('অবস্থা পরিবর্তন...').click());
        let dialog = document.querySelector('[role=dialog]'); assert.match(dialog.textContent, /একাধিক অর্ডারের অবস্থা পরিবর্তন/);
        const target = dialog.querySelector('select'); await act(async () => { target.value = 'processing'; target.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        const note = dialog.querySelector('textarea'); await act(async () => reactProps(note).onChange({ target: { value: 'Keep customer note' } }));
        await switchTo('en'); dialog = document.querySelector('[role=dialog]'); assert.equal(note.value, 'Keep customer note'); assert.equal(target.value, 'processing');
        await act(async () => reactProps(dialog.querySelector('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[1], '/admin/orders/bulk-transition'); assert.deepEqual(requests.at(-1)[2], { order_ids: [7], status: 'processing', comment: 'Keep customer note' });
        await act(async () => requests.at(-1)[3].onSuccess());
        await act(async () => document.querySelector('[aria-label="Select order ORD-007"]').click());
        await act(async () => button('Delete Selected').click()); assert.match(document.querySelector('[role=dialog]').textContent, /Delete 1 Selected Order/);
        await switchTo('bn'); assert.match(document.querySelector('[role=dialog]').textContent, /১টি নির্বাচিত অর্ডার মুছবেন/);
        await act(async () => button('১টি অর্ডার মুছুন').click());
        assert.equal(requests.at(-1)[1], '/admin/orders/bulk-delete'); assert.deepEqual(requests.at(-1)[2], { order_ids: [7] });
        await act(async () => requests.at(-1)[3].onSuccess());
        const detail = { ...order, notes: 'Customer note unchanged', checkout_field_snapshot: [{ id: 1, label: 'Custom field', value: 'Custom value' }] };
        globalThis.fetch = async () => ({ json: async () => ({ order: detail, timeline: [{ id: 1, from_status: 'pending', to_status: 'processing', created_at: '2026-01-02T12:00:00Z', comment: 'Original audit comment', is_system: true }] }) });
        await act(async () => button('ORD-007').click());
        let drawer = document.querySelector('[aria-labelledby="order-detail-title"]');
        assert.match(drawer.textContent, /গ্রাহকের তথ্য/); assert.match(drawer.textContent, /অর্ডারের ইতিহাস/);
        for (const data of ['Custom Customer', 'Customer note unchanged', 'Custom field', 'Custom value', 'Original audit comment']) assert.ok(drawer.textContent.includes(data));
        await act(async () => button('প্রক্রিয়াধীন করুন').click());
        const comment = drawer.querySelector('input[type=text]');
        await act(async () => reactProps(comment).onChange({ target: { value: 'Keep transition note' } }));
        await switchTo('en'); assert.equal(comment.value, 'Keep transition note');
        assert.match(drawer.textContent, /Customer Information/); assert.match(drawer.textContent, /Original audit comment/);
        await act(async () => button('Confirm Status Change').click());
        assert.equal(requests.at(-1)[1], '/admin/orders/7/transition');
        assert.deepEqual(requests.at(-1)[2], { status: 'processing', comment: 'Keep transition note' });
        await switchTo('bn'); await act(async () => document.querySelector('[aria-label="অর্ডারের বিস্তারিত বন্ধ করুন"]').click());
        await act(async () => document.querySelector('[aria-label="অর্ডার মুছুন: ORD-007"]').click());
        assert.match(document.querySelector('[role=dialog]').textContent, /Custom Customer/);
        await act(async () => button('অর্ডার মুছুন').click());
        assert.equal(requests.at(-1)[0], 'delete'); assert.equal(requests.at(-1)[1], '/admin/orders/7');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
