import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products/create' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
URL.createObjectURL = () => 'blob:preview';
const outfile = resolve('node_modules/.cache/product-combo-language-test.mjs');
await build({ stdin: { contents: `export { ComboOptionsEditor } from './resources/js/Shared/ComboOptionsEditor';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile });
const { ComboOptionsEditor } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const h = React.createElement;
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const item = { key: 'library:1', name: 'Photo', url: 'https://example.test/color.png', thumb_url: 'https://example.test/color.png', file_path: 'media/color.png', source: 'library', source_label: 'Media Library' };

test('combo translations preserve colors, image, custom sizes, stock and media picker selection', async () => {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [item], current_page: 1, last_page: 1, total: 1 }) });
    const root = createRoot(document.getElementById('root')); let snapshot;
    function Harness() {
        const [language, setLanguage] = useState('en'); const [colors, setColors] = useState([{ name: 'Navy', image_url: null, image_file: null }]);
        const [sizes, setSizes] = useState(['M']); const [stock, setStock] = useState(10); const [manage, setManage] = useState(true);
        snapshot = { colors, sizes, stock, manage };
        return h(React.Fragment, null, h('button', { onClick: () => setLanguage(v => v === 'en' ? 'bn' : 'en') }, 'Switch language'),
            h(ComboOptionsEditor, { language, comboPackSize: 3, colors, onChangeColors: setColors, sizes, onChangeSizes: setSizes,
                stockQuantity: stock, onChangeStockQuantity: setStock, manageStock: manage, onChangeManageStock: setManage }));
    }
    try {
        await act(async () => root.render(h(Harness)));
        assert.match(document.body.textContent, /Combo pack mode \(3 pieces\)/);
        const color = document.querySelector('input[placeholder^="e.g."]');
        await act(async () => reactProps(color).onChange({ target: { value: 'My Navy' } }));
        await act(async () => button('L').click()); assert.deepEqual(snapshot.sizes, ['M', 'L']);
        const custom = document.querySelector('[aria-label="Custom size"]');
        await act(async () => reactProps(custom).onChange({ target: { value: 'Custom XL' } }));
        await act(async () => button('Switch language').click());
        assert.equal(color.value, 'My Navy'); assert.equal(custom.value, 'Custom XL'); assert.match(document.body.textContent, /৩ পিস কম্বো/);
        await act(async () => button('সাইজ যোগ করুন').click()); assert.deepEqual(snapshot.sizes, ['M', 'L', 'Custom XL']);
        assert.equal(button('L').getAttribute('aria-pressed'), 'true');
        await act(async () => document.querySelector('[aria-label="সাইজ সরান: L"]').click()); assert.deepEqual(snapshot.sizes, ['M', 'Custom XL']);
        const stock = document.querySelector('input[type=number]'); await act(async () => reactProps(stock).onChange({ target: { value: '15' } })); assert.equal(snapshot.stock, 15);
        await act(async () => document.querySelector('input[type=checkbox]').click()); assert.equal(snapshot.manage, false); assert.equal(stock.disabled, true);
        const upload = document.querySelector('input[type=file]');
        const localFile = new dom.window.File(['x'], 'navy.png', { type: 'image/png' });
        await act(async () => reactProps(upload).onChange({ target: { files: [localFile] } }));
        assert.equal(snapshot.colors[0].image_file, localFile); assert.equal(snapshot.colors[0].image_url, 'blob:preview');
        await act(async () => button('মিডিয়া লাইব্রেরি').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 25)); });
        let dialog = document.querySelector('[role=dialog]'); assert.match(dialog.textContent, /রঙ #১-এর ছবি বাছুন/);
        await act(async () => dialog.querySelector('[title="Photo"]').click());
        await act(async () => button('Switch language').click());
        dialog = document.querySelector('[role=dialog]'); assert.match(dialog.textContent, /1 image selected/);
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('Use Image')).click());
        assert.equal(snapshot.colors[0].image_url, item.url); assert.equal(snapshot.colors[0].image_file, null); assert.equal(snapshot.colors[0].name, 'My Navy');
        await act(async () => document.querySelector('[aria-label="Remove photo: My Navy"]').click()); assert.equal(snapshot.colors[0].image_url, null);
        await act(async () => button('Add Color Option').click()); assert.equal(snapshot.colors.length, 2);
        await act(async () => document.querySelector('[aria-label="Remove color: 2"]').click()); assert.equal(snapshot.colors.length, 1);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
