import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/admin-language-test.mjs');
await build({ stdin: { contents: `export { AdminLayout } from './resources/js/Layouts/AdminLayout'; export { default as Dashboard } from './resources/js/Pages/Admin/Dashboard'; export { AppearanceNav } from './resources/js/Pages/Admin/Appearance/components/AppearanceNav';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const router = { post() {} }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:globalThis.adminRole || 'super_admin'}},flash:{}}});` })); } }] });
const { AdminLayout, Dashboard, AppearanceNav } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');

test('admin language switcher translates sidebar, persists choice and responds to another tab', async () => {
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(AdminLayout, null, React.createElement(AppearanceNav, { active: 'presets' }))));
        const select = document.getElementById('admin-language');
        assert.equal(select.value, 'en'); assert.match(document.body.textContent, /Products & Inventory/);
        assert.equal(document.querySelector('aside a[href="/admin/appearance/presets"]').textContent.trim(), 'Storefront Design');
        assert.equal(document.querySelector('nav[aria-label="Storefront design navigation"] a[href="/admin/appearance/header-footer"]').textContent.trim(), 'Header & Footer');
        assert.equal(document.querySelector('nav[aria-label="Storefront design navigation"] a[href="/admin/appearance/storefront"]').textContent.trim(), 'Storefront Customizer');
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(document.querySelector('aside a[href="/admin/appearance/presets"]').textContent.trim(), 'স্টোর ডিজাইন');
        assert.equal(document.querySelector('nav[aria-label="স্টোর ডিজাইন নেভিগেশন"] a[href="/admin/appearance/header-footer"]').textContent.trim(), 'হেডার ও ফুটার');
        assert.equal(document.querySelector('nav[aria-label="স্টোর ডিজাইন নেভিগেশন"] a[href="/admin/appearance/storefront"]').textContent.trim(), 'স্টোরফ্রন্ট কাস্টমাইজার');
        assert.equal(localStorageValue(), 'bn'); assert.match(document.cookie, /(?:^|;\s*)admin_language=bn(?:;|$)/); assert.match(document.body.textContent, /পণ্য ও ইনভেন্টরি/);
        assert.equal(document.querySelector('a[href="/admin/products"]').getAttribute('href'), '/admin/products');
        await act(async () => { dom.window.localStorage.setItem('admin-language', 'en'); dom.window.dispatchEvent(new dom.window.StorageEvent('storage', { key: 'admin-language' })); });
        assert.equal(select.value, 'en'); assert.match(document.cookie, /(?:^|;\s*)admin_language=en(?:;|$)/); assert.match(document.body.textContent, /Products & Inventory/);
        for (const role of ['store_manager', 'fulfillment_agent', 'customer']) {
            globalThis.adminRole = role;
            await act(async () => root.render(React.createElement(AdminLayout, null, `Content ${role}`)));
            assert.equal(Boolean(document.querySelector('aside a[href="/admin/appearance/presets"]')), role === 'store_manager');
        }
        delete globalThis.adminRole;
    } finally { await act(async () => root.unmount()); }
});
function localStorageValue() { return dom.window.localStorage.getItem('admin-language'); }


test('dashboard translates populated and empty states, charts, dates and status without changing customer data', async () => {
    const root = createRoot(document.getElementById('root'));
    const today = { orders: 3, sales: 1250, delivered_revenue: 500, pending_orders: 1, yesterday_orders: 1, yesterday_sales: 1000 };
    const overall = { total_sales: 1250, delivered_revenue: 500, total_orders: 3, average_order_value: 400, delivery_rate: 50, total_products: 2, active_products: 1, out_of_stock_products: 1, low_stock_variants: 1, total_customers: 1, total_landing_pages: 1, published_landing_pages: 1 };
    const summary = { today, overall, pipeline: { pending: 1 }, last7Days: [{ date: '2026-01-02', label: 'Fri, 02 Jan', short_label: '02 Jan', orders: 3, sales: 1250 }], topProducts: [{ product_id: 1, title: 'Custom product', units_sold: 2, revenue: 1000 }], lowStockAlerts: [{ id: 1, product_id: 1, product_title: 'Custom product', variant_name: 'Blue', sku: 'SKU-1', stock_quantity: 1 }], recentOrders: [{ id: 1, order_number: 'ORD-1', customer_name: 'Customer Name', customer_phone: '01700000000', district: 'Feni', total: 1250, status: 'pending', payment_method: 'cod', items_count: 2, created_at_human: '2 days ago', created_at_local: '2026-01-02 14:30:00' }] };
    try {
        await act(async () => root.render(React.createElement(Dashboard, { summary })));
        assert.match(document.body.textContent, /Store Dashboard/); assert.match(document.body.textContent, /2 days ago/);
        const select = document.getElementById('admin-language');
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        const text = document.body.textContent;
        for (const label of ['স্টোর ড্যাশবোর্ড', 'আজকের বিক্রি', 'অর্ডারের অবস্থা', 'অপেক্ষমাণ', 'কম স্টকের সতর্কতা', 'সাম্প্রতিক অর্ডার', 'Customer Name', 'Custom product', 'ORD-1', '৳১,২৫০']) assert.ok(text.includes(label), label);
        assert.ok(text.includes('২০২৬')); assert.ok(!text.includes('2 days ago'));
        assert.ok(document.querySelector('a[href="/admin/orders?status=pending"]'));
        assert.match(document.querySelector('[title*="অর্ডার"]').title, /১,২৫০/);
        const buttons = [...document.querySelectorAll('button')];
        await act(async () => buttons.find(button => button.textContent.trim() === 'অর্ডার').click());
        assert.match(document.body.textContent, /প্রতিদিন প্রাপ্ত অর্ডার/);
        await act(async () => root.render(React.createElement(Dashboard, { summary: { ...summary, lowStockAlerts: [], recentOrders: [], topProducts: [] } })));
        assert.match(document.body.textContent, /এখনো কোনো অর্ডার নেই/); assert.match(document.body.textContent, /স্টক পর্যাপ্ত/); assert.match(document.body.textContent, /এখনো বিক্রির তথ্য নেই/);
        await act(async () => { select.value = 'en'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.body.textContent, /No orders yet/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
