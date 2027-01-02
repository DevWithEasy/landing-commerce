import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const rootDir=process.cwd(), outfile=resolve('node_modules/.cache/multi-layout-detail-checkout.mjs');
const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/checkout/item'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
await build({stdin:{contents:`export {default as Checkout} from './resources/js/Pages/Checkout/Show'; export {default as Product} from './resources/js/Pages/Storefront/ProductDetail';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve('resources/js')},outfile,plugins:[{name:'stubs',setup(b){
 b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));
 b.onResolve({filter:/^@\/Layouts\/StorefrontLayout$/},()=>({path:'layout',namespace:'stub'}));
 b.onResolve({filter:/^@\/Shared\/Tracking$/},()=>({path:'tracking',namespace:'stub'}));
 b.onLoad({filter:/.*/,namespace:'stub'},a=>({loader:'jsx',resolveDir:rootDir,contents:{inertia:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>; export const Head=()=>null;export const router={visit:()=>{},post:()=>{}};export const usePage=()=>({props:{}});`,layout:`import React from 'react';export const StorefrontLayout=({children})=><main>{children}</main>;`,tracking:`export const trackAddToCart=()=>{};export const trackViewContent=()=>{};export const trackAddPaymentInfo=()=>{};export const trackInitiateCheckout=()=>{};`}[a.path]}));
}}]});
const {Checkout,Product}=await import(`file://${outfile}`); const {createRoot}=await import('react-dom/client');
const variant={id:11,sku:'SKU-11',regular_price:120,sale_price:null,stock_quantity:3,manage_stock:true,attributes:{Size:'M'},images:[]};
const product={id:1,title:'Sample',slug:'item',description:'<p>Safe</p><img src=x onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">bad</a>',regular_price:120,sale_price:null,variants:[variant],images:[{id:1,url:'/image.jpg',alt_text:'Sample'}]};
const payment={id:1,name:'bKash',code:'bkash',is_active:true,requires_transaction_id:true};
const fields=['name','phone','address'].map(id=>({id,type:'builtin',label:id,required:true})); fields.push({id:'extra',type:'text',label:'extra'});
const props={product,shippingMethods:[{id:3,name:'Dhaka',rate:20,is_default:true}],defaultShippingFee:20,defaultZoneName:'Dhaka',paymentMethods:[payment],checkoutFields:fields,checkoutFormToken:'form-token',theme:{},categories:[]};
function setValue(el,value){const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,value);el.dispatchEvent(new window.Event('input',{bubbles:true}));}
test('checkout layouts share real submit, custom field, transaction ID and incomplete capture',async()=>{
 const root=createRoot(document.getElementById('root')); const calls=[]; let succeed=false; globalThis.fetch=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return {status:succeed && url==='/checkout/cod' ? 201 : 422,json:async()=>succeed ? {order:{order_number:'ORD-1'}} : {errors:{customer_name:['retry']}},headers:{get:()=>null}}};
 try {for(const layout of ['two_column_classic','express_single_column','compact_boxed']){
  calls.length=0; succeed=false; await act(async()=>root.render(React.createElement(Checkout,{...props,key:layout,storefrontProductCheckoutConfigured:true,storefrontProductCheckout:{checkout:{checkout_layout:layout}}})));
  assert.ok(document.querySelector(`[data-checkout-layout="${layout}"]`));assert.equal(!!document.querySelector('details > summary'),layout==='express_single_column');
  const summaryCol=document.querySelector('[data-checkout-summary-column]');
  if(layout!=='express_single_column'){assert.ok(summaryCol.querySelector('button[type="submit"]'));assert.ok(summaryCol.querySelector('[data-checkout-trust-card]'));}
  else{assert.equal(!!summaryCol.querySelector('[data-checkout-trust-card]'),false);assert.ok(document.querySelector('[data-checkout-trust-card]'));}
  await act(async()=>{setValue(document.querySelector('#checkout_name'),'Test User');setValue(document.querySelector('#checkout_phone'),'01712345678');setValue(document.querySelector('#checkout_address'),'Dhaka address');setValue(document.querySelector('#checkout_extra'),'hello');setValue(document.querySelector('#checkout_transaction_id'),'TRX123');});
  await act(async()=>window.dispatchEvent(new window.Event('pagehide'))); const capture=calls.find(c=>c.url==='/checkout/incomplete');assert.ok(capture,layout);assert.equal(capture.body.customer_phone,'01712345678');assert.equal(capture.body.custom_fields.extra,'hello');
  await act(async()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))); const sent=calls.find(c=>c.url==='/checkout/cod');assert.ok(sent,layout);assert.equal(sent.body.payment_transaction_id,'TRX123');assert.equal(sent.body.shipping_method_id,3);assert.equal(sent.body.items[0].variant_id,11);assert.equal(sent.body.custom_fields.extra,'hello');assert.ok(sent.body.idempotency_key);assert.equal(sent.body.draft_token,capture.body.draft_token);
  succeed=true; await act(async()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})));const retry=calls.filter(c=>c.url==='/checkout/cod')[1];assert.equal(retry.body.idempotency_key,sent.body.idempotency_key);const count=calls.length;await act(async()=>window.dispatchEvent(new window.Event('pagehide')));assert.equal(calls.length,count);
 }}finally{await act(async()=>root.unmount());}
});
test('product layouts retain purchase controls, info modes and sanitize description',async()=>{
 const root=createRoot(document.getElementById('root'));
 try {for(const [layout,style] of [['split_gallery','accordion'],['editorial_stacked','tabs'],['spec_first_wide','stacked_cards']]){
  await act(async()=>root.render(React.createElement(Product,{key:layout,product,relatedProducts:[],deliveryInfo:{inside_dhaka_fee:20,outside_dhaka_fee:50,return_policy_days:7,show_sku:true},theme:{},storefrontProductCheckoutConfigured:true,storefrontProductCheckout:{product_detail:{detail_layout:layout,tabs_style:style}}})));
  assert.ok(document.querySelector(`[data-detail-layout="${layout}"]`));assert.ok(document.querySelector(`[data-product-info-style="${style}"]`));assert.match(document.body.textContent,/Sample/);assert.ok(document.querySelector('a[href^="/checkout/item"]'));assert.equal(document.querySelector('.prose script, .prose img'),null);assert.equal(document.querySelector('.prose a')?.getAttribute('href'),null);
  if(layout==='editorial_stacked')assert.ok(document.querySelector('[aria-label="Product lookbook"]'));if(layout==='spec_first_wide')assert.match(document.body.textContent,/Quick Specs/);
 }}finally{await act(async()=>root.unmount());dom.window.close();}
});
