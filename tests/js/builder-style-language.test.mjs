import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const out = resolve('node_modules/.cache/builder-style-language.mjs');
await build({ stdin: { contents: `export { BlockStylesForm, BlockAdvancedForm } from './resources/js/Builder/components/inspector/StyleAndAdvancedForms'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: out });
const { BlockStylesForm, BlockAdvancedForm, setAdminLanguage } = await import(`file://${out}`);
const h = React.createElement;
test('style language changes preserve values and localize controls', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let current;
    function App() { const [styles, setStyles] = useState({ backgroundColor: '#123456', width: '75%', padding: '1px 2px 3px 4px' }); current = styles; const change = (key, value) => setStyles(prev => ({ ...prev, [key]: value })); return h(React.Fragment, null, h(BlockStylesForm, { styles, onChange: change }), h(BlockAdvancedForm, { styles, onChange: change })); }
    try {
        await act(async () => root.render(h(App)));
        assert.match(document.body.textContent, /Margin & Padding/);
        const before = JSON.stringify(current);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(JSON.stringify(current), before);
        assert.match(document.body.textContent, /মার্জিন ও প্যাডিং/);
        assert.ok(document.querySelector('[aria-label="মার্জিন-এর একক"]'));
        await act(async () => setAdminLanguage('en'));
        assert.equal(JSON.stringify(current), before);
        assert.match(document.body.textContent, /Margin & Padding/);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
