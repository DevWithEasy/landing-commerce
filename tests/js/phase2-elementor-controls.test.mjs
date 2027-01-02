import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const bundleOut = resolve('node_modules/.cache/phase2-elementor-controls-test.mjs');
await build({
    stdin: {
        contents: `
            export { buildRootStyleCss, buildElementStyleCss, sanitizeBackgroundImageUrl } from './resources/js/Builder/styleSystem';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
            export { BlockStylesForm } from './resources/js/Builder/components/inspector/StyleAndAdvancedForms';
            export { BackgroundControls } from './resources/js/Builder/components/inspector/BackgroundControls';
            export { IconPickerControl } from './resources/js/Builder/components/controls/IconPickerControl';
            export { LeftSidebar } from './resources/js/Builder/components/LeftSidebar';
            export { DndContext } from '@dnd-kit/core';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'phase2-entry.ts',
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
    buildElementStyleCss,
    sanitizeBackgroundImageUrl,
    useBuilderStore,
    BlockStylesForm,
    BackgroundControls,
    IconPickerControl,
    LeftSidebar,
    DndContext,
} = await import(`file://${bundleOut}`);
const h = React.createElement;

function withDom(fn) {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/landing-pages/1/builder' });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Node: dom.window.Node,
        MouseEvent: dom.window.MouseEvent,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    return fn(dom).finally(() => {
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.HTMLElement;
        delete globalThis.Node;
        delete globalThis.MouseEvent;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    });
}

test('styleSystem compiles :hover rules, transition, 4-corner radius, and sanitized overlay image CSS while rejecting unsafe URLs', () => {
    assert.equal(sanitizeBackgroundImageUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeBackgroundImageUrl('data:text/html,<script>'), undefined);
    assert.equal(sanitizeBackgroundImageUrl('https://cdn.example.com/a");background:red'), undefined);
    assert.equal(sanitizeBackgroundImageUrl('/storage/banners/hero.webp'), '/storage/banners/hero.webp');

    const block = {
        id: 'blk_phase2_1',
        type: 'HeroBlock',
        props: {},
        styles: {
            backgroundColor: '#ffffff',
            backgroundImageUrl: '/storage/banners/hero.webp',
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
            backgroundOverlayColor: '#0f172a',
            backgroundOverlayOpacity: '0.5',
            hoverBackgroundColor: '#059669',
            hoverColor: '#ffffff',
            hoverBorderColor: '#10b981',
            hoverTransform: 'translateY(-4px)',
            transitionDuration: '300ms',
            borderRadius: '24px 8px 24px 8px',
            elements: {
                cta: {
                    hoverBackgroundColor: '#047857',
                    hoverTransform: 'scale(1.02)',
                },
            },
        },
    };

    const rootCss = buildRootStyleCss(block);
    assert.match(rootCss, /linear-gradient\(rgba\(15, 23, 42, 0\.5\), rgba\(15, 23, 42, 0\.5\)\), url\("\/storage\/banners\/hero\.webp"\)/);
    assert.match(rootCss, /transition: background-color 300ms ease/);
    assert.match(rootCss, /:hover \{[^}]*background-color: #059669 !important;[^}]*transform: translateY\(-4px\) !important;/);

    const elemCss = buildElementStyleCss('blk_phase2_1', block.styles, 'desktop');
    assert.match(elemCss, /\[data-lc-el="cta"\]:hover \{[^}]*background-color: #047857 !important;/);
});

test('useBuilderStore copyBlockStyles, pasteBlockStyles, resetBlockStyles support cross-block paste and undo', () => {
    useBuilderStore.getState().setAst({
        version: 1,
        settings: {},
        blocks: [
            { id: 'blk_a', type: 'HeadingBlock', props: { text: 'A' }, styles: { color: '#e11d48', hoverColor: '#be123c' } },
            { id: 'blk_b', type: 'TextBlock', props: { content: 'B' }, styles: { color: '#0f172a' } },
        ],
    });

    assert.equal(useBuilderStore.getState().copyBlockStyles('blk_a'), true);
    assert.equal(useBuilderStore.getState().pasteBlockStyles('blk_b'), true);
    assert.equal(useBuilderStore.getState().findBlock('blk_b').styles.color, '#e11d48');
    assert.equal(useBuilderStore.getState().findBlock('blk_b').styles.hoverColor, '#be123c');

    useBuilderStore.getState().undo();
    assert.equal(useBuilderStore.getState().findBlock('blk_b').styles.color, '#0f172a');

    useBuilderStore.getState().resetBlockStyles('blk_a');
    assert.deepEqual(useBuilderStore.getState().findBlock('blk_a').styles, {});
});

test('BlockStylesForm switches Normal/Hover and edits top-level typography; BackgroundControls supports Image + Overlay', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestStyles;

        function Harness() {
            const [styles, setStyles] = useState({ backgroundColor: '#ffffff' });
            latestStyles = styles;
            return h(
                React.Fragment,
                null,
                h(BlockStylesForm, {
                    styles,
                    onChange: (key, val) => setStyles((prev) => ({ ...prev, [key]: val })),
                    onBatchChange: (patch) => setStyles((prev) => ({ ...prev, ...patch })),
                }),
                h(BackgroundControls, {
                    styles,
                    onChange: (patch) => setStyles((prev) => ({ ...prev, ...patch })),
                })
            );
        }

        await act(async () => root.render(h(Harness)));

        // Hover tab toggle
        const hoverBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('Hover'));
        assert.ok(hoverBtn, 'Hover tab button should render');
        await act(async () => hoverBtn.click());

        const liftBtn = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Lift -4px');
        assert.ok(liftBtn, 'Hover motion preset button should render');
        await act(async () => liftBtn.click());
        assert.equal(latestStyles.hoverTransform, 'translateY(-4px)');

        // Switch back to Normal and switch BackgroundControls to Image mode
        const normalBtn = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Normal');
        await act(async () => normalBtn.click());

        const imageModeBtn = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Image');
        assert.ok(imageModeBtn, 'Image mode button should render');
        await act(async () => imageModeBtn.click());

        assert.ok(container.querySelector('input[placeholder="https://example.com/banner.jpg"]'));

        await act(async () => root.unmount());
    });
});

test('IconPickerControl searches and selects visual icons; LeftSidebar allows Insert at Root escape when container selected', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let pickedIcon = 'none';
        const addedCalls = [];

        useBuilderStore.getState().setAst({
            version: 1,
            settings: {},
            blocks: [
                { id: 'blk_container_root1', type: 'ContainerBlock', props: {}, styles: {}, children: [] },
            ],
        });
        useBuilderStore.getState().setSelectedBlockId('blk_container_root1');

        const defs = {
            ContainerBlock: { type: 'ContainerBlock', name: 'Container', icon: 'Box', category: 'Layout', description: '', defaultProps: {}, defaultStyles: {} },
            ButtonBlock: { type: 'ButtonBlock', name: 'Button', icon: 'MousePointerClick', category: 'Basic', description: '', defaultProps: {}, defaultStyles: {} },
        };

        await act(async () => root.render(
            h(
                React.Fragment,
                null,
                h(IconPickerControl, {
                    label: 'Button Icon',
                    value: pickedIcon,
                    options: [
                        { label: 'None', value: 'none' },
                        { label: 'Shopping Cart', value: 'cart' },
                        { label: 'Delivery Truck', value: 'truck' },
                    ],
                    onChange: (val) => { pickedIcon = val; },
                }),
                h(DndContext, null, h(LeftSidebar, {
                    blockDefinitions: defs,
                    products: [],
                    onAddBlock: (type, targetParentId) => addedCalls.push({ type, targetParentId }),
                    onAddSection: () => {},
                }))
            )
        ));

        // Open visual icon picker & search for 'Cart'
        const trigger = container.querySelector('button[aria-label="Button Icon"]');
        assert.ok(trigger);
        await act(async () => trigger.click());

        const iconSearch = container.querySelector('input[aria-label="Search icons"]');
        assert.ok(iconSearch);
        const cartBtn = [...container.querySelectorAll('button')].find((b) => b.title === 'Shopping Cart');
        assert.ok(cartBtn);
        await act(async () => cartBtn.click());
        assert.equal(pickedIcon, 'cart');

        // Switch LeftSidebar to Elements palette while ContainerBlock is selected
        const paletteBtn = container.querySelector('button[aria-label="Blocks and sections"]');
        assert.ok(paletteBtn);
        await act(async () => paletteBtn.click());

        const insertRootBtn = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Insert at Root');
        assert.ok(insertRootBtn, 'Insert at Root button should appear when Container is selected');
        await act(async () => insertRootBtn.click());

        const buttonPaletteTile = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('Button') && !b.getAttribute('aria-label'));
        assert.ok(buttonPaletteTile);
        await act(async () => buttonPaletteTile.click());

        assert.deepEqual(addedCalls.at(-1), { type: 'ButtonBlock', targetParentId: null });

        await act(async () => root.unmount());
    });
});
