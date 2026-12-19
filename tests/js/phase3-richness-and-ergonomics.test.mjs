import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const bundleOut = resolve('node_modules/.cache/phase3-richness-test.mjs');
await build({
    stdin: {
        contents: `
            export { buildRootStyleCss } from './resources/js/Builder/styleSystem';
            export { ProductSelectorBlock } from './resources/js/Builder/blocks/ProductSelectorBlock';
            export { ProductsBlock } from './resources/js/Builder/blocks/ProductsBlock';
            export { GridBlock } from './resources/js/Builder/blocks/GridBlock';
            export { GridBlockInspector } from './resources/js/Builder/components/inspector/LayoutAndBasicInspectors';
            export { Canvas } from './resources/js/Builder/components/Canvas';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
            export { DndContext } from '@dnd-kit/core';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'phase3-entry.ts',
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: bundleOut,
});

const {
    buildRootStyleCss,
    ProductSelectorBlock,
    ProductsBlock,
    GridBlock,
    GridBlockInspector,
    Canvas,
    useBuilderStore,
    DndContext,
} = await import(`file://${bundleOut}`);
const h = React.createElement;

function withDom(fn) {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/landing-pages/1/builder' });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        MouseEvent: dom.window.MouseEvent,
        KeyboardEvent: dom.window.KeyboardEvent,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    Object.defineProperty(dom.window.HTMLElement.prototype, 'innerText', {
        configurable: true,
        get() { return this.textContent; },
        set(value) { this.textContent = value; },
    });
    return fn(dom).finally(() => {
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.HTMLElement;
        delete globalThis.Element;
        delete globalThis.Node;
        delete globalThis.MouseEvent;
        delete globalThis.KeyboardEvent;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    });
}

test('styleSystem emits @keyframes and scoped animation CSS for entrance presets', () => {
    const css = buildRootStyleCss({
        id: 'blk_anim_1',
        type: 'HeroBlock',
        props: {},
        styles: {
            entranceAnimation: 'fade-up',
            animationDuration: '600ms',
            animationDelay: '100ms',
        },
    });
    assert.match(css, /@keyframes lc-anim-fade-up/);
    assert.match(css, /animation: lc-anim-fade-up 600ms cubic-bezier\(0\.16, 1, 0\.3, 1\) 100ms both !important;/);
});

test('ProductSelectorBlock and ProductsBlock render Phase 3 design variants and GridBlock renders columnTemplate', async () => {
    useBuilderStore.getState().setAvailableProducts([
        {
            id: 10,
            title: 'Titanium Watch',
            slug: 'titanium-watch',
            regular_price: 5000,
            sale_price: 3900,
            has_variants: false,
            variants: [],
            images: [],
            categories: [],
        },
    ]);

    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);

        await act(async () => root.render(
            h(
                React.Fragment,
                null,
                h(ProductSelectorBlock, {
                    props: { designVariant: 'dark-edition', productId: 10, productIds: [10] },
                    isEditor: true,
                }),
                h(ProductsBlock, {
                    props: { designVariant: 'glass-badge', source: 'all' },
                    isEditor: true,
                }),
                h(GridBlock, {
                    props: { columns: 2, columnTemplate: '3fr 2fr' },
                    isEditor: true,
                })
            )
        ));

        assert.ok(container.querySelector('[data-design-variant="dark-edition"]'));
        assert.ok(container.querySelector('[data-design-variant="glass-badge"]'));
        assert.match(container.innerHTML, /grid-template-columns:\s*3fr 2fr;/);

        await act(async () => root.unmount());
    });
});

test('GridBlockInspector 60/40 preset updates columns and columnTemplate cleanly', async () => {
    const gridBlock = { id: 'blk_g_1', type: 'GridBlock', props: { columns: 3 }, styles: {}, children: [] };
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [gridBlock] });

    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);

        await act(async () => root.render(
            h(GridBlockInspector, {
                block: gridBlock,
                props: gridBlock.props,
                viewport: 'desktop',
                onChange: () => {},
            })
        ));

        const preset6040 = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('60 / 40'));
        assert.ok(preset6040, '60 / 40 preset button should render');
        await act(async () => preset6040.click());

        const updated = useBuilderStore.getState().findBlock('blk_g_1');
        assert.equal(updated.props.columns, 2);
        assert.equal(updated.props.columnTemplate, '3fr 2fr');

        await act(async () => root.unmount());
    });
});

test('Canvas supports double-click inline editing on ButtonBlock and HeroBlock plus right-click context menu', async () => {
    useBuilderStore.getState().setAst({
        version: 1,
        settings: {},
        blocks: [
            {
                id: 'blk_hero_inline',
                type: 'HeroBlock',
                props: { headline: 'Old Hero Title', ctaText: 'Shop', ctaTarget: '#cod-checkout' },
                styles: { color: '#111827' },
            },
            {
                id: 'blk_btn_inline',
                type: 'ButtonBlock',
                props: { text: 'Order Here', target: '#cod-checkout' },
                styles: {},
            },
        ],
    });

    await withDom(async (dom) => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);

        await act(async () => root.render(
            h(DndContext, null, h(Canvas, { blockDefinitions: {}, onOpenTemplates() {}, onOpenAi() {} }))
        ));

        // 1. HeroBlock double-click inline editing
        const heroWrap = container.querySelector('[data-lc-block-id="blk_hero_inline"]');
        await act(async () => heroWrap.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true })));
        const heroInput = container.querySelector('[role="textbox"][aria-label="Edit hero headline"]');
        assert.ok(heroInput, 'Hero headline inline editor should activate');
        heroInput.textContent = 'New Hero Headline';
        await act(async () => heroInput.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
        assert.equal(useBuilderStore.getState().findBlock('blk_hero_inline').props.headline, 'New Hero Headline');

        // 2. ButtonBlock double-click inline editing
        const btnWrap = container.querySelector('[data-lc-block-id="blk_btn_inline"]');
        await act(async () => btnWrap.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true })));
        const btnInput = container.querySelector('[role="textbox"][aria-label="Edit button label"]');
        assert.ok(btnInput, 'Button inline editor should activate');
        btnInput.textContent = 'Buy Instantly';
        await act(async () => btnInput.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
        assert.equal(useBuilderStore.getState().findBlock('blk_btn_inline').props.text, 'Buy Instantly');

        // 3. Right-click Context Menu opens and duplicates block
        await act(async () => btnWrap.dispatchEvent(new dom.window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 160 })));
        const menu = container.querySelector('[role="menu"]');
        assert.ok(menu, 'Right-click context menu should open');
        const duplicateItem = [...menu.querySelectorAll('[role="menuitem"]')].find((el) => el.textContent.includes('Duplicate'));
        assert.ok(duplicateItem);
        await act(async () => duplicateItem.click());
        assert.equal(useBuilderStore.getState().ast.blocks.length, 3);

        await act(async () => root.unmount());
    });
});
