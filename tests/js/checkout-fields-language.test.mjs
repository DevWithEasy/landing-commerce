import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/checkout-fields' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/checkout-fields-language-test.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/CheckoutFields/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post',...args]) }, put(...args) { globalThis.requests.push(['put',...args]) }, delete(...args) { globalThis.requests.push(['delete',...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { Page } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
const reactProps = el => el[Object.keys(el).find(k => k.startsWith('__reactProps$'))];
const switchTo = async value => act(async () => { const el = document.getElementById('admin-language'); el.value = value; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
const change = async (id, value) => act(async () => reactProps(document.getElementById(id)).onChange({ target: { value } }));

test('checkout fields language switching preserves stored content and scope/save workflow', async () => {
    globalThis.requests = []; let confirmMessage = ''; let confirmResult = false;
    window.confirm = message => { confirmMessage = message; return confirmResult; };
    const fields = [
        { id: 'name', type: 'builtin', label: 'Customer Name', required: true, placeholder: 'Original placeholder' },
        { id: 'phone', type: 'builtin', label: 'Phone', required: true },
        { id: 'address', type: 'builtin', label: 'Address', required: true },
        { id: 'choice', type: 'select', label: 'Custom question', required: true, options: ['First option', 'Second option'] },
    ];
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(Page, { globalFields: fields, initialPageId: 7, landingPages: [{ id: 7, title: 'User Campaign', checkout_fields_mode: 'global', checkout_fields: null }] })));
        await switchTo('bn'); assert.match(document.body.textContent, /এই পেজে গ্লোবাল ফিল্ড ব্যবহৃত হচ্ছে/); assert.match(document.body.textContent, /User Campaign/);
        assert.equal(document.querySelector('section input').disabled, true);
        await act(async () => document.querySelectorAll('input[type=radio]')[1].click());
        let sections = document.querySelectorAll('section'); const custom = sections[3];
        const label = custom.querySelector('input[type=text], input:not([type])'); const options = custom.querySelector('textarea');
        assert.equal(label.value, 'Custom question'); assert.equal(options.value, 'First option\nSecond option');
        await act(async () => reactProps(label).onChange({ target: { value: 'Unchanged custom label' } }));
        await act(async () => reactProps(options).onChange({ target: { value: 'New one\n New two ' } }));
        await switchTo('en'); assert.equal(label.value, 'Unchanged custom label'); assert.equal(options.value, 'New one\n New two ');
        await act(async () => document.querySelectorAll('input[type=radio]')[0].click());
        await act(async () => document.querySelectorAll('input[type=radio]')[1].click());
        assert.equal(document.querySelectorAll('section')[3].querySelector('textarea').value, 'New one\n New two ');
        await switchTo('bn');
        const scope = document.getElementById('checkout-scope');
        await act(async () => { scope.value = 'global'; scope.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(confirmMessage, /সংরক্ষণ না করা/); assert.equal(scope.value, '7');
        await act(async () => button('বর্তমান গ্লোবাল ফিল্ড কপি করুন').click()); assert.match(confirmMessage, /কাস্টম ফিল্ডের বদলে/);
        assert.equal(document.querySelectorAll('section')[3].querySelector('textarea').value, 'New one\n New two ');
        await act(async () => document.querySelector('[aria-label="Unchanged custom label উপরে নিন"]').click());
        await act(async () => button('পরিবর্তন সংরক্ষণ করুন').click());
        const [method, url, payload, callbacks] = requests.at(-1);
        assert.equal(method, 'post'); assert.equal(url, '/admin/checkout-fields'); assert.equal(payload.scope, 'page'); assert.equal(payload.landing_page_id, 7); assert.equal(payload.mode, 'custom');
        assert.deepEqual(payload.fields[2], { id: 'choice', type: 'select', label: 'Unchanged custom label', required: true, placeholder: null, options: ['New one', 'New two'] });
        assert.equal(payload.fields[0].label, 'Customer Name'); assert.equal(payload.fields[0].placeholder, 'Original placeholder');
        await act(async () => callbacks.onError({ fields: 'Server validation unchanged' })); await switchTo('en');
        assert.match(document.querySelector('[role=alert]').textContent, /Server validation unchanged/);
        await act(async () => { callbacks.onFinish(); callbacks.onSuccess(); });
        assert.deepEqual(fields[3].options, ['First option', 'Second option']);
        await act(async () => { scope.value = 'global'; scope.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(scope.value, 'global');
        await act(async () => button('Add field').click());
        await switchTo('bn'); assert.match(document.body.textContent, /নতুন ফিল্ড/);
        await act(async () => document.querySelector('[aria-label="নতুন ফিল্ড মুছুন"]').click());
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
