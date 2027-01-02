import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const out = new URL('../../node_modules/.cache/page-primary-color.mjs', import.meta.url);
await build({
    stdin: {
        contents: `
            export { resolveExplicitPagePrimaryColor, resolveEffectivePagePrimaryColor } from './resources/js/Builder/styleSystem';
            export { PageSettingsInspector } from './resources/js/Builder/components/PageSettingsInspector';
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

const {
    resolveExplicitPagePrimaryColor,
    resolveEffectivePagePrimaryColor,
    PageSettingsInspector,
    useBuilderStore,
} = await import(out.href);

const h = React.createElement;

test('primary color precedence treats legacy #16a34a and theme source as inheriting active store theme', () => {
    assert.equal(resolveExplicitPagePrimaryColor({ primaryColor: '#16a34a' }), undefined);
    assert.equal(resolveExplicitPagePrimaryColor({ primaryColor: '#db2777', primaryColorSource: 'theme' }), undefined);
    assert.equal(resolveEffectivePagePrimaryColor({ primaryColor: '#16a34a' }, '#db2777'), '#db2777');
    assert.equal(resolveEffectivePagePrimaryColor({ primaryColor: '#059669', primaryColorSource: 'theme' }, '#db2777'), '#db2777');
    assert.equal(resolveExplicitPagePrimaryColor({ primaryColor: '#16a34a', primaryColorSource: 'custom' }), '#16a34a');
    assert.equal(resolveEffectivePagePrimaryColor({ primaryColor: '#16a34a', primaryColorSource: 'custom' }, '#db2777'), '#16a34a');
    assert.equal(resolveEffectivePagePrimaryColor({ primaryColor: '#2563eb' }, '#db2777'), '#2563eb');
});

test('page settings brand accent marks custom selection and resets back to store theme', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));

    useBuilderStore.getState().setThemePrimaryColor('#db2777');
    useBuilderStore.getState().setAst({
        version: 1,
        blocks: [],
        settings: { primaryColor: '#16a34a', fontFamily: '' },
    });

    try {
        await act(async () => root.render(h(PageSettingsInspector, {})));
        assert.ok(document.body.textContent.includes('Following Store Theme'));
        assert.equal(document.querySelector('button')?.textContent?.includes('Reset to Store Theme'), false);

        const colorInputs = [...document.querySelectorAll('input[type="text"]')];
        const primaryHexInput = colorInputs.find((input) => input.value === '#db2777');
        assert.ok(primaryHexInput, 'Expected brand accent input to display active Store Theme color #db2777');

        const nativeSetter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
        await act(async () => {
            nativeSetter.call(primaryHexInput, '#0f766e');
            primaryHexInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
            primaryHexInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
        });

        assert.equal(useBuilderStore.getState().ast.settings.primaryColor, '#0f766e');
        assert.equal(useBuilderStore.getState().ast.settings.primaryColorSource, 'custom');
        assert.ok(document.body.textContent.includes('Custom Page Color'));

        const resetBtn = [...document.querySelectorAll('button')].find(
            (btn) => btn.textContent?.trim() === 'Reset to Store Theme'
        );
        assert.ok(resetBtn, 'Expected Reset to Store Theme button when custom override is active');

        await act(async () => resetBtn.click());

        assert.equal(useBuilderStore.getState().ast.settings.primaryColorSource, 'theme');
        assert.equal(useBuilderStore.getState().ast.settings.primaryColor, '#db2777');
        assert.ok(document.body.textContent.includes('Following Store Theme'));
    } finally {
        await act(async () => root.unmount());
        dom.window.close();
    }
});
