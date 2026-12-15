import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/admin-tracking-dialog.mjs');
await build({ stdin: { contents: `export { default as Page } from './resources/js/Pages/Admin/Tracking/Index'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out, plugins: [{ name:'stubs',setup(build) {
    build.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));
    build.onResolve({filter:/^@\/Layouts\/AdminLayout$/},()=>({path:'layout',namespace:'stub'}));
    build.onLoad({filter:/.*/,namespace:'stub'},args=>({loader:'jsx',resolveDir:resolve('.'),contents:args.path==='layout'?`import React from 'react'; export const AdminLayout=({children})=><main>{children}</main>;`:`import React from 'react'; export const Head=()=>null; export const router={post(){}}; export function useForm(initial){const [data,set]=React.useState(initial);return {data,setData:(key,value)=>set(p=>({...p,[key]:value})),post(){},processing:false,errors:{}};}`}));
} }] });
const { Page, setAdminLanguage } = await import(`file://${out}`);
test('tracking override dialog keeps page and IDs while language and keyboard focus change', async () => {
    const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/admin/tracking'}); Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
    const { createRoot }=await import('react-dom/client');const root=createRoot(document.getElementById('root'));
    const settings={meta_pixel:{enabled:true,pixel_id:'12345678'},ga4:{enabled:false,measurement_id:''},google_ads:{enabled:false,conversion_id:'',conversion_label:''},tiktok_pixel:{enabled:false,pixel_id:''},gtm:{enabled:false,container_id:''},target_mode:'all',target_page_ids:[]};
    const page={id:7,title:'Merchant Landing',slug:'merchant-page',status:'published',override_global:true,tracking_settings:{override_global:true,meta_pixel:{enabled:true,pixel_id:'987654321',test_event_code:''}}};
    const byText=text=>[...document.querySelectorAll('button')].find(el=>el.textContent.includes(text));
    try {
        await act(async()=>root.render(React.createElement(Page,{settings,landingPages:[page]})));
        assert.ok(document.querySelector('[aria-label="Enable Meta Pixel"]'));
        await act(async()=>byText('Landing Page Overrides').click()); const opener=byText('Edit Overrides');opener.focus();await act(async()=>opener.click());
        const dialog=document.querySelector('[role=dialog][aria-labelledby="tracking-override-heading"]');assert.ok(dialog);assert.equal(document.activeElement.getAttribute('aria-label'),'Close');
        const input=[...dialog.querySelectorAll('input')].find(el=>el.value==='987654321');assert.ok(input);
        await act(async()=>setAdminLanguage('bn'));assert.equal(input.value,'987654321');assert.match(dialog.textContent,/Merchant Landing/);assert.match(dialog.textContent,/merchant-page/);assert.ok(dialog.querySelector('[aria-label="Meta Pixel Override চালু করুন"]'));
        await act(async()=>document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(document.querySelector('[role=dialog]'),null);assert.equal(document.activeElement,opener);
    } finally {await act(async()=>{setAdminLanguage('en');root.unmount();});dom.window.close();}
});
