import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', {url:'https://example.test/shop'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,CustomEvent:dom.window.CustomEvent,IS_REACT_ACT_ENVIRONMENT:true});
const outfile=fileURLToPath(new URL('../../node_modules/.cache/storefront-card-real-selection.mjs',import.meta.url));
await build({stdin:{contents:`export {ProductCard} from './resources/js/Shared/ProductCard';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'inertia',setup(b){b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({loader:'jsx',resolveDir:rootDir,contents:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const usePage=()=>({props:globalThis.pageProps});export const router={visit:(url)=>globalThis.visits.push(url),reload:()=>{}};`}));}}]});
const {ProductCard}=await import(new URL('../../node_modules/.cache/storefront-card-real-selection.mjs',import.meta.url).href);
const {createRoot}=await import('react-dom/client');
const colors={card_bg:'#fff',card_border:'#ddd',title_color:'#111',sale_price_color:'#e50',regular_price_color:'#777',badge_bg:'#f60',badge_text:'#fff',button_bg:'#f60',button_text:'#fff',secondary_button_bg:'#063',secondary_button_text:'#fff'};
const card={card_style:'bordered',image_aspect:'4/5',hover_zoom:true,border_radius:'xl',text_align:'left',desktop_columns:4,mobile_columns:2,show_discount_badge:true,show_stock_badge:true,show_category:false,show_wishlist:true,button_mode:'both',button_style:'solid',add_to_cart_label:'Add custom',order_now_label:'Buy custom',out_of_stock_label:'Stock Out',colors};
const v=(id,name)=>({id,name,sku:`SKU-${id}`,attributes:{},regular_price:1000,sale_price:800,stock_quantity:10,manage_stock:true,images:[]});
const product={id:1,title:'Example',slug:'example',regular_price:1000,sale_price:800,variants:[v(11,'Red'),v(12,'Blue')],images:[],combo_pack_size:1};
const click=async el=>{assert.ok(el);await act(async()=>el.click());};

test('real quick selector carries chosen variant, quantity, and combo selections into checkout; cart still posts',async()=>{
 globalThis.pageProps={storefrontProductCardConfigured:true,storefrontProductCard:card};globalThis.visits=[];const requests=[];
 const originalFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return {ok:true,json:async()=>({cart:{id:1}})};};
 const root=createRoot(document.getElementById('root'));
 try {
  await act(async()=>root.render(React.createElement(ProductCard,{product})));
  await click([...document.querySelectorAll('button')].find(x=>x.textContent==='Buy custom'));
  let modal=document.querySelector('[role="dialog"]');assert.ok(modal);
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.includes('Blue')));
  await click(modal.querySelector('[aria-label="Increase quantity"]'));
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.includes('Buy custom')));
  const url=new URL(visits[0],dom.window.location.href);assert.equal(url.pathname,'/checkout/example');assert.equal(url.searchParams.get('variant'),'12');assert.equal(url.searchParams.get('quantity'),'2');assert.equal(requests.length,0);
  await click([...document.querySelectorAll('button')].find(x=>x.textContent.includes('Add custom')));modal=document.querySelector('[role="dialog"]');
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.includes('Blue')));
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.includes('কার্টে যোগ করুন')));
  assert.equal(requests[0].url,'/cart/items');assert.equal(requests[0].body.variant_id,12);
  const combo={...product,id:2,slug:'combo',combo_pack_size:2,combo_colors:[{name:'Red',image_url:''},{name:'Blue',image_url:''}],combo_sizes:['M','L'],variants:[v(21,'Combo')]};
  await act(async()=>root.render(React.createElement(ProductCard,{product:combo})));
  await click([...document.querySelectorAll('button')].find(x=>x.textContent==='Buy custom'));modal=document.querySelector('[role="dialog"]');
  await click([...modal.querySelectorAll('span')].find(x=>x.textContent.trim()==='Red')?.closest('button'));await click([...modal.querySelectorAll('span')].find(x=>x.textContent.trim()==='Blue')?.closest('button'));
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.trim()==='L'));
  await click([...modal.querySelectorAll('button')].find(x=>x.textContent.includes('Buy custom')));
  const comboUrl=new URL(visits[1],dom.window.location.href);assert.equal(comboUrl.pathname,'/checkout/combo');assert.equal(comboUrl.searchParams.get('variant'),'21');assert.match(comboUrl.searchParams.get('combo'),/Red/);assert.match(comboUrl.searchParams.get('combo'),/Blue/);assert.match(comboUrl.searchParams.get('combo'),/L/);
 } finally {globalThis.fetch=originalFetch;await act(async()=>root.unmount());dom.window.close();}
});
