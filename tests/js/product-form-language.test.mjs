import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products/create' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/product-form-language-test.mjs');
await build({ stdin: { contents: `export { default as Create } from './resources/js/Pages/Admin/Products/Create'; export { default as Edit } from './resources/js/Pages/Admin/Products/Edit';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile,
    plugins: [{ name: 'test-stubs', setup(build) {
        build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
        build.onResolve({ filter: /^@\/Shared\/(ComboOptionsEditor|ImageUploader|RichTextEditor|VariantGenerator)$/ }, (args) => ({ path: args.path.split('/').at(-1), namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => args.path === 'inertia' ? ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React, { useState, useRef } from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...a) { globalThis.requests.push(['router-post',...a]) }, delete(...a) { globalThis.requests.push(['delete',...a]) } }; export const usePage = () => ({props:{auth:{user:{name:'Test',role:'super_admin'}},flash:{}}}); export function useForm(initial) { const [data,set] = useState(initial); const transformRef = useRef(v => v); const setData = (key,value) => typeof key === 'function' ? set(key) : set(old => ({...old,[key]:value})); return {data,setData,processing:false,errors:{},transform:fn => {transformRef.current=fn},post:(url,opts)=>globalThis.requests.push(['post',url,transformRef.current(data),opts])}; }` }) : ({ loader: 'jsx', resolveDir: resolve('.'), contents: `import React from 'react'; export const ComboOptionsEditor = () => <div>Combo editor stub</div>; export const ImageUploader = () => <div>Uploader stub</div>; export const RichTextEditor = ({label,value}) => <div>{label}: {value}</div>; export const VariantGenerator = (props) => { globalThis.variantProps = props; return <div>Variant stub</div>; };` }));
    } }] });
const { Create, Edit } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const button = (text) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];
const switchLanguage = async (value) => { const select = document.getElementById('admin-language'); await act(async () => { select.value = value; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); }); };

test('product create translates primary form without resetting values or changing submission', async () => {
    globalThis.requests = []; const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(React.createElement(Create, { categories: [{ id: 2, name: 'Custom Category', parent_id: null }] })));
        const name = document.querySelector('input[required]');
        await act(async () => reactProps(name).onChange({ target: { value: 'My Product' } }));
        await act(async () => button('2 Pcs Combo').click());
        await switchLanguage('bn');
        assert.equal(name.value, 'My Product'); assert.match(document.body.textContent, /পণ্যের নাম/);
        assert.match(document.body.textContent, /২ পিস কম্বো/); assert.match(document.body.textContent, /Custom Category/);
        await act(async () => reactProps(name.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests[0][1], '/admin/products'); assert.equal(requests[0][2].title, 'My Product');
        assert.equal(requests[0][2].slug, 'my-product'); assert.equal(requests[0][2].combo_pack_size, 2); assert.equal(requests[0][2].has_variants, false);
    } finally { await act(async () => root.unmount()); }
});

test('product edit retains existing values across language change and submits same product', async () => {
    globalThis.requests = []; const root = createRoot(document.getElementById('root'));
    const product = { id: 42, title: 'Original Product', slug: 'original', description: 'User text', regular_price: '1000', sale_price: null, has_variants: false, variants: [], images: [], categories: [], status: 'active' };
    try {
        await act(async () => root.render(React.createElement(Edit, { product, categories: [] })));
        assert.match(document.body.textContent, /সম্পাদনা: Original Product/);
        const name = document.querySelector('input[required]');
        await act(async () => reactProps(name).onChange({ target: { value: 'Edited Product' } }));
        await switchLanguage('en');
        assert.equal(name.value, 'Edited Product'); assert.match(document.body.textContent, /Edit: Original Product/);
        await act(async () => reactProps(name.closest('form')).onSubmit({ preventDefault() {} }));
        assert.equal(requests[0][1], '/admin/products/42'); assert.equal(requests[0][2]._method, 'put');
        assert.equal(requests[0][2].title, 'Edited Product'); assert.equal(requests[0][2].description, 'User text');
    } finally { await act(async () => root.unmount()); }
});

test('product edit sends the loaded stock and removed variants, then restarts from the saved product', async () => {
    globalThis.requests = []; const root = createRoot(document.getElementById('root'));
    const variant = (id, stock) => ({ id, name: `V${id}`, sku: `SKU${id}`, attributes: null, regular_price: '100', sale_price: null, stock_quantity: stock, manage_stock: true, images: [] });
    const product = { id: 42, title: 'Mango', slug: 'mango', description: '', regular_price: '100', sale_price: null, has_variants: true, variants: [variant(1, 50), variant(2, 8)], images: [], categories: [], status: 'active' };
    const submit = async () => { await act(async () => reactProps(document.querySelector('form')).onSubmit({ preventDefault() {} })); return requests.at(-1); };
    try {
        await act(async () => root.render(React.createElement(Edit, { product, categories: [] })));
        await act(async () => variantProps.onChangeVariants([{ ...variantProps.variants[0], stock_quantity: 60 }]));
        let [, , payload, options] = await submit();
        assert.deepEqual(payload.removed_variant_ids, [2]);
        assert.equal(payload.variants[0].stock_quantity, 60); assert.equal(payload.variants[0].original_stock_quantity, 50);

        await act(async () => options.onError({ removed_variant_ids: 'has orders' }));
        assert.deepEqual(variantProps.variants.map((v) => v.id).sort(), [1, 2]);

        await act(async () => options.onSuccess({ props: { product: { ...product, variants: [variant(1, 57), variant(9, 10)] } } }));
        [, , payload] = await submit();
        assert.deepEqual(payload.removed_variant_ids, []);
        assert.deepEqual(payload.variants.map((v) => [v.id, v.stock_quantity, v.original_stock_quantity]), [[1, 57, 57], [9, 10, 10]]);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
