import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dom = new JSDOM('<meta name="csrf-token" content="t"><div id="root"></div>', { url: 'https://example.test/' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, CustomEvent: dom.window.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true });
window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
const outfile = resolve(rootDir, 'node_modules/.cache/homepage-section-builder.mjs');
const stubs = {
    inertia: `import React from 'react';export const Link=({href,children,...p})=><a href={href} {...p}>{children}</a>;export const Head=()=>null;export const usePage=()=>({props:globalThis.pageProps});export const router={visit:url=>globalThis.visits.push(url),reload(){},post(...a){globalThis.posts.push(a)}};`,
    StorefrontLayout: `import React from 'react';export const StorefrontLayout=({children})=><main>{children}</main>;`,
    AdminLayout: `import React from 'react';export const AdminLayout=({children})=><main>{children}</main>;`,
    SeoHead: `export const SeoHead=()=>null;`,
    ProductQuickSelectModal: `import React from 'react';export const ProductQuickSelectModal=({isOpen})=>isOpen?<div role="dialog">OPTIONS</div>:null;`,
    MediaPickerModal: `import React from 'react';export const MediaPickerModal=({open,onSelect})=>open?<button onClick={()=>onSelect({url:'/storage/pick.webp'})}>PICK</button>:null;`,
};
await build({
    stdin: { contents: `export { default as Home } from './resources/js/Pages/Storefront/Home'; export { HomepageControls } from './resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerControls'; export { HomepagePreview } from './resources/js/Pages/Admin/Appearance/components/StorefrontCustomizerPreview'; export { default as Presets } from './resources/js/Pages/Admin/Appearance/Presets';`, resolveDir: rootDir, loader: 'tsx' },
    bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve(rootDir, 'resources/js') }, outfile,
    plugins: [{ name: 'stubs', setup(b) {
        b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
        b.onResolve({ filter: /(StorefrontLayout|AdminLayout|SeoHead|ProductQuickSelectModal|MediaPickerModal)$/ }, (args) => ({ path: args.path.split('/').pop(), namespace: 'stub' }));
        b.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => ({ loader: 'jsx', resolveDir: rootDir, contents: stubs[args.path] }));
    } }],
});
const { Home, HomepageControls, HomepagePreview, Presets } = await import(new URL('../../node_modules/.cache/homepage-section-builder.mjs', import.meta.url).href);
const { createRoot } = await import('react-dom/client');
after(() => dom.window.close());

const KEYS = ['hero_slider', 'categories', 'new_arrivals', 'category_sections', 'other_products', 'promo_banners', 'trust_badges'];
const product = (id, title = `Product ${id}`) => ({ id, title, slug: `product-${id}`, regular_price: 1000, sale_price: 800, images: [], primary_image: { url: `/storage/${id}.webp` }, variants: [{ id: id * 10, name: 'Default', attributes: {}, regular_price: 1000, sale_price: 800, stock_quantity: 5, manage_stock: true, images: [] }], combo_pack_size: 1 });
const list = (count, from = 1) => Array.from({ length: count }, (_, i) => product(from + i));
const category = (id, name, more = {}) => ({ id, name, slug: name.toLowerCase(), image_url: `/storage/c${id}.webp`, children: [], ...more });
const builtIn = (key, more = {}) => ({ key, enabled: false, title: '', subtitle: '', view_all_label: '', ...more });
const added = (id, more = {}) => ({ key: 'products', id, enabled: true, title: '', subtitle: '', view_all_label: '', layout: 'grid', source: 'latest', category_id: null, limit: 8, ...more });
const homepage = (sections, more = {}) => ({ hero_layout: 'boxed_slider', category_layout: 'grid_cards', promo_layout: 'dual_split', section_heading_style: 'classic', trust_layout: 'boxed', trust_badges: [], sections, ...more });
const theme = { store_name: 'Shop', store_phone: '', store_whatsapp: '', logo_url: '', primary_color: '#000000' };
const categories = [category(1, 'Rice', { children: [category(11, 'Basmati')] }), category(2, 'Oil')];
const props = (home, more = {}) => ({ theme, sliders: [], categories, newArrivals: list(8), categorySections: [{ ...categories[0], products: list(3, 50) }], remainingCategoryIds: [2], otherProducts: [], sectionsConfig: {}, storefrontHomepageConfigured: true, storefrontHomepage: home, ...more });
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const button = (text) => $$('button').find((el) => el.textContent.trim() === text);
const click = async (el) => { assert.ok(el); await act(async () => el.click()); };
const mounted = async (component, run) => {
    Object.assign(globalThis, { visits: [], posts: [], pageProps: {} });
    const root = createRoot($('#root'));
    const render = (next) => act(async () => root.render(React.createElement(component, next)));
    try { await run(render); } finally { await act(async () => root.unmount()); }
};

test('the same kind of section can appear twice with different products, layouts and places', () => mounted(Home, async (render) => {
    const sections = [added('a', { layout: 'carousel', source: 'on_sale' }), builtIn('new_arrivals', { enabled: true, title: 'Newest' }), added('b', { layout: 'price_list', source: 'category', category_id: 11, view_all_label: 'See all' }), added('empty', { title: 'Nothing here' }), added('off', { enabled: false, title: 'Hidden' }), { key: 'image_banner', id: 'c', enabled: true, title: 'Eid <b>sale</b>', subtitle: '', view_all_label: 'Shop', layout: 'split', image_url: '/storage/eid.webp', link_url: '/shop' }];
    await render(props(homepage(sections), { sectionProducts: { a: list(3, 20), b: list(2, 30), off: list(2, 40) } }));
    assert.deepEqual($$('h2').map((el) => el.textContent), ['On Sale', 'Newest', 'Basmati', 'Eid <b>sale</b>']);
    assert.match($('[data-product-layout="carousel"]').textContent, /Product 20/);
    assert.match($('[data-product-layout="price_list"]').textContent, /Product 30/);
    assert.ok($$('a').some((el) => el.textContent === 'See all' && el.getAttribute('href') === '/category/basmati'));
    assert.equal($('[data-banner-layout="split"] a').getAttribute('href'), '/shop');
}));

test('a banner never links to a script or shows an unsafe image', () => mounted(Home, async (render) => {
    await render(props(homepage([{ key: 'image_banner', id: 'x', enabled: true, title: 'Offer', subtitle: '', view_all_label: 'Go', layout: 'boxed', image_url: 'javascript:alert(1)', link_url: 'javascript:alert(1)' }])));
    assert.equal($$('a').length, 0); assert.equal($$('img').length, 0); assert.match($('main').textContent, /Offer/);
}));

test('price list lines and large photos buy through the normal cart and checkout', () => mounted(Home, async (render) => {
    const calls = []; const previous = globalThis.fetch;
    globalThis.fetch = async (url, options) => { calls.push([url, JSON.parse(options.body)]); return { ok: true, json: async () => ({ cart: {} }) }; };
    try {
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout: 'directory_list' })])));
        assert.equal($$('[data-product-view="row"]').length, 8);
        assert.ok($$('nav a').some((el) => el.textContent === 'Basmati' && el.getAttribute('href') === '/category/basmati'));
        await click($('[aria-label="Add to Cart: Product 1"]'));
        assert.deepEqual(calls[0], ['/cart/items', { product_id: 1, variant_id: 10, quantity: 1 }]);
        await click($('[aria-label="Order Now: Product 2"]'));
        assert.match(visits[0], /^\/checkout\/product-2\?quantity=1&variant=20$/);
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout: 'lookbook' })])));
        assert.equal($$('[data-product-view="frame"]').length, 4);
        await click($$('[data-product-view="frame"] button')[2]);
        assert.match(visits[1], /^\/checkout\/product-3\?/);
        const choices = { ...product(9), variants: [product(9).variants[0], { ...product(9).variants[0], id: 91 }] };
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout: 'price_list' })]), { newArrivals: [choices] }));
        await click($('[aria-label="Select options: Product 9"]')); assert.ok($('[role=dialog]'));
        const soldOut = { ...product(8), variants: [{ ...product(8).variants[0], stock_quantity: 0 }] };
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout: 'price_list' })]), { newArrivals: [soldOut] }));
        assert.equal($('[aria-label="Add to Cart: Product 8"]').disabled, true); assert.equal($('[aria-label="Order Now: Product 8"]'), null);
    } finally { globalThis.fetch = previous; }
}));

test('category aisles load each shelf once, recover from a failure and do not hold back later sections', () => mounted(Home, async (render) => {
    let answer = { status: 'empty', category: null }; let count = 0; const previous = globalThis.fetch;
    globalThis.fetch = async () => { count++; return { json: async () => answer }; };
    try {
        await render(props(homepage([builtIn('category_sections', { enabled: true, layout: 'aisles', view_all_label: 'View' }), builtIn('other_products', { enabled: true })]), { otherProducts: [product(99, 'Loose item')] }));
        assert.match($('main').textContent, /Product 50/); assert.match($('main').textContent, /Loose item/); assert.equal(count, 0);
        await click(button('OilO') ?? $$('[aria-pressed]').find((el) => el.textContent.includes('Oil')));
        assert.match($('main').textContent, /did not load/);
        answer = { status: 'ok', category: { ...categories[1], products: [product(70, 'Mustard oil')] } };
        await click(button('Try again')); assert.match($('main').textContent, /Mustard oil/); assert.equal(count, 2);
        await click($$('[aria-pressed]')[0]); await click($$('[aria-pressed]')[1]); assert.equal(count, 2);
    } finally { globalThis.fetch = previous; }
}));

test('new hero, category and trust layouts show the merchant content', () => mounted(Home, async (render) => {
    const on = (...keys) => KEYS.map((key) => builtIn(key, { enabled: keys.includes(key) }));
    const slide = (id) => ({ id, title: `Slide ${id}`, subtitle: null, image_url: `/storage/s${id}.webp`, mobile_image_url: null, link_url: id === 2 ? 'javascript:alert(1)' : '/eid', button_text: 'Look', is_active: true });
    const badges = [{ id: 'one', icon: 'truck', title: 'Fast', subtitle: '', visible: true }, { id: 'two', icon: 'truck', title: 'Secret', subtitle: '', visible: false }];
    await render(props(homepage(on('hero_slider', 'categories', 'trust_badges'), { hero_layout: 'gallery_frame', category_layout: 'name_index', trust_layout: 'line', trust_badges: badges }), { sliders: [slide(1), slide(2)] }));
    assert.match($('[data-hero-layout="gallery_frame"]').textContent, /Slide 1/);
    await click($('[aria-label="Next slide"]')); assert.match($('[data-hero-layout="gallery_frame"]').textContent, /Slide 2/);
    assert.equal($('[data-hero-layout="gallery_frame"] a').getAttribute('href'), '/shop');
    assert.equal($$('[data-category-layout="name_index"] li').length, 2);
    assert.match($('[data-trust-layout="line"]').textContent, /Fast/); assert.doesNotMatch($('main').textContent, /Secret/);
    await render(props(homepage(on('hero_slider', 'categories'), { hero_layout: 'banner_row', category_layout: 'aisle_shelf' }), { sliders: [slide(1), slide(2)] }));
    assert.equal($$('[data-hero-layout="banner_row"] a').length, 2); assert.equal($$('[data-category-layout="aisle_shelf"] a').length, 2);
    await render(props(homepage(on('hero_slider', 'categories'), { hero_layout: 'banner_row', category_layout: 'directory' }), { defaultHero: { title: 'Welcome', primary_button_text: 'Start', primary_button_url: '/shop' } }));
    assert.match($('[data-hero-layout="banner_row"]').textContent, /Welcome/); assert.match($('[data-category-layout="directory"]').textContent, /Basmati/);
}));

const SHOP_HEROES = ['photo_pair', 'product_stage', 'arch_window', 'deal_board', 'room_view', 'play_blocks', 'book_shelf', 'search_first', 'slant_split'];
const onlyHero = (layout, more) => props(homepage([builtIn('hero_slider', { enabled: true })], { hero_layout: layout }), more);

test('every shop-type hero shows slides, blank slides, the default text and an empty shop', () => mounted(Home, async (render) => {
    const slide = (id, more = {}) => ({ id, title: `Slide ${id}`, subtitle: 'Words', image_url: `/storage/s${id}.webp`, mobile_image_url: null, link_url: '/eid', button_text: 'Look', is_active: true, ...more });
    for (const layout of SHOP_HEROES) {
        const hero = () => $(`[data-hero-layout="${layout}"]`);
        await render(onlyHero(layout, { sliders: [slide(1), slide(2, { link_url: 'javascript:alert(1)' })] }));
        assert.match(hero().textContent, /Slide 1/, layout);
        assert.ok([...hero().querySelectorAll('img')].some((el) => el.getAttribute('src') === '/storage/s1.webp'), layout);
        assert.ok([...hero().querySelectorAll('a')].some((el) => el.getAttribute('href') === '/eid'), layout);
        await click(hero().querySelector('[aria-label="Next slide"]')); assert.match(hero().textContent, /Slide 2/, layout);
        assert.equal([...hero().querySelectorAll('a')].some((el) => /javascript/i.test(el.getAttribute('href'))), false, layout);
        await render(onlyHero(layout, { sliders: [slide(3, { title: '', subtitle: '', button_text: null })] }));
        assert.equal(hero().querySelector('a').getAttribute('href'), '/eid', layout); assert.ok(hero().querySelector('a img'), layout); assert.equal(hero().querySelector('h1,h2'), null, layout);
        await render(onlyHero(layout, { defaultHero: { title: 'Welcome <b>x</b>', description: 'Hello', primary_button_text: 'Start', primary_button_url: '/shop' } }));
        assert.equal(hero().querySelector('h1').textContent, 'Welcome <b>x</b>', layout); assert.ok([...hero().querySelectorAll('a')].some((el) => el.textContent === 'Start'), layout);
        await render(onlyHero(layout, { newArrivals: [], categories: [] })); assert.match(hero().textContent, /Shop/, layout);
    }
}));

test('the product stage swaps products, the offer board leads with the biggest discount, the search box goes to the shop', () => mounted(Home, async (render) => {
    await render(onlyHero('product_stage')); await click($('[data-hero-layout] [aria-label="Product 3"]'));
    assert.ok($$('[data-hero-layout] a').some((el) => el.getAttribute('href') === '/product/product-3')); assert.equal($('[data-hero-layout] [aria-label="Product 3"]').getAttribute('aria-pressed'), 'true');
    const half = product(40, 'Half price'); half.sale_price = 500; half.variants[0].sale_price = 500;
    await render(onlyHero('deal_board', { newArrivals: [...list(7), half] })); const tiles = $$('[data-hero-layout] a[href^="/product/"]');
    assert.equal(tiles.length, 6); assert.match(tiles[0].textContent, /50%.*Half price/);
    await render(onlyHero('search_first')); const form = $('form[role=search]');
    assert.equal(form.getAttribute('action'), '/shop'); assert.equal(form.querySelector('input').name, 'search'); assert.ok($$('[data-hero-layout] a').some((el) => el.textContent === 'Rice'));
}));

test('the new category strips link every category and survive missing pictures', () => mounted(Home, async (render) => {
    const some = [...categories, category(3, 'Spice', { image_url: null })];
    for (const layout of ['color_blocks', 'text_labels', 'need_list', 'slant_panels']) {
        await render(props(homepage([builtIn('categories', { enabled: true })], { category_layout: layout }), { categories: some }));
        assert.deepEqual($$(`[data-category-layout="${layout}"] a`).map((el) => el.getAttribute('href')), ['/category/rice', '/category/oil', '/category/spice'], layout);
    }
}));

test('the new product layouts order and add to cart like a normal card', () => mounted(Home, async (render) => {
    for (const [layout, view] of [['staggered', 'photo'], ['wide_cards', 'wide'], ['shelf', 'cover'], ['dense', 'dense']]) {
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout })]))); visits.length = 0;
        assert.equal($$(`[data-product-layout="${layout}"] [data-product-view="${view}"]`).length, 8, layout);
        await click($('[aria-label="Order Now: Product 2"]')); assert.match(visits[0], /^\/checkout\/product-2\?quantity=1&variant=20$/, layout);
        const soldOut = { ...product(8), variants: [{ ...product(8).variants[0], stock_quantity: 0 }] };
        await render(props(homepage([builtIn('new_arrivals', { enabled: true, layout })]), { newArrivals: [soldOut] }));
        assert.equal($('[aria-label="Order Now: Product 8"]'), null, layout); assert.match($('main').textContent, /Out of Stock/, layout);
    }
    await render(props(homepage([builtIn('category_sections', { enabled: true, layout: 'tabs' })])));
    assert.deepEqual($$('[data-product-layout="tabs"] [aria-pressed]').map((el) => el.textContent), ['Rice', 'Oil']);
}));

test('admin can add, set up, move and delete sections; built-in ones cannot be deleted', async () => {
    let current; let setCurrent;
    const t = (en) => en;
    const Harness = () => { [current, setCurrent] = React.useState(homepage(KEYS.map((key) => builtIn(key, { enabled: true })))); return React.createElement(React.Fragment, null, React.createElement(HomepageControls, { value: current, onChange: setCurrent, t, bn: false, categories: [{ id: 5, name: 'Honey' }] }), React.createElement(HomepagePreview, { config: current, t })); };
    const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
    const field = (scope, label) => [...scope.querySelectorAll('label')].find((el) => el.firstChild?.textContent === label)?.querySelector('input,select');
    const change = async (el, value) => { assert.ok(el); await act(async () => reactProps(el).onChange({ target: { value } })); };
    await mounted(Harness, async (render) => {
        await render({});
        await click(button('Products')); await click(button('Products'));
        assert.equal(current.sections.length, 9); assert.notEqual(current.sections[7].id, current.sections[8].id);
        const panel = () => $$('button[aria-expanded="true"]').at(-1).parentElement;
        assert.equal(field(panel(), 'Category'), undefined);
        await change(field(panel(), 'Which products'), 'category'); await change(field(panel(), 'Category'), '5');
        await change(field(panel(), 'Section layout'), 'lookbook'); await change(field(panel(), 'Number of products'), '12');
        assert.deepEqual([current.sections[8].source, current.sections[8].category_id, current.sections[8].layout, current.sections[8].limit], ['category', 5, 'lookbook', 12]);
        assert.ok($('[data-preview-layout="lookbook"]'));
        const moved = current.sections[8].id;
        await click([...panel().querySelectorAll('button')].find((el) => el.textContent === 'Move up')); assert.equal(current.sections[7].id, moved);
        await click(button('Image banner')); await click([...panel().querySelectorAll('button')].find((el) => el.textContent === 'Choose image')); await click(button('PICK'));
        assert.equal(current.sections[9].image_url, '/storage/pick.webp');
        const removes = () => $$('button').filter((el) => el.textContent === 'Remove');
        const openBuiltIn = $$('button[aria-expanded]')[0].parentElement; assert.equal([...openBuiltIn.querySelectorAll('button')].some((el) => el.textContent === 'Remove'), false);
        const before = current.sections.length; await click(removes().at(-1)); assert.equal(current.sections.length, before - 1); assert.equal(current.sections.some((item) => item.key === 'image_banner'), false);
    });
});

test('a preset can be applied as layout only', () => mounted(Presets, async (render) => {
    const colors = { brand: '#111111', cta: '#222222', highlight: '#333333', soft: '#eeeeee', footer: '#000000', surface: '#ffffff', page: '#ffffff', line: '#dddddd', ink: '#111111', price: '#aa0000', heading: '#111111' };
    const preset = { id: 'noir_jewelry', group: 'beauty', name: { en: 'Noir', bn: 'নোয়ার' }, tagline: { en: 'x', bn: 'x' }, best_for: { en: ['Jewelry', 'Watches'], bn: ['গয়না'] }, swatch_colors: [], theme: { font_family: 'Inter' }, storefront_colors: colors, header: { layout_preset: 'centered_logo', sticky_enabled: true, announcement: {}, colors: {} }, footer: { columns_count: 4, colors: {} }, product_card: { card_variant: 'editorial_minimal', card_style: 'minimal', image_aspect: '4/5', desktop_columns: 4, mobile_columns: 2, button_mode: 'both', button_style: 'solid', border_radius: 'none', text_align: 'center', colors: {} }, homepage: { hero_layout: 'gallery_frame', category_layout: 'name_index', promo_layout: 'dual_split', section_heading_style: 'centered' }, product_checkout: { shop: {}, product_detail: {}, checkout: {} }, homepage_order: ['hero_slider', 'new_arrivals', 'categories'], homepage_layouts: { new_arrivals: 'lookbook' }, homepage_extra: [] };
    await render({ presets: [preset], activePreset: null, canUndo: false, currentStoreName: 'Shop', currentLogoUrl: '', currentColors: colors, samples: { products: [], pages: { home: '/', shop: '/shop', product: null, checkout: null } } });
    assert.ok($('[data-preview-hero="gallery_frame"]')); assert.ok($('[data-preview-category="name_index"]'));
    await click(button('Apply Theme')); await click($('input[value="layout"]'));
    await click([...$('[role=dialog]').querySelectorAll('button')].find((el) => el.textContent === 'Apply Theme'));
    assert.deepEqual(posts[0].slice(0, 2), ['/admin/appearance/presets/apply', { preset_id: 'noir_jewelry', scope: 'layout' }]);
}));
