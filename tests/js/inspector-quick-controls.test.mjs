import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/inspector-quick-controls-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { Inspector } from './resources/js/Builder/components/Inspector'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { CodCheckoutDesignSettings } from './resources/js/Builder/components/CodCheckoutDesignSettings'; export { ControlAccordion } from './resources/js/Builder/components/controls'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'inspector-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { Inspector, setAdminLanguage, CodCheckoutDesignSettings, ControlAccordion, useBuilderStore } = await import(output.href); const h = React.createElement;

function setup(type, props, styles = {}) {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'block', type, props, styles }] });
    useBuilderStore.getState().setSelectedBlockId('block'); useBuilderStore.getState().setViewport('desktop');
    return dom;
}
const button = (name) => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === name);
const reactChange = (element, value) => element[Object.keys(element).find(key => key.startsWith('__reactProps$'))].onChange({ target: { value } });
const tab = (name) => [...document.querySelectorAll('[role=tab]')].find(el => el.textContent.trim() === name);

async function render() { const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); await act(async () => root.render(h(Inspector, { blockDefinitions: {}, products: [] }))); return root; }

test('flat content offers essential fields first and retains every detailed control and existing data', async () => {
    const dom = setup('PriceBoxBlock', { salePrice: '1200', regularPrice: '1500', discountBadge: '20%', salePriceColor: '#112233', layout: 'card' });
    const root = await render();
    try {
        assert.equal(button('Basic content').getAttribute('aria-expanded'), 'true');
        assert.equal(button('All controls').getAttribute('aria-expanded'), 'false');
        assert.equal(document.querySelector('[aria-label="Sale price"]').value, '1200');
        const input = document.querySelector('[aria-label="Sale price"]');
        await act(async () => { reactChange(input, '990'); });
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.salePrice, '990');
        await act(async () => setAdminLanguage('bn'));
        assert.equal(document.querySelector('[aria-label="বিক্রয় মূল্য"]').value, '990');
        assert.equal(tab('কনটেন্ট').getAttribute('aria-selected'), 'true'); assert.equal(button('সহজ কনটেন্ট').getAttribute('aria-expanded'), 'true');
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.regularPrice, '1500');
        await act(async () => setAdminLanguage('en'));
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.salePriceColor, '#112233');
        await act(async () => button('All controls').click());
        assert.equal(button('Basic content').getAttribute('aria-expanded'), 'false');
        assert.ok(document.querySelector('input[value="#112233"]'));
        await act(async () => useBuilderStore.getState().undo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.salePrice, '1200');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('style and advanced essentials retain detailed controls, device overrides and keyboard tabs', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading', align: 'center' }, { color: '#112233', responsive: { tablet: { fontSize: '30px' } } }); const root = await render();
    try {
        const content = tab('Content'); content.focus();
        await act(async () => content.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })));
        assert.equal(document.activeElement, tab('Style')); assert.equal(tab('Style').getAttribute('aria-selected'), 'true');
        assert.equal(document.querySelector('[role=tabpanel]').getAttribute('aria-labelledby'), tab('Style').id);
        assert.equal(button('Background').getAttribute('aria-expanded'), 'true');
        assert.ok(document.querySelector('[aria-label="Text Color value"]'));
        assert.equal(document.querySelector('details').open, false);
        assert.doesNotMatch(document.querySelector('[role=tabpanel]').textContent, /নির্বাচিত ডিভাইসের সাধারণ রং/);
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        await act(async () => button('Typography & Alignment').click());
        const slider = document.querySelector('[aria-label="Font Size slider"]');
        await act(async () => { reactChange(slider, '24'); });
        const styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.responsive.tablet.fontSize, '30px'); assert.equal(styles.responsive.mobile.fontSize, '24px'); assert.equal(styles.color, '#112233');
        await act(async () => button('Background').click()); assert.ok(document.body.textContent.includes('Background Type'));
        await act(async () => tab('Advanced').click()); assert.equal(button('Margin & Padding').getAttribute('aria-expanded'), 'true');
        assert.ok(document.querySelector('[aria-label="Margin Top"]'));
        await act(async () => button('Size & Alignment').click()); assert.ok(document.body.textContent.includes('Custom Width'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('checkout layout stays in Content and untouched flat forms remain reachable', async () => {
    const dom = setup('FeatureBadgeListBlock', { items: [{ id: '1', text: 'Original badge' }] }); const root = await render();
    try {
        assert.equal(button('Basic content').getAttribute('aria-expanded'), 'true');
        assert.ok(document.querySelector('input[value="Original badge"]'));
        await act(async () => button('Add feature').click());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.items.length, 2);
        await act(async () => button('All controls').click());
        assert.ok(document.querySelector('input[value="Original badge"]'));
        await act(async () => root.render(h(ControlAccordion, null, h(CodCheckoutDesignSettings, { mode: 'content', props: { checkoutLayout: 'two-column', shippingLayout: 'list' }, onChange() {} }))));
        const layoutSection = [...document.querySelectorAll('button')].find(el => el.textContent.includes('Checkout Layout'));
        assert.ok(layoutSection);
        await act(async () => layoutSection.click());
        assert.ok(document.body.textContent.includes('Checkout Layout'));
        assert.ok(document.body.textContent.includes('Delivery Options Layout'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('background controls preserve existing gradient until explicitly changed', async () => {
    const gradient = 'linear-gradient(135deg, #112233 0%, #445566 100%)';
    const dom = setup('TextBlock', { content: 'Example' }, { background: gradient, backgroundColor: 'transparent' }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        assert.equal(button('Background').getAttribute('aria-expanded'), 'true');
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.background, gradient);
        assert.ok(document.querySelector('[aria-label="Gradient preview"]'));
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.background, gradient);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('before/after images and contact validation are accessible without losing other content', async () => {
    const dom = setup('BeforeAfterBlock', { title: 'Result', beforeImageUrl: '/before.jpg', afterImageUrl: '/after.jpg', initialPosition: 65 }); const root = await render();
    try {
        assert.ok(document.body.textContent.includes('Before image'));
        assert.ok(document.body.textContent.includes('After image'));
        assert.ok(document.querySelector('input[value="/before.jpg"]'));
        await act(async () => button('All controls').click());
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.initialPosition, 65);
        await act(async () => useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [{ id: 'contact', type: 'WhatsAppCallCtaBlock', props: { headline: 'Help', phoneNumber: 'abc', whatsappNumber: '01700000000' }, styles: {} }] }));
        await act(async () => useBuilderStore.getState().setSelectedBlockId('contact'));
        assert.equal(document.querySelectorAll('[role=alert]').length, 2);
        assert.ok(document.body.textContent.includes('do not start with 0'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('spacing edits preserve other shorthand sides, device inheritance and undo', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { padding: '10px 20px', color: '#112233' }); const root = await render();
    try {
        await act(async () => tab('Advanced').click());
        assert.equal(document.querySelector('[aria-label="Padding Top"]').value, '10');
        assert.equal(document.querySelector('[aria-label="Padding Right"]').value, '20');
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        await act(async () => reactChange(document.querySelector('[aria-label="Padding Top"]'), '12'));
        const styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.padding, '10px 20px');
        assert.deepEqual(styles.responsive.mobile, { paddingTop: '12px', paddingRight: '20px', paddingBottom: '10px', paddingLeft: '20px' });
        assert.equal(styles.color, '#112233');
        await act(async () => useBuilderStore.getState().undo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.responsive?.mobile, undefined);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('opaque variable shorthand is not deleted when a side is edited', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { padding: 'var(--spacing)' }); const root = await render();
    try {
        await act(async () => tab('Advanced').click());
        await act(async () => reactChange(document.querySelector('[aria-label="Padding Top"]'), '8'));
        const styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.padding, 'var(--spacing)'); assert.equal(styles.paddingTop, '8px');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('device spacing shorthand supersedes inherited longhands without rewriting other device styles', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { padding: '1px 2px', paddingTop: '9px', responsive: { tablet: { padding: '12px 24px' } } }); const root = await render();
    try {
        await act(async () => tab('Advanced').click());
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        assert.equal(document.querySelector('[aria-label="Padding Top"]').value, '12');
        assert.equal(document.querySelector('[aria-label="Padding Right"]').value, '24');
        await act(async () => reactChange(document.querySelector('[aria-label="Padding Top"]'), '16'));
        const styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.paddingTop, '9px'); assert.equal(styles.responsive.tablet.padding, '12px 24px');
        assert.deepEqual(styles.responsive.mobile, { paddingTop: '16px', paddingRight: '24px', paddingBottom: '12px', paddingLeft: '24px' });
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('inner-element spacing edits retain other shorthand sides and device overrides', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { elements: { title: { padding: '2px 4px', responsive: { mobile: { paddingLeft: '8px' } } } } }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        await act(async () => button('Inner Element Styles').click());
        await act(async () => button('Spacing').click());
        assert.equal(document.querySelector('[aria-label="Padding Left"]').value, '8');
        await act(async () => reactChange(document.querySelector('[aria-label="Padding Top"]'), '6'));
        const el = useBuilderStore.getState().ast.blocks[0].styles.elements.title;
        assert.equal(el.padding, '2px 4px');
        assert.deepEqual(el.responsive.mobile, { paddingTop: '6px', paddingRight: '4px', paddingBottom: '2px', paddingLeft: '8px' });
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('responsive copy, indicators, confirmation, reset and undo keep unrelated device layers', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { color: '#112233', responsive: { tablet: { fontSize: '30px' }, mobile: { color: '#445566' } }, elements: { title: { responsive: { tablet: { color: '#abcdef' } } } } }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        const details = document.querySelector('details'); assert.equal(details.open, false);
        await act(async () => details.querySelector('summary').click()); assert.equal(details.open, true);
        assert.ok(document.querySelector('[aria-label="Tablet: 2 explicit styles (1 block, 1 elements)"]'));
        assert.match(document.querySelector('[aria-label="Device style indicators"]').className, /grid-cols-3/);
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        let confirm = false; dom.window.confirm = () => confirm;
        await act(async () => reactChange(document.querySelector('[aria-label="Copy styles from"]'), 'tablet'));
        await act(async () => document.querySelector('[aria-label="Copy to Mobile"]').click());
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.responsive.mobile.color, '#445566');
        confirm = true; await act(async () => document.querySelector('[aria-label="Copy to Mobile"]').click());
        let styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.deepEqual(styles.responsive.mobile, { fontSize: '30px' }); assert.equal(styles.elements.title.responsive.mobile.color, '#abcdef');
        await act(async () => useBuilderStore.getState().undo()); assert.equal(useBuilderStore.getState().ast.blocks[0].styles.responsive.mobile.color, '#445566');
        await act(async () => document.querySelector('[aria-label="Reset all Mobile"]').click()); styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.responsive.mobile, undefined); assert.equal(styles.responsive.tablet.fontSize, '30px');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});


test('selected inner element stays selected across devices and edits only the chosen device', async () => {
    const dom = setup('HeroBlock', { headline: 'Product' }, { elements: { title: { color: '#112233' } } }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        await act(async () => button('Inner Element Styles').click());
        const selector = () => document.querySelector('[aria-label="Element"]');
        await act(async () => reactChange(selector(), 'title'));
        assert.equal(selector().value, 'title');
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        assert.equal(selector().value, 'title');
        const color = document.querySelector('[aria-label="Text Color value"]');
        await act(async () => reactChange(color, '#445566'));
        const styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.elements.title.color, '#112233');
        assert.equal(styles.elements.title.responsive.mobile.color, '#445566');
        await act(async () => document.querySelector('[aria-label="Tablet view"]').click());
        assert.equal(selector().value, 'title');
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.elements.title.responsive.tablet, undefined);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('compact device options retain separate block and element resets with undo', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { color: '#112233', responsive: { tablet: { fontSize: '30px' }, mobile: { color: '#445566' } }, elements: { title: { responsive: { mobile: { color: '#778899' } } } } }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        await act(async () => document.querySelector('[aria-label="Mobile view"]').click());
        await act(async () => document.querySelector('details > summary').click());
        await act(async () => document.querySelector('[aria-label="Reset Mobile block"]').click());
        let styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.responsive.mobile, undefined); assert.equal(styles.elements.title.responsive.mobile.color, '#778899'); assert.equal(styles.responsive.tablet.fontSize, '30px');
        await act(async () => useBuilderStore.getState().undo());
        await act(async () => document.querySelector('[aria-label="Reset Mobile elements"]').click());
        styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.responsive.mobile.color, '#445566'); assert.equal(styles.elements, undefined); assert.equal(styles.responsive.tablet.fontSize, '30px');
        await act(async () => useBuilderStore.getState().undo());
        assert.equal(useBuilderStore.getState().ast.blocks[0].styles.elements.title.responsive.mobile.color, '#778899');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});


test('device options stay compact and identify actions and counts accessibly', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { color: '#112233', responsive: { mobile: { fontSize: '20px' } } }); const root = await render();
    try {
        await act(async () => tab('Style').click());
        const details = document.querySelector('details'); assert.equal(details.open, false);
        await act(async () => details.querySelector('summary').click());
        const indicators = document.querySelector('[aria-label="Device style indicators"]');
        assert.equal(indicators.children.length, 3); assert.match(indicators.className, /grid-cols-3/);
        assert.ok(indicators.querySelector('[aria-label="Desktop: 1 explicit styles (1 block, 0 elements)"]'));
        assert.ok(indicators.querySelector('[aria-label="Mobile: 1 explicit styles (1 block, 0 elements)"]'));
        assert.equal(document.querySelector('[aria-label="Copy styles from"]').value, 'tablet');
        assert.equal(document.querySelector('[aria-label="Copy to Desktop"]').textContent.trim(), 'Copy');
        assert.equal(document.querySelector('[aria-label="Reset all Desktop"]').textContent.trim(), 'Reset');
        assert.match(document.querySelector('[aria-label="Copy to Desktop"]').title, /replacing existing overrides/);
        await act(async () => document.querySelector('[aria-label="Tablet view"]').click());
        assert.equal(document.querySelector('[aria-label="Copy styles from"]').value, 'desktop');
        assert.equal(document.querySelector('[aria-label="Reset all Tablet"]').disabled, true);
        assert.equal(document.querySelector('[aria-label="Reset Tablet block"]').disabled, true);
        assert.equal(document.querySelector('[aria-label="Reset Tablet elements"]').disabled, true);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('compact desktop copy confirms inheritance impact and remains undoable', async () => {
    const dom = setup('HeadingBlock', { text: 'Heading' }, { color: '#112233', responsive: { tablet: { fontSize: '30px' } } }); const root = await render();
    let message = ''; dom.window.confirm = value => { message = value; return true; };
    try {
        await act(async () => tab('Style').click());
        await act(async () => document.querySelector('details > summary').click());
        await act(async () => document.querySelector('[aria-label="Copy to Desktop"]').click());
        assert.match(message, /Tablet and Mobile may inherit/);
        let styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.fontSize, '30px'); assert.equal(styles.color, undefined); assert.equal(styles.responsive.tablet.fontSize, '30px');
        await act(async () => useBuilderStore.getState().undo());
        styles = useBuilderStore.getState().ast.blocks[0].styles;
        assert.equal(styles.color, '#112233'); assert.equal(styles.fontSize, undefined);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
