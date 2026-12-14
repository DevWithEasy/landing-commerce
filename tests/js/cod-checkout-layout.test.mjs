import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const editor = read('resources/js/Builder/blocks/CodCheckoutBlock.tsx');
const page = read('resources/views/builder/blocks/cod-checkout.blade.php');
const settings = read('resources/js/Builder/components/CodCheckoutDesignSettings.tsx');

test('checkout columns and shipping rows are configurable independently in both renderers', () => {
    assert.match(settings, /key: 'checkoutLayout'/);
    assert.match(settings, /key: 'shippingLayout'/);
    for (const source of [editor, page]) {
        assert.match(source, /checkoutLayout/);
        assert.match(source, /shippingLayout/);
        assert.match(source, /grid-cols-2/);
        assert.match(source, /grid-cols-1/);
    }
    assert.match(page, /name="shipping_method_id"/);
    assert.match(page, /data-rate="\{\{ \$sRate \}\}"/);
    assert.match(editor, /setSelectedShipping\('inside'\)/);
    assert.match(editor, /setSelectedShipping\('outside'\)/);
});

test('layout choices live in the content tab', () => {
    const section = settings.match(/id: 'checkout-layout',[\s\S]*?\n    \},/);
    assert.ok(section);
    assert.match(section[0], /group: 'content'/);
    assert.match(section[0], /key: 'checkoutLayout'/);
    assert.match(section[0], /key: 'shippingLayout'/);
});
