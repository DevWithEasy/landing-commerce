import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/page-product-sync.mjs', import.meta.url));

await build({
    stdin: {
        contents: `
            export { resolveBlockProductIdsWithPageFallback, syncDefaultProductInBlockTree } from './resources/js/Builder/blocks/commerceComboHelpers';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
            export { CodCheckoutBlock } from './resources/js/Builder/blocks/CodCheckoutBlock';
            export { ProductSelectorBlock } from './resources/js/Builder/blocks/ProductSelectorBlock';
        `,
        resolveDir: rootDir,
        loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve(rootDir, 'resources/js') },
    outfile,
    plugins: [
        {
            name: 'inertia-stub',
            setup(b) {
                b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
                b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    loader: 'jsx',
                    resolveDir: rootDir,
                    contents: 'export const usePage = () => ({ props: {} });',
                }));
            },
        },
    ],
});

const {
    resolveBlockProductIdsWithPageFallback,
    syncDefaultProductInBlockTree,
    useBuilderStore,
    CodCheckoutBlock,
    ProductSelectorBlock,
} = await import(new URL('../../node_modules/.cache/page-product-sync.mjs', import.meta.url).href);

const h = React.createElement;

test('resolveBlockProductIdsWithPageFallback and syncDefaultProductInBlockTree sync cleanly and respect opt-out', () => {
    assert.deepEqual(resolveBlockProductIdsWithPageFallback([], 0, 12, true), [12]);
    assert.deepEqual(resolveBlockProductIdsWithPageFallback([5], 5, 12, true), [5]);
    assert.deepEqual(resolveBlockProductIdsWithPageFallback([], 0, 12, false), []);

    const tree = [
        { id: 'c1', type: 'CodCheckoutBlock', props: { productId: 0, productIds: [] } },
        { id: 'p1', type: 'ProductSelectorBlock', props: { productId: 0, productIds: [], usePageProductFallback: false } },
        {
            id: 'box',
            type: 'ContainerBlock',
            props: {},
            children: [
                { id: 'c2', type: 'CodCheckoutBlock', props: { productId: 0, productIds: [], usePredefinedProducts: false } },
                { id: 'p2', type: 'ProductSelectorBlock', props: { productId: 0, productIds: [] } },
            ],
        },
    ];

    const synced = syncDefaultProductInBlockTree(tree, 42);
    assert.equal(synced[0].props.productId, 42);
    assert.deepEqual(synced[0].props.productIds, [42]);
    assert.deepEqual(synced[1].props.productIds, []);
    assert.deepEqual(synced[2].children[0].props.productIds, []);
    assert.equal(synced[2].children[1].props.productId, 42);
    assert.deepEqual(synced[2].children[1].props.productIds, [42]);
});

test('builder CodCheckoutBlock and ProductSelectorBlock display the linked page product when no block override is set', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        IS_REACT_ACT_ENVIRONMENT: true,
    });

    const prodA = { id: 10, title: 'Catalog First Item', slug: 'cat-first', regular_price: '300', sale_price: null, variants: [], images: [] };
    const prodB = { id: 25, title: 'Linked Page Herbal', slug: 'linked-herbal', regular_price: '990', sale_price: '790', variants: [], images: [] };

    useBuilderStore.getState().setAvailableProducts([prodA, prodB]);
    useBuilderStore.getState().setPageProductId(25);

    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));

    try {
        await act(async () => {
            root.render(h(CodCheckoutBlock, { props: { productId: 0, productIds: [] }, isEditor: true }));
        });
        assert.match(document.body.textContent, /Linked Page Herbal/);
        assert.doesNotMatch(document.body.textContent, /Catalog First Item/);

        await act(async () => {
            root.render(h(ProductSelectorBlock, { props: { productId: 0, productIds: [] }, isEditor: true }));
        });
        assert.match(document.body.textContent, /Linked Page Herbal/);
        assert.doesNotMatch(document.body.textContent, /Catalog First Item/);

    const optedOutHtml = await (async () => {
        await act(async () => {
            root.render(h(ProductSelectorBlock, { props: { productId: 0, productIds: [], usePageProductFallback: false }, isEditor: true }));
        });
        return document.body.textContent;
    })();
    assert.match(optedOutHtml, /পণ্যের তথ্য যোগ করা হয়নি/);
    assert.doesNotMatch(optedOutHtml, /Linked Page Herbal/);

    useBuilderStore.getState().setPageProductIds([10, 25]);
    await act(async () => {
        root.render(h(CodCheckoutBlock, { props: { productId: 0, productIds: [] }, isEditor: true }));
    });
    assert.match(document.body.textContent, /Catalog First Item/);
    assert.match(document.body.textContent, /Linked Page Herbal/);
    } finally {
        useBuilderStore.getState().setPageProductId(null);
        await act(async () => root.unmount());
        dom.window.close();
    }
});
