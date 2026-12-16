import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products/create' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
URL.createObjectURL = () => 'blob:preview';
const outfile = resolve('node_modules/.cache/product-image-language-test.mjs');
await build({ stdin: { contents: `export { ImageUploader } from './resources/js/Shared/ImageUploader';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile });
const { ImageUploader } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const h = React.createElement;
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const item = { key: 'library:1', name: 'Selected File', url: 'https://example.test/photo.png', thumb_url: 'https://example.test/photo.png', file_path: 'media/photo.png', source: 'library', source_label: 'Media Library' };
const existingImages = [{ id: 5, url: 'https://example.test/existing.png', thumb_url: 'https://example.test/existing.png', is_primary: false, alt_text: 'Existing' }];

test('translated uploader preserves image and picker state and callbacks while switching language', async () => {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [item], current_page: 1, last_page: 1, total: 1 }) });
    const calls = []; const root = createRoot(document.getElementById('root'));
    function Harness() {
        const [language, setLanguage] = useState('en'); const [featured, setFeatured] = useState(null);
        const [featuredLibrary, setFeaturedLibrary] = useState(null); const [files, setFiles] = useState([]); const [library, setLibrary] = useState([]);
        return h(React.Fragment, null,
            h('button', { onClick: () => setLanguage(v => v === 'en' ? 'bn' : 'en') }, 'Switch language'),
            h(ImageUploader, { language, existingImages, featuredFile: featured, featuredLibraryItem: featuredLibrary, newFiles: files, galleryLibraryItems: library,
                onFeaturedFileChange: setFeatured, onFeaturedLibrarySelect: setFeaturedLibrary,
                onFilesSelected: newFiles => setFiles(current => [...current, ...newFiles]), onRemoveNewFile: i => setFiles(current => current.filter((_, index) => index !== i)),
                onGalleryLibraryAdd: items => setLibrary(current => [...current, ...items]), onRemoveGalleryLibraryItem: i => setLibrary(current => current.filter((_, index) => index !== i)),
                onDeleteExistingImage: image => calls.push(['delete', image.id]), onSetPrimaryExistingImage: image => calls.push(['primary', image.id]) }));
    }
    try {
        await act(async () => root.render(h(Harness)));
        assert.match(document.body.textContent, /Product Image \(one primary image\)/);
        const [primaryInput, galleryInput] = document.querySelectorAll('input[type=file]');
        const file = new dom.window.File(['x'], 'upload.png', { type: 'image/png' });
        await act(async () => reactProps(primaryInput).onChange({ target: { files: [file], value: '' } }));
        await act(async () => reactProps(galleryInput).onChange({ target: { files: [file, new dom.window.File(['x'], 'bad.txt', { type: 'text/plain' })], value: '' } }));
        assert.match(document.body.textContent, /Selected Gallery Images to Save \(1\)/);
        await act(async () => button('Switch language').click());
        assert.match(document.body.textContent, /পণ্যের মূল ছবি/); assert.match(document.body.textContent, /upload.png/);
        assert.match(document.body.textContent, /সংরক্ষণের জন্য বাছাই করা ছবি \(১\)/);
        await act(async () => document.querySelector('[aria-label="পণ্যের প্রধান ছবি করুন"]').click());
        await act(async () => document.querySelector('[aria-label="ছবি মুছুন"]').click());
        assert.deepEqual(calls, [['primary', 5], ['delete', 5]]);
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === 'মিডিয়া লাইব্রেরি থেকে বাছুন').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        let dialog = document.querySelector('[role=dialog]'); assert.ok(dialog); assert.match(dialog.textContent, /পণ্যের প্রধান ছবি বাছুন/);
        await act(async () => dialog.querySelector('[title="Selected File"]').click());
        await act(async () => button('Switch language').click());
        dialog = document.querySelector('[role=dialog]'); assert.match(dialog.textContent, /1 image selected/);
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('Use Image')).click());
        assert.match(document.body.textContent, /Selected File/); assert.equal(document.querySelector('[role=dialog]'), null);
        assert.match(document.body.textContent, /Selected Gallery Images to Save \(1\)/);
        await act(async () => document.querySelector('[aria-label="Remove"]').click());
        assert.doesNotMatch(document.body.textContent, /Selected Gallery Images to Save/);
        await act(async () => [...document.querySelectorAll('button')].filter(el => el.textContent.trim() === 'Select from Gallery').at(-1).click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        dialog = document.querySelector('[role=dialog]'); await act(async () => dialog.querySelector('[title="Selected File"]').click());
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('Add Selected')).click());
        assert.match(document.body.textContent, /Selected Gallery Images to Save \(1\)/);
        await act(async () => document.querySelector('[aria-label="Remove"]').click());
        assert.doesNotMatch(document.body.textContent, /Selected Gallery Images to Save/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
