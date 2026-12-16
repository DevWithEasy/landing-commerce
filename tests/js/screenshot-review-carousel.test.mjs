import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/screenshot-review-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { ScreenshotReviewCarouselBlock } from './resources/js/Builder/blocks/ScreenshotReviewCarouselBlock';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { ScreenshotReviewCarouselBlock } = await import(output.href);
const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/', runScripts: 'outside-only' });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new dom.window.Event('close')); };
const { createRoot } = await import('react-dom/client');
const click = async el => { assert.ok(el); await act(async () => el.click()); };
const items = [{ id: 'a', imageUrl: '/storage/a.webp', authorName: '<b>A</b>', source: 'Facebook', label: 'Product' }, { id: 'b', imageUrl: '/storage/b.png', authorName: 'B', source: 'Inbox', label: '' }];

test('builder preview navigates, expands the selected screenshot and safely renders text and urls', async () => {
 const root = createRoot(document.getElementById('root'));
 try {
  await act(async () => root.render(React.createElement(ScreenshotReviewCarouselBlock, { props: { title: 'Reviews', items }, isEditor: true })));
  assert.equal(document.querySelectorAll('.lc-sr-card').length, 2); assert.equal(document.querySelector('.lc-sr-meta b'), null);
  assert.match(document.querySelector('.lc-sr-nav').textContent, /01 \/ 02/);
  await click(document.querySelector('[aria-label="Next review"]')); assert.match(document.querySelector('.lc-sr-nav').textContent, /02 \/ 02/);
  await click(document.querySelector('[aria-label="Open review 2"]')); assert.equal(document.querySelector('dialog[open] img').getAttribute('src'), '/storage/b.png');
  await click(document.querySelector('[aria-label="Close review image"]')); assert.equal(document.querySelector('dialog'), null);
  await act(async () => root.render(React.createElement(ScreenshotReviewCarouselBlock, { props: { items: [{ ...items[0], imageUrl: 'javascript:alert(1)' }] }, isEditor: true })));
  assert.equal(document.querySelector('.lc-sr-image img'), null); assert.equal(document.querySelector('.lc-sr-nav'), null);
  await act(async () => root.render(React.createElement(ScreenshotReviewCarouselBlock, { props: { items: [{ id: 'empty', imageUrl: null, authorName: null, source: null, label: null }] }, isEditor: true })));
  assert.match(document.querySelector('.lc-sr-image').textContent, /Add a review screenshot/); assert.equal(document.querySelector('.lc-sr-meta strong').textContent, '');
 } finally { await act(async () => root.unmount()); }
});

test('title and subtitle visibility are independent and old blocks remain visible', async () => {
 const root = createRoot(document.getElementById('root'));
 const props = { title: 'Saved title', subtitle: 'Saved subtitle', items };
 try {
  for (const [showTitle, showSubtitle] of [[undefined, undefined], [false, true], [true, false], [false, false], [true, true]]) {
   await act(async () => root.render(React.createElement(ScreenshotReviewCarouselBlock, { props: { ...props, showTitle, showSubtitle }, isEditor: true })));
   assert.equal(Boolean(document.querySelector('[data-lc-el="title"]')), showTitle !== false);
   assert.equal(Boolean(document.querySelector('[data-lc-el="subtitle"]')), showSubtitle !== false);
   if (showTitle !== false) assert.equal(document.querySelector('[data-lc-el="title"]').textContent, 'Saved title');
   if (showSubtitle !== false) assert.equal(document.querySelector('[data-lc-el="subtitle"]').textContent, 'Saved subtitle');
   assert.equal(Boolean(document.querySelector('.lc-sr-heading')), showTitle !== false || showSubtitle !== false);
   assert.equal(document.querySelectorAll('.lc-sr-card').length, 2);
  }
 } finally { await act(async () => root.unmount()); }
});

test('published interaction handles independent navigation and full image dialog', async () => {
 document.getElementById('root').innerHTML = `<section data-sr-carousel data-autoplay="0"><button data-sr-card data-url="/a.png"><img src="/a.png" alt="A"></button><button data-sr-card data-url="/b.png"><img src="/b.png" alt="B"></button><span data-sr-count></span><button data-sr-prev></button><button data-sr-next></button><button data-sr-dot></button><button data-sr-dot></button><dialog data-sr-dialog><button data-sr-close></button><img></dialog></section>`;
 const script = (await readFile('resources/views/partials/screenshot-review-scripts.blade.php', 'utf8')).replace(/^<script>\s*/, '').replace(/\s*<\/script>\s*$/, '');
 dom.window.eval(script);
 document.querySelector('[data-sr-next]').click(); assert.equal(document.querySelector('[data-sr-count]').textContent, '02 / 02');
 document.querySelectorAll('[data-sr-card]')[1].click(); assert.equal(document.querySelector('dialog[open] img').getAttribute('src'), '/b.png');
 document.querySelector('[data-sr-close]').click(); assert.equal(document.querySelector('dialog').open, false);
 document.querySelector('[data-sr-prev]').click(); assert.equal(document.querySelector('[data-sr-count]').textContent, '01 / 02');
});

test('inspector can add and remove editable reviews without inventing customer content', async () => {
 const inspectorOutput = new URL('../../node_modules/.cache/screenshot-review-inspector.mjs', import.meta.url);
 await build({ stdin: { contents: `export { ScreenshotReviewInspector } from './resources/js/Builder/components/inspector/ScreenshotReviewInspector';`, resolveDir: resolve('.'), loader: 'tsx' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspectorOutput) });
 const { ScreenshotReviewInspector } = await import(inspectorOutput.href);
 document.getElementById('root').innerHTML = '';
 const root = createRoot(document.getElementById('root')); let state;
 function Editor() { const [props, setProps] = React.useState({ items: [], title: 'Original', subtitle: 'Details' }); state = props; return React.createElement(ScreenshotReviewInspector, { props, onChange: (key, value) => setProps(old => ({ ...old, [key]: value })) }); }
 try {
  await act(async () => root.render(React.createElement(Editor)));
  const toggle = label => [...document.querySelectorAll('label')].find(el => el.textContent.includes(label))?.querySelector('input');
  assert.equal(toggle('Show title').checked, true); assert.equal(toggle('Show subtitle').checked, true);
  await click(toggle('Show title')); assert.equal(state.showTitle, false); assert.equal(state.title, 'Original'); assert.equal(state.subtitle, 'Details');
  await click(toggle('Show subtitle')); assert.equal(state.showSubtitle, false);
  await click(toggle('Show title')); assert.equal(state.showTitle, true); assert.equal(state.title, 'Original');

  await click([...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Add'));
  assert.equal(state.items.length, 1); assert.equal(state.items[0].authorName, ''); assert.equal(state.items[0].imageUrl, '');
  await click([...document.querySelectorAll('button')].find(button => button.textContent.includes('Reviews (1/20)')));
  await click([...document.querySelectorAll('button')].find(button => button.textContent.trim() === 'Remove'));
  assert.equal(state.items.length, 0);
 } finally { await act(async () => root.unmount()); }
});
