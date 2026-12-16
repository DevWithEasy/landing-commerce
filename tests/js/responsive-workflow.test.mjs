import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyDeviceStyles, resetDeviceStyles, countDeviceStyles } from '../../resources/js/Builder/responsiveWorkflow.ts';
import { inspectMobilePreview } from '../../resources/js/Builder/mobileDiagnostics.ts';
import { JSDOM } from 'jsdom';

test('copy and reset affect exactly one explicit device layer including inner elements', () => {
    const original = { color: 'red', paddingTop: '5px', responsive: { tablet: { color: 'blue' }, mobile: { fontSize: '18px' } }, elements: { title: { color: 'green', responsive: { tablet: { fontSize: '22px' }, mobile: { color: 'pink' } } }, button: { responsive: { mobile: { width: '100%' } } } } };
    const copy = copyDeviceStyles(original, 'tablet', 'mobile');
    assert.deepEqual(copy.responsive.mobile, { color: 'blue' }); assert.deepEqual(copy.elements.title.responsive.mobile, { fontSize: '22px' });
    assert.equal(copy.elements.button.responsive, undefined); assert.equal(copy.color, 'red');
    assert.deepEqual(original.responsive.mobile, { fontSize: '18px' });
    assert.deepEqual(countDeviceStyles(copy, 'mobile'), { root: 1, elements: 1 });
    const reset = resetDeviceStyles(copy, 'tablet');
    assert.deepEqual(reset.responsive.mobile, { color: 'blue' }); assert.equal(reset.responsive.tablet, undefined);
    assert.equal(reset.elements.title.responsive.tablet, undefined); assert.deepEqual(reset.elements.title.responsive.mobile, { fontSize: '22px' });
    const desktop = copyDeviceStyles(original, 'mobile', 'desktop');
    assert.equal(desktop.color, undefined); assert.equal(desktop.fontSize, '18px'); assert.deepEqual(desktop.responsive, original.responsive);
    assert.equal(desktop.elements.title.color, 'pink'); assert.deepEqual(desktop.elements.title.responsive, original.elements.title.responsive);
    const clean = resetDeviceStyles(original, 'desktop'); assert.equal(clean.color, undefined); assert.deepEqual(clean.responsive, original.responsive);
});

test('mobile measurements account for preview scale, hidden elements and intentional scroll', () => {
    const dom = new JSDOM('<main id="surface"><div data-lc-block-id="a"><div data-lc-preview-content><a data-lc-el="button">CTA</a><div data-lc-el="title">Title</div><div class="overflow-x-auto"><span data-lc-el="item">Item</span></div><button data-lc-el="secondary-button">Hidden</button></div></div></main>');
    const surface = dom.window.document.querySelector('main');
    const rect = (left, right, height) => ({ left, right, top: 0, bottom: height, width: right-left, height });
    surface.getBoundingClientRect = () => rect(0, 195, 400);
    const [cta, title, item, hidden] = surface.querySelectorAll('[data-lc-el]');
    for (const el of [cta, title, item]) el.getClientRects = () => [{}];
    hidden.getClientRects = () => [];
    cta.getBoundingClientRect = () => rect(10, 50, 20); // 80 x 40 design pixels
    title.getBoundingClientRect = () => rect(10, 200, 20);
    item.getBoundingClientRect = () => rect(10, 300, 20);
    assert.deepEqual(inspectMobilePreview(surface, .5), [{ blockId: 'a', kind: 'small-cta' }, { blockId: 'a', kind: 'overflow' }]);
    assert.deepEqual(inspectMobilePreview(surface, 0), []);
    dom.window.close();
});
