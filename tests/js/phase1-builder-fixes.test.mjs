import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const productSelectorReact = readFileSync(new URL('../../resources/js/Builder/blocks/ProductSelectorBlock.tsx', import.meta.url), 'utf8');
const productSelectorBlade = readFileSync(new URL('../../resources/views/builder/blocks/product-selector.blade.php', import.meta.url), 'utf8');
const featureBadgesReact = readFileSync(new URL('../../resources/js/Builder/blocks/FeatureBadgeListBlock.tsx', import.meta.url), 'utf8');
const featureBadgesBlade = readFileSync(new URL('../../resources/views/builder/blocks/feature-badge-list.blade.php', import.meta.url), 'utf8');
const beforeAfterReact = readFileSync(new URL('../../resources/js/Builder/blocks/BeforeAfterBlock.tsx', import.meta.url), 'utf8');
const beforeAfterBlade = readFileSync(new URL('../../resources/views/builder/blocks/before-after.blade.php', import.meta.url), 'utf8');
const controls = readFileSync(new URL('../../resources/js/Builder/components/controls/index.tsx', import.meta.url), 'utf8');
const blockRegistry = readFileSync(new URL('../../app/Modules/PageBuilder/Services/BlockRegistry.php', import.meta.url), 'utf8');

test('ProductSelectorBlock strips HTML markup from rich descriptions and enforces 44px CTA targets', () => {
    assert.match(productSelectorReact, /function stripProductHtml/);
    assert.match(productSelectorReact, /min-h-\[44px\]/);
    assert.match(productSelectorBlade, /strip_tags\(/);
    assert.match(productSelectorBlade, /min-h-\[44px\]/);
});

test('FeatureBadgeListBlock isolates layout overflow on both renderers', () => {
    assert.match(featureBadgesReact, /relative isolate overflow-hidden/);
    assert.match(featureBadgesBlade, /relative isolate overflow-hidden/);
});

test('BeforeAfterBlock aligns empty split labels clear of center handle', () => {
    assert.match(beforeAfterReact, /justify-start pl-6/);
    assert.match(beforeAfterReact, /justify-end pr-6/);
    assert.match(beforeAfterBlade, /justify-start pl-6/);
    assert.match(beforeAfterBlade, /justify-end pr-6/);
});

test('SliderControl allocates w-28 for dimension input and HtmlBlock defaults use self-contained CSS', () => {
    assert.match(controls, /className="w-28 shrink-0"/);
    assert.match(blockRegistry, /class="custom-promo-btn"/);
    assert.doesNotMatch(blockRegistry, /class="custom-promo p-5 text-center bg-white/);
});
