import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/media' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, FormData: dom.window.FormData, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/media-language-test.mjs');
await build({ stdin: { contents: `export { default as MediaIndex } from './resources/js/Pages/Admin/Media/Index';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(['post', ...args]) }, get(...args) { globalThis.requests.push(['get', ...args]) }, delete(...args) { globalThis.requests.push(['delete', ...args]) } }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:'super_admin'}},flash:{},errors:{}}});` })); } }] });
const { MediaIndex } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const item = { key: 'library:7', source: 'library', media_type: 'library', name: 'Product Photo', source_label: 'Media Library', url: 'https://example.test/photo.png', thumb_url: 'https://example.test/photo.png', is_primary: true, created_at: '2026-01-02T12:00:00Z' };
const page = { media: { data: [item, { ...item, key: 'library:8', name: 'Second Photo' }], total: 2, per_page: 15, from: 1, to: 1, links: [], current_page: 1 }, stats: { total: 1, product: 0, gallery: 0, combo: 0, library: 1 } };

test('media language updates errors and selection, preserving uploads, copy and delete payloads', async () => {
    globalThis.requests = []; let copied = '';
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (value) => { copied = value; } } } });
    const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(MediaIndex, page)));
        assert.match(document.body.textContent, /Media Library/);
        const input = document.querySelector('input[type=file]');
        const triggerFile = (files) => reactProps(input).onChange({ target: { files, value: '' } });
        await act(async () => triggerFile([new dom.window.File(['x'], 'bad.txt', { type: 'text/plain' })]));
        assert.match(document.querySelector('[role=alert]').textContent, /Only JPEG/);
        const language = document.getElementById('admin-language');
        await act(async () => { language.value = 'bn'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.querySelector('[role=alert]').textContent, /শুধু JPEG/);
        const tooMany = Array.from({ length: 21 }, () => new dom.window.File(['a'], 'valid.png', { type: 'image/png' }));
        await act(async () => triggerFile(tooMany)); assert.match(document.querySelector('[role=alert]').textContent, /২০টি/);
        const large = new dom.window.File([new Uint8Array(10 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' });
        await act(async () => triggerFile([large])); assert.match(document.querySelector('[role=alert]').textContent, /large.png/);
        assert.match(document.body.textContent, /মিডিয়া লাইব্রেরি/);
        assert.doesNotMatch(document.body.textContent, /photo\.png|Product Photo/);
        await act(async () => triggerFile([new dom.window.File(['a'], 'valid.png', { type: 'image/png' })]));
        assert.equal(requests[0][0], 'post'); assert.equal(requests[0][1], '/admin/media');
        assert.equal(requests[0][2].get('images[]').name, 'valid.png');
        await act(async () => requests[0][3].onFinish());
        await act(async () => document.querySelector('[aria-label="বিস্তারিত দেখুন: Product Photo"]').click());
        const details = document.querySelector('[role=dialog]');
        assert.match(details.textContent, /Product Photo/); assert.equal(details.querySelector('input').value, item.url);
        await act(async () => button('লিংক কপি করুন').click()); assert.equal(copied, item.url);
        await act(async () => details.querySelector('[aria-label="পরের ছবি"]').click());
        assert.match(document.querySelector('[role=dialog]').textContent, /Second Photo/);
        await act(async () => button('এই ছবি মুছুন').click());
        assert.match([...document.querySelectorAll('[role=dialog]')].at(-1).textContent, /১টি ছবি মুছবেন/);
        await act(async () => [...[...document.querySelectorAll('[role=dialog]')].at(-1).querySelectorAll('button')].at(-1).click());
        assert.deepEqual(requests.at(-1)[2].data, { items: ['library:8'] });
        await act(async () => { requests.at(-1)[2].onSuccess(); requests.at(-1)[2].onFinish(); });
        assert.equal(document.querySelector('[role=dialog]'), null);
        await act(async () => document.querySelector('[aria-label="বাছুন Product Photo"]').click());
        assert.match(document.body.textContent, /১টি নির্বাচিত/);
        await act(async () => button('নির্বাচিত ছবি মুছুন').click());
        assert.match(document.querySelector('[role=dialog]').textContent, /১টি ছবি মুছবেন/);
        await act(async () => { language.value = 'en'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.querySelector('[role=dialog]').textContent, /Delete 1 image/);
        await act(async () => button('Delete Permanently').click());
        assert.equal(requests.at(-1)[1], '/admin/media'); assert.deepEqual(requests.at(-1)[2].data, { items: [item.key] });
        await act(async () => requests.at(-1)[2].onSuccess());
        await act(async () => root.render(React.createElement(MediaIndex, { ...page, media: { ...page.media, data: [], total: 0 } })));
        assert.match(document.body.textContent, /No media yet/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
