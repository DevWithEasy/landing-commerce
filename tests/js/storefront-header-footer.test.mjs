import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve(rootDir, 'node_modules/.cache/storefront-header-footer-test.mjs');
await build({ stdin: { contents: `export { StorefrontLayout } from './resources/js/Layouts/StorefrontLayout';`, resolveDir: rootDir, loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve(rootDir, 'resources/js') }, outfile,
    plugins: [{ name: 'inertia-stub', setup(build) { build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' })); build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ loader: 'jsx', resolveDir: rootDir, contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const router = { post(){}, get(...args){ globalThis.requests.push(args) }, visit(){} }; export const usePage = () => ({url:'/',props:globalThis.pageProps});` })); } }] });
const { StorefrontLayout } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const head = { layout_preset:'clean_single_row',sticky_enabled:false,announcement:{enabled:true,text:'Custom offer',link_url:'/shop',bg_color:'#123456',text_color:'#ffffff'},branding:{logo_url:'',logo_size:'lg',show_store_name:true},elements:{show_categories_dropdown:true,show_search:true,show_hotline:true,show_wishlist:true,show_account:true,show_cart:true,show_mobile_bottom_bar:true},colors:{bg_color:'#eeeeee',text_color:'#112233',nav_bg_color:'#ffffff',nav_text_color:'#223344',border_color:'#333333'},menu_items:[{id:'one',label:'Our offer',link_type:'custom',url:'https://example.org/offer',ref_id:null,open_in_new_tab:true,visible:true},{id:'unsafe',label:'Bad link',link_type:'custom',url:'javascript:alert(1)',ref_id:null,open_in_new_tab:false,visible:true},{id:'hidden',label:'Hidden link',link_type:'custom',url:'/shop',ref_id:null,open_in_new_tab:false,visible:false}] };
const column = (id,type,title) => ({id,type,title,visible:true,show_logo:false,description:'',show_social_links:false,links:[],address:'',phone:'',email:'',hours:'',image_url:'',image_alt:'',image_link_url:'',caption:''});
const footer = {columns_count:2,columns:[{...column('about','about','Our story'),description:'Merchant description',show_social_links:true},{...column('links','links','Useful'),links:[{id:'f1',label:'Safe link',url:'/shop',open_in_new_tab:false},{id:'f2',label:'Bad footer link',url:'//evil.example',open_in_new_tab:true}]}],social_links:{facebook:'https://example.org/social',instagram:'',youtube:'',tiktok:'',whatsapp:''},bottom_bar:{copyright_text:'Custom copyright',show_policy_links:true},colors:{bg_color:'#123456',heading_color:'#ffffff',text_color:'#eeeeee',link_hover_color:'#ffffff',border_color:'#222222'}};
const base = {auth:{user:null,customer:null},flash:{},errors:{},navCategories:[{id:1,name:'Fashion',slug:'fashion',children:[]}],storefrontTheme:{store_name:'Example Store',store_phone:'01700000000',store_whatsapp:'',logo_url:'',primary_color:'#0b3b2e'},cart:{id:null,total_items:3,subtotal:0,formatted_subtotal:'৳0',items:[],is_empty:true}};
const render = async root => act(async () => root.render(React.createElement(StorefrontLayout,null,'Page content')));

test('unconfigured storefront retains the original navigation, footer and mobile bar', async () => {
    globalThis.pageProps = {...base,storefrontHeader:head,storefrontFooter:footer,storefrontHeaderConfigured:false,storefrontFooterConfigured:false}; globalThis.requests=[];
    const root = createRoot(document.getElementById('root'));
    try {
        await render(root);
        assert.match(document.body.textContent,/Free Delivery Over/); assert.match(document.body.textContent,/Subscribe & Get Offers/);
        assert.equal(document.body.textContent.includes('Custom offer'),false); assert.ok(document.querySelector('header').className.includes('sticky'));
        assert.ok(document.querySelector('a[href="/customer/wishlist"]')); assert.ok(document.querySelector('[aria-label="Open Shopping Cart"]'));
    } finally { await act(async () => root.unmount()); }
});

test('configured header and footer render safe settings, actions and mobile menu', async () => {
    globalThis.pageProps = {...base,storefrontHeader:head,storefrontFooter:footer,storefrontHeaderConfigured:true,storefrontFooterConfigured:true}; globalThis.requests=[];
    const root = createRoot(document.getElementById('root'));
    try {
        await render(root);
        assert.match(document.body.textContent,/Custom offer/); assert.match(document.body.textContent,/Merchant description/); assert.match(document.body.textContent,/Custom copyright/);
        const link = document.querySelector('a[href="https://example.org/offer"]'); assert.equal(link.target,'_blank'); assert.equal(link.rel,'noopener noreferrer');
        assert.equal(document.body.textContent.includes('Bad link'),false); assert.equal(document.body.textContent.includes('Bad footer link'),false); assert.equal(document.body.textContent.includes('Hidden link'),false);
        assert.equal(document.querySelector('header').className.includes('sticky'),false); assert.equal(document.querySelector('header').style.backgroundColor,'rgb(238, 238, 238)');
        assert.ok(document.querySelector('a[href="/pages/privacy-policy"]'));
        await act(async () => document.querySelector('[aria-label="Open navigation menu"]').click());
        const drawer = document.querySelector('[aria-label="Mobile navigation menu"]'); assert.ok(drawer); assert.match(drawer.textContent,/Our offer/); assert.match(drawer.textContent,/Fashion/);
        await act(async () => document.querySelector('[aria-label="Close menu"]').click());
        await act(async () => document.querySelector('[aria-label="Toggle search"]').click()); assert.ok(document.querySelector('input[placeholder="Search for products..."]'));
        await act(async () => document.querySelector('[aria-label="Open Shopping Cart"]').click()); assert.ok(document.querySelector('[role="dialog"]'));
    } finally { await act(async () => root.unmount()); }
});

test('disabled header elements stay hidden and independent header/footer configuration falls back', async () => {
    const disabled = structuredClone(head); disabled.layout_preset='centered_logo'; disabled.announcement.enabled=false; disabled.elements={show_categories_dropdown:false,show_search:false,show_hotline:false,show_wishlist:false,show_account:false,show_cart:false,show_mobile_bottom_bar:false};
    globalThis.pageProps = {...base,storefrontHeader:disabled,storefrontFooter:footer,storefrontHeaderConfigured:true,storefrontFooterConfigured:false}; globalThis.requests=[];
    const root = createRoot(document.getElementById('root'));
    try {
        await render(root); assert.equal(document.body.textContent.includes('Custom offer'),false);
        assert.equal(document.querySelector('[aria-label="Toggle search"]'),null); assert.equal(document.querySelector('[aria-label="Open Shopping Cart"]'),null);
        assert.equal(document.querySelector('[aria-label="Wishlist"]'),null); assert.ok(document.querySelector('header > div').className.includes('lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'));
        assert.match(document.body.textContent,/Subscribe & Get Offers/);
    } finally { await act(async () => root.unmount()); }
});


test('classic layout and banner content render safely', async () => {
    const classic = structuredClone(head); classic.layout_preset = 'classic_two_row'; classic.branding.logo_url = '/storage/logo.png'; classic.branding.show_store_name = false;
    const customized = structuredClone(footer); customized.columns[0] = { ...column('banner','image_banner','Payment'), image_url:'/storage/payments.webp', image_alt:'Payment choices', image_link_url:'https://example.org/pay', caption:'<script>unsafe</script>' };
    globalThis.pageProps = {...base,storefrontHeader:classic,storefrontFooter:customized,storefrontHeaderConfigured:true,storefrontFooterConfigured:true}; globalThis.requests=[];
    const root = createRoot(document.getElementById('root'));
    try {
        await render(root); assert.ok(document.querySelector('header img[src="/storage/logo.png"]'));
        assert.ok(document.querySelector('header > .hidden.lg\\:block'));
        assert.ok(document.querySelector('a[href="https://example.org/pay"] img[alt="Payment choices"]'));
        assert.equal(document.querySelector('footer script'), null); assert.match(document.querySelector('footer').textContent, /<script>unsafe<\/script>/);
    } finally { await act(async () => root.unmount()); }
});

test('configured footer hides empty link columns, wraps dark logo safely, and storefrontLanguage switches fixed UI copy', async () => {
    const withEmptyLinksAndLogo = structuredClone(footer);
    withEmptyLinksAndLogo.columns_count = 3;
    withEmptyLinksAndLogo.columns[0].show_logo = true;
    withEmptyLinksAndLogo.columns.push({ ...column('empty-shop', 'links', 'Empty Shop'), links: [] });
    const bnHead = structuredClone(head);
    bnHead.branding.logo_url = '/storage/logo.png';
    globalThis.pageProps = {
        ...base,
        storefrontLanguage: 'bn',
        storefrontLanguageSwitcher: true,
        storefrontHeader: bnHead,
        storefrontFooter: withEmptyLinksAndLogo,
        storefrontHeaderConfigured: true,
        storefrontFooterConfigured: true,
    };
    globalThis.requests = [];
    const root = createRoot(document.getElementById('root'));
    try {
        await render(root);
        assert.equal(document.body.textContent.includes('Empty Shop'), false);
        const footerLogoWrapper = document.querySelector('footer img[src="/storage/logo.png"]')?.closest('div');
        assert.ok(footerLogoWrapper && footerLogoWrapper.className.includes('bg-white/95'));
        assert.match(document.body.textContent, /হোম/);
        assert.match(document.body.textContent, /কার্ট/);
        assert.ok(document.querySelector('[aria-label="Language switcher"]'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
