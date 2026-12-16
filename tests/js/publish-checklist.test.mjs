import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/publish-checklist-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { buildPublishChecklist } from './resources/js/Builder/publishChecklist'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { PublishChecklist } from './resources/js/Builder/components/PublishChecklist';`, resolveDir: resolve('.'), sourcefile: 'checklist-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { buildPublishChecklist, PublishChecklist, setAdminLanguage } = await import(output.href);
const block = (id, type, props = {}, children) => ({ id, type, props, styles: {}, ...(children ? { children } : {}) });
const ast = blocks => ({ version: 1, blocks });

test('checks relevant nested CTA, product, price, contact and policy without requiring unrelated checkout', () => {
    assert.deepEqual(buildPublishChecklist(ast([block('info', 'TextBlock', { content: 'About' })]), [], true), []);
    const tree = ast([block('section', 'ContainerBlock', {}, [block('cta', 'HeroBlock', { ctaText: 'Buy', ctaTarget: '#cod-checkout' }), block('prod', 'ProductSelectorBlock', { productIds: [1, 2] }), block('price', 'PriceBoxBlock'), block('phone', 'WhatsAppCallCtaBlock', { whatsappNumber: 'bad' }), block('delivery', 'DeliveryPaymentBlock', { items: [] })])]);
    const issues = buildPublishChecklist(tree, [{ id: 1, regular_price: 0, sale_price: null }], false);
    for (const id of ['cta-cta', 'prod-price-1', 'prod-product-2', 'price-price', 'phone-whatsapp', 'delivery-delivery', 'mobile']) assert.ok(issues.some(issue => issue.id === id), id);
    assert.equal(issues.find(issue => issue.id === 'cta-cta').blockId, 'cta');
    const english = buildPublishChecklist(tree, [{ id: 1, regular_price: 0, sale_price: null }], false, 'en');
    assert.deepEqual(english.map(issue => [issue.id, issue.blockId]), issues.map(issue => [issue.id, issue.blockId]));
    assert.match(english.find(issue => issue.id === 'prod-product-2').message, /Product #2/);
    assert.match(english.find(issue => issue.id === 'mobile').message, /mobile preview/);
});

test('external CTA and dynamic checkout do not require a checkout product or delivery block', () => {
    const blocks = [block('hero', 'HeroBlock', { ctaTarget: 'https://example.com' }), block('checkout', 'CodCheckoutBlock', { usePredefinedProducts: false })];
    assert.deepEqual(buildPublishChecklist(ast(blocks), [], true), []);
    const withCheckout = [block('hero', 'HeroBlock', { ctaTarget: '#cod-checkout' }), block('checkout', 'CodCheckoutBlock', { usePredefinedProducts: false })];
    assert.deepEqual(buildPublishChecklist(ast(withCheckout), [], true), []);
    const bad = buildPublishChecklist(ast([block('hero', 'HeroBlock', { ctaTarget: 'javascript:alert(1)' })]), [], true);
    assert.ok(bad.some(issue => issue.id === 'hero-cta'));
});

test('checklist dialog disables dirty publish and exposes block/mobile navigation', async () => {
    const dom = new JSDOM('<!doctype html><button id="previous">Before</button><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    let selected = '', mobile = false, published = false, closed = false;
    const props = { issues: [{ id: 'bad', message: 'Fix block', blockId: 'a' }, { id: 'mobile', message: 'Review mobile' }], dirty: true, revisionNumber: 2, isPublishing: false, error: null, onClose: () => { closed = true; }, onSelectBlock: id => { selected = id; }, onReviewMobile: () => { mobile = true; }, onPublish: () => { published = true; } };
    try {
        document.getElementById('previous').focus();
        await act(async () => root.render(React.createElement(PublishChecklist, props)));
        assert.equal(document.activeElement.getAttribute('aria-label'), 'Close checklist');
        const button = text => [...document.querySelectorAll('button')].find(el => el.textContent === text);
        assert.equal(button('Confirm and publish').disabled, true);
        await act(async () => setAdminLanguage('bn'));
        assert.equal(button('নিশ্চিত করে প্রকাশ করুন').disabled, true);
        assert.ok(button('ব্লক দেখুন')); assert.ok(button('মোবাইল প্রিভিউ'));
        await act(async () => setAdminLanguage('en'));
        await act(async () => button('View block').click()); assert.equal(selected, 'a');
        await act(async () => button('Mobile preview').click()); assert.equal(mobile, true);
        await act(async () => root.render(React.createElement(PublishChecklist, { ...props, dirty: false })));
        await act(async () => button('Confirm and publish').click()); assert.equal(published, true);
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))); assert.equal(closed, true);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
