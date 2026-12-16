import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const block = new URL('../../node_modules/.cache/footer-test.mjs', import.meta.url);
const inspector = new URL('../../node_modules/.cache/footer-inspector-test.mjs', import.meta.url);
const helpers = new URL('../../node_modules/.cache/footer-links-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/FooterBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(block) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/FooterInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspector) }),
    build({ entryPoints: ['resources/js/Builder/blocks/footerLinks.ts'], bundle: true, format: 'esm', platform: 'node', packages: 'external', outfile: fileURLToPath(helpers) }),
]);
const { FooterBlock } = await import(block.href); const { FooterInspector } = await import(inspector.href); const { safeFooterLink } = await import(helpers.href); const h = React.createElement;

test('footer allows safe links only and displays editable contact, policies and layout', () => {
    for (const value of ['/privacy', '#checkout', 'https://example.com/a?x=1&y=2']) assert.equal(safeFooterLink(value), value);
    for (const value of ['//evil.com', '/\\evil.com', 'javascript:alert(1)', 'https://example.com:99999', 'https://example.com" onclick="x']) assert.equal(safeFooterLink(value), '');
    const props = { brandName: 'Example', phone: '+880 1700-000000', email: 'a@example.com', copyright: '© Example', desktopColumns: '4', mobileColumns: '2', groups: [
        { id: 'p', title: 'Policies', visible: true, links: [{ id: '1', label: 'Privacy', url: '/privacy', visible: true }, { id: '2', label: 'Hidden', url: '#hidden', visible: false }, { id: '3', label: 'Bad', url: 'javascript:alert(1)', visible: true }] },
        { id: 'q', title: 'Hidden group', visible: false, links: [{ id: '4', label: 'No', url: '/no', visible: true }] },
    ] };
    const html = renderToStaticMarkup(h(FooterBlock, { props }));
    assert.match(html, /href="\/privacy"/); assert.match(html, /tel:\+8801700000000/); assert.match(html, /mailto:a%40example.com/);
    assert.match(html, /--footer-mobile:2;--footer-desktop:4/); assert.match(html, /© Example/);
    assert.doesNotMatch(html, /Hidden|>Bad<|href="javascript:/);
    const unsafe = renderToStaticMarkup(h(FooterBlock, { props: { brandName: '<script>bad</script>', backgroundColor: 'red;display:none', phone: '123" onclick=bad' } }));
    assert.match(unsafe, /&lt;script&gt;/); assert.doesNotMatch(unsafe, /<script>|red;display:none|href="tel:/);
});

test('footer inspector adds, reorders, hides and removes groups and links', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let latest;
    function App() { const [props, setProps] = useState({ groups: [] }); latest = props; return h(FooterInspector, { props, onChange: (key, value) => setProps(prev => ({ ...prev, [key]: value })) }); }
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(App))); await act(async () => button('Links & policies').click());
        await act(async () => button('Add group').click()); await act(async () => button('Add group').click());
        const ids = latest.groups.map(group => group.id); assert.equal(new Set(ids).size, 2);
        await act(async () => document.querySelector('[aria-label="Move group 2 up"]').click()); assert.deepEqual(latest.groups.map(group => group.id), ids.reverse());
        await act(async () => button('Add link').click()); await act(async () => button('Add link').click());
        const linkIds = latest.groups[0].links.map(link => link.id);
        await act(async () => document.querySelector('[aria-label="Move group 1 link 2 up"]').click()); assert.deepEqual(latest.groups[0].links.map(link => link.id), linkIds.reverse());
        const toggle = [...document.querySelectorAll('label')].find(label => label.textContent.includes('Show group 1 link 1')).querySelector('input');
        await act(async () => toggle.click()); assert.equal(latest.groups[0].links[0].visible, false);
        await act(async () => document.querySelector('[aria-label="Remove group 1 link 1"]').click()); assert.equal(latest.groups[0].links.length, 1);
        await act(async () => document.querySelector('[aria-label="Remove group 1"]').click()); assert.equal(latest.groups.length, 1);
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});
