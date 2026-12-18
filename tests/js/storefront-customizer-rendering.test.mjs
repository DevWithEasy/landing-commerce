import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/storefront-customizer-rendering.mjs', import.meta.url));
const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', {url:'https://example.test/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,CustomEvent:dom.window.CustomEvent,IS_REACT_ACT_ENVIRONMENT:true});
let observer; globalThis.IntersectionObserver = class { constructor(cb) {this.cb=cb;observer=this;} observe() {} disconnect() {} };
await build({stdin:{contents:`export { ProductCard } from './resources/js/Shared/ProductCard'; export {default as Home} from './resources/js/Pages/Storefront/Home'; export {default as ProductDetail} from './resources/js/Pages/Storefront/ProductDetail'; export {default as Shop} from './resources/js/Pages/Storefront/Shop'; export {default as Checkout} from './resources/js/Pages/Checkout/Show';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'stubs',setup(b){
 b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));
 b.onResolve({filter:/^@\/Layouts\/StorefrontLayout$/},()=>({path:'layout',namespace:'stub'}));
 b.onResolve({filter:/^@\/Shared\/(HeroSlider|SeoHead)$/},args=>({path:args.path.split('/').pop(),namespace:'stub'}));
 b.onResolve({filter:/^\.\/ProductQuickSelectModal$/},()=>({path:'modal',namespace:'stub'}));
 b.onLoad({filter:/.*/,namespace:'stub'},args=>{ const stub={
 inertia:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const Head=({children})=><>{children}</>;export const usePage=()=>({props:globalThis.pageProps,url:'/'});export const router={visit:url=>globalThis.visits.push(url),reload:()=>{},post:()=>{},get:()=>{}};`,
 layout:`import React from 'react';export const StorefrontLayout=({children})=><main>{children}</main>;`,
 HeroSlider:`import React from 'react';export const HeroSlider=()=> <div>HERO CONTENT</div>;`,
 SeoHead:`export const SeoHead=()=>null;`,
 modal:`import React from 'react';export const ProductQuickSelectModal=({isOpen,onAdded,onSelectForCheckout})=>isOpen?<div role="dialog"><button onClick={()=>onSelectForCheckout ? onSelectForCheckout({variantId:12,quantity:2,comboSummary:'Size M, Blue'}) : onAdded({id:1})}>Confirm selection</button></div>:null;`
 };return {loader:'jsx',resolveDir:rootDir,contents:stub[args.path]};});
}}]});
const {ProductCard,Home,Shop,ProductDetail,Checkout}=await import(new URL('../../node_modules/.cache/storefront-customizer-rendering.mjs',import.meta.url).href);
const {createRoot}=await import('react-dom/client');
const variant={id:11,product_id:1,name:'Default',sku:'ONE',attributes:{},regular_price:1000,sale_price:800,stock_quantity:9,manage_stock:true,images:[]};
const product={id:1,title:'Example Product',slug:'example',regular_price:1000,sale_price:800,variants:[variant],images:[],categories:[{id:1,name:'Fashion',slug:'fashion'}],combo_pack_size:1};
const colors={card_bg:'#ffffff',card_border:'#e7e5e4',title_color:'#1c1917',sale_price_color:'#ea580c',regular_price_color:'#78716c',badge_bg:'#f96d16',badge_text:'#ffffff',button_bg:'#f96d16',button_text:'#ffffff',secondary_button_bg:'#0b3b2e',secondary_button_text:'#ffffff'};
const card={card_style:'shadow',image_aspect:'1/1',hover_zoom:false,border_radius:'md',text_align:'center',desktop_columns:5,mobile_columns:1,show_discount_badge:true,show_stock_badge:true,show_category:true,show_wishlist:false,button_mode:'both',button_style:'solid',add_to_cart_label:'Add custom',order_now_label:'Buy custom',out_of_stock_label:'Unavailable',colors};
const detail={show_delivery_box:false,show_return_policy:false,show_wishlist_button:false,show_whatsapp_order:true,show_related_products:false,add_to_cart_label:'Put it in bag',order_now_label:'Buy now custom',whatsapp_order_label:'Message us',related_title:'Other items',colors:{primary_btn_bg:'#112233',primary_btn_text:'#ffffff',secondary_btn_bg:'#223344',secondary_btn_text:'#ffffff',whatsapp_btn_bg:'#25d366',whatsapp_btn_text:'#ffffff'}};
const checkout={page_title:'Final step',page_subtitle:'Almost done',submit_button_label:'Send order',submit_button_bg:'#123456',submit_button_text:'#ffffff',show_trust_note:false,trust_note_text:'Trusted'};
const theme={store_name:'Example',store_phone:'01700000000',store_whatsapp:'+880 1700 000000',logo_url:'',primary_color:'#000000'};
const setup=()=>{globalThis.visits=[];globalThis.pageProps={auth:{user:null},flash:{},errors:{},storefrontProductCardConfigured:true,storefrontProductCard:card};};
const render=(root,component,props)=>act(async()=>root.render(React.createElement(component,props)));
const click=async element=>{assert.ok(element);await act(async()=>element.click());};

test('configured card preserves cart and checkout paths for simple and selected products', async()=>{
 setup();const root=createRoot(document.getElementById('root'));let request;
 const oldFetch=globalThis.fetch;globalThis.fetch=async(url,opts)=>{request={url,body:JSON.parse(opts.body)};return {ok:true,json:async()=>({cart:{}})};};
 try {
  await render(root,ProductCard,{product});assert.match(document.body.textContent,/Fashion/);assert.equal(document.querySelector('[aria-label="Add to Wishlist"]'),null);
  assert.ok(document.querySelector('.aspect-square')); assert.match(document.body.textContent,/Add custom/);
  await click([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Add custom')));assert.equal(request.url,'/cart/items');assert.equal(request.body.variant_id,11);
  await click([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Buy custom')));assert.match(visits[0],/^\/checkout\/example\?/);assert.match(visits[0],/variant=11/);
  await render(root,ProductCard,{product:{...product,variants:[variant,{...variant,id:12}]}});
  await click([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Buy custom')));assert.ok(document.querySelector('[role=dialog]'));await click(document.querySelector('[role=dialog] button'));
  assert.match(visits[1],/variant=12/);assert.equal(new URL(visits[1], 'https://example.test').searchParams.get('combo'),'Size M, Blue');assert.match(visits[1],/quantity=2/);
  globalThis.pageProps={...pageProps,storefrontProductCard:{...card,button_mode:'none',colors:{...card.colors,card_bg:'red'},out_of_stock_label:'<script>unsafe</script>'}};
  await render(root,ProductCard,{product:{...product,variants:[{...variant,stock_quantity:0}]}});
  assert.equal(document.querySelectorAll('button').length,0);assert.equal(document.querySelector('script'),null);assert.match(document.body.textContent,/<script>unsafe<\/script>/);assert.equal(document.querySelector('#root > div').style.backgroundColor,'rgb(255, 255, 255)');
  globalThis.pageProps={...pageProps,storefrontProductCardConfigured:false};await render(root,ProductCard,{product});assert.ok(document.querySelector('[aria-label="Add to Wishlist"]'));assert.equal(document.body.textContent.includes('Buy custom'),false);
 } finally {globalThis.fetch=oldFetch;await act(async()=>root.unmount());}
});

test('homepage settings control section order, visibility, labels and retain lazy category observer',async()=>{
 setup();const root=createRoot(document.getElementById('root'));const keys=['hero_slider','categories','new_arrivals','category_sections','other_products','promo_banners','trust_badges'];
 const home={sections:keys.map(key=>({key,enabled:true,title:'',subtitle:'',view_all_label:'View'})),trust_badges:[{id:'one',icon:'truck',title:'Custom delivery',subtitle:'Across BD',visible:true}]};
 home.sections=[home.sections[6],home.sections[2],home.sections[3],home.sections[0],home.sections[1],home.sections[4],home.sections[5]];home.sections[1].title='Latest Items';home.sections[3].enabled=false;
 const props={theme,sliders:[],categories:[],newArrivals:[product],categorySections:[{id:1,name:'Fashion',slug:'fashion',products:[product]}],remainingCategoryIds:[2],otherProducts:[{...product,id:3,title:'Uncategorized Example'}],sectionsConfig:{hero_slider_enabled:true,categories_enabled:true,new_arrivals_enabled:true,category_sections_enabled:true},storefrontHomepageConfigured:true,storefrontHomepage:home,storefrontProductCardConfigured:true,storefrontProductCard:card};
 const previousFetch=globalThis.fetch;globalThis.fetch=async()=>({json:async()=>({status:'ok',category:{id:2,name:'Lazy category',slug:'lazy',products:[product]}})});
 try {await render(root,Home,props);const text=document.querySelector('main').textContent;assert.ok(text.indexOf('Custom delivery')<text.indexOf('Latest Items'));assert.equal(text.includes('HERO CONTENT'),false);assert.ok(document.querySelector('.lg\\:grid-cols-5'));assert.ok(observer);
 assert.equal(text.includes('Uncategorized Example'),false);
 await act(async()=>{observer.cb([{isIntersecting:true}]); await new Promise(resolve=>setTimeout(resolve,0));});
 assert.match(document.body.textContent,/Lazy category/);assert.match(document.body.textContent,/Uncategorized Example/);
 await render(root,Home,{...props,storefrontHomepageConfigured:false});assert.match(document.body.textContent,/HERO CONTENT/);assert.match(document.body.textContent,/New Arrivals/);assert.equal(document.body.textContent.includes('Custom delivery'),false);
 } finally {globalThis.fetch=previousFetch;await act(async()=>root.unmount());}
});

test('shop product grid uses configured breakpoints and restores legacy layout when reset', async()=>{
 setup();const root=createRoot(document.getElementById('root'));
 const props={products:{data:[product],total:1,links:[],from:1,to:1},categories:[],selectedCategory:null,filters:{search:'',category:'',sort:'latest',in_stock:false},theme,storefrontProductCardConfigured:true,storefrontProductCard:card};
 try {await render(root,Shop,props);assert.ok(document.querySelector('.grid-cols-1.lg\\:grid-cols-5'));assert.match(document.body.textContent,/Add custom/);
 globalThis.pageProps={...pageProps,storefrontProductCardConfigured:false};await render(root,Shop,{...props,storefrontProductCardConfigured:false});assert.ok(document.querySelector('.grid-cols-2.lg\\:grid-cols-4'));assert.ok(document.querySelector('[aria-label="Add to Wishlist"]'));
 } finally {await act(async()=>root.unmount());}
});

test('product and checkout customization renders independently with safe whatsapp and unchanged defaults',async()=>{
 setup();const root=createRoot(document.getElementById('root'));const shared={storefrontProductCheckoutConfigured:true,storefrontProductCheckout:{product_detail:detail,checkout}};
 try {
  await render(root,ProductDetail,{product,relatedProducts:[product],deliveryInfo:{inside_dhaka_fee:70,outside_dhaka_fee:130,cod_available:true,return_policy_days:7},theme,...shared});
  assert.match(document.body.textContent,/Put it in bag/);assert.match(document.body.textContent,/Buy now custom/);assert.equal(document.body.textContent.includes('You Might Also Like'),false);
  assert.equal([...document.querySelectorAll('button')].some(b=>b.textContent.includes('Add to Wishlist')),false);assert.equal(document.body.textContent.includes('7 days return'),false);
  const whatsapp=document.querySelector('a[href^="https://wa.me/"]');assert.ok(whatsapp);assert.match(decodeURIComponent(whatsapp.href),/Price/);assert.ok(whatsapp.href.startsWith('https://wa.me/8801700000000?'));
  await render(root,Checkout,{product,shippingMethods:[],paymentMethods:[],defaultShippingFee:70,defaultZoneName:'Dhaka',theme,categories:[],checkoutFields:[],checkoutFormToken:'test',...shared});
  assert.match(document.body.textContent,/Final step/);assert.match(document.body.textContent,/Send order/);assert.equal(document.body.textContent.includes('Fast Delivery'),false);
  await render(root,Checkout,{product,shippingMethods:[],paymentMethods:[],defaultShippingFee:70,defaultZoneName:'Dhaka',theme,categories:[],checkoutFields:[],checkoutFormToken:'test',...shared,storefrontProductCheckoutConfigured:false});
  assert.match(document.body.textContent,/Place Order/);assert.match(document.body.textContent,/Fast Delivery/);
 } finally {await act(async()=>root.unmount());dom.window.close();}
});
