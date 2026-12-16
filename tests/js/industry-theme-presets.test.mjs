import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dom = new JSDOM('<div id="root"></div>', { url:'https://example.test/admin/appearance/presets' });
Object.assign(globalThis, { window:dom.window, document:dom.window.document, HTMLElement:dom.window.HTMLElement, Element:dom.window.Element, Node:dom.window.Node, IS_REACT_ACT_ENVIRONMENT:true });
const outfile = resolve(rootDir,'node_modules/.cache/industry-theme-presets-test.mjs');
await build({stdin:{contents:`export { default as Page } from './resources/js/Pages/Admin/Appearance/Presets';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'inertia-stub',setup(build){build.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));build.onLoad({filter:/.*/,namespace:'stub'},()=>({loader:'jsx',resolveDir:rootDir,contents:`import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(args); } }; export const usePage = () => ({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});`}));}}]});
const {Page} = await import(new URL('../../node_modules/.cache/industry-theme-presets-test.mjs', import.meta.url).href);
const {createRoot} = await import('react-dom/client');
const props={presets:[{id:'silicon_pc',name:{en:'Silicon',bn:'সিলিকন'},tagline:{en:'Computers',bn:'কম্পিউটার'},best_for:{en:['PC'],bn:['পিসি']},swatch_colors:['#123456']}],activePreset:'silicon_pc',canUndo:true,currentStoreName:'Merchant',currentLogoUrl:''};
const button = text => [...document.querySelectorAll('button')].find(el=>el.textContent.trim()===text);
const click = async el => { assert.ok(el); await act(async()=>el.click()); };
test('preset selection confirms, posts, displays errors and supports bilingual undo',async()=>{
    globalThis.requests=[];const root=createRoot(document.getElementById('root'));
    try {
        await act(async()=>root.render(React.createElement(Page,props)));
        assert.match(document.body.textContent,/Merchant/); assert.match(document.body.textContent,/Active/);
        await click(button('Apply Theme')); assert.ok(document.querySelector('[role=dialog]'));
        await act(async()=>document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
        assert.equal(document.querySelector('[role=dialog]'),null);
        await click(button('Apply Theme')); await click([...document.querySelectorAll('[role=dialog] button')].find(el=>el.textContent==='Apply Theme'));
        assert.deepEqual(requests[0].slice(0,2),['/admin/appearance/presets/apply',{preset_id:'silicon_pc'}]);
        await act(async()=>{requests[0][2].onError({preset_id:'Invalid preset'});requests[0][2].onFinish();});
        assert.match(document.querySelector('[role=alert]').textContent,/Invalid preset/); await click(button('Cancel'));
        await act(async()=>{const el=document.getElementById('admin-language');el.value='bn';el.dispatchEvent(new dom.window.Event('change',{bubbles:true}));});
        assert.match(document.body.textContent,/সিলিকন/); await click(button('আগের থিমে ফিরে যান')); await click(button('ফিরিয়ে আনুন'));
        assert.deepEqual(requests[1].slice(0,2),['/admin/appearance/presets/undo',{}]);
        await act(async()=>{requests[1][2].onSuccess();requests[1][2].onFinish();}); assert.equal(document.querySelector('[role=dialog]'),null);
    } finally { await act(async()=>root.unmount());dom.window.close(); }
});
