import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { transformSync } from 'esbuild';

const read = (path) => readFileSync(path, 'utf8');
const { code } = transformSync(read('resources/js/Shared/Tracking.ts'), { loader: 'ts', format: 'esm' });
const tracking = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const storage = () => {
    const data = new Map();
    return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};
let sent;

beforeEach(() => {
    sent = { meta: [], google: [], tiktok: [] };
    globalThis.sessionStorage = storage();
    globalThis.localStorage = storage();
    globalThis.window = {
        fbq: (...args) => sent.meta.push(args),
        gtag: (...args) => sent.google.push(args),
        ttq: { track: (...args) => sent.tiktok.push(args) },
    };
});

test('product views and cart additions reach every provider with the variant id', () => {
    tracking.trackViewContent({ contentId: 7, name: 'Watch', price: 99.9 });
    tracking.trackAddToCart({ contentId: 7, name: 'Watch', price: 99.9, quantity: 3 });

    assert.deepEqual(sent.meta.map((call) => call[1]), ['ViewContent', 'AddToCart']);
    assert.deepEqual(sent.google.map((call) => call[1]), ['view_item', 'add_to_cart']);
    assert.deepEqual(sent.tiktok.map((call) => call[0]), ['ViewContent', 'AddToCart']);
    assert.deepEqual(sent.meta[1][2], { content_name: 'Watch', content_ids: ['7'], content_type: 'product', value: 299.7, currency: 'BDT' });
});

test('an order is a Google Ads conversion once, and only when a label is saved', () => {
    const order = (number) => ({ order_number: number, total_amount: '570.00', items: [{ variant_id: 7, quantity: 1, price: '500' }] });
    tracking.trackPurchase(order('ORD-1'));
    assert.equal(sent.google.filter((call) => call[1] === 'conversion').length, 0);

    globalThis.window._lcGoogleAdsConversion = 'AW-123456789/Label_01';
    tracking.trackPurchase(order('ORD-2'));
    tracking.trackPurchase(order('ORD-2'));
    assert.deepEqual(sent.google.filter((call) => call[1] === 'conversion'), [
        ['event', 'conversion', { send_to: 'AW-123456789/Label_01', value: 570, currency: 'BDT', transaction_id: 'ORD-2' }],
    ]);
});

test('nothing fails when no pixel is installed', () => {
    globalThis.window = {};
    assert.doesNotThrow(() => tracking.trackAddToCart({ contentId: 1, name: 'x', price: 1 }));
});

test('every place that adds to the cart reports it', () => {
    for (const file of ['Pages/Storefront/ProductDetail', 'Pages/Customer/Wishlist', 'Shared/ProductCard', 'Shared/ProductQuickSelectModal']) {
        const source = read(`resources/js/${file}.tsx`);
        assert.equal(source.split("fetch('/cart/items'").length, source.split('trackAddToCart({').length, file);
        assert.doesNotMatch(source, /router\.post\(\s*'\/cart\/items'/, file);
    }
    assert.match(read('resources/js/Pages/Storefront/ProductDetail.tsx'), /trackViewContent\(\{/);
});
