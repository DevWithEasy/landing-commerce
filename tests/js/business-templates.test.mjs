import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
const output = new URL('../../node_modules/.cache/business-templates-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { LANDING_PAGE_TEMPLATES } from './resources/js/Builder/templates/landingPageTemplates'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { TemplatesModal } from './resources/js/Builder/components/TemplatesModal'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore'; export { ProductSelectorBlock } from './resources/js/Builder/blocks/ProductSelectorBlock'; export { buildPublishChecklist } from './resources/js/Builder/publishChecklist';`, resolveDir: resolve('.'), sourcefile: 'business-template-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { LANDING_PAGE_TEMPLATES, setAdminLanguage, TemplatesModal, useBuilderStore, ProductSelectorBlock, buildPublishChecklist } = await import(output.href);
const h = React.createElement;
const types = ['HeroBlock','ProductSelectorBlock','ProductsBlock','StepsTimelineBlock','FaqBlock','ImageGalleryBlock','ImageTextBlock','ProductSpecificationsBlock','SizeGuideBlock','DeliveryPaymentBlock','DeliveryReturnPolicyBlock','CodCheckoutBlock','BusinessContactBlock','FooterBlock'];
const definitions = Object.fromEntries(types.map(type => [type, { type, defaultProps: { nestedDefault: { values: ['independent'] } }, defaultStyles: { color: '#123456' } }]));
const get = (blocks, type) => blocks.find(block => block.type === type);

test('business templates are editable native blocks with truthful neutral defaults and a complete ordering', () => {
    assert.deepEqual(LANDING_PAGE_TEMPLATES.map(template => template.id), ['single-product-cod-funnel','fashion-combo-pack','cosmetics-product','electronics-product','multi-product-offer-page','food-product','home-furniture','quick-order','product-story']);
    const sets = LANDING_PAGE_TEMPLATES.map(template => template.buildBlocks(definitions, { productId: 4, productTitle: 'Actual Product', imageUrl: '/media/product.jpg', businessName: 'Real Shop', phone: '01700000000', email: 'hello@example.com' }));
    const ids = sets.flat().map(block => block.id); assert.equal(new Set(ids).size, ids.length);
    for (const [i, blocks] of sets.entries()) {
        const template = LANDING_PAGE_TEMPLATES[i]; assert.ok(blocks.every(block => types.includes(block.type))); assert.equal(blocks.length, template.sections.length);
        assert.equal(get(blocks, 'HeroBlock').props.ctaTarget, '#cod-checkout');
        assert.equal(get(blocks, 'BusinessContactBlock').props.businessName, 'Real Shop'); assert.equal(get(blocks, 'FooterBlock').props.phone, '01700000000');
        if (template.id !== 'quick-order') assert.ok(blocks.indexOf(get(blocks, 'CodCheckoutBlock')) > blocks.indexOf(get(blocks, 'DeliveryPaymentBlock')));
        assert.equal(get(blocks, 'CodCheckoutBlock').props.showTrustBadges, false);
        assert.ok(!blocks.some(block => ['ReviewsBlock','TestimonialBlock','GuaranteeBannerBlock','CountdownTimerBlock','StatsCounterBlock'].includes(block.type)));
        const text = JSON.stringify(blocks); assert.doesNotMatch(text, /100% authentic|ওয়ারেন্টি|ফ্রি ডেলিভারি|২৪–৭২|সীমিত সময়|satisfied customers/i);
        if (template.usesSelectedProduct) {
            assert.equal(get(blocks, 'HeroBlock').props.headline, 'Actual Product'); assert.equal(get(blocks, 'HeroBlock').props.imageUrl, '/media/product.jpg');
            assert.deepEqual(get(blocks, 'ProductSelectorBlock').props.productIds, [4]); assert.deepEqual(get(blocks, 'CodCheckoutBlock').props.productIds, [4]);
            if (template.id !== 'quick-order') assert.equal(get(blocks, 'ImageGalleryBlock').props.galleryImages[0].imageUrl, '/media/product.jpg');
        } else { assert.equal(get(blocks, 'ProductsBlock').props.source, 'all'); assert.equal(get(blocks, 'CodCheckoutBlock').props.usePredefinedProducts, false); assert.equal(get(blocks, 'HeroBlock').props.imageUrl, ''); }
    }
    assert.ok(get(sets[1], 'SizeGuideBlock')); assert.equal(get(sets[2], 'ProductSpecificationsBlock').props.specRows[0].label, 'উপাদান'); assert.equal(get(sets[3], 'ProductSpecificationsBlock').props.specRows[0].label, 'মডেল');
    assert.equal(get(sets[5], 'ProductSpecificationsBlock').props.specRows[1].label, 'ওজন'); assert.ok(sets[7].indexOf(get(sets[7], 'CodCheckoutBlock')) === 2);
    const story = LANDING_PAGE_TEMPLATES[8].buildBlocks(definitions, 4); assert.equal(buildPublishChecklist({ version: 1, blocks: story }, [], true).filter(issue => /sample text|নমুনা/.test(issue.message)).length, 2);
    sets[0][0].props.nestedDefault.values[0] = 'changed'; assert.equal(sets[1][0].props.nestedDefault.values[0], 'independent'); assert.equal(definitions.HeroBlock.defaultProps.nestedDefault.values[0], 'independent');
});

test('empty setup is explicit, images are safe and warnings identify unfinished content', () => {
    const template = LANDING_PAGE_TEMPLATES[0];
    const blocks = template.buildBlocks(definitions, { productId: 0, imageUrl: 'javascript:alert(1)' });
    assert.equal(get(blocks, 'HeroBlock').props.imageUrl, ''); assert.equal(get(blocks, 'HeroBlock').props.showImagePlaceholder, true);
    assert.deepEqual(get(blocks, 'ProductSelectorBlock').props.productIds, []); assert.equal(get(blocks, 'ProductSelectorBlock').props.usePageProductFallback, false);
    assert.equal(get(blocks, 'CodCheckoutBlock').props.usePageProductFallback, false);
    const warnings = buildPublishChecklist({ version: 1, blocks }, [], true); assert.ok(warnings.some(issue => issue.id.endsWith('-placeholder'))); assert.ok(warnings.some(issue => issue.id.endsWith('-image'))); assert.ok(warnings.some(issue => issue.id.endsWith('-products')));
    const product = { id: 99, title: 'Do not select me', regular_price: 100, variants: [], images: [] };
    useBuilderStore.getState().setAvailableProducts([product]);
    const html = renderToStaticMarkup(h(ProductSelectorBlock, { props: get(blocks, 'ProductSelectorBlock').props, isEditor: true }));
    assert.match(html, /পণ্যের তথ্য যোগ করা হয়নি/); assert.doesNotMatch(html, /Do not select me|1450|1850/);
});

test('selector shows real variant price and does not invent discount or trust claims', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' }); Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    const product = { id: 3, title: 'Real item', has_variants: true, regular_price: '500', sale_price: '300', variants: [{ id: 9, name: 'Standard', regular_price: '450', sale_price: null, images: [] }], images: [] };
    useBuilderStore.getState().setAvailableProducts([product]);
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(h(ProductSelectorBlock, { props: { productId: 3, productIds: [3], usePageProductFallback: false }, isEditor: true })));
        const html = document.body.innerHTML;
        assert.match(html, /450/); assert.doesNotMatch(html, /৳300|৳1,450|Verified Authentic|Inspect Before Paying|In Stock &amp; Fast Shipping/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('template dialog applies selected real setup, validates contacts and allows no product', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' }); Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const applied = [];
    const products = [{ id: 4, title: 'Real item', primary_image: { url: '/media/p.jpg' } }];
    const change = (selector, value) => { const el = document.querySelector(selector); el[Object.keys(el).find(key => key.startsWith('__reactProps$'))].onChange({ target: { value } }); };
    try {
        await act(async () => root.render(h(TemplatesModal, { isOpen: true, onClose() {}, blockDefinitions: definitions, defaultProductId: 0, products, hasCanvasContent: true, onApplyTemplate: (blocks, mode) => applied.push({ blocks, mode }) })));
        assert.equal(document.querySelector('[aria-label="Template product"]').value, '');
        await act(async () => { change('[aria-label="Template product"]', '4'); change('[aria-label="Template business name"]', 'Real Shop'); change('[aria-label="Template business phone"]', 'bad'); });
        let first = [...document.querySelectorAll('button')].find(button => button.textContent.includes('Replace Canvas'));
        await act(async () => first.click()); assert.equal(applied.length, 0); assert.ok(document.querySelector('[role=alert]'));
        await act(async () => { change('[aria-label="Template business phone"]', '01700000000'); change('[aria-label="Template business email"]', 'hello@example.com'); });
        await act(async () => first.click()); assert.equal(applied[0].mode, 'replace'); assert.equal(get(applied[0].blocks, 'HeroBlock').props.imageUrl, '/media/p.jpg'); assert.equal(get(applied[0].blocks, 'FooterBlock').props.brandName, 'Real Shop');
        await act(async () => { change('[aria-label="Template product"]', ''); });
        const append = [...document.querySelectorAll('button')].find(button => button.textContent.includes('Append Below')); await act(async () => append.click());
        assert.equal(applied[1].mode, 'append'); assert.deepEqual(get(applied[1].blocks, 'CodCheckoutBlock').props.productIds, []);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});


test('template dialog language changes preserve setup, validation and generated business data', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test/admin/builder' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const applied = [];
    const products = [{ id: 4, title: 'Merchant Item', primary_image: { url: '/media/p.jpg' } }];
    const change = (selector, value) => { const el = document.querySelector(selector); el[Object.keys(el).find(key => key.startsWith('__reactProps$'))].onChange({ target: { value } }); };
    const button = text => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text));
    try {
        await act(async () => root.render(h(TemplatesModal, { isOpen: true, onClose() {}, blockDefinitions: definitions, defaultProductId: 0, products, hasCanvasContent: true, onApplyTemplate: (blocks, mode) => applied.push({ blocks, mode }) })));
        await act(async () => { change('[aria-label="Template product"]', '4'); change('[aria-label="Template business name"]', 'My Shop'); change('[aria-label="Template business phone"]', 'bad'); });
        await act(async () => button('Replace Canvas').click());
        assert.match(document.querySelector('[role=alert]').textContent, /valid phone/);
        await act(async () => setAdminLanguage('bn'));
        assert.match(document.querySelector('[role=alert]').textContent, /সঠিক ফোন/);
        assert.equal(document.querySelector('[aria-label="টেমপ্লেটের পণ্য"]').value, '4');
        assert.equal(document.querySelector('[aria-label="টেমপ্লেটের ব্যবসার নাম"]').value, 'My Shop');
        assert.equal(document.querySelector('[aria-label="টেমপ্লেটের ফোন"]').value, 'bad');
        assert.match(document.body.textContent, /একক পণ্য/); assert.match(document.body.textContent, /Merchant Item/);
        await act(async () => change('[aria-label="টেমপ্লেটের ফোন"]', '01700000000'));
        await act(async () => button('নিচে যোগ করুন').click());
        assert.equal(applied[0].mode, 'append'); assert.equal(get(applied[0].blocks, 'FooterBlock').props.brandName, 'My Shop');
        assert.equal(get(applied[0].blocks, 'HeroBlock').props.imageUrl, '/media/p.jpg');
        assert.equal(get(applied[0].blocks, 'HeroBlock').props.headline, 'Merchant Item');
        await act(async () => setAdminLanguage('en'));
        assert.equal(document.querySelector('[aria-label="Template business name"]').value, 'My Shop');
        assert.match(document.body.textContent, /A simple, complete page for one product/);
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); dom.window.close(); }
});
