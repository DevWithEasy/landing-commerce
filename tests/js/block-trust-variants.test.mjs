import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const output = new URL('../../node_modules/.cache/block-trust-variants-test.mjs', import.meta.url);
await build({
    entryPoints: [
        'resources/js/Builder/blocks/ReviewsBlock.tsx',
        'resources/js/Builder/blocks/BenefitsGridBlock.tsx',
        'resources/js/Builder/blocks/FaqBlock.tsx',
        'resources/js/Builder/blocks/CountdownTimerBlock.tsx',
    ],
    bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic',
    outExtension: { '.js': '.mjs' },
    outdir: fileURLToPath(new URL('../../node_modules/.cache/trust-variants-dir', import.meta.url)),
});
const dir = new URL('../../node_modules/.cache/trust-variants-dir/', import.meta.url);
const { ReviewsBlock } = await import(new URL('ReviewsBlock.mjs', dir).href);
const { BenefitsGridBlock } = await import(new URL('BenefitsGridBlock.mjs', dir).href);
const { FaqBlock } = await import(new URL('FaqBlock.mjs', dir).href);
const { CountdownTimerBlock } = await import(new URL('CountdownTimerBlock.mjs', dir).href);

const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, { props, isEditor: true }));

test('reviews trust variants render markers while legacy stays classic', () => {
    const items = [{ id: 'r1', rating: 5, authorName: 'Ada', authorLocation: 'Dhaka', comment: 'Nice' }];
    const legacy = render(ReviewsBlock, { title: 'R', items });
    assert.match(legacy, /grid-cols-1 @min-\[768px\]:grid-cols-2 @min-\[800px\]:grid-cols-3/);
    assert.doesNotMatch(legacy, /columns-1 @min-\[640px\]:columns-2/);

    const wall = render(ReviewsBlock, { title: 'R', items, designVariant: 'quote-wall' });
    assert.match(wall, /columns-1 @min-\[768px\]:columns-2 @min-\[800px\]:columns-3/);
    assert.match(wall, /border-l-4 border-l-amber-400/);

    const strip = render(ReviewsBlock, { title: 'R', items, designVariant: 'compact-strip' });
    assert.match(strip, /line-clamp-2/);
    assert.match(strip, /width:13px/);
    assert.match(strip, /@min-\[1024px\]:grid-cols-4/);
});

test('benefits grid variants render hover lift, accent top and glass styling', () => {
    const items = [{ id: 'b1', title: 'T', description: 'D' }];
    const legacy = render(BenefitsGridBlock, { items });
    assert.doesNotMatch(legacy, /hover:-translate-y-1/);
    assert.doesNotMatch(legacy, /backdrop-blur-md/);

    const bento = render(BenefitsGridBlock, { items, designVariant: 'bento-soft' });
    assert.match(bento, /hover:-translate-y-1 duration-200/);
    assert.match(bento, /rounded-full ring-1/);

    const glass = render(BenefitsGridBlock, { items, designVariant: 'glass' });
    assert.match(glass, /bg-white\/70 backdrop-blur-md border-white\/40/);
});

test('faq split layout renders sticky sidebar with help card and legacy stays centered', () => {
    const items = [{ id: 'q1', question: 'Q?', answer: 'A' }];
    const legacy = render(FaqBlock, { title: 'FAQ', items });
    assert.match(legacy, /max-w-3xl/);
    assert.doesNotMatch(legacy, /lg:grid-cols-12/);

    const split = render(FaqBlock, { title: 'FAQ', items, layout: 'split', eyebrowText: 'Support', subtitle: 'Answers', helpCardButtonText: 'Chat' });
    assert.match(split, /lg:grid-cols-12/);
    assert.match(split, /lg:sticky/);
    assert.match(split, /data-lc-el="help-card"/);
    assert.match(split, /data-lc-el="eyebrow"/);
});

test('countdown clean-pill and flip-cards restyle timeboxes while legacy stays shadowed', () => {
    const targetDate = new Date(Date.now() + 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const legacy = render(CountdownTimerBlock, { targetDate });
    assert.match(legacy, /rounded-xl\s+shadow-md/);

    const pill = render(CountdownTimerBlock, { targetDate, designVariant: 'clean-pill' });
    assert.match(pill, /rounded-xl rounded-2xl|rounded-2xl/);
    assert.match(pill, /inset 0 2px 0 rgba\(255, 255, 255, 0\.25\)/);

    const flip = render(CountdownTimerBlock, { targetDate, designVariant: 'flip-cards' });
    assert.match(flip, /rounded-lg/);
    assert.match(flip, /inset 0 -2px 0 rgba\(2, 6, 23, 0\.15\)/);
});
