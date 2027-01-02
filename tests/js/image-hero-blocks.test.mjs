import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolve } from 'node:path';

const output = new URL('../../node_modules/.cache/image-hero-blocks-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { ImageBlock } from './resources/js/Builder/blocks/ImageBlock'; export { HeroBlock } from './resources/js/Builder/blocks/HeroBlock'; export { buildRootStyleCss } from './resources/js/Builder/styleSystem'; export { buildPublishChecklist } from './resources/js/Builder/publishChecklist';`, resolveDir: resolve('.'), sourcefile: 'image-hero-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { ImageBlock, HeroBlock, buildRootStyleCss, buildPublishChecklist } = await import(output.href);
const render = (component, props, styles = {}) => renderToStaticMarkup(React.createElement(component, { props, styles, isEditor: true }));

test('image ratio, alignment, width and corners work in the canvas', () => {
    const html = render(ImageBlock, { imageUrl: '/a.jpg', aspectRatio: '16/9', align: 'right' }, { maxWidth: '50%', borderRadius: '24px' });
    assert.match(html, /items-end/);
    assert.match(html, /class="lc-image-frame" style="max-width:50%;width:100%"/);
    assert.match(html, /border-radius:24px;width:100%;aspect-ratio:16\/9;object-fit:cover/);
    const block = { id: 'i', type: 'ImageBlock', props: {}, styles: { maxWidth: '50%' } };
    assert.doesNotMatch(buildRootStyleCss(block), /max-width/, 'the width must not be applied twice');
    assert.match(buildRootStyleCss({ ...block, type: 'ButtonBlock' }), /max-width/);
});

test('hero headline is only aligned beside an image', () => {
    const base = { headline: 'Title', headlineAlign: 'left', showImagePlaceholder: false };
    assert.doesNotMatch(render(HeroBlock, base), /text-align:left/);
    assert.match(render(HeroBlock, { ...base, imageUrl: '/a.jpg' }), /text-align:left/);
});

test('checklist names blocks that customers will not see', () => {
    const issues = (type, props) => buildPublishChecklist({ version: 1, blocks: [{ id: 'b', type, props, styles: {} }] }, [], true, 'en').map(issue => issue.id);
    for (const [type, empty, filled] of [
        ['ImageBlock', {}, { imageUrl: '/a.jpg' }],
        ['VideoBlock', { videoUrl: '' }, { videoUrl: 'https://youtu.be/aqz-KE-bpKQ' }],
        ['BeforeAfterBlock', { beforeImageUrl: '/a.jpg' }, { beforeImageUrl: '/a.jpg', afterImageUrl: '/b.jpg' }],
        ['ImageCarouselBlock', { images: [{ imageUrl: '' }] }, { images: [{ imageUrl: '/a.jpg' }] }],
        ['ScreenshotReviewCarouselBlock', { items: [] }, { items: [{ imageUrl: '/a.jpg' }] }],
        ['ProductSpecificationsBlock', { specRows: [{ label: 'x', value: '' }] }, { specRows: [{ label: 'x', value: 'y' }] }],
        ['SizeGuideBlock', { sizeChart: { rows: [{ cells: [''] }] } }, { sizeChart: { rows: [{ cells: ['M'] }] } }],
    ]) {
        assert.ok(issues(type, empty).includes('b-unfinished'), type);
        assert.ok(!issues(type, filled).includes('b-unfinished'), type);
    }
});
