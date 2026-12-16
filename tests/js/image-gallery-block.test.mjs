import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const block = new URL('../../node_modules/.cache/gallery-test.mjs', import.meta.url);
const inspector = new URL('../../node_modules/.cache/gallery-inspector-test.mjs', import.meta.url);
const helper = new URL('../../node_modules/.cache/gallery-url-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/ImageGalleryBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(block) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/ImageGalleryInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspector) }),
    build({ entryPoints: ['resources/js/Builder/blocks/galleryImageUrl.ts'], bundle: true, format: 'esm', platform: 'node', packages: 'external', outfile: fileURLToPath(helper) }),
]);
const { ImageGalleryBlock } = await import(block.href); const { ImageGalleryInspector } = await import(inspector.href); const { safeGalleryImageUrl } = await import(helper.href); const h = React.createElement;
const item = (id, imageUrl, altText, caption = '', visible = true) => ({ id, imageUrl, altText, caption, visible });

test('gallery renders accessible ordered images and responsive controls safely', () => {
    for (const url of ['/media/a.jpg', 'https://example.com/a.jpg?x=1&y=2']) assert.equal(safeGalleryImageUrl(url), url);
    for (const url of ['#image', '//evil.com/a.jpg', '/\\evil', 'javascript:alert(1)', 'data:image/svg+xml,x', 'https://example.com:99999/x']) assert.equal(safeGalleryImageUrl(url), '');
    const props = { title: 'Gallery', description: 'Details', desktopColumns: '4', tabletColumns: '3', mobileColumns: '2', imageRatio: 'portrait', imageFit: 'contain', galleryGap: '24', galleryImages: [item('a', '/media/a.jpg', 'Front view', 'Front'), item('b', 'https://example.com/b.jpg', 'Side'), item('c', '/secret.jpg', 'Hidden', '', false), item('d', 'javascript:alert(1)', 'Bad')] };
    const html = renderToStaticMarkup(h(ImageGalleryBlock, { props }));
    assert.match(html, /src="\/media\/a.jpg" alt="Front view"/); assert.match(html, /<figcaption[^>]*>Front<\/figcaption>/);
    assert.match(html, /--gallery-mobile:2;--gallery-tablet:3;--gallery-desktop:4;--gallery-gap:24px/);
    assert.match(html, /aspect-ratio:3 \/ 4;object-fit:contain/); assert.ok(html.indexOf('/media/a.jpg') < html.indexOf('example.com/b.jpg'));
    assert.doesNotMatch(html, /secret.jpg|javascript:alert|alt="Bad"/);
    const unsafe = renderToStaticMarkup(h(ImageGalleryBlock, { props: { title: '<script>bad</script>', galleryImages: [item('x', '/x', '<img src=x>', '<script>oops</script>')] } }));
    assert.match(unsafe, /&lt;script&gt;bad/); assert.match(unsafe, /&lt;img src=x&gt;/); assert.doesNotMatch(unsafe, /<script>|<img src=x>/);
});

test('gallery inspector adds, reorders, hides and removes images', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let latest;
    function App() { const [props, setProps] = useState({ galleryImages: [] }); latest = props; return h(ImageGalleryInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) }); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App))); await act(async () => button('Images (').click());
        assert.ok(button('Choose images'));
        await act(async () => button('Add image').click()); await act(async () => button('Add image').click());
        const ids = latest.galleryImages.map(image => image.id); assert.equal(new Set(ids).size, 2);
        await act(async () => document.querySelector('[aria-label="Move image 2 up"]').click()); assert.deepEqual(latest.galleryImages.map(image => image.id), ids.reverse());
        const toggle = [...document.querySelectorAll('label')].find(label => label.textContent.includes('Show image 1')).querySelector('input');
        await act(async () => toggle.click()); assert.equal(latest.galleryImages[0].visible, false);
        await act(async () => document.querySelector('[aria-label="Remove image 1"]').click()); assert.equal(latest.galleryImages.length, 1);
        await act(async () => button('Layout').click());
        const mobile = document.querySelector('[aria-label="Mobile columns"]');
        await act(async () => { mobile.value = '2'; mobile.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(latest.mobileColumns, '2');
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});

test('gallery multi-picker adds selected media with alt text and enforces capacity', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: [
        { key: 'a', name: 'First', alt_text: 'Front view', url: '/media/a.jpg', thumb_url: '/media/a.jpg', source: 'library', source_label: 'Library' },
        { key: 'b', name: 'Second', alt_text: 'Back view', url: '/media/b.jpg', thumb_url: '/media/b.jpg', source: 'library', source_label: 'Library' },
    ], current_page: 1, last_page: 1, total: 2 }) });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let latest;
    function App() { const [props, setProps] = useState({ galleryImages: Array.from({ length: 23 }, (_, i) => item(`id${i}`, `/media/${i}.jpg`, '')) }); latest = props; return h(ImageGalleryInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) }); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App))); await act(async () => button('Images (').click());
        await act(async () => button('Choose images').click());
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
        await act(async () => document.querySelector('button[title="Front view"]').click());
        await act(async () => document.querySelector('button[title="Back view"]').click());
        await act(async () => button('Add Selected').click());
        assert.equal(latest.galleryImages.length, 24); assert.equal(latest.galleryImages[23].imageUrl, '/media/a.jpg'); assert.equal(latest.galleryImages[23].altText, 'Front view');
        assert.equal(button('Add image').disabled, true); assert.match(document.querySelector('[role=status]').textContent, /1 selected images/);
    } finally { await act(async () => root.unmount()); globalThis.fetch = originalFetch; dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
