import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const outfile = resolve('node_modules/.cache/builder-media-language.mjs');
await build({ stdin: { contents: `export { MediaField, MediaLibraryAddButton } from './resources/js/Builder/components/MediaPickerModal'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile });
const { MediaField, MediaLibraryAddButton, setAdminLanguage } = await import(`file://${outfile}`);
const h = React.createElement;
const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);

test('builder media fields localize picker without losing selection or changing its URL', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const oldFetch = globalThis.fetch;
    const item = { key: 'library:1', name: 'Merchant File', url: 'https://example.test/photo.png', thumb_url: 'https://example.test/photo.png', source: 'library', source_label: 'My photo' };
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [item], current_page: 1, last_page: 1, total: 1 }) });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let value = '', selected = [];
    function App() { const [url, setUrl] = useState(''); value = url; return h(React.Fragment, null, h(MediaField, { label: 'Photo', value: url, onChange: setUrl }), h(MediaLibraryAddButton, { onSelect: items => { selected = items; } })); }
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Media Library').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        let dialog = document.querySelector('[role=dialog]');
        await act(async () => dialog.querySelector('[title="Merchant File"]').click());
        await act(async () => setAdminLanguage('bn'));
        dialog = document.querySelector('[role=dialog]'); assert.match(dialog.textContent, /১টি ছবি বাছাই করা হয়েছে/); assert.equal(value, '');
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('ছবি ব্যবহার করুন')).click());
        assert.equal(value, item.url);
        await act(async () => button('লাইব্রেরি থেকে যোগ করুন').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        dialog = document.querySelector('[role=dialog]'); await act(async () => dialog.querySelector('[title="Merchant File"]').click());
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('নির্বাচিত ছবি যোগ করুন')).click());
        assert.deepEqual(selected, [item]); assert.equal(value, item.url);
    } finally { globalThis.fetch = oldFetch; await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
