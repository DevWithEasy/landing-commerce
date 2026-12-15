import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/builder-contact-gallery-language.mjs');
await build({ stdin: { contents: `export { BusinessContactInspector } from './resources/js/Builder/components/inspector/BusinessContactInspector'; export { ImageGalleryInspector } from './resources/js/Builder/components/inspector/ImageGalleryInspector'; export { FooterInspector } from './resources/js/Builder/components/inspector/FooterInspector'; export { SizeGuideInspector } from './resources/js/Builder/components/inspector/SizeGuideInspector'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { BLOCK_ELEMENT_STYLE_OPTIONS } from './resources/js/Builder/styleSystem'; export { styleLabel } from './resources/js/Builder/components/inspector/styleLabels';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out });
const { BusinessContactInspector, ImageGalleryInspector, SizeGuideInspector, FooterInspector, setAdminLanguage, BLOCK_ELEMENT_STYLE_OPTIONS, styleLabel } = await import(`file://${out}`);
const h = React.createElement;
test('all known inner element labels have a Bengali translation without changing keys', () => {
    for (const options of Object.values(BLOCK_ELEMENT_STYLE_OPTIONS)) for (const {label} of options) assert.notEqual(styleLabel(label, true), label, label);
    assert.equal(styleLabel('unrecognized merchant content', true), 'unrecognized merchant content');
});
test('contact and gallery switch language without rewriting content or closing sections', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [state, setState] = useState([{ title: 'My shop', phone: 'invalid', contactLinks: [{id: 'a', label: 'My link', url: 'https://example.com'}] }, {title: 'My gallery', galleryImages: [{id: 'i', imageUrl: '/test.jpg', altText: 'My alt', caption: 'My caption'}]}]); current = state; const change = i => (key, value) => setState(prev => prev.map((item, j) => i === j ? {...item, [key]: value} : item)); return h(React.Fragment, null, h(BusinessContactInspector, {props: state[0], onChange: change(0)}), h(ImageGalleryInspector, {props: state[1], onChange: change(1)})); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Contact details').click());
        await act(async () => button('Social links').click());
        await act(async () => button('Images (1/24)').click());
        assert.match(document.querySelector('[role=alert]').textContent, /valid phone/);
        const before = JSON.stringify(current);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.equal(document.querySelector('[aria-label="লিংক 1-এর নাম"]').value, 'My link');
        assert.equal(document.querySelector('[aria-label="ছবি 1-এর ক্যাপশন"]').value, 'My caption');
        assert.match(document.querySelector('[role=alert]').textContent, /সঠিক ফোন/);
        await act(async () => document.querySelector('[aria-label="ছবি 1 সরান"]').click());
        assert.equal(current[1].galleryImages.length, 0); assert.equal(current[0].contactLinks[0].label, 'My link');
        await act(async () => setAdminLanguage('en'));
        assert.ok(button('Social links'));
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});

test('size guide labels switch without altering measurements', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [props, setProps] = useState({title: 'Fit', sizeChart: {columns: [{id:'c', label:'Chest'}], rows: [{id:'r', cells:['42'], visible:true}]}}); current = props; return h(SizeGuideInspector, {props, onChange: (key, value) => setProps(prev => ({...prev, [key]: value}))}); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Size chart (1)').click());
        const before = JSON.stringify(current);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.equal(document.querySelector('[aria-label="সারি 1, কলাম 1: Chest"]').value, '42');
        await act(async () => document.querySelector('[aria-label="সাইজ সারি 1 সরান"]').click());
        assert.equal(current.sizeChart.rows.length, 0);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});

test('footer language switch preserves link groups and validation', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [props, setProps] = useState({brandName:'Merchant', groups:[{id:'g', title:'Policies', links:[{id:'l', label:'Returns', url:'javascript:bad'}]}]}); current = props; return h(FooterInspector, {props, onChange:(key,value) => setProps(prev => ({...prev, [key]:value}))}); }
    try {
        await act(async () => root.render(h(App)));
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.includes('Links & policies')).click());
        const before = JSON.stringify(current);
        assert.match(document.querySelector('[role=alert]').textContent, /safe URL/);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.equal(document.querySelector('[aria-label="গ্রুপ 1-এর লিংক 1-এর নাম"]').value, 'Returns');
        assert.match(document.querySelector('[role=alert]').textContent, /নিরাপদ URL/);
        await act(async () => document.querySelector('[aria-label="গ্রুপ 1-এর লিংক 1 সরান"]').click());
        assert.equal(current.groups[0].links.length, 0);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
