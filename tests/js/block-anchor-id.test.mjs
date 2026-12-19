import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const bundleOut = resolve('node_modules/.cache/block-anchor-id-test.mjs');
await build({
    stdin: {
        contents: `
            export {
                collectPageAnchors,
                normalizeAnchorIdInput,
                sanitizeAnchorId,
            } from './resources/js/Builder/styleSystem';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
            export { BlockAdvancedForm } from './resources/js/Builder/components/inspector/StyleAndAdvancedForms';
            export { CtaDestinationControl } from './resources/js/Builder/components/CtaDestinationControl';
            export { HtmlVisualEditor } from './resources/js/Builder/components/inspector/HtmlVisualEditor';
            export { Canvas } from './resources/js/Builder/components/Canvas';
            export { Inspector } from './resources/js/Builder/components/Inspector';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'block-anchor-id-entry.ts',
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
    collectPageAnchors,
    normalizeAnchorIdInput,
    sanitizeAnchorId,
    useBuilderStore,
    BlockAdvancedForm,
    CtaDestinationControl,
    HtmlVisualEditor,
    Canvas,
    Inspector,
} = await import(`file://${bundleOut}`);

const { createRoot } = await import('react-dom/client');
const { DndContext } = await import('@dnd-kit/core');

function withDom(run) {
    const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
        url: 'http://localhost',
    });
    const prev = {
        window: globalThis.window,
        document: globalThis.document,
        HTMLElement: globalThis.HTMLElement,
        HTMLInputElement: globalThis.HTMLInputElement,
        HTMLTextAreaElement: globalThis.HTMLTextAreaElement,
        Element: globalThis.Element,
        Node: globalThis.Node,
        Event: globalThis.Event,
        DOMParser: globalThis.DOMParser,
        getComputedStyle: globalThis.getComputedStyle,
    };
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        HTMLInputElement: dom.window.HTMLInputElement,
        HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        Event: dom.window.Event,
        DOMParser: dom.window.DOMParser,
        getComputedStyle: dom.window.getComputedStyle,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    if (!dom.window.HTMLElement.prototype.scrollIntoView) {
        dom.window.HTMLElement.prototype.scrollIntoView = () => {};
    }
    const container = dom.window.document.getElementById('root');
    const root = createRoot(container);
    return Promise.resolve()
        .then(() => run({ dom, container, root }))
        .finally(async () => {
            await act(async () => {
                root.unmount();
            });
            dom.window.close();
            Object.assign(globalThis, prev);
        });
}

function triggerInputValue(input, value, fireBlur = true) {
    const reactKey = Object.keys(input).find((k) => k.startsWith('__reactProps$'));
    if (reactKey && typeof input[reactKey]?.onChange === 'function') {
        input[reactKey].onChange({ target: { value } });
        if (fireBlur && typeof input[reactKey]?.onBlur === 'function') {
            input[reactKey].onBlur({ target: { value } });
        }
        return;
    }
    const proto = input.tagName === 'TEXTAREA'
        ? globalThis.window.HTMLTextAreaElement.prototype
        : globalThis.window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter.call(input, value);
    input.dispatchEvent(new globalThis.window.Event('input', { bubbles: true }));
    input.dispatchEvent(new globalThis.window.Event('change', { bubbles: true }));
}

function seedBuilder(blocks, selectedBlockId = null, viewport = 'desktop') {
    const store = useBuilderStore.getState();
    store.setAst({ version: 1, settings: {}, blocks });
    store.setSelectedBlockId(selectedBlockId);
    store.setViewport(viewport);
}

test('sanitizeAnchorId, normalizeAnchorIdInput, and collectPageAnchors handle nested blocks & reserved IDs', () => {
    assert.equal(normalizeAnchorIdInput('#Offer Details 2026!'), 'Offer-Details-2026');
    assert.equal(sanitizeAnchorId('hero-section'), 'hero-section');
    assert.equal(sanitizeAnchorId('cod-checkout'), undefined);
    assert.equal(sanitizeAnchorId('landing-cod-form'), undefined);
    assert.equal(sanitizeAnchorId('123bad'), undefined);

    const anchors = collectPageAnchors([
        {
            id: 'b1',
            type: 'HeroBlock',
            props: {},
            styles: { anchorId: 'hero-top' },
        },
        {
            id: 'b2',
            type: 'ContainerBlock',
            props: {},
            styles: { anchorId: 'features-wrap' },
            children: [
                {
                    id: 'b3',
                    type: 'HtmlBlock',
                    props: {},
                    styles: { anchorId: 'offer-box' },
                },
                {
                    id: 'b4',
                    type: 'HeadingBlock',
                    props: {},
                    styles: { anchorId: 'offer-box' },
                },
                {
                    id: 'b5',
                    type: 'CodCheckoutBlock',
                    props: {},
                    styles: { anchorId: 'cod-checkout' },
                },
            ],
        },
    ]);

    assert.deepEqual(
        anchors.map((a) => `${a.blockId}:${a.id}`),
        ['b1:hero-top', 'b2:features-wrap', 'b3:offer-box']
    );
});

test('Inspector writes anchorId to root styles on mobile viewport & Copy/Paste Style preserves distinct anchorId', async () => {
    seedBuilder(
        [
            {
                id: 'hero-1',
                type: 'HeroBlock',
                props: { headline: 'Hero', ctaText: 'Order', ctaTarget: '#cod-checkout' },
                styles: { backgroundColor: '#f8fafc', anchorId: 'hero-anchor' },
            },
            {
                id: 'html-1',
                type: 'HtmlBlock',
                props: { html: '<section><a href="#hero-anchor">Top</a></section>', css: '' },
                styles: { anchorId: 'ai-offer' },
            },
        ],
        'html-1',
        'mobile'
    );

    await withDom(async ({ container, root }) => {
        await act(async () => {
            root.render(React.createElement(Inspector, { blockDefinitions: {}, products: [] }));
        });

        const advancedTab = Array.from(container.querySelectorAll('button')).find((b) =>
            /Advanced|উন্নত/i.test(b.textContent || '')
        );
        assert.ok(advancedTab, 'Advanced tab button should render');
        await act(async () => {
            advancedTab.click();
        });

        const anchorInput = container.querySelector('input[type="text"], input:not([type])');
        assert.ok(anchorInput, 'Custom Section ID input should be rendered');
        assert.equal(anchorInput.value, 'ai-offer');

        await act(async () => {
            triggerInputValue(anchorInput, '#Benefit Grid');
        });

        const updatedHtmlBlock = useBuilderStore.getState().ast.blocks.find((b) => b.id === 'html-1');
        assert.equal(updatedHtmlBlock.styles.anchorId, 'Benefit-Grid');
        assert.equal(updatedHtmlBlock.styles.responsive?.mobile?.anchorId, undefined);
    });

    act(() => {
        useBuilderStore.getState().copyBlockStyles('hero-1');
        useBuilderStore.getState().pasteBlockStyles('html-1');
    });

    const afterPaste = useBuilderStore.getState().ast.blocks.find((b) => b.id === 'html-1');
    assert.equal(afterPaste.styles.backgroundColor, '#f8fafc');
    assert.equal(afterPaste.styles.anchorId, 'Benefit-Grid');
});

test('BlockAdvancedForm commits normalized anchorId and warns on reserved or invalid anchorId values', async () => {
    await withDom(async ({ container, root }) => {
        const calls = [];
        function AdvancedFixture() {
            const [styles, setStyles] = React.useState({});
            return React.createElement(BlockAdvancedForm, {
                blockType: 'HtmlBlock',
                styles,
                onChange: (key, val) => {
                    calls.push({ key, val });
                    setStyles((prev) => ({ ...prev, [key]: val }));
                },
            });
        }

        await act(async () => {
            root.render(React.createElement(AdvancedFixture));
        });

        const input = container.querySelector('input[aria-label="Custom Section ID"]');
        assert.ok(input);

        await act(async () => {
            triggerInputValue(input, '#pricing-box', false);
        });
        assert.equal(input.value, 'pricing-box');
        assert.ok(calls.some((c) => c.key === 'anchorId' && c.val === 'pricing-box'));
        assert.ok(
            Array.from(container.querySelectorAll('button')).some(
                (b) => b.textContent?.includes('#pricing-box')
            )
        );

        await act(async () => {
            triggerInputValue(input, 'cod-checkout', false);
        });
        assert.match(container.textContent || '', /avoid reserved IDs like cod-checkout/i);
        assert.equal(
            Array.from(container.querySelectorAll('button')).some((b) =>
                b.textContent?.includes('#cod-checkout')
            ),
            false
        );
    });
});

test('Canvas renders sanitized id attribute on HtmlBlock & native blocks', async () => {
    seedBuilder([
        {
            id: 'hero-1',
            type: 'HeroBlock',
            props: { headline: 'Title', ctaText: 'Go', ctaTarget: '#ai-section' },
            styles: { anchorId: 'hero-top' },
        },
        {
            id: 'html-1',
            type: 'HtmlBlock',
            props: { html: '<div class="wrap">Custom AI Section</div>', css: '.wrap{padding:12px;}' },
            styles: { anchorId: 'ai-section' },
        },
    ]);

    await withDom(async ({ container, root }) => {
        await act(async () => {
            root.render(
                React.createElement(
                    DndContext,
                    null,
                    React.createElement(Canvas, {
                        blockDefinitions: {},
                        onOpenTemplates: () => {},
                        onOpenAi: () => {},
                    })
                )
            );
        });

        assert.ok(container.querySelector('#hero-top'), 'HeroBlock should render id="hero-top"');
        assert.ok(container.querySelector('#ai-section'), 'HtmlBlock should render id="ai-section"');
    });
});

test('CtaDestinationControl and HtmlVisualEditor offer 1-click page section anchors', async () => {
    seedBuilder([
        {
            id: 'html-sec',
            type: 'HtmlBlock',
            props: { html: '<a href="#cod-checkout">Jump</a>', css: '' },
            styles: { anchorId: 'pricing-box' },
        },
    ]);

    await withDom(async ({ container, root }) => {
        let appliedCta = '';
        await act(async () => {
            root.render(
                React.createElement(CtaDestinationControl, {
                    label: 'Button Target',
                    value: 'https://example.com',
                    onChange: (next) => {
                        appliedCta = next;
                    },
                })
            );
        });

        const anchorBtn = Array.from(container.querySelectorAll('button')).find(
            (btn) => btn.textContent?.trim() === '#pricing-box'
        );
        assert.ok(anchorBtn, 'CtaDestinationControl should list #pricing-box chip');

        await act(async () => {
            anchorBtn.click();
        });
        assert.equal(appliedCta, '#pricing-box');

        let latestHtml = '<section><a href="#cod-checkout">Jump</a></section>';
        await act(async () => {
            root.render(
                React.createElement(HtmlVisualEditor, {
                    html: latestHtml,
                    css: '',
                    onChangeHtml: (next) => {
                        latestHtml = next;
                    },
                    onChangeCss: () => {},
                    onChangeBoth: (patch) => {
                        if (typeof patch.html === 'string') {
                            latestHtml = patch.html;
                        }
                    },
                })
            );
        });

        const htmlAnchorBtn = Array.from(container.querySelectorAll('button')).find(
            (btn) => btn.textContent?.trim() === '#pricing-box'
        );
        assert.ok(htmlAnchorBtn, 'HtmlVisualEditor should list #pricing-box chip under links');

        await act(async () => {
            htmlAnchorBtn.click();
        });
        assert.match(latestHtml, /href="#pricing-box"/);
    });
});
