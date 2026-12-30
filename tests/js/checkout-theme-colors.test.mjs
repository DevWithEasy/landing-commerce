import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const output = new URL('../../node_modules/.cache/checkout-theme-colors-test.mjs', import.meta.url);
await build({ stdin: { contents: `export * from './resources/js/Builder/blocks/codCheckoutDesign'; export { CheckoutQuickLook } from './resources/js/Builder/components/CheckoutQuickLook';`, resolveDir: resolve('.'), sourcefile: 'checkout-theme-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { CHECKOUT_THEME_KEYS, LEGACY_CARD_SHADOW, CheckoutQuickLook, buildCheckoutCssVariables, followCheckoutTheme, followCheckoutThemeInAst, resolveCheckoutColors } = await import(output.href);

const legacy = { accentColor: '#be185d', buttonBgColor: '#be185d', cardBorderColor: '#be185d', cardBorderWidth: '2px', cardBorderStyle: 'solid', cardShadow: LEGACY_CARD_SHADOW, productCardSelectedBgColor: '#faedf2', inputFocusRingColor: 'rgba(190, 24, 93, 0.18)', titleColor: '#0f172a' };

test('copies of an earlier theme colour are dropped and picked colours stay', () => {
    const next = followCheckoutTheme({ ...legacy, buttonBgColor: '#112233' });
    for (const key of ['accentColor', 'cardBorderColor', 'cardBorderWidth', 'cardShadow', 'productCardSelectedBgColor', 'inputFocusRingColor']) assert.equal(next[key], '', key);
    assert.equal(next.buttonBgColor, '#112233');
    assert.equal(next.titleColor, '#0f172a');
    assert.equal(followCheckoutTheme({ ...legacy, cardBorderColor: '#445566' }).cardBorderWidth, '2px');
    const picked = { accentColor: '#be185d' };
    assert.equal(followCheckoutTheme(picked), picked);
});

test('nested checkout blocks are updated and other pages keep their identity', () => {
    const page = (props) => ({ version: 1, blocks: [{ id: 'c', type: 'ContainerBlock', props: {}, styles: {}, children: [{ id: 'k', type: 'CodCheckoutBlock', props, styles: {} }] }] });
    assert.equal(followCheckoutThemeInAst(page(legacy)).blocks[0].children[0].props.accentColor, '');
    const clean = page({ accentColor: '' });
    assert.equal(followCheckoutThemeInAst(clean), clean);
});

test('one accent colour drives the button, marks and focus colour', () => {
    assert.match(resolveCheckoutColors({}).button, /--lc-primary/);
    const variables = buildCheckoutCssVariables({ accentColor: '#7c3aed' });
    for (const name of ['--cod-accent', '--cod-mark', '--cod-focus']) assert.equal(variables[name], '#7c3aed');
    assert.equal(resolveCheckoutColors({ accentColor: '#7c3aed', buttonBgColor: '#112233' }).button, '#112233');
    assert.match(resolveCheckoutColors({ accentColor: 'url(x)' }).accent, /--lc-primary/);
});

test('the canvas and the published page follow the same colour list and rules', () => {
    const php = readFileSync('app/Modules/PageBuilder/Support/CheckoutTheme.php', 'utf8');
    const keys = [...php.match(/THEME_KEYS = \[([\s\S]*?)\];/)[1].matchAll(/'(\w+)'/g)].map((match) => match[1]);
    assert.deepEqual(keys, [...CHECKOUT_THEME_KEYS]);
    for (const file of ['resources/js/Builder/blocks/CodCheckoutBlock.tsx', 'resources/views/builder/blocks/cod-checkout.blade.php']) assert.doesNotMatch(readFileSync(file, 'utf8'), /emerald/, file);
});

test('quick look applies a look in one step and resets colours to the theme', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    const updates = [];
    const render = (props) => act(async () => root.render(React.createElement(CheckoutQuickLook, { props, themeColor: '#1d4ed8', onBatchChange: (patch) => updates.push(patch) })));
    const pressed = () => [...document.querySelectorAll('[aria-pressed=true]')].length;
    const buttons = () => [...document.querySelectorAll('button')];

    await render({});
    assert.equal(pressed(), 1, 'the default card is the clean look');
    assert.equal(buttons().at(-1).disabled, true);
    await act(async () => document.querySelectorAll('[role=group] button')[2].click());
    assert.equal(updates.length, 1);
    assert.equal(updates[0].cardBorderWidth, '1px');

    await render({ buttonBgColor: '#112233' });
    await act(async () => buttons().at(-1).click());
    assert.equal(updates[1].buttonBgColor, '');
    assert.equal(updates[1].accentColor, '');
    await act(async () => root.unmount());
});
