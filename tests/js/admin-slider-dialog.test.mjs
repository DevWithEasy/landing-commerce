import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React,{act} from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out=resolve('node_modules/.cache/admin-slider-dialog.mjs');
await build({stdin:{contents:`export { default as Page } from './resources/js/Pages/Admin/Sliders/Index'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`,resolveDir:resolve('.'),loader:'tsx'},bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',alias:{'@':resolve('resources/js')},outfile:out,plugins:[{name:'stubs',setup(build){build.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));build.onResolve({filter:/^@\/Layouts\/AdminLayout$/},()=>({path:'layout',namespace:'stub'}));build.onLoad({filter:/.*/,namespace:'stub'},args=>({loader:'jsx',resolveDir:resolve('.'),contents:args.path==='layout'?`import React from 'react';export const AdminLayout=({children})=><main>{children}</main>;`:`import React from 'react';export const Head=()=>null;export const Link=({children,href})=><a href={href}>{children}</a>;export const router={post(){},get(){},delete(){}};`}));}}]});
const {Page,setAdminLanguage}=await import(`file://${out}`);
test('slider editor retains form data and manages focus while the media picker is nested',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/admin/sliders'});Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
 const oldFetch=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>({data:[],last_page:1,total:0})});
 const {createRoot}=await import('react-dom/client');const root=createRoot(document.getElementById('root'));
 const hero={badge_text:'',title:'Merchant hero',description:'',primary_button_text:'',primary_button_url:'',secondary_button_text:'',secondary_button_url:'',card_title:'',card_subtitle:'',image_url:null};const promo={enabled:false,seasonal:{badge:'',title:'',subtitle:'',button_text:'',button_url:'',image_url:null},combo:{title:'',subtitle:'',button_text:'',button_url:'',badge_label:'',badge_value:'',image_url:null}};
 try{await act(async()=>root.render(React.createElement(Page,{sliders:{data:[],total:0,per_page:15,links:[]},defaultHero:hero,promoBanners:promo,filters:{}})));
 const opener=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Add New Slide'));opener.focus();await act(async()=>opener.click());
 const dialog=document.querySelector('[aria-labelledby="slider-create-heading"]');assert.ok(dialog);const input=dialog.querySelector('#slider-create-title');assert.equal(dialog.querySelector('label[for="slider-create-title"]').textContent.trim(),'Slide Title*');
 const reactProps=el=>el[Object.keys(el).find(k=>k.startsWith('__reactProps$'))];await act(async()=>reactProps(input).onChange({target:{value:'My sale'}}));await act(async()=>setAdminLanguage('bn'));assert.equal(input.value,'My sale');
 const media=[...dialog.querySelectorAll('button')].find(x=>x.textContent.trim()==='মিডিয়া');media.focus();await act(async()=>media.click());await act(async()=>{await new Promise(r=>setTimeout(r,20))});
 assert.equal(document.querySelectorAll('[role=dialog]').length,2);await act(async()=>document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(document.querySelectorAll('[role=dialog]').length,1);assert.equal(document.activeElement,media);assert.equal(input.value,'My sale');
 await act(async()=>document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(document.querySelector('[role=dialog]'),null);assert.equal(document.activeElement,opener);
 }finally{globalThis.fetch=oldFetch;await act(async()=>{setAdminLanguage('en');root.unmount();});dom.window.close();}
});
