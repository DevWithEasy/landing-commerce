import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/landing-page-funnel-admin.mjs',import.meta.url));
const dom = new JSDOM('<div id="root"></div>',{url:'https://example.test/admin/landing-pages'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
await build({stdin:{contents:`export {default as Page} from './resources/js/Pages/Admin/LandingPages/Index';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'inertia-stub',setup(b){b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));b.onLoad({filter:/.*/,namespace:'stub'},()=>({loader:'jsx',resolveDir:rootDir,contents:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const Head=()=>null;export const router={patch(...args){globalThis.requests.push(args)},get(){},post(){},delete(){},visit(){}};export const usePage=()=>({props:{auth:{user:{name:'Admin',role:'super_admin'}},flash:{},errors:{}}});`}));}}]});
const {Page}=await import(new URL('../../node_modules/.cache/landing-page-funnel-admin.mjs',import.meta.url).href);
const {createRoot}=await import('react-dom/client');
const defaults={shipping_mode:'global',free_shipping_label:'Free Delivery',shipping_method_ids:[],payment_mode:'global',payment_method_codes:[],order_bump:{enabled:false,product_id:null,variant_id:null,badge_text:'',headline:'',description:'',offer_price:null,highlight_color:'#f59e0b'},thank_you:{custom_title:'',custom_message:'',whatsapp_button_text:'',whatsapp_message_prefix:''}};
const props={landingPages:{data:[{id:7,title:'Campaign',slug:'campaign',status:'draft',is_default:false,product_id:null,product_ids:[],updated_at:'2026-12-13T00:00:00Z',orders_count:3,incomplete_orders_count:2,orders_revenue:'150.25',funnel_settings:null}],links:[],from:1,to:1,total:1},filters:{search:'',status:''},products:[{id:1,title:'Filter',slug:'filter',regular_price:'100',sale_price:null,variants:[{id:9,product_id:1,name:'One',regular_price:'100.00',sale_price:'80.00',stock_quantity:2,manage_stock:true}]},{id:2,title:'Booster',slug:'booster',regular_price:'150',sale_price:'120',variants:[]}],shippingMethods:[{id:5,name:'Courier',rate:'60.00'}],paymentMethods:[{id:3,code:'cod',name:'Cash'}],funnelDefaults:defaults};
const button = text => [...document.querySelectorAll('button')].find(el=>el.textContent.trim()===text);
const field = text => [...document.querySelectorAll('label')].find(el=>el.querySelector('span')?.textContent===text)?.querySelector('input,select,textarea');
const summary = text => [...document.querySelectorAll('summary')].find(el=>el.textContent.includes(text));
const reactProps = el => el[Object.keys(el).find(key=>key.startsWith('__reactProps$'))];
const click = async el => {assert.ok(el);await act(async()=>el.click());};
const change = async (el,value) => {assert.ok(el);await act(async()=>reactProps(el).onChange({target:{value}}));};
const language = async value => act(async()=>{const el=document.getElementById('admin-language');el.value=value;el.dispatchEvent(new dom.window.Event('change',{bubbles:true}));});

test('bilingual funnel editor saves selections, preserves changes on language switch and supports Escape',async()=>{
 globalThis.requests=[];const root=createRoot(document.getElementById('root'));
 try {
  await act(async()=>root.render(React.createElement(Page,props)));
  assert.match(document.body.textContent,/Orders: 3/);assert.match(document.body.textContent,/Incomplete: 2/);assert.match(document.body.textContent,/150.25/);
  const trigger=button('Funnel / Checkout');trigger.focus();await click(trigger);assert.ok(document.querySelector('[role=dialog]'));
  assert.equal(summary('Shipping').parentElement.open,true);assert.equal(summary('Payment').parentElement.open,false);
  await change(field('Shipping mode'),'custom_methods');await click([...document.querySelectorAll('label')].find(el=>el.textContent.includes('Courier')).querySelector('input'));
  await change(field('Customer selection mode'),'multiple');await change(field('Checkout product source'),'widgets');
  await click(summary('Payment'));await change(field('Payment mode'),'custom_methods');await click([...document.querySelectorAll('label')].find(el=>el.textContent.trim()==='Cash').querySelector('input'));
  await click(summary('Order Bump'));await click([...document.querySelectorAll('label')].find(el=>el.textContent.includes('Enable order bump')).querySelector('input'));
  await click([...document.querySelectorAll('label')].find(el=>el.textContent.includes('Filter')).querySelector('input'));
  await click([...document.querySelectorAll('label')].find(el=>el.textContent.includes('Booster')).querySelector('input'));
  await change(field('Product'),'1');await change(field('Variant'),'9');await change(field('Offer Price (optional)'),'45.25');await change(field('Headline'),'Custom offer');
  await language('bn');assert.ok(document.querySelector('[role=dialog]'));assert.equal(field('শিরোনাম').value,'Custom offer');assert.match(document.body.textContent,/সংযুক্ত পণ্যসমূহ \(2\)/);
  await language('en');await click(button('Save settings'));
  assert.equal(requests[0][0],'/admin/landing-pages/7/funnel');assert.equal(requests[0][1].product_id,1);assert.deepEqual(requests[0][1].product_ids,[1,2]);assert.equal(requests[0][1].product_selection_mode,'multiple');assert.equal(requests[0][1].checkout_product_source,'widgets');assert.deepEqual(requests[0][1].shipping_method_ids,[5]);assert.deepEqual(requests[0][1].payment_method_codes,['cod']);assert.equal(requests[0][1].order_bump.offer_price,'45.25');
  await act(async()=>{requests[0][2].onError({'order_bump.offer_price':'Price is invalid'});requests[0][2].onFinish();});assert.match(document.querySelector('[role=alert]').textContent,/Price is invalid/);assert.equal(field('Headline').value,'Custom offer');
  await act(async()=>document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(document.querySelector('[role=dialog]'),null);assert.equal(document.activeElement,trigger);
 } finally {await act(async()=>root.unmount());dom.window.close();}
});
