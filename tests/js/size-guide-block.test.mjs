import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import React, { act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const blockOut = new URL('../../node_modules/.cache/size-guide-test.mjs', import.meta.url);
const inspectorOut = new URL('../../node_modules/.cache/size-guide-inspector-test.mjs', import.meta.url);
const helperOut = new URL('../../node_modules/.cache/size-guide-chart-test.mjs', import.meta.url);
await Promise.all([
    build({ entryPoints: ['resources/js/Builder/blocks/SizeGuideBlock.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(blockOut) }),
    build({ entryPoints: ['resources/js/Builder/components/inspector/SizeGuideInspector.tsx'], bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(inspectorOut) }),
    build({ entryPoints: ['resources/js/Builder/blocks/sizeGuideChart.ts'], bundle: true, format: 'esm', platform: 'node', packages: 'external', outfile: fileURLToPath(helperOut) }),
]);
const { SizeGuideBlock } = await import(blockOut.href);
const { SizeGuideInspector } = await import(inspectorOut.href);
const { addSizeColumn, moveSizeColumn, removeSizeColumn } = await import(helperOut.href);
const h = React.createElement;
const chart = { columns: [{ id: 'size', label: 'Size' }, { id: 'chest', label: 'Chest' }, { id: 'length', label: 'Length' }], rows: [
    { id: 'one', cells: ['M', '38', '28'], visible: true },
    { id: 'two', cells: ['L', '40', '30'], visible: false },
    { id: 'three', cells: ['', '99', ''], visible: true },
] };

test('size guide renders only merchant-entered visible sizes and safe optional media', () => {
    const props = { title: 'Size guide', instructions: 'Measure before buying.', sizeUnit: 'cm', imageUrl: '/media/guide.jpg', altText: 'How to measure', guideImagePosition: 'above', accentColor: '#e11d48', sizeChart: chart };
    const html = renderToStaticMarkup(h(SizeGuideBlock, { props }));
    assert.match(html, /scope="col"/); assert.match(html, /scope="row"/);
    assert.match(html, /tabindex="0" role="region"/); assert.match(html, /overflow-x-auto/);
    assert.match(html, />M<\/th>/); assert.match(html, />38<\/td>/);
    assert.doesNotMatch(html, />L<\/th>|>99<\/td>/);
    assert.match(html, /মাপের একক: cm/); assert.match(html, /alt="How to measure"/);
    assert.ok(html.indexOf('src="/media/guide.jpg"') < html.indexOf('<table'));
    const preview = renderToStaticMarkup(h(SizeGuideBlock, { props, isEditor: true }));
    assert.match(preview, /সাইজ লিখুন/);
    const unsafe = renderToStaticMarkup(h(SizeGuideBlock, { props: { ...props, imageUrl: 'javascript:alert(1)', accentColor: 'red;display:none' } }));
    assert.doesNotMatch(unsafe, /src="javascript:|red;display:none/);
});

test('column helpers move, add and remove matching cells atomically', () => {
    const added = addSizeColumn(chart, 'new');
    assert.deepEqual(added.rows[0].cells, ['M', '38', '28', '']);
    const moved = moveSizeColumn(added, 2, -1);
    assert.deepEqual(moved.columns.map(c => c.id), ['size', 'length', 'chest', 'new']);
    assert.deepEqual(moved.rows[0].cells, ['M', '28', '38', '']);
    const removed = removeSizeColumn(moved, 2);
    assert.deepEqual(removed.rows[0].cells, ['M', '28', '']);
    assert.deepEqual(chart.rows[0].cells, ['M', '38', '28']);
    assert.equal(removeSizeColumn({ columns: [chart.columns[0]], rows: [] }, 0).columns.length, 1);
});

test('inspector edits, adds, moves, hides and removes rows and columns', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client');
    const container = document.getElementById('root'); const root = createRoot(container);
    let latest; let updates = [];
    function App() {
        const [props, setProps] = useState({ title: 'Size guide', sizeChart: chart }); latest = props;
        return h(SizeGuideInspector, { props, onChange: (key, value) => { updates.push(key); setProps(prev => ({ ...prev, [key]: value })); } });
    }
    const button = text => [...container.querySelectorAll('button')].find(element => element.textContent.includes(text));
    try {
        await act(async () => root.render(h(App)));
        const unit = container.querySelector('[aria-label="Measurement unit"]');
        await act(async () => { unit.value = 'in'; unit.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(latest.sizeUnit, 'in');
        assert.deepEqual(latest.sizeChart.rows[0].cells, ['M', '38', '28']);
        await act(async () => button('Columns (').click());
        const updatesBeforeColumn = updates.length;
        await act(async () => button('Add column').click());
        assert.equal(updates.length, updatesBeforeColumn + 1);
        assert.equal(latest.sizeChart.columns.length, 4); assert.equal(latest.sizeChart.rows[0].cells.length, 4);
        assert.equal(updates.at(-1), 'sizeChart');
        await act(async () => container.querySelector('[aria-label="Move column 3 left"]').click());
        assert.deepEqual(latest.sizeChart.rows[0].cells, ['M', '28', '38', '']);
        await act(async () => container.querySelector('[aria-label="Remove column 3"]').click());
        assert.deepEqual(latest.sizeChart.rows[0].cells, ['M', '28', '']);
        await act(async () => button('Size chart (').click());
        const first = container.querySelector('[aria-label="Row 1, column 1: Size"]');
        await act(async () => { Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(first, 'XL'); first.dispatchEvent(new dom.window.Event('input', { bubbles: true })); });
        assert.equal(latest.sizeChart.rows[0].cells[0], 'XL');
        await act(async () => button('Add size row').click());
        assert.equal(latest.sizeChart.rows.length, 4); assert.equal(latest.sizeChart.rows[3].cells.length, 3);
        await act(async () => container.querySelector('[aria-label="Move size row 2 up"]').click());
        assert.equal(latest.sizeChart.rows[0].id, 'two');
        await act(async () => [...container.querySelectorAll('label')].find(label => label.textContent.includes('Show size row 1')).querySelector('input').click());
        assert.equal(latest.sizeChart.rows[0].visible, true);
        await act(async () => container.querySelector('[aria-label="Remove size row 1"]').click());
        assert.equal(latest.sizeChart.rows.length, 3); assert.equal(latest.sizeChart.rows[0].id, 'one');
    } finally {
        await act(async () => root.unmount()); dom.window.close();
        delete globalThis.window; delete globalThis.document; delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});

test('published and preview renderer expose matching element hooks and scrolling semantics', () => {
    const blade = readFileSync('resources/views/builder/blocks/size-guide.blade.php', 'utf8');
    const react = readFileSync('resources/js/Builder/blocks/SizeGuideBlock.tsx', 'utf8');
    const hooks = s => [...new Set([...s.matchAll(/data-lc-el="([^"]+)"/g)].map(m => m[1]))].sort();
    assert.deepEqual(hooks(blade), hooks(react));
    for (const token of ['overflow-x-auto', 'scope="row"', 'scope="col"', 'role="region"']) assert.ok(blade.includes(token) && react.includes(token));
});
