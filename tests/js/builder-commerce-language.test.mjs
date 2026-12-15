import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/builder-commerce-language.mjs');
await build({stdin:{contents:`export { ProductSelectorBlockInspector, ProductsBlockInspector } from './resources/js/Builder/components/inspector/CommerceInspectors'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir:resolve('.'),loader:'ts'},bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',alias:{'@':resolve('resources/js')},outfile:out});
const {ProductSelectorBlockInspector,ProductsBlockInspector,setAdminLanguage} = await import(`file://${out}`); const h=React.createElement;
test('product controls translate without modifying product selection, data, or open sections',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/admin/builder'}); Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true});
 const {createRoot}=await import('react-dom/client'); const root=createRoot(document.getElementById('root')); let current;
 function App(){const [state,setState]=useState([{productId:7,productIds:[7],orderButtonText:'My order'}, {source:'all',title:'My collection'}]);current=state;const change=i=>(key,value)=>setState(prev=>prev.map((item,j)=>i===j?{...item,[key]:value}:item));const products=[{id:7,title:'My product'}];return h(React.Fragment,null,h(ProductSelectorBlockInspector,{props:state[0],products,onChange:change(0)}),h(ProductsBlockInspector,{props:state[1],products,onChange:change(1)}));}
 try{await act(async()=>root.render(h(App))); const before=JSON.stringify(current); await act(async()=>setAdminLanguage('bn'));assert.equal(JSON.stringify(current),before);assert.match(document.body.textContent,/প্রধান পণ্য/);assert.match(document.body.textContent,/My product/);assert.equal(document.querySelector('[aria-label="উৎস"]').value,'all');await act(async()=>{const el=document.querySelector('[aria-label="উৎস"]');el.value='on_sale';el.dispatchEvent(new dom.window.Event('change',{bubbles:true}));});assert.equal(current[1].source,'on_sale');await act(async()=>setAdminLanguage('en'));assert.equal(document.querySelector('[aria-label="Source"]').value,'on_sale');}finally{await act(async()=>{setAdminLanguage('en');root.unmount();});dom.window.close();}
});
