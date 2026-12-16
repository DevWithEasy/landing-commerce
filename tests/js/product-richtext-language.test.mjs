import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/products/create' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
const outfile = resolve('node_modules/.cache/product-richtext-language-test.mjs');
await build({ stdin: { contents: `export { RichTextEditor } from './resources/js/Shared/RichTextEditor';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile });
const { RichTextEditor } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');
const h = React.createElement;
const button = (label) => document.querySelector(`[aria-label="${label}"]`);
const reactProps = (el) => el[Object.keys(el).find((key) => key.startsWith('__reactProps$'))];

test('rich text translation preserves visual content, source edits and formatting commands', async () => {
    const root = createRoot(document.getElementById('root')); const commands = []; let current;
    document.queryCommandState = () => false; document.execCommand = (...args) => { commands.push(args); return true; };
    function Harness() {
        const [language, setLanguage] = useState('en'); const [value, setValue] = useState('<p>Original <strong>content</strong></p>'); current = value;
        return h(React.Fragment, null, h('button', { onClick: () => setLanguage(v => v === 'en' ? 'bn' : 'en') }, 'Switch language'),
            h(RichTextEditor, { language, id: 'description', label: language === 'bn' ? 'বিবরণ' : 'Description', value, onChange: setValue }));
    }
    try {
        await act(async () => root.render(h(Harness)));
        const visual = document.querySelector('[contenteditable=true]');
        assert.equal(visual.innerHTML, '<p>Original <strong>content</strong></p>');
        await act(async () => button('Bold (Ctrl+B)').click()); assert.equal(commands[0][0], 'bold');
        await act(async () => { visual.innerHTML = '<p>New <em>content</em></p>'; visual.dispatchEvent(new dom.window.Event('input', { bubbles: true })); });
        assert.equal(current, '<p>New <em>content</em></p>');
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent === 'Switch language').click());
        assert.equal(visual.innerHTML, '<p>New <em>content</em></p>'); assert.ok(button('বোল্ড (Ctrl+B)'));
        await act(async () => button('HTML কোড এডিটরে যান').click());
        const source = document.querySelector('textarea'); assert.equal(source.value, '<p>New <em>content</em></p>'); assert.equal(source.id, 'description');
        await act(async () => reactProps(source).onChange({ currentTarget: { value: '<h2>Source text</h2>' } }));
        assert.equal(current, '<h2>Source text</h2>');
        await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent === 'Switch language').click());
        assert.equal(document.querySelector('textarea').value, '<h2>Source text</h2>'); assert.ok(button('Switch to Visual Editor'));
        await act(async () => { button('Switch to Visual Editor').click(); await new Promise(resolve => setTimeout(resolve, 60)); });
        assert.equal(visual.innerHTML, '<h2>Source text</h2>'); assert.equal(current, '<h2>Source text</h2>');
        assert.equal(visual.id, 'description');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
