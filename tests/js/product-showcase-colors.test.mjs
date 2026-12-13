import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editor = readFileSync(new URL('../../resources/js/Builder/blocks/ProductSelectorBlock.tsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../../resources/views/builder/blocks/product-selector.blade.php', import.meta.url), 'utf8');

function markupForElement(source, element) {
    return [...source.matchAll(new RegExp(`data-lc-el="${element}"[^>]*`, 'g'))].map((match) => match[0]);
}

test('product showcase price and order buttons use the same primary color tokens', () => {
    for (const source of [editor, page]) {
        const prices = markupForElement(source, 'price');
        const buttons = markupForElement(source, 'button');
        assert.ok(prices.some((markup) => markup.includes('text-primary-600')));
        assert.ok(buttons.some((markup) => markup.includes('bg-primary-600')));
        assert.equal(prices.some((markup) => markup.includes('text-emerald-600')), false);
        assert.equal(buttons.some((markup) => markup.includes('bg-emerald-600')), false);
    }
});

test('both renderers retain explicit button color overrides and green success badges', () => {
    assert.match(editor, /backgroundColor: styles\.buttonBgColor \|\| undefined/);
    assert.match(page, /\$styles\['buttonBgColor'\]/);
    assert.match(editor, /bg-emerald-50 border border-emerald-200/);
    assert.match(page, /bg-emerald-50 border border-emerald-200/);
});
