import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const outfile = resolve('node_modules/.cache/builder-feedback-language.mjs');
await build({ stdin: { contents: `export { editorFeedbackText } from './resources/js/Builder/editorFeedback'; export { setAdminLanguage, useAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';`, resolveDir: resolve('.'), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', outfile });
const { editorFeedbackText, setAdminLanguage, useAdminLanguage } = await import(`file://${outfile}`);
test('visible builder feedback switches language without modifying server details or form state', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const detail = 'blocks.0: merchant-specific diagnostic';
    function App() { const bn = useAdminLanguage() === 'bn'; const [draft] = useState('Merchant draft'); return React.createElement('div', null, React.createElement('p', null, editorFeedbackText({ en: 'Could not save', bn: 'সংরক্ষণ করা যায়নি', detail }, bn)), React.createElement('input', { value: draft, readOnly: true })); }
    try {
        await act(async () => root.render(React.createElement(App)));
        assert.match(document.body.textContent, /Could not save: blocks\.0/);
        await act(async () => setAdminLanguage('bn'));
        assert.match(document.body.textContent, /সংরক্ষণ করা যায়নি: blocks\.0/); assert.match(document.body.textContent, /merchant-specific diagnostic/);
        assert.equal(document.querySelector('input').value, 'Merchant draft');
        assert.equal(editorFeedbackText('Opaque server response', true), 'Opaque server response');
        assert.equal(editorFeedbackText(null, true), null);
        await act(async () => setAdminLanguage('en')); assert.match(document.body.textContent, /Could not save/);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
