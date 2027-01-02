import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = new URL('../../node_modules/.cache/builder-sidebar-language.mjs', import.meta.url);
await build({ stdin: { contents: `export { PageSettingsInspector } from './resources/js/Builder/components/PageSettingsInspector'; export { ResponsiveWorkflow } from './resources/js/Builder/components/ResponsiveWorkflow'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(out) });
const { PageSettingsInspector, ResponsiveWorkflow, setAdminLanguage, useBuilderStore } = await import(out.href);
const h = React.createElement;
const btn = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);

test('page settings language switching preserves chosen page styles and controls', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    useBuilderStore.getState().setAst({ version: 1, blocks: [], settings: {} });
    try {
        await act(async () => root.render(h(PageSettingsInspector, {})));
        await act(async () => btn('InterClean English sans-serifFast & Secure Cash On Delivery').click());
        await act(async () => document.querySelector('[aria-label="Mint"]').click());
        const before = JSON.stringify(useBuilderStore.getState().ast);
        await act(async () => setAdminLanguage('bn'));
        assert.ok(btn('Typography')); assert.ok(document.querySelector('[aria-label="Background Color"]'));
        assert.equal(JSON.stringify(useBuilderStore.getState().ast), before);
        await act(async () => document.querySelector('[aria-label="আকাশি"]').click());
        assert.equal(useBuilderStore.getState().ast.settings.backgroundColor, '#f0f9ff');
        assert.equal(useBuilderStore.getState().ast.settings.fontFamily, "'Inter', sans-serif");
        await act(async () => setAdminLanguage('en'));
        assert.ok(document.querySelector('[aria-label="Background Color"]'));
        await act(async () => btn('Theme DefaultInherits Store Appearance fontথিম ও কালার সেটিংস থেকে নির্বাচিত ফন্ট').click());
        assert.equal(useBuilderStore.getState().ast.settings.fontFamily, '');
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});

test('responsive copy language switches retain source, data and confirmation safety', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const styles = { color: '#123456', responsive: { tablet: { fontSize: '25px' }, mobile: { color: '#abcdef' } } };
    let changes = []; let confirmation = ''; dom.window.confirm = message => { confirmation = message; return false; };
    try {
        await act(async () => root.render(h(ResponsiveWorkflow, { styles, viewport: 'mobile', onChange: value => changes.push(value) })));
        const select = document.querySelector('[aria-label="Copy styles from"]');
        await act(async () => { select.value = 'tablet'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        await act(async () => setAdminLanguage('bn'));
        assert.equal(document.querySelector('[aria-label="যে ডিভাইস থেকে স্টাইল কপি করবেন"]').value, 'tablet');
        await act(async () => document.querySelector('[aria-label="মোবাইল-এ কপি করুন"]').click());
        assert.match(confirmation, /প্রতিস্থাপন/); assert.equal(changes.length, 0); assert.equal(styles.responsive.mobile.color, '#abcdef');
        dom.window.confirm = () => true;
        await act(async () => document.querySelector('[aria-label="মোবাইল-এ কপি করুন"]').click());
        assert.deepEqual(changes[0].responsive.mobile, { fontSize: '25px' });
        await act(async () => setAdminLanguage('en'));
        assert.equal(document.querySelector('[aria-label="Copy styles from"]').value, 'tablet');
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
