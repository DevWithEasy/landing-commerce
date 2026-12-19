import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const bundleOut = resolve('node_modules/.cache/cod-checkout-empty-test.mjs');
await build({
    stdin: {
        contents: `
            export { CodCheckoutBlock } from './resources/js/Builder/blocks/CodCheckoutBlock';
            export { CodCheckoutBlockInspector } from './resources/js/Builder/components/inspector/CommerceInspectors';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'cod-checkout-empty-entry.ts',
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: bundleOut,
    plugins: [
        {
            name: 'inertia-stub',
            setup(b) {
                b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
                b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    loader: 'jsx',
                    resolveDir: resolve('.'),
                    contents: 'export const usePage = () => ({ props: {} });',
                }));
            },
        },
    ],
});

const { CodCheckoutBlock, CodCheckoutBlockInspector, useBuilderStore } = await import(`file://${bundleOut}`);
const h = React.createElement;

function withDom(fn) {
    const dom = new JSDOM('<!doctype html><section id="showcase" data-lc-product-source="1"></section><div id="root"></div>', {
        url: 'https://example.test/p/demo',
        pretendToBeVisual: true,
    });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        CustomEvent: dom.window.CustomEvent,
        Event: dom.window.Event,
        getComputedStyle: dom.window.getComputedStyle,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    return Promise.resolve()
        .then(() => fn(dom))
        .finally(() => dom.window.close());
}

test('React CodCheckoutBlock hides form on live when empty, jumps to product source, and reveals form on selection', async () => {
    await withDom(async (dom) => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);

        useBuilderStore.getState().setAvailableProducts([
            {
                id: 77,
                title: 'Spearmint Herbal Tea',
                slug: 'spearmint-tea',
                regular_price: 1200,
                sale_price: 990,
                variants: [{ id: 101, name: 'Default', regular_price: 1200, sale_price: 990, images: [] }],
                images: [],
            },
        ]);

        await act(async () =>
            root.render(
                h(CodCheckoutBlock, {
                    isEditor: false,
                    props: {
                        usePredefinedProducts: false,
                        emptyTitle: 'অর্ডার করতে আগে পণ্য বাছাই করুন',
                        emptyActionText: 'পণ্য দেখুন ↑',
                    },
                })
            )
        );

        assert.ok(container.querySelector('[data-lc-el="empty-checkout"]'), 'Live empty checkout card renders');
        assert.equal(container.querySelector('[data-lc-el="button"]'), null, 'Order submit button stays hidden while empty');

        let scrolled = false;
        document.getElementById('showcase').scrollIntoView = () => {
            scrolled = true;
        };
        await act(async () => container.querySelector('[data-lc-el="empty-jump-button"]').click());
        assert.equal(scrolled, true, 'Empty checkout jump button scrolls to [data-lc-product-source="1"]');

        await act(async () => {
            window.dispatchEvent(new dom.window.CustomEvent('landing-selection-updated', { detail: { productId: 77 } }));
        });
        assert.equal(container.querySelector('[data-lc-el="empty-checkout"]'), null, 'Empty checkout card vanishes after selection');
        assert.ok(container.querySelector('[data-lc-el="button"]'), 'Submit button appears once a product is selected');

        await act(async () => root.unmount());
    });
});

test('React CodCheckoutBlock keeps form editable in Editor when empty and Inspector switches modes cleanly', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        function EditorFixture() {
            const [props, setProps] = useState({ usePredefinedProducts: false });
            latestProps = props;
            return h(
                'div',
                null,
                h(CodCheckoutBlock, { isEditor: true, props }),
                h(CodCheckoutBlockInspector, {
                    block: { id: 'blk_cod_mode', type: 'CodCheckoutBlock', props, styles: {} },
                    props,
                    products: [],
                    viewport: 'desktop',
                    onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
                })
            );
        }

        await act(async () => root.render(h(EditorFixture)));

        assert.ok(container.querySelector('[data-lc-el="empty-checkout-editor-notice"]'), 'Editor shows notice explaining live empty state');
        assert.ok(container.querySelector('[data-lc-el="button"]'), 'Editor still shows form fields & submit button for styling');
        assert.ok(container.querySelector('input[placeholder="Select a product first to order"]'), 'Empty Checkout Prompt fields render when Pick Before Form is active');

        const preBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Pre-selected');
        assert.ok(preBtn);
        await act(async () => preBtn.click());
        assert.equal(latestProps.usePredefinedProducts, true);

        await act(async () => root.unmount());
    });
});
