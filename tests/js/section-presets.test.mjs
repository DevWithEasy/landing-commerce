import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const output = new URL('../../node_modules/.cache/section-presets-test.mjs', import.meta.url);
await build({ entryPoints: ['resources/js/Builder/presets/sectionPresets.ts'], bundle: true, format: 'esm', platform: 'node', outfile: output.pathname });
const { SECTION_PRESETS, buildSectionPreset } = await import(output.href);
const types = ['ContainerBlock', 'GridBlock', 'HeadingBlock', 'TextBlock', 'ImageBlock', 'ButtonBlock'];
const definitions = Object.fromEntries(types.map(type => [type, { defaultProps: {}, defaultStyles: {} }]));
definitions.ButtonBlock.defaultProps.backgroundColor = '#e11d48';

function flatten(block, depth = 1) {
    return [{ ...block, depth }, ...(block.children ?? []).flatMap(child => flatten(child, depth + 1))];
}

test('all eight ready sections contain editable approved native blocks with unique IDs', () => {
    assert.equal(SECTION_PRESETS.length, 8);
    const blocks = SECTION_PRESETS.flatMap(({ id }) => flatten(buildSectionPreset(id, definitions)));
    assert.equal(new Set(blocks.map(block => block.id)).size, blocks.length);
    assert.ok(blocks.every(block => types.includes(block.type) && block.depth <= 5));
    assert.ok(blocks.some(block => block.type === 'ButtonBlock' && block.props.backgroundColor === '#e11d48'));
    assert.ok(blocks.filter(block => block.type === 'ImageBlock').every(block => block.props.imageUrl === ''));
});

test('gallery is responsive and each image can be edited individually', () => {
    const blocks = flatten(buildSectionPreset('gallery', definitions));
    const grid = blocks.find(block => block.type === 'GridBlock');
    assert.deepEqual([grid.props.columns, grid.props.tabletColumns, grid.props.mobileColumns], [3, 2, 1]);
    assert.equal(blocks.filter(block => block.type === 'ImageBlock').length, 3);
});
