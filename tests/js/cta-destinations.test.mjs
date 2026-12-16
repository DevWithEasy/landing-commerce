import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
const output = new URL('../../node_modules/.cache/cta-destinations-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { CtaDestinationControl } from './resources/js/Builder/components/CtaDestinationControl'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { safeCtaTarget, whatsappNumber, whatsappTarget } from './resources/js/Builder/blocks/ctaLinks'; export { ButtonBlock } from './resources/js/Builder/blocks/ButtonBlock'; export { StickyBarBlock } from './resources/js/Builder/blocks/StickyBarBlock'; export { WhatsAppCallCtaBlock } from './resources/js/Builder/blocks/WhatsAppCallCtaBlock'; export { HeroBlock } from './resources/js/Builder/blocks/HeroBlock'; export { ImageTextBlock } from './resources/js/Builder/blocks/ImageTextBlock'; export { OfferBundleBlock } from './resources/js/Builder/blocks/OfferBundleBlock'; export { FloatingChatBlock } from './resources/js/Builder/blocks/FloatingChatBlock'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'cta-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { CtaDestinationControl, setAdminLanguage, safeCtaTarget, whatsappNumber, whatsappTarget, ButtonBlock, StickyBarBlock, WhatsAppCallCtaBlock, HeroBlock, ImageTextBlock, OfferBundleBlock, useBuilderStore } = await import(output.href); const h = React.createElement;

const vectors = JSON.parse(readFileSync(new URL('../fixtures/cta-targets.json', import.meta.url), 'utf8'));

test('safe CTA links retain existing legitimate targets and reject unsafe or incomplete values', () => {
    for (const [input, expected] of vectors) assert.equal(safeCtaTarget(input), expected, input);
    assert.equal(whatsappNumber('+880 1700 000000'), '8801700000000');
    for (const n of ['01700000000', '123', '+1234567890123456', 'abc8801700000000']) assert.equal(whatsappNumber(n), '');
    assert.equal(whatsappTarget('+8801700000000', "Hi! (test)"), 'https://wa.me/8801700000000?text=Hi%21%20%28test%29');
});

test('CTA controls preserve current destination while drafting, validate and apply explicitly', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let setExternal; let current = '#old-section';
    function App() { const [value, setValue] = useState(current); setExternal = setValue; current = value; return h(CtaDestinationControl, { value, onChange: setValue }); }
    try {
        await act(async () => root.render(h(App)));
        const select = document.querySelector('select');
        await act(async () => { select.value = 'whatsapp'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(current, '#old-section'); assert.equal(document.querySelector('button').disabled, true);
        const input = document.querySelector('input');
        const setInput = async value => { await act(async () => { Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(input, value); input.dispatchEvent(new dom.window.Event('input', { bubbles: true })); }); };
        await setInput('01700000000'); assert.equal(document.querySelector('button').disabled, true); assert.equal(current, '#old-section');
        await act(async () => setAdminLanguage('bn'));
        assert.equal(input.value, '01700000000'); assert.equal(current, '#old-section'); assert.match(document.body.textContent, /দেশের কোডসহ/);
        await act(async () => setAdminLanguage('en')); assert.match(document.body.textContent, /country code/);
        await setInput('+8801700000000'); assert.equal(document.querySelector('button').disabled, false);
        await act(async () => document.querySelector('button').click()); assert.equal(current, 'https://wa.me/8801700000000');
        await act(async () => setExternal('#cod-checkout')); assert.equal(select.value, 'checkout');
        await act(async () => { select.value = 'call'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(current, '#cod-checkout');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('public React CTA markup uses the same safe destination and invalid targets are disabled', () => {
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [] });
    const button = target => renderToStaticMarkup(h(ButtonBlock, { props: { text: 'Buy', target, productId: 8 } }));
    assert.match(button('mailto:shop@example.com'), /href="mailto:shop@example.com"/);
    assert.match(button('https://example.com/?a=1&b=2'), /href="https:\/\/example.com\/\?a=1&amp;b=2"/);
    assert.doesNotMatch(button('//evil.example'), /href=|data-lc-order-product-id/);
    assert.match(button('//evil.example'), /aria-disabled="true"/);
    const sticky = renderToStaticMarkup(h(StickyBarBlock, { props: { buttonTarget: 'tel:+8801700000000', secondaryActionType: 'whatsapp', secondaryActionTarget: 'javascript:bad' } }));
    assert.match(sticky, /href="tel:\+8801700000000"/); assert.match(sticky, /aria-disabled="true"/);
    const contact = renderToStaticMarkup(h(WhatsAppCallCtaBlock, { props: { phoneNumber: 'oops123', whatsappNumber: '01700000000' } }));
    assert.doesNotMatch(contact, /href="tel:|href="https:\/\/wa.me/);
    const hero = renderToStaticMarkup(h(HeroBlock, { props: { headline: 'Hello', ctaText: 'Order', ctaTarget: 'mailto:shop@example.com', secondaryCtaText: 'More', secondaryCtaTarget: '//evil.example' } }));
    assert.match(hero, /href="mailto:shop@example.com"/); assert.match(hero, /aria-disabled="true"/);
    const imageText = renderToStaticMarkup(h(ImageTextBlock, { props: { title: 'Hello', buttonText: 'Call', buttonTarget: 'tel:+8801700000000' } }));
    assert.match(imageText, /href="tel:\+8801700000000"/);
    const bundles = renderToStaticMarkup(h(OfferBundleBlock, { props: { bundles: [{ id: '1', ctaTarget: '//evil.example', ctaText: 'Order' }] } }));
    assert.match(bundles, /aria-disabled="true"/); assert.doesNotMatch(bundles, /href="\/\/evil/);
});

test('applying a destination writes the existing AST field and undo restores it', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'one', type: 'ButtonBlock', props: { text: 'Order', target: '#old', productId: 1 }, styles: {} }] });
    function App() { const value = useBuilderStore(s => s.ast.blocks[0].props.target); return h(CtaDestinationControl, { value, onChange: target => useBuilderStore.getState().updateBlockProps('one', { target }) }); }
    try {
        await act(async () => root.render(h(App)));
        const select = document.querySelector('select');
        await act(async () => { select.value = 'checkout'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        await act(async () => document.querySelector('button').click());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.target, '#cod-checkout');
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.productId, 1);
        await act(async () => useBuilderStore.getState().undo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.target, '#old');
        assert.equal(select.value, 'custom');
        await act(async () => useBuilderStore.getState().redo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.target, '#cod-checkout');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
