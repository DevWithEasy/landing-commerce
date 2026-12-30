import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const output = new URL('../../node_modules/.cache/sales-tools-admin-test.mjs', import.meta.url);
await build({
    stdin: { contents: `export { default as Coupons } from './resources/js/Pages/Admin/Coupons/Index'; export { AbTestPanel } from './resources/js/Pages/Admin/LandingPages/components/AbTestPanel'; export { default as ThankYou } from './resources/js/Pages/Checkout/ThankYou'; export { couponDiscount } from './resources/js/Shared/coupon'; export { toLocalInput, fromLocalInput } from './resources/js/Shared/localDateTime';`, resolveDir: resolve('.'), sourcefile: 'sales-entry.ts', loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output),
    plugins: [{ name: 'stub', setup(b) {
        b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
        b.onResolve({ filter: /^@\/Layouts\// }, () => ({ path: 'layout', namespace: 'stub' }));
        b.onLoad({ filter: /^inertia$/, namespace: 'stub' }, () => ({ contents: `import React from 'react'; const call = (method) => (url, data, options) => globalThis.calls.push({ method, url, data, options }); export const Head = () => null; export const router = { post: call('post'), put: call('put'), delete: (url, options) => globalThis.calls.push({ method: 'delete', url, options }) }; export const usePage = () => ({ props: {} }); export const Link = ({ children, href }) => React.createElement('a', { href }, children);`, loader: 'jsx', resolveDir: resolve('.') }));
        b.onLoad({ filter: /^layout$/, namespace: 'stub' }, () => ({ contents: `import React from 'react'; export const AdminLayout = ({ children, actions }) => React.createElement('main', null, actions, children); export const StorefrontLayout = ({ children }) => React.createElement('main', null, children);`, loader: 'jsx', resolveDir: resolve('.') }));
    } }],
});
const { Coupons, AbTestPanel, ThankYou, couponDiscount, toLocalInput, fromLocalInput } = await import(output.href);

async function render(element, run) {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { calls: [], window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, localStorage: dom.window.localStorage, sessionStorage: dom.window.sessionStorage, requestAnimationFrame: (fn) => setTimeout(fn, 0), IS_REACT_ACT_ENVIRONMENT: true });
    dom.window.confirm = () => true;
    dom.window.scrollTo = () => {};
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    await act(async () => root.render(element));
    const click = (text) => act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent.includes(text) || button.getAttribute('aria-label')?.includes(text)).click());
    const fill = (selector, value) => act(async () => {
        const field = document.querySelector(selector);
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
        field.dispatchEvent(new dom.window.Event(field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
    await run({ click, fill });
    await act(async () => root.unmount());
}
const terms = (extra) => ({ code: 'X', type: 'percent', value: '10', max_discount: null, min_subtotal: null, ...extra });

test('the shown discount follows the same rules as the server', () => {
    assert.equal(couponDiscount(null, 100), 0);
    assert.equal(couponDiscount(terms({ value: '15.50' }), 200), 31);
    assert.equal(couponDiscount(terms({ value: '33' }), 0.1), 0.03);
    assert.equal(couponDiscount(terms({ value: '50', max_discount: '40' }), 200), 40);
    assert.equal(couponDiscount(terms({ min_subtotal: '150' }), 149.99), 0);
    assert.equal(couponDiscount(terms({ type: 'fixed', value: '500' }), 200), 200);
});

test('schedule times survive the trip through the form', () => {
    const iso = '2027-03-01T06:30:00.000Z';
    assert.equal(fromLocalInput(toLocalInput(iso)), iso);
    assert.equal(fromLocalInput(''), null);
    assert.equal(toLocalInput(null), '');
});

test('a coupon can be created and deleted', async () => {
    const coupon = { id: 5, ...terms({ code: 'EID10' }), usage_limit: 10, per_customer_limit: null, used_count: 10, landing_page_id: null, starts_at: null, ends_at: null, is_active: true };
    const coupons = { data: [coupon], links: [], from: 1, to: 1, total: 1, last_page: 1 };
    await render(React.createElement(Coupons, { coupons, landingPages: [{ id: 3, title: 'Eid' }] }), async ({ click, fill }) => {
        assert.match(document.body.textContent, /EID10.*10 \/ 10/s);
        assert.match(document.body.textContent, /Used up|সীমা শেষ/);
        await click(document.body.textContent.includes('New coupon') ? 'New coupon' : 'নতুন কুপন');
        await fill('#coupon-code', 'NEW');
        await fill('#coupon-value', '12');
        await fill('#coupon-page', '3');
        await act(async () => document.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
        const [call] = globalThis.calls;
        assert.equal(call.url, '/admin/coupons');
        assert.deepEqual({ code: call.data.code, value: call.data.value, page: call.data.landing_page_id, limit: call.data.usage_limit }, { code: 'NEW', value: '12', page: '3', limit: null });
        await act(async () => { call.options.onError({ code: 'Already used' }); call.options.onFinish(); });
        assert.match(document.body.textContent, /Already used/);
        await act(async () => document.querySelector('[aria-label*="EID10"]:last-of-type').click());
        assert.equal(globalThis.calls.at(-1).url, '/admin/coupons/5');
    });
});

test('an A/B test is started with the chosen page and shows its winner', async () => {
    const page = { id: 1, title: 'Page A', slug: 'a', status: 'published' };
    await render(React.createElement(AbTestPanel, { page, test: null, pages: [{ id: 2, title: 'Page B', slug: 'b' }] }), async ({ click, fill }) => {
        await fill('select', '2');
        await click('Start test');
        assert.deepEqual(globalThis.calls[0].data, { page_b_id: '2', split: 50 });
    });
    const numbers = (visitors, orders) => ({ views: visitors, visitors, orders, conversion: (orders / visitors) * 100, revenue: '100.00' });
    const running = { running: true, page_b: { id: 2, title: 'Page B', slug: 'b' }, split: 50, started_at: '2027-01-01T00:00:00Z', ended_at: null, a: numbers(1000, 20), b: numbers(1000, 60), winner: 'b' };
    await render(React.createElement(AbTestPanel, { page, test: running, pages: [] }), async () => {
        const rows = [...document.querySelectorAll('tbody tr')].map((row) => row.textContent);
        assert.doesNotMatch(rows[0], /Better|এগিয়ে/);
        assert.match(rows[1], /Page B/);
        assert.equal(document.querySelectorAll('tbody .bg-emerald-100').length, 1);
    });
});

test('the thank-you page offers the upsell and posts once', async () => {
    const order = { id: 1, order_number: 'LC-1', customer_name: 'K', customer_phone: '017', delivery_address: 'D', district: 'Dhaka', subtotal: '100', shipping_fee: '60', discount: '0', total: '160', status: 'pending', payment_method: 'cod', payment_status: 'unpaid', created_at: '2027-01-01T00:00:00Z', items: [] };
    const upsell = { product_title: 'Lamp', variant_name: 'Default', image_url: null, regular_price: '80.00', offer_price: '49.50', headline: 'Add a lamp', description: '' };
    await render(React.createElement(ThankYou, { order, merchantWhatsapp: null, upsell }), async ({ click }) => {
        assert.match(document.body.textContent, /Add a lamp/);
        await click('আমার অর্ডারে যোগ করুন');
        assert.equal(globalThis.calls[0].url, '/checkout/upsell');
        assert.equal(document.querySelector('[aria-labelledby="upsell-title"] button').disabled, true);
    });
});
