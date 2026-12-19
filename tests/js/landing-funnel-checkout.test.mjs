import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const blade = readFileSync(new URL('../../resources/views/builder/blocks/cod-checkout.blade.php', import.meta.url), 'utf8');
const script = blade.slice(blade.lastIndexOf('<script>') + 8, blade.lastIndexOf('</script>')).replace("{{ e($mode) }}", 'single');
function setup({free = false, payments = true, shipping = true, bump = true} = {}) {
    const methods = shipping && !free ? '<input type="radio" class="cod-shipping-radio" name="shipping_method_id" value="4" data-rate="75.50" checked>' : '';
    const pay = payments ? '<input type="radio" class="cod-payment-radio" name="payment_method" value="cod" data-requires-transaction="0" checked><input type="radio" class="cod-payment-radio" name="payment_method" value="bkash" data-requires-transaction="1">' : '';
    const addon = bump ? '<input id="cod-order-bump" type="checkbox" name="accept_order_bump" value="1" data-price="35.25"><div id="cod-bump-summary" class="hidden"></div>' : '';
    const dom = new JSDOM(`<!doctype html><form id="landing-cod-form" action="/checkout/cod" data-shipping-free="${free ? 1 : 0}" data-payment-mode="custom_methods"><input name="checkout_form" value="signed-token"><input id="cod_district" name="district" value="Dhaka"><div id="cod-items-container"><input class="cod-item-input" name="items[0][variant_id]" value="1" data-price="100.10" data-title="Main" data-product-id="1"><input class="cod-item-qty" name="items[0][quantity]" value="1"></div>${methods}${pay}${addon}<div id="cod-payment-transaction-wrap" class="hidden"><input id="cod-payment-transaction" name="payment_transaction_id"></div><div id="cod-order-items-list"></div><span id="cod-summary-subtotal"></span><span id="cod-summary-shipping"></span><span id="cod-summary-total"></span><div id="cod-error-box"></div><button id="cod-submit-btn" data-default-text="Order"><span id="cod-btn-text"></span></button></form>`, {url:'https://example.test/p/demo',runScripts:'outside-only'});
    const requests = [];dom.window.fetch=(url,options)=>{requests.push({url,options});return new Promise(()=>{});};
    dom.window.eval(script);dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    return {dom,doc:dom.window.document,requests};
}
const change = (el, win) => el.dispatchEvent(new win.Event('change',{bubbles:true}));

test('free shipping, order bump totals, payment transaction and signed form payload',()=>{
 const {dom,doc,requests}=setup({free:true});
 try {
  assert.equal(doc.getElementById('cod-submit-btn').disabled,false);
  assert.equal(doc.getElementById('cod-summary-shipping').innerText,'৳0');
  assert.equal(doc.getElementById('cod-summary-total').innerText,'৳100.1');
  const bump=doc.getElementById('cod-order-bump');bump.checked=true;change(bump,dom.window);
  assert.equal(doc.getElementById('cod-summary-subtotal').innerText,'৳135.35');assert.equal(doc.getElementById('cod-summary-total').innerText,'৳135.35');
  assert.equal(doc.getElementById('cod-bump-summary').classList.contains('hidden'),false);
  const bkash=doc.querySelector('[value=bkash]');bkash.checked=true;change(bkash,dom.window);
  const trx=doc.getElementById('cod-payment-transaction');assert.equal(trx.required,true);trx.value='TRX123';
  doc.getElementById('landing-cod-form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  const fd=requests[0].options.body;assert.equal(fd.get('checkout_form'),'signed-token');assert.equal(fd.get('accept_order_bump'),'1');assert.equal(fd.get('payment_method'),'bkash');assert.equal(fd.get('payment_transaction_id'),'TRX123');assert.equal(fd.get('shipping_method_id'),null);
 } finally {dom.window.close();}
});
test('custom payment or paid shipping without available options disables ordering',()=>{
 for (const opts of [{free:false,shipping:false},{free:true,payments:false}]) {const {dom,doc}=setup(opts);try {assert.equal(doc.getElementById('cod-submit-btn').disabled,true);} finally {dom.window.close();}}
});
test('paid shipping and optional bump display precise totals',()=>{
 const {dom,doc}=setup({free:false});try {assert.equal(doc.getElementById('cod-summary-total').innerText,'৳175.6');const b=doc.getElementById('cod-order-bump');b.checked=true;change(b,dom.window);assert.equal(doc.getElementById('cod-summary-total').innerText,'৳210.85');b.checked=false;change(b,dom.window);assert.equal(doc.getElementById('cod-bump-summary').classList.contains('hidden'),true);} finally {dom.window.close();}
});

test('empty checkout hides form until a product is picked and jump button scrolls to product section', () => {
    const dom = new JSDOM(`<!doctype html>
        <section id="showcase" data-lc-product-source="1"></section>
        <form id="landing-cod-form" action="/checkout/cod" data-shipping-free="1" data-payment-mode="global">
            <input name="checkout_form" value="signed-token">
            <input id="cod_district" name="district" value="Dhaka">
            <div id="cod-checkout-empty-state" data-lc-el="empty-checkout">
                <button type="button" id="cod-empty-jump-btn" data-scroll-target="">পছন্দের প্রোডাক্ট দেখুন ↑</button>
            </div>
            <div id="cod-items-container"></div>
            <div id="cod-checkout-form-body" class="hidden">
                <div id="cod-order-items-list"></div>
                <span id="cod-summary-subtotal"></span>
                <span id="cod-summary-shipping"></span>
                <span id="cod-summary-total"></span>
                <div id="cod-error-box"></div>
                <button id="cod-submit-btn" data-default-text="Order"><span id="cod-btn-text"></span></button>
            </div>
        </form>`, { url: 'https://example.test/p/demo', runScripts: 'outside-only' });

    try {
        dom.window.eval(script);
        dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
        const doc = dom.window.document;

        const emptyCard = doc.getElementById('cod-checkout-empty-state');
        const formBody = doc.getElementById('cod-checkout-form-body');
        assert.equal(emptyCard.classList.contains('hidden'), false, 'Empty checkout card shows when no products selected');
        assert.equal(formBody.classList.contains('hidden'), true, 'Checkout form body stays hidden while empty');

        let scrolledTo = null;
        doc.getElementById('showcase').scrollIntoView = (opts) => {
            scrolledTo = opts;
        };
        doc.getElementById('cod-empty-jump-btn').click();
        assert.ok(scrolledTo, 'Clicking jump button scrolls to [data-lc-product-source="1"]');

        // Selecting a product via custom event unlocks checkout form & hides empty card
        dom.window.dispatchEvent(new dom.window.CustomEvent('landing-selection-updated', {
            detail: { productId: 55, variantId: 12, price: 990, title: 'Spearmint Tea' },
        }));
        assert.equal(emptyCard.classList.contains('hidden'), true, 'Empty checkout card hides after selecting a product');
        assert.equal(formBody.classList.contains('hidden'), false, 'Checkout form body reveals after selecting a product');
        assert.equal(doc.getElementById('cod-summary-total').innerText, '৳990');
    } finally {
        dom.window.close();
    }
});
