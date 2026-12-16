import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/admin-policy-language.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/PolicyPages/Index'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out, plugins: [{ name: 'stubs', setup(build) {
    build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
    build.onResolve({ filter: /^@\/Layouts\/AdminLayout$/ }, () => ({ path: 'layout', namespace: 'stub' }));
    build.onLoad({ filter: /.*/, namespace: 'stub' }, args => ({ loader: 'jsx', resolveDir: resolve('.'), contents: args.path === 'layout' ? `import React from 'react'; export const AdminLayout = ({children,actions,title}) => <main><h1>{title}</h1>{actions}{children}</main>;` : `import React from 'react'; export const Head=()=>null; export const Link=({children,href})=><a href={href}>{children}</a>; export const router={get(){},post(){},put(...args){globalThis.policyRequest=args},delete(){}};` }));
} }] });
const { Page, setAdminLanguage } = await import(`file://${out}`);
test('policy edit UI switches language without translating stored page content', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/pages' });
    Object.assign(globalThis, {window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const policy = {id:7,title:'Merchant Policy',slug:'merchant-policy',content:'<p>Actual merchant terms</p>',is_published:true,is_protected:false};
    const props = {pages:{data:[policy],from:1,to:1,total:1,links:[]},filters:{search:''}};
    try {
        await act(async () => root.render(React.createElement(Page,props)));
        const opener = document.querySelector('[title="Edit page"]'); opener.focus();
        await act(async () => opener.click());
        const dialog = document.querySelector('[role=dialog][aria-labelledby=policy-edit-heading]'); assert.ok(dialog);
        assert.equal(document.activeElement.getAttribute('aria-label'), 'Close');
        await act(async () => document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Tab',shiftKey:true,bubbles:true})));
        assert.equal(document.activeElement.textContent.trim(), 'Update Page');
        const inputs = [...document.querySelectorAll('input[type=text]')]; const title = inputs.find(el => el.value === 'Merchant Policy');
        assert.ok(title); assert.match(document.body.textContent, /Actual merchant terms/);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(title.value,'Merchant Policy'); assert.match(document.body.textContent,/নীতিমালা পেজ সম্পাদনা/); assert.match(document.body.textContent,/Actual merchant terms/); assert.match(document.body.textContent,/\/pages\/merchant-policy/);
        const form=title.closest('form'); const handler=form[Object.keys(form).find(k=>k.startsWith('__reactProps$'))].onSubmit;
        await act(async () => handler({preventDefault(){}}));
        assert.equal(globalThis.policyRequest[0],'/admin/pages/7'); assert.equal(globalThis.policyRequest[1].content,'<p>Actual merchant terms</p>'); assert.equal(globalThis.policyRequest[1].slug,'merchant-policy');
        await act(async () => { globalThis.policyRequest[2].onFinish(); setAdminLanguage('en'); });
        await act(async () => document.activeElement.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape',bubbles:true})));
        assert.equal(document.querySelector('[role=dialog]'), null); assert.equal(document.activeElement, opener);
        await act(async () => document.querySelector('[title="Delete page"]').click());
        assert.ok(document.querySelector('[role=dialog][aria-labelledby=policy-delete-heading]'));
        await act(async () => setAdminLanguage('bn')); assert.match(document.querySelector('[role=dialog]').textContent,/Merchant Policy/);
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape',bubbles:true})));
        assert.equal(document.querySelector('[role=dialog]'), null);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
