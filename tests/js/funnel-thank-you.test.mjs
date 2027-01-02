import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/funnel-thank-you-test.mjs', import.meta.url));
const dom = new JSDOM('<div id="root"></div>', {url:'https://example.test/checkout/thank-you/ORD-1'});
Object.assign(globalThis, {window:dom.window, document:dom.window.document, HTMLElement:dom.window.HTMLElement, Element:dom.window.Element, Node:dom.window.Node, IS_REACT_ACT_ENVIRONMENT:true});
await build({stdin:{contents:`export {default as Page} from './resources/js/Pages/Checkout/ThankYou';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'stubs',setup(b){
 b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));
 b.onResolve({filter:/^@\/Layouts\/StorefrontLayout$/},()=>({path:'layout',namespace:'stub'}));
 b.onResolve({filter:/^@\/Shared\/Tracking$/},()=>({path:'tracking',namespace:'stub'}));
 b.onLoad({filter:/.*/,namespace:'stub'},a=>({loader:'jsx',resolveDir:rootDir,contents:{inertia:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const Head=()=>null;export const router={post(){}};`,layout:`import React from 'react';export const StorefrontLayout=({children})=><main>{children}</main>;`,tracking:`export const trackContact=()=>{};export const trackPurchase=()=>{};`}[a.path]}));
}}]});
const { Page } = await import(new URL('../../node_modules/.cache/funnel-thank-you-test.mjs',import.meta.url).href);
const {createRoot} = await import('react-dom/client');
const order = {id:1,order_number:'ORD-1',customer_name:'Test',customer_phone:'01700000000',delivery_address:'Address',district:'Dhaka',upazila:null,items:[],subtotal:'100.00',shipping_fee:'0.00',discount:'0.00',total:'100.00'};
test('thank you overrides render as text and WhatsApp prefix is safely encoded; defaults remain',async()=>{
 const root=createRoot(document.getElementById('root'));
 try {
  await act(async()=>root.render(React.createElement(Page,{order,merchantWhatsapp:'01712345678',thankYouOverride:{custom_title:'<img src=x>',custom_message:'Instructions',whatsapp_button_text:'Confirm order',whatsapp_message_prefix:'Hello & welcome'}})));
  assert.equal(document.querySelector('h1').textContent,'<img src=x>');assert.equal(document.querySelector('h1 img'),null);
  assert.match(document.body.textContent,/Instructions/);const link=[...document.querySelectorAll('a')].find(el=>el.textContent.includes('Confirm order'));
  assert.ok(link);assert.ok(link.href.startsWith('https://wa.me/8801712345678?text='));assert.match(decodeURIComponent(link.href),/Hello & welcome #ORD-1/);
  await act(async()=>root.render(React.createElement(Page,{order,merchantWhatsapp:'01712345678',thankYouOverride:null})));
  assert.match(document.querySelector('h1').textContent,/ধন্যবাদ, Test/);assert.match(document.body.textContent,/হোয়াটসঅ্যাপে অর্ডার সম্পর্কে জানুন/);
  await act(async()=>root.render(React.createElement(Page,{order:{...order,payment_method:'bkash'},merchantWhatsapp:null,thankYouOverride:null})));
  assert.match(document.body.textContent,/BKASH — পেমেন্ট যাচাই সাপেক্ষে/);
 } finally {await act(async()=>root.unmount());dom.window.close();}
});
