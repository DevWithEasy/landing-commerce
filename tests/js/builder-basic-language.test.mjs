import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/builder-basic-language.mjs');
await build({ stdin: { contents: `export { ContainerBlockInspector, GridBlockInspector, HeadingBlockInspector, ImageTextBlockInspector } from './resources/js/Builder/components/inspector/LayoutAndBasicInspectors'; export { StickyBarBlockInspector } from './resources/js/Builder/components/inspector/SocialAndMarketingInspectors'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out });
const { ContainerBlockInspector, GridBlockInspector, HeadingBlockInspector, ImageTextBlockInspector, StickyBarBlockInspector, setAdminLanguage } = await import(`file://${out}`);
const h = React.createElement;
test('basic block controls switch language without changing values, device or open sections', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [state, setState] = useState([{direction:'row'}, {columns:3, mobileColumns:2}, {text:'My heading'}, {title:'My product', imageUrl:'/photo.jpg', showButton:true}]); current = state; const change = i => (key,value) => setState(prev => prev.map((item,j) => i === j ? {...item, [key]:value} : item)); const common = {block:{id:'a', children:[]}, viewport:'mobile'}; return h(React.Fragment,null,h(ContainerBlockInspector,{...common,props:state[0],onChange:change(0)}),h(GridBlockInspector,{...common,props:state[1],onChange:change(1)}),h(HeadingBlockInspector,{...common,props:state[2],onChange:change(2)}),h(ImageTextBlockInspector,{...common,props:state[3],onChange:change(3)})); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === 'Layout').click());
        const before = JSON.stringify(current);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.equal(document.querySelector('[aria-label="শিরোনাম"]').value, 'My heading');
        assert.ok(document.querySelector('[aria-label="মোবাইলে ছবি"]'));
        assert.ok(document.querySelector('[aria-label="Columns (Mobile) স্লাইডার"]'));
        await act(async () => { const select = document.querySelector('[aria-label="মোবাইলে ছবি"]'); select.value = 'last'; select.dispatchEvent(new dom.window.Event('change', {bubbles:true})); });
        assert.equal(current[3].mobileImagePosition, 'last');
        await act(async () => setAdminLanguage('en'));
        assert.equal(document.querySelector('[aria-label="Image on mobile"]').value, 'last');
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});

test('sticky bar labels switch without modifying authored message and destination', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url:'https://example.test/admin/builder' });
    Object.assign(globalThis, {window:dom.window, document:dom.window.document, HTMLElement:dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT:true});
    const {createRoot} = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [props,setProps] = useState({message:'My special offer',buttonTarget:'#checkout',placement:'top'}); current = props; return h(StickyBarBlockInspector,{props,block:{id:'a'},viewport:'mobile',onChange:(key,value) => setProps(prev => ({...prev,[key]:value}))}); }
    try {
        await act(async () => root.render(h(App))); const before = JSON.stringify(current);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.equal(document.querySelector('[aria-label="বার্তার লেখা"]').value, 'My special offer');
        assert.equal(document.querySelector('[aria-label="স্ক্রিনে অবস্থান"]').value, 'top');
        await act(async () => setAdminLanguage('en'));
        assert.equal(document.querySelector('[aria-label="Screen Placement"]').value, 'top');
    } finally { await act(async () => {setAdminLanguage('en');root.unmount();});dom.window.close(); }
});
