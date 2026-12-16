import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
const output = new URL('../../node_modules/.cache/section-presets-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { buildPublishChecklist } from './resources/js/Builder/publishChecklist'; export { SECTION_PRESETS, searchSectionPresets, buildSectionPreset } from './resources/js/Builder/presets/sectionPresets'; export { sectionInsertionIndex } from './resources/js/Builder/presets/sectionInsertion'; export { useBuilderStore, findBlockInTree } from './resources/js/Builder/stores/useBuilderStore'; export { SectionPresetItem, LeftSidebar } from './resources/js/Builder/components/LeftSidebar'; export { renderAstBlock } from './resources/js/Builder/blocks';`, resolveDir: resolve('.'), sourcefile: 'preset-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { buildPublishChecklist, SECTION_PRESETS, searchSectionPresets, buildSectionPreset, sectionInsertionIndex, useBuilderStore, findBlockInTree, SectionPresetItem, LeftSidebar, renderAstBlock } = await import(output.href);
const { DndContext } = await import('@dnd-kit/core'); const h = React.createElement;
const types = ['ContainerBlock', 'HeadingBlock', 'DividerBlock', ...SECTION_PRESETS.map(p => p.blockType)];
const definitions = Object.fromEntries(types.map(type => [type, { type, defaultProps: {}, defaultStyles: {} }]));
Object.assign(definitions.DeliveryPaymentBlock.defaultProps, { items: [{ id: 'one', description: '', visible: true }], accentColor: '#e11d48' });
Object.assign(definitions.ProductSpecificationsBlock.defaultProps, { specRows: [{ id: 'one', label: 'Material', value: '', visible: true }] });
Object.assign(definitions.SizeGuideBlock.defaultProps, { sizeChart: { columns: [{ id: 'size', label: 'Size' }], rows: [{ id: 'one', cells: [''], visible: true }] } });
Object.assign(definitions.ImageGalleryBlock.defaultProps, { galleryImages: [], desktopColumns: '3', tabletColumns: '2', mobileColumns: '1' });
Object.assign(definitions.DeliveryReturnPolicyBlock.defaultProps, { deliveryText: '', returnText: '', deliveryLink: '', returnLink: '' });
Object.assign(definitions.FooterBlock.defaultProps, { groups: [], phone: '', email: '', copyright: '' });

function flatten(block, depth = 1) { return [{ ...block, depth }, ...(block.children ?? []).flatMap(child => flatten(child, depth + 1))]; }

test('all ten sections use editable native blocks, safe nesting, neutral defaults, and unique IDs', () => {
    assert.equal(SECTION_PRESETS.length, 10);
    const sections = SECTION_PRESETS.map(({ id }) => buildSectionPreset(id, definitions));
    const nodes = sections.flatMap(block => flatten(block));
    assert.equal(new Set(nodes.map(block => block.id)).size, nodes.length);
    assert.ok(nodes.every(block => types.includes(block.type) && block.depth <= 2));
    for (let i = 0; i < sections.length; i++) {
        const section = sections[i]; const metadata = SECTION_PRESETS[i];
        assert.equal(section.type, 'ContainerBlock'); assert.equal(section.children.length, 2);
        assert.equal(section.children[1].type, metadata.blockType);
        assert.equal(section.children[0].type, metadata.id === 'footer' ? 'DividerBlock' : 'HeadingBlock');
        assert.ok(metadata.name && metadata.label && metadata.description && metadata.keywords);
        assert.doesNotThrow(() => renderToStaticMarkup(renderAstBlock(section, true)));
    }
    assert.equal(sections[0].children[1].props.showButton, false);
    assert.equal(sections[0].children[1].props.description, '');
    assert.equal(sections[1].children[1].props.accentColor, '#e11d48');
    assert.equal(sections[6].children[1].props.galleryImages.length, 0);
});

test('section presets search Bengali, English, synonyms and native block names', () => {
    for (const [query, id] of [['ফেরত', 'policy'], ['shipping payment', 'delivery-payment'], ['SIZE CHART', 'size-guide'], ['ImageGalleryBlock', 'gallery'], ['যোগাযোগ', 'contact'], ['copyright', 'footer'], ['লোগো', 'brand-strip'], ['who for', 'audience']]) {
        assert.ok(searchSectionPresets(query).some(preset => preset.id === id), query);
    }
    assert.equal(searchSectionPresets('impossiblequery').length, 0); assert.equal(searchSectionPresets('  ').length, 10);
});

test('preset default arrays are independent across sections, registry and duplicate', () => {
    const first = buildSectionPreset('size-guide', definitions); const second = buildSectionPreset('size-guide', definitions);
    first.children[1].props.sizeChart.rows[0].cells[0] = 'M';
    assert.equal(second.children[1].props.sizeChart.rows[0].cells[0], '');
    assert.equal(definitions.SizeGuideBlock.defaultProps.sizeChart.rows[0].cells[0], '');
    useBuilderStore.getState().setAst({ version: 1, settings: {}, blocks: [] });
    useBuilderStore.getState().addBlock(first, null); useBuilderStore.getState().duplicateBlock(first.id);
    let roots = useBuilderStore.getState().ast.blocks;
    assert.equal(roots.length, 2); assert.notEqual(roots[0].id, roots[1].id); assert.notEqual(roots[0].children[1].id, roots[1].children[1].id);
    useBuilderStore.getState().updateBlockProps(roots[0].children[0].id, { text: 'Custom heading' });
    roots = useBuilderStore.getState().ast.blocks;
    assert.equal(roots[0].children[0].props.text, 'Custom heading'); assert.notEqual(roots[1].children[0].props.text, 'Custom heading');
    assert.ok(findBlockInTree(roots, roots[0].children[1].id));
    useBuilderStore.getState().undo(); assert.notEqual(useBuilderStore.getState().ast.blocks[0].children[0].props.text, 'Custom heading');
    useBuilderStore.getState().undo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 1);
    useBuilderStore.getState().redo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 2);
});

test('click and drag insertion resolve root positions, even when targeting nested blocks', () => {
    const roots = [buildSectionPreset('gallery', definitions), buildSectionPreset('policy', definitions)];
    assert.equal(sectionInsertionIndex(roots, null, true), 2);
    assert.equal(sectionInsertionIndex(roots, roots[0].children[1].id, true), 1);
    assert.equal(sectionInsertionIndex(roots, `container_drop_${roots[1].id}`, false), 1);
    assert.equal(sectionInsertionIndex(roots, roots[1].children[0].id, true), 2);
    assert.equal(sectionInsertionIndex(roots, 'canvas_end_drop', false), 2);
    assert.equal(sectionInsertionIndex(roots, 'missing', false), 2);
    useBuilderStore.getState().setAst({ version: 1, blocks: roots });
    const inserted = buildSectionPreset('contact', definitions);
    useBuilderStore.getState().addBlock(inserted, null, sectionInsertionIndex(roots, roots[1].children[0].id, false));
    assert.deepEqual(useBuilderStore.getState().ast.blocks.map(block => block.id), [roots[0].id, inserted.id, roots[1].id]);
    useBuilderStore.getState().undo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 2);
});

test('preset palette supports click and keyboard and suppresses the click after a drag', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.HTMLElement = dom.window.HTMLElement; globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const added = [];
    try {
        await act(async () => root.render(h(DndContext, {}, h(SectionPresetItem, { preset: SECTION_PRESETS[0], onAdd: id => added.push(id) }))));
        const button = document.querySelector('button'); assert.match(button.textContent, /Image \+ Text/); assert.match(button.title, /product features/);
        await act(async () => button.click()); assert.deepEqual(added, ['image-text']);
        await act(async () => { button.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5, button: 0 })); button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, clientX: 40, clientY: 40, detail: 1 })); });
        assert.equal(added.length, 1);
        await act(async () => button.click()); assert.equal(added.length, 2);
    } finally { await act(async () => root.unmount()); dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.HTMLElement; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }
});


test('each edited ready section renders its independent native block on the canvas', () => {
    const cases = [
        ['image-text', { imageUrl: '/media/product.jpg', altText: 'Product', description: 'Actual product detail' }, 'Actual product detail'],
        ['delivery-payment', { items: [{ id: 'delivery', title: 'Delivery', description: 'Actual delivery detail', visible: true }] }, 'Actual delivery detail'],
        ['specifications', { specRows: [{ id: 'material', label: 'Material', value: 'Cotton', visible: true }] }, 'Cotton'],
        ['size-guide', { sizeChart: { columns: [{ id: 'size', label: 'Size' }], rows: [{ id: 'row', cells: ['Medium'], visible: true }] } }, 'Medium'],
        ['contact', { businessName: 'Real Shop' }, 'Real Shop'],
        ['footer', { brandName: 'Footer Brand', groups: [{ id: 'links', title: 'Policies', visible: true, links: [{ id: 'link', label: 'Privacy', url: '/privacy', visible: true }] }] }, 'href="/privacy"'],
        ['gallery', { galleryImages: [{ id: 'image', imageUrl: '/media/gallery.jpg', altText: 'Product view', caption: 'Front view', visible: true }] }, 'alt="Product view"'],
        ['policy', { deliveryText: 'Actual delivery policy' }, 'Actual delivery policy'],
        ['brand-strip', { galleryImages: [{ id: 'logo', imageUrl: '/media/brand.jpg', altText: 'Real Brand logo', caption: '', visible: true }] }, 'alt="Real Brand logo"'],
        ['audience', { items: [{ id: 'audience-1', text: 'প্রতিদিন ব্যবহারের জন্য পণ্য খুঁজছেন যারা' }] }, 'প্রতিদিন ব্যবহারের জন্য পণ্য খুঁজছেন যারা'],
    ];
    for (const [id, props, expected] of cases) {
        const section = buildSectionPreset(id, definitions);
        Object.assign(section.children[1].props, props);
        const html = renderToStaticMarkup(renderAstBlock(section, false));
        assert.ok(html.includes(expected), id);
        if (id !== 'footer') assert.ok(html.includes(SECTION_PRESETS.find(p => p.id === id).heading), id);
    }
});


test('brand strip and audience use neutral editable content, isolated values and actionable warnings', () => {
    const brand = buildSectionPreset('brand-strip', definitions); const audience = buildSectionPreset('audience', definitions);
    const gallery = brand.children[1], list = audience.children[1];
    assert.deepEqual(gallery.props.galleryImages, []); assert.equal(gallery.props.imageFit, 'contain'); assert.equal(gallery.props.imageRatio, 'wide');
    assert.deepEqual([gallery.props.desktopColumns, gallery.props.tabletColumns, gallery.props.mobileColumns], ['5', '3', '2']);
    assert.deepEqual(list.props.items, []); assert.equal(list.type, 'IconListBlock');
    assert.doesNotMatch(JSON.stringify([brand, audience]), /partner|trusted by|অংশীদার|নিশ্চিত ফল/i);
    const issues = buildPublishChecklist({ version: 1, blocks: [brand, audience] }, [], true);
    assert.ok(issues.some(issue => issue.id === `${gallery.id}-image`)); assert.ok(issues.some(issue => issue.id === `${list.id}-items`));
    const emptyHtml = renderToStaticMarkup(renderAstBlock(audience, false)); assert.doesNotMatch(emptyHtml, /List Items|তালিকার তথ্য যোগ করুন/);
    const editorHtml = renderToStaticMarkup(renderAstBlock(audience, true)); assert.match(editorHtml, /তালিকার তথ্য যোগ করুন/);
    gallery.props.galleryImages.push({ id: 'bad', imageUrl: 'javascript:alert(1)', altText: '', caption: '', visible: true });
    assert.ok(buildPublishChecklist({ version: 1, blocks: [brand] }, [], true).some(issue => issue.id === `${gallery.id}-image`));
    gallery.props.galleryImages.length = 0;
    gallery.props.galleryImages.push({ id: 'one', imageUrl: '/one.jpg', altText: 'Brand', caption: '', visible: true });
    list.props.items.push({ id: 'one', text: 'প্রয়োজন অনুযায়ী' });
    assert.deepEqual(buildSectionPreset('brand-strip', definitions).children[1].props.galleryImages, []);
    assert.deepEqual(buildSectionPreset('audience', definitions).children[1].props.items, []);
    assert.equal(buildPublishChecklist({ version: 1, blocks: [brand, audience] }, [], true).length, 0);
    useBuilderStore.getState().setAst({ version: 1, blocks: [] });
    useBuilderStore.getState().addBlock(brand, null); useBuilderStore.getState().addBlock(audience, null);
    useBuilderStore.getState().undo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 1);
    useBuilderStore.getState().redo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 2);
});
