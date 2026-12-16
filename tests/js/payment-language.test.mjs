import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/payment-methods' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/payment-language-test.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/Payments/Methods';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post',...args]) }, put(...args) { globalThis.requests.push(['put',...args]) }, delete(...args) { globalThis.requests.push(['delete',...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { Page } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
const reactProps = el => el[Object.keys(el).find(k => k.startsWith('__reactProps$'))];
const switchTo = async value => act(async () => { const el = document.getElementById('admin-language'); el.value = value; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
const change = async (id, value) => act(async () => reactProps(document.getElementById(id)).onChange({ target: { value } }));

test('payment language switching preserves sensitive form values, requests and COD protections', async () => {
    globalThis.requests = []; let confirmation = '';
    globalThis.confirm = message => { confirmation = message; return true; };
    const cod = { id: 1, name: 'Cash on delivery', code: 'cod', is_active: true, is_online: false, requires_transaction_id: false, sort_order: 0 };
    const method = { id: 4, name: 'Custom wallet', code: 'wallet', account_number: '01712345678', instructions: 'Original instructions', description: 'Original description', is_active: true, is_online: true, requires_transaction_id: true, sort_order: 3 };
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(Page, { methods: [cod, method] })));
        await switchTo('bn');
        for (const text of ['Custom wallet', '01712345678', 'Original instructions', 'Original description', 'TrxID প্রয়োজন', 'pending_verification']) assert.ok(document.body.textContent.includes(text));
        assert.equal(document.querySelector('[aria-label="পদ্ধতি মুছুন: Cash on delivery"]'), null);
        await act(async () => document.querySelector('[aria-label="পদ্ধতি সম্পাদনা: Cash on delivery"]').click());
        assert.equal(document.getElementById('payment-code').disabled, true);
        const codChecks = document.querySelectorAll('[role=dialog] input[type=checkbox]'); assert.equal(codChecks[1].disabled, true);
        await act(async () => document.querySelector('[role=dialog] [aria-label="বন্ধ করুন"]').click());
        await act(async () => button('পেমেন্ট পদ্ধতি যোগ করুন').click());
        await change('payment-name', 'New Wallet'); await change('payment-code', '  NEWCODE  '); await change('payment-account', ' 01799999999 ');
        await change('payment-instructions', 'Send payment as instructed'); await change('payment-description', 'Description unchanged');
        await switchTo('en'); assert.equal(document.getElementById('payment-instructions').value, 'Send payment as instructed');
        assert.match(document.querySelector('[role=dialog]').textContent, /Create Payment Method/);
        await act(async () => reactProps(document.querySelector('[role=dialog] form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[1], '/admin/payment-methods');
        assert.deepEqual(requests.at(-1)[2], { name: 'New Wallet', code: 'newcode', description: 'Description unchanged', instructions: 'Send payment as instructed', account_number: '01799999999', is_active: false, is_online: false, requires_transaction_id: true, sort_order: 0 });
        await act(async () => requests.at(-1)[3].onError({})); await switchTo('bn');
        assert.match(document.querySelector('[role=dialog]').textContent, /পেমেন্ট পদ্ধতি তৈরি করা যায়নি/);
        await act(async () => requests.at(-1)[3].onError({ name: 'Server error unchanged' }));
        await switchTo('en'); assert.match(document.querySelector('[role=dialog]').textContent, /Server error unchanged/);
        await act(async () => { requests.at(-1)[3].onFinish(); requests.at(-1)[3].onSuccess(); });
        await act(async () => document.querySelector('[aria-label="Edit Method: Custom wallet"]').click());
        assert.equal(document.getElementById('payment-account').value, '01712345678');
        await switchTo('bn'); await change('payment-name', 'Edited wallet');
        await act(async () => reactProps(document.querySelector('[role=dialog] form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[0], 'put'); assert.equal(requests.at(-1)[1], '/admin/payment-methods/4');
        assert.equal(requests.at(-1)[2].name, 'Edited wallet'); assert.equal(requests.at(-1)[2].is_online, true); assert.equal(requests.at(-1)[2].sort_order, 3);
        await act(async () => { requests.at(-1)[3].onFinish(); requests.at(-1)[3].onSuccess(); });
        await act(async () => document.querySelector('[aria-label="নিষ্ক্রিয় করুন: Custom wallet"]').click()); assert.equal(requests.at(-1)[1], '/admin/payment-methods/4/toggle');
        await act(async () => document.querySelector('[aria-label="পদ্ধতি মুছুন: Custom wallet"]').click());
        assert.match(confirmation, /Custom wallet/); assert.match(confirmation, /অর্ডারের রেফারেন্স অক্ষত/); assert.equal(requests.at(-1)[0], 'delete'); assert.equal(requests.at(-1)[1], '/admin/payment-methods/4');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
