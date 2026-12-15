import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/landing-pages' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/landing-pages-language-test.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/LandingPages/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,preserveScroll,preserveState,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { get(...args) { globalThis.requests.push(['get',...args]) }, post(...args) { globalThis.requests.push(['post',...args]) }, put(...args) { globalThis.requests.push(['put',...args]) }, delete(...args) { globalThis.requests.push(['delete',...args]) }, visit(...args) { globalThis.requests.push(['visit',...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { Page } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
const reactProps = el => el[Object.keys(el).find(k => k.startsWith('__reactProps$'))];
const switchTo = async value => act(async () => { const el = document.getElementById('admin-language'); el.value = value; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
const change = async (id, value) => act(async () => reactProps(document.getElementById(id)).onChange({ target: { value } }));

test('landing page list language keeps data, search, publish and deletion workflows intact', async () => {
    globalThis.requests = []; let confirmed = false; let confirmation = ''; let copied = '';
    window.confirm = message => { confirmation = message; return confirmed; };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: text => { copied = text; return Promise.resolve(); } } } });
    const page = { id: 7, title: 'Merchant Campaign', slug: 'my-campaign', product_id: 2, status: 'published', is_default: true, revisions_count: 2, updated_at: '2026-03-02T12:00:00Z', product: { id: 2, title: 'Merchant Product', regular_price: '1500.00', sale_price: '1200.00' } };
    const draft = { id: 8, title: 'Draft Campaign', slug: 'draft-abc', status: 'draft', is_default: false, revisions_count: 1, updated_at: '2026-03-02T12:00:00Z', product: null };
    const data = { landingPages: { data: [page, draft], from: 1, to: 2, total: 2, links: [{ label: '&laquo; Previous', url: null }, { label: '1', url: '/admin/landing-pages?page=1', active: true }, { label: '2', url: '/admin/landing-pages?page=2' }, { label: 'Next &raquo;', url: '/admin/landing-pages?page=2' }] }, filters: { search: '', status: '' }, products: [] };
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(Page, data)));
        const search = document.querySelector('[aria-label="Search landing pages"]');
        await act(async () => reactProps(search).onChange({ target: { value: 'my-campaign' } }));
        await switchTo('bn'); assert.equal(search.value, 'my-campaign');
        for (const text of ['Merchant Campaign', 'Merchant Product', '/p/my-campaign', '৳১২০০.০০', '২টি সংস্করণ']) assert.ok(document.body.textContent.includes(text));
        assert.ok(document.querySelector('nav[aria-label="পৃষ্ঠা নির্বাচন"]'));
        await act(async () => reactProps(search.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests.at(-1)[1], '/admin/landing-pages'); assert.equal(requests.at(-1)[2].search, 'my-campaign');
        await act(async () => button('খসড়া').click()); assert.equal(requests.at(-1)[2].status, 'draft'); assert.equal(requests.at(-1)[2].search, 'my-campaign');
        await act(async () => document.querySelector('[aria-label="পাবলিক URL কপি করুন: Merchant Campaign"]').click()); assert.equal(copied, 'https://example.test/p/my-campaign');
        await act(async () => document.querySelector('[aria-label="প্রকাশের জন্য বিল্ডার খুলুন: Draft Campaign"]').click());
        assert.equal(requests.at(-1)[0], 'visit'); assert.equal(requests.at(-1)[1], '/admin/landing-pages/8/builder');
        const before = requests.length;
        await act(async () => document.querySelector('[aria-label="প্রকাশনা বন্ধ করুন: Merchant Campaign"]').click());
        assert.match(confirmation, /প্রকাশনা বন্ধ/); assert.equal(requests.length, before);
        confirmed = true; await act(async () => document.querySelector('[aria-label="প্রকাশনা বন্ধ করুন: Merchant Campaign"]').click());
        assert.equal(requests.at(-1)[0], 'post'); assert.equal(requests.at(-1)[1], '/admin/landing-pages/7/unpublish');
        await act(async () => document.querySelector('[aria-label="ল্যান্ডিং পেজ মুছুন: Merchant Campaign"]').click());
        let dialog = document.querySelector('[aria-labelledby="landing-delete-title"]'); assert.match(dialog.textContent, /Merchant Campaign/); assert.match(dialog.textContent, /সংস্করণের ইতিহাস/);
        await switchTo('en'); dialog = document.querySelector('[aria-labelledby="landing-delete-title"]'); assert.match(dialog.textContent, /Delete Landing Page\?/);
        await act(async () => button('Delete Page').click()); assert.equal(requests.at(-1)[0], 'delete'); assert.equal(requests.at(-1)[1], '/admin/landing-pages/7');
        await act(async () => { requests.at(-1)[2].onSuccess(); requests.at(-1)[2].onFinish(); });
        assert.equal(document.querySelector('[aria-labelledby="landing-delete-title"]'), null);
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.navigator; }
});
