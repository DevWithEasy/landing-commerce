import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const out = new URL('../../node_modules/.cache/ai-refine-design.mjs', import.meta.url);
await build({
    stdin: {
        contents: `
            export { AiGenerateModal } from './resources/js/Builder/components/AiGenerateModal';
            export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'entry.ts',
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: fileURLToPath(out),
});

const { AiGenerateModal, useBuilderStore } = await import(out.href);
const h = React.createElement;

function setupDom() {
    const dom = new JSDOM('<!doctype html><html><head><meta name="csrf-token" content="test-csrf"></head><body><div id="root"></div></body></html>', {
        url: 'https://example.test/admin/builder',
    });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    return dom;
}

function setTextarea(el, value) {
    const propsKey = Object.keys(el).find((k) => k.startsWith('__reactProps$'));
    el[propsKey].onChange({ target: { value } });
}

test('store replaces a root or nested target block in place with undo/redo support', () => {
    const store = useBuilderStore.getState();
    store.setAst({
        version: 1,
        blocks: [
            {
                id: 'container_1',
                type: 'ContainerBlock',
                props: { direction: 'column' },
                styles: {},
                children: [
                    { id: 'old_child', type: 'HeadingBlock', props: { text: 'Original Heading' }, styles: {} },
                ],
            },
        ],
        settings: {},
    });

    const ok = useBuilderStore.getState().replaceTargetWithBlocks('old_child', [
        { id: 'new_1', type: 'HeadingBlock', props: { text: 'Refined Heading' }, styles: {} },
        { id: 'new_2', type: 'TextBlock', props: { content: 'Added subtitle' }, styles: {} },
    ]);

    assert.equal(ok, true);
    const updatedChildren = useBuilderStore.getState().ast.blocks[0].children;
    assert.equal(updatedChildren.length, 2);
    assert.equal(updatedChildren[0].props.text, 'Refined Heading');
    assert.equal(updatedChildren[1].props.content, 'Added subtitle');

    useBuilderStore.getState().undo();
    const revertedChildren = useBuilderStore.getState().ast.blocks[0].children;
    assert.equal(revertedChildren.length, 1);
    assert.equal(revertedChildren[0].id, 'old_child');
});

test('store addBlocks inserts AI blocks at explicit index right below the selected section', () => {
    const store = useBuilderStore.getState();
    store.setAst({
        version: 1,
        blocks: [
            { id: 'blk_first', type: 'HeroBlock', props: {}, styles: {} },
            { id: 'blk_last', type: 'FooterBlock', props: {}, styles: {} },
        ],
        settings: {},
    });

    const ok = useBuilderStore.getState().addBlocks(
        [{ id: 'blk_ai_mid', type: 'HtmlBlock', props: { html: '<p>Mid</p>' }, styles: {} }],
        null,
        1
    );

    assert.equal(ok, true);
    assert.deepEqual(
        useBuilderStore.getState().ast.blocks.map((b) => b.id),
        ['blk_first', 'blk_ai_mid', 'blk_last']
    );
});

test('AI modal supports iterative refine after generation and retains preview on error', async () => {
    const dom = setupDom();
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    const calls = [];
    const originalFetch = globalThis.fetch;

    let failNext = false;
    globalThis.fetch = async (_url, opts) => {
        const body = JSON.parse(opts.body);
        calls.push(body);
        if (failNext) {
            return { ok: false, json: async () => ({ success: false, message: 'Server error' }) };
        }
        return {
            ok: true,
            json: async () => ({
                success: true,
                blocks: [
                    {
                        id: `blk_${calls.length}`,
                        type: 'HtmlBlock',
                        props: {
                            html: calls.length === 1 ? '<section><h1>Initial Hero</h1></section>' : '<section><h1>Refined Hero</h1></section>',
                            css: '.hero { color: #000; }',
                        },
                        styles: {},
                    },
                ],
            }),
        };
    };

    try {
        await act(async () =>
            root.render(
                h(AiGenerateModal, {
                    isOpen: true,
                    onClose: () => {},
                    onInsert: () => {},
                    landingPageId: 1,
                    aiConfig: { configured: true, enabled: true, model: null },
                })
            )
        );

        await act(async () => setTextarea(document.getElementById('ai-design-prompt'), 'Build initial hero'));
        await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Generate design')).click());

        assert.equal(calls.length, 1);
        assert.equal(calls[0].current_design, undefined);
        assert.match(document.querySelector('iframe')?.getAttribute('srcdoc') || '', /Initial Hero/);
        assert.ok([...document.querySelectorAll('button')].find((b) => b.textContent.includes('Refine this design')));

        failNext = true;
        await act(async () => setTextarea(document.getElementById('ai-design-prompt'), 'Attempt failing change'));
        await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Refine design')).click());
        assert.match(document.querySelector('iframe')?.getAttribute('srcdoc') || '', /Initial Hero/);
        assert.match(document.body.textContent, /Server error/);

        failNext = false;
        await act(async () => setTextarea(document.getElementById('ai-design-prompt'), 'Make title say Refined Hero'));
        await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Refine design')).click());

        assert.equal(calls.length, 3);
        assert.ok(calls[2].current_design.html.includes('Initial Hero'));
        const refinedSrcDoc = document.querySelector('iframe')?.getAttribute('srcdoc') || '';
        assert.match(refinedSrcDoc, /Refined Hero/);
        assert.match(refinedSrcDoc, /Hind\+Siliguri/);
        assert.match(document.body.textContent, /Updated \(1\)/);
    } finally {
        globalThis.fetch = originalFetch;
        await act(async () => root.unmount());
        dom.window.close();
    }
});

test('AI modal editingTarget mode loads canvas block and calls onReplace instead of onInsert', async () => {
    const dom = setupDom();
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    const calls = [];
    const replaced = [];
    const inserted = [];
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (_url, opts) => {
        const body = JSON.parse(opts.body);
        calls.push(body);
        return {
            ok: true,
            json: async () => ({
                success: true,
                blocks: [{ id: 'new_blk', type: 'HeadingBlock', props: { text: 'Updated Canvas Heading', tag: 'h2' }, styles: {} }],
            }),
        };
    };

    try {
        await act(async () =>
            root.render(
                h(AiGenerateModal, {
                    isOpen: true,
                    onClose: () => {},
                    onInsert: (blocks) => inserted.push(blocks),
                    onReplace: (targetId, blocks) => replaced.push({ targetId, blocks }),
                    editingTarget: {
                        blockId: 'canvas_blk_9',
                        mode: 'blocks',
                        label: 'Heading',
                        blocks: [{ id: 'canvas_blk_9', type: 'HeadingBlock', props: { text: 'Old Canvas Heading', tag: 'h2' }, styles: {} }],
                    },
                    landingPageId: 1,
                    aiConfig: { configured: true, enabled: true, model: null },
                })
            )
        );

        assert.match(document.body.textContent, /Old Canvas Heading/);
        const updatePageBtnBefore = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Update on page'));
        assert.equal(updatePageBtnBefore.disabled, true);

        await act(async () => setTextarea(document.getElementById('ai-design-prompt'), 'Change text to Updated Canvas Heading'));
        await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Refine design')).click());

        assert.equal(calls.length, 1);
        assert.equal(calls[0].mode, 'blocks');
        assert.equal(calls[0].current_design.blocks[0].id, 'canvas_blk_9');
        assert.match(document.body.textContent, /Updated Canvas Heading/);

        const updatePageBtnAfter = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Update on page'));
        assert.equal(updatePageBtnAfter.disabled, false);
        await act(async () => updatePageBtnAfter.click());

        assert.equal(inserted.length, 0);
        assert.equal(replaced.length, 1);
        assert.equal(replaced[0].targetId, 'canvas_blk_9');
        assert.equal(replaced[0].blocks[0].props.text, 'Updated Canvas Heading');
    } finally {
        globalThis.fetch = originalFetch;
        await act(async () => root.unmount());
        dom.window.close();
    }
});
