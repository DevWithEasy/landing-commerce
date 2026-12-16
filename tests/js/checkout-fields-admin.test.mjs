import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const output = new URL('../../node_modules/.cache/checkout-fields-admin-test.mjs', import.meta.url);
await build({
    entryPoints: [fileURLToPath(new URL('../../resources/js/Pages/Admin/CheckoutFields/Index.tsx', import.meta.url))],
    alias: { '@': fileURLToPath(new URL('../../resources/js', import.meta.url)) },
    bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(output),
    plugins: [{ name: 'test-shell', setup(build) {
        build.onResolve({ filter: /^(@inertiajs\/react|@\/Layouts\/AdminLayout)$/ }, (args) => ({ path: args.path, namespace: 'test-shell' }));
        build.onLoad({ filter: /.*/, namespace: 'test-shell' }, (args) => ({ loader: 'js', resolveDir: process.cwd(), contents: args.path === '@inertiajs/react'
            ? "export const Head = () => null; export const router = { post: (...args) => globalThis.__checkoutPost(...args) };"
            : "import React from 'react'; export const AdminLayout = ({children}) => React.createElement('div', null, children);" }));
    }}],
});
const { default: Settings } = await import(output.href);
const h = React.createElement;
const defaults = [
    { id: 'name', type: 'builtin', label: 'Name', required: true },
    { id: 'phone', type: 'builtin', label: 'Phone', required: true },
    { id: 'address', type: 'builtin', label: 'Address', required: true },
];

test('page custom mode copies global fields, adds and reorders fields, and saves page scope', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    let posted;
    globalThis.__checkoutPost = (url, data, opts) => { posted = { url, data }; opts.onSuccess(); opts.onFinish(); };
    const container = document.getElementById('root');
    const root = createRoot(container);
    const byText = (name) => [...container.querySelectorAll('button')].find((el) => el.textContent.trim() === name);
    try {
        await act(async () => root.render(h(Settings, { globalFields: defaults, initialPageId: 7, landingPages: [{ id: 7, title: 'Campaign', checkout_fields_mode: 'global', checkout_fields: null }] })));
        assert.match(container.textContent, /uses global fields/);
        const radios = container.querySelectorAll('input[type=radio]');
        await act(async () => radios[1].click());
        assert.equal(container.querySelectorAll('section').length, 3);
        await act(async () => byText('Add field').click());
        assert.equal(container.querySelectorAll('section').length, 4);
        await act(async () => container.querySelector('button[aria-label="Move  up"]').click());
        await act(async () => byText('Save changes').click());
        assert.equal(posted.url, '/admin/checkout-fields');
        assert.equal(posted.data.scope, 'page');
        assert.equal(posted.data.landing_page_id, 7);
        assert.equal(posted.data.mode, 'custom');
        assert.equal(posted.data.fields.length, 4);
        assert.equal(posted.data.fields[2].type, 'text');
        assert.deepEqual(defaults.map((field) => field.id), ['name', 'phone', 'address']);
    } finally {
        await act(async () => root.unmount()); dom.window.close();
        delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; delete globalThis.__checkoutPost;
    }
});
