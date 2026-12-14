import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const preview = readFileSync('resources/js/Builder/blocks/CodCheckoutBlock.tsx', 'utf8');
const published = readFileSync('resources/views/builder/blocks/cod-checkout.blade.php', 'utf8');

test('checkout editor keeps the configured button color visible without selected products', () => {
    assert.match(preview, /safeCheckoutCss\(props\.buttonBgColor\)[\s\S]*?accentColor/);
    assert.match(preview, /!isEditor && \(hasIncompleteComboSelection \|\| selectedProductIds\.length === 0\)/);
});

test('checkout combo size uses block accent in preview and published checkout', () => {
    assert.match(preview, /isSizeSelected \? \{ backgroundColor: accentColor, borderColor: accentColor \}/);
    assert.match(preview, /isSelected \? \{ backgroundColor: accentColor, borderColor: accentColor \}/);
    assert.match(published, /cod-combo-size-btn\.cod-size-active\s*\{\s*background-color: var\(--cod-accent\)/);
    assert.match(published, /szBtn\.classList\.add\('cod-size-active'\)/);
});
