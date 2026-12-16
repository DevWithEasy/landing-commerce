import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const block = new URL('../../node_modules/.cache/business-contact-test.mjs', import.meta.url);
const inspector = new URL('../../node_modules/.cache/business-contact-inspector-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/BusinessContactBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(block) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/BusinessContactInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspector) }),
]);
const { BusinessContactBlock } = await import(block.href);
const { BusinessContactInspector } = await import(inspector.href);
const h = React.createElement;

test('contact preview displays merchant data, safe links and visibility', () => {
    const props = { title: 'Contact', businessName: 'Example', address: 'Hidden address', showAddress: false, phone: '+880 1700-000000', email: 'a@example.com', websiteUrl: 'https://example.com/?a=1&b=2', contactLinks: [
        { id: '1', label: 'Social', url: 'https://example.com/social', visible: true },
        { id: '2', label: 'Hidden', url: 'https://example.com/hidden', visible: false },
        { id: '3', label: 'Bad', url: 'javascript:alert(1)', visible: true },
    ] };
    const html = renderToStaticMarkup(h(BusinessContactBlock, { props }));
    assert.match(html, /Example/); assert.match(html, /tel:\+8801700000000/); assert.match(html, /mailto:a%40example.com/);
    assert.match(html, /href="https:\/\/example.com\/\?a=1&amp;b=2"/); assert.match(html, />Social<\/a>/);
    assert.doesNotMatch(html, /Hidden address|>Hidden<|>Bad<|href="javascript:/);
    const unsafe = renderToStaticMarkup(h(BusinessContactBlock, { props: { phone: '123" onclick=bad', websiteUrl: 'https://example.com\\@evil.com', accentColor: 'red;display:none', businessName: '<script>bad</script>' } }));
    assert.doesNotMatch(unsafe, /href=|<script>|red;display:none/); assert.match(unsafe, /&lt;script&gt;/);
});

test('contact inspector adds, reorders, hides and removes links', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let latest;
    function App() { const [props, setProps] = useState({ contactLinks: [] }); latest = props; return h(BusinessContactInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) }); }
    const button = text => [...document.querySelectorAll('button')].find(element => element.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        await act(async () => button('Social links').click());
        await act(async () => button('Add link').click());
        await act(async () => button('Add link').click());
        const ids = latest.contactLinks.map(link => link.id); assert.equal(new Set(ids).size, 2);
        await act(async () => document.querySelector('[aria-label="Move link 2 up"]').click());
        assert.deepEqual(latest.contactLinks.map(link => link.id), ids.reverse());
        const toggle = [...document.querySelectorAll('label')].find(label => label.textContent.includes('Show link 1')).querySelector('input');
        await act(async () => toggle.click()); assert.equal(latest.contactLinks[0].visible, false);
        await act(async () => document.querySelector('[aria-label="Remove link 1"]').click()); assert.equal(latest.contactLinks.length, 1);
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
