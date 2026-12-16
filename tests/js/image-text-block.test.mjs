import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';

const output = new URL('../../node_modules/.cache/image-text-block-test.mjs', import.meta.url);
await build({ entryPoints: ['resources/js/Builder/blocks/ImageTextBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(output) });
const { ImageTextBlock, safeImageTextUrl } = await import(output.href);
const render = (props, isEditor = true) => renderToStaticMarkup(React.createElement(ImageTextBlock, { props, isEditor }));

test('image text preview renders editable content and desktop/mobile layout settings', () => {
    const html = render({ title: 'Real product', description: 'Simple details', imageUrl: '/media/product.jpg', altText: 'Blue bag', imagePosition: 'right', mobileImagePosition: 'last', buttonText: 'Order', buttonTarget: '#cod-checkout', buttonBgColor: '#e11d48' });
    assert.match(html, /lc-image-text-desktop-right lc-image-text-mobile-last/);
    assert.match(html, /alt="Blue bag"/);
    assert.match(html, /data-lc-el="title"[^>]*>Real product/);
    assert.match(html, /href="#cod-checkout"/);
    assert.match(html, /background-color:#e11d48/);
    assert.match(html, /@container \(min-width: 768px\)/);
    assert.doesNotMatch(render({ title: 'No action', showButton: false, buttonText: 'Order' }), /data-lc-el="button"/);
});

test('unsafe destinations, image URLs, and button CSS are not rendered', () => {
    for (const url of ['javascript:alert(1)', 'data:text/html,hi', '//evil.test/x', '/\\evil.test', 'https://evil.test/\nfoo']) {
        assert.equal(safeImageTextUrl(url), '');
    }
    assert.equal(safeImageTextUrl('tel:+8801700000000'), 'tel:+8801700000000');
    assert.equal(safeImageTextUrl('mailto:user@example.com'), 'mailto:user@example.com');
    assert.equal(safeImageTextUrl('tel:+8801', true), '');
    const html = render({ title: '<script>alert(1)</script>', imageUrl: 'data:text/html,hi', buttonText: 'Go', buttonTarget: 'javascript:alert(1)', buttonBgColor: 'red;display:none' });
    assert.doesNotMatch(html, /href="javascript:|src="data:|red;display:none|<script>/);
    assert.match(html, /aria-disabled="true"/);
});

test('published renderer exposes the same responsive layout and editable element hooks', () => {
    const blade = readFileSync('resources/views/builder/blocks/image-text.blade.php', 'utf8');
    const react = readFileSync('resources/js/Builder/blocks/ImageTextBlock.tsx', 'utf8');
    const hooks = (s) => [...new Set([...s.matchAll(/data-lc-el="([^"]+)"/g)].map(m => m[1]))].sort();
    assert.deepEqual(hooks(blade), hooks(react));
    for (const token of ['lc-image-text-desktop-left', 'lc-image-text-desktop-right', 'lc-image-text-mobile-last', 'min-width: 768px']) {
        assert.ok(blade.includes(token) && react.includes(token), token);
    }
});
