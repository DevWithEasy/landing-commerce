import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/multi-layout-home.mjs',import.meta.url));
const dom = new JSDOM('<div id="root"></div>',{url:'https://example.test/'});
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Element:dom.window.Element,Node:dom.window.Node,IS_REACT_ACT_ENVIRONMENT:true});
window.matchMedia = () => ({matches:true,addEventListener(){},removeEventListener(){}});
let observer;globalThis.IntersectionObserver=class {constructor(cb){this.cb=cb;observer=this;}observe(){}disconnect(){}};
await build({stdin:{contents:`export {default as Home} from './resources/js/Pages/Storefront/Home';export {HomepageControls} from './resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls';export {HomepagePreview} from './resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerPreview';`,resolveDir:rootDir,loader:'tsx'},bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',alias:{'@':resolve(rootDir,'resources/js')},outfile,plugins:[{name:'stubs',setup(b){
 b.onResolve({filter:/^@inertiajs\/react$/},()=>({path:'inertia',namespace:'stub'}));
 b.onResolve({filter:/^@\/Layouts\/StorefrontLayout$/},()=>({path:'layout',namespace:'stub'}));
 b.onResolve({filter:/^@\/Shared\/(ProductCard|SeoHead)$/},a=>({path:a.path.split('/').pop(),namespace:'stub'}));
 b.onLoad({filter:/.*/,namespace:'stub'},a=>({loader:'jsx',resolveDir:rootDir,contents:{inertia:`import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const usePage=()=>({props:{}});export const router={reload(){}};`,layout:`import React from 'react';export const StorefrontLayout=({children})=><main>{children}</main>;`,ProductCard:`import React from 'react';export const ProductCard=({product})=><div>{product.title}</div>;`,SeoHead:`export const SeoHead=()=>null;`}[a.path]}));
}}]});
const {Home,HomepageControls,HomepagePreview}=await import(new URL('../../node_modules/.cache/multi-layout-home.mjs',import.meta.url).href);
const {createRoot}=await import('react-dom/client');
const keys=['hero_slider','categories','new_arrivals','category_sections','other_products','promo_banners','trust_badges'];
const home={hero_layout:'boxed_slider',category_layout:'grid_cards',promo_layout:'dual_split',section_heading_style:'classic',sections:keys.map(key=>({key,enabled:true,title:key==='new_arrivals'?'Latest':'',subtitle:'',view_all_label:''})),trust_badges:[]};
const theme={store_name:'Shop',store_phone:'',store_whatsapp:'',logo_url:'',primary_color:'#000000'};
const categories=[{id:1,name:'Shoes',slug:'shoes',image_url:null,children:[{id:2}]}];
const props={theme,sliders:[],categories,newArrivals:[{id:4,title:'Item'}],categorySections:[],remainingCategoryIds:[7],otherProducts:[],sectionsConfig:{hero_slider_enabled:true,categories_enabled:true,new_arrivals_enabled:true,category_sections_enabled:true},storefrontHomepageConfigured:true,storefrontHomepage:home};
const render=async(root,config,extra={})=>act(async()=>root.render(React.createElement(Home,{...props,...extra,storefrontHomepage:config})));

test('homepage renders layout families, keeps safe fallback and lazy category loading',async()=>{
 const root=createRoot(document.getElementById('root'));const oldFetch=globalThis.fetch;
 globalThis.fetch=async()=>({json:async()=>({status:'ok',category:{id:7,name:'Lazy result',slug:'lazy',products:[{id:4,title:'Item'}]}})});
 try {
  for(const hero of ['boxed_slider','bento_split','sidebar_mega_hero','compact_flash_hero','full_cover']) {await render(root,{...home,hero_layout:hero});assert.match(document.body.textContent,/Modern Fashion/);if(hero!=='boxed_slider')assert.ok(document.querySelector(`[data-hero-layout="${hero}"]`));if(hero==='sidebar_mega_hero')assert.ok(document.querySelector('nav[aria-label="Shop categories"]'));}
  const slides=[{id:1,title:'First slide',subtitle:'',is_active:true,image_url:'/one.jpg',link_url:'/shop',button_text:'Shop'},{id:2,title:'Second slide',subtitle:'',is_active:true,image_url:'/two.jpg',link_url:'/shop',button_text:'Shop'}];
  await render(root,{...home,hero_layout:'compact_flash_hero'},{sliders:slides});assert.equal(document.querySelector('[aria-label="Go to slide 1"]').className.includes('w-5'),true);await act(async()=>document.querySelector('[aria-label="Next slide"]').click());assert.equal(document.querySelector('[aria-label="Go to slide 2"]').className.includes('w-5'),true);
  for(const category of ['grid_cards','circle_story','icon_pills','tall_lookbook','mosaic_tiles']) {await render(root,{...home,category_layout:category});if(category==='grid_cards')assert.ok(document.querySelector('a[href="/category/shoes"]'));else assert.ok(document.querySelector(`[data-category-layout="${category}"] a[href="/category/shoes"]`));}
  for(const promo of ['dual_split','full_strip','three_column_mini','asymmetric_showcase']) {await render(root,{...home,promo_layout:promo});assert.match(document.body.textContent,/Combo Deals/);if(promo!=='dual_split')assert.ok(document.querySelector(`[data-promo-layout="${promo}"]`));}
  await render(root,{...home,section_heading_style:'centered'});assert.ok([...document.querySelectorAll('h2')].find(e=>e.textContent==='Latest').parentElement.parentElement.className.includes('text-center'));
  await render(root,{...home,section_heading_style:'accent_bar'});assert.ok([...document.querySelectorAll('h2')].find(e=>e.textContent==='Latest').parentElement.parentElement.className.includes('border-l-4'));
  assert.ok(observer);await act(async()=>{observer.cb([{isIntersecting:true}]);await new Promise(r=>setTimeout(r,0));});assert.match(document.body.textContent,/Lazy result/);
  await render(root,{...home,hero_layout:'sidebar_mega_hero',category_layout:'tall_lookbook'},{categories:[],remainingCategoryIds:[]});assert.equal(document.querySelector('[data-category-layout]'),null);assert.match(document.body.textContent,/Modern Fashion/);
  const promo={enabled:true,seasonal:{title:'Safe offer',subtitle:'',button_text:'Buy',button_url:'javascript:alert(1)',image_url:'javascript:alert(1)'},combo:{title:'Combo',subtitle:'',button_text:'More',button_url:'//evil.test',image_url:''}};
  await render(root,{...home,hero_layout:'bento_split',promo_layout:'three_column_mini'},{promoBanners:promo,remainingCategoryIds:[]});assert.equal(document.querySelector('a[href^="javascript:"]'),null);assert.equal(document.querySelector('a[href^="//evil"]'),null);assert.ok(document.querySelector('.bg-brand.text-brand-text'));assert.ok(document.querySelector('.bg-surface'));
 } finally {globalThis.fetch=oldFetch;await act(async()=>root.unmount());}
});

test('hero without its own image shows distinct product photos',async()=>{
 const root=createRoot(document.getElementById('root'));
 const product=(id,url,extra=[])=>({id,title:`Product ${id}`,slug:`product-${id}`,regular_price:100,sale_price:null,variants:[],primary_image:{url},images:[{url},...extra.map(url=>({url}))]});
 const photos=()=>[...document.querySelectorAll('[data-hero-products] img')].map(img=>img.getAttribute('src'));
 const only={...home,sections:home.sections.map(s=>({...s,enabled:s.key==='hero_slider'}))};
 try {
  await render(root,only,{newArrivals:[product(1,'/a.jpg',['/b.jpg']),product(2,'/a.jpg'),product(3,'/c.jpg'),product(4,'javascript:alert(1)')]});
  assert.deepEqual(photos(),['/a.jpg','/c.jpg','/b.jpg']);
  await render(root,only,{newArrivals:[]});assert.deepEqual(photos(),[]);assert.match(document.body.textContent,/Modern Fashion/);
 } finally {await act(async()=>root.unmount());}
});

test('bilingual homepage layout selectors update state and schematic preview',async()=>{
 const root=createRoot(document.getElementById('root'));const t=(en,bn)=>bn;let current=home;
 const draw=async()=>act(async()=>root.render(React.createElement(React.Fragment,null,React.createElement(HomepageControls,{value:current,onChange:v=>{current=v},t,bn:true}),React.createElement(HomepagePreview,{config:current,t}))));
 try {await draw();const selects=[...document.querySelectorAll('select')];assert.ok(selects.length>=4);await act(async()=>{const el=selects[0];const setter=Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype,'value').set;setter.call(el,'bento_split');el.dispatchEvent(new window.Event('change',{bubbles:true}));});assert.equal(current.hero_layout,'bento_split');await draw();assert.ok(document.querySelector('[data-preview-hero="bento_split"]'));assert.match(document.body.textContent,/হোমপেজ লেআউট/);}
 finally {await act(async()=>root.unmount());dom.window.close();}
});
