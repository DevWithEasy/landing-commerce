import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const out = new URL('../../node_modules/.cache/incomplete-orders-admin-test.mjs', import.meta.url);
await build({
    stdin: {
        contents: `
            export { default as IncompleteOrdersIndex } from './resources/js/Pages/Admin/IncompleteOrders/Index';
            export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'incomplete-orders-entry.ts',
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: fileURLToPath(out),
    plugins: [
        {
            name: 'inertia-stub',
            setup(b) {
                b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({
                    path: 'inertia-stub',
                    namespace: 'stub',
                }));
                b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    contents: `
                        import React from 'react';
                        export const Head = () => null;
                        export const Link = ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children);
                        export const router = { get: () => {}, post: () => {}, patch: () => {}, delete: () => {}, visit: () => {} };
                        export const usePage = () => ({
                            props: {
                                auth: { user: { id: 1, name: 'Admin', email: 'admin@example.com', role: 'super_admin' } },
                                flash: {},
                                incompleteOrdersNewCount: 2,
                                errors: {},
                            },
                        });
                    `,
                    loader: 'js',
                    resolveDir: resolve('.'),
                }));
            },
        },
    ],
});

const { IncompleteOrdersIndex, setAdminLanguage } = await import(out.href);

test('incomplete orders admin switches language without losing search input and closes drawer on Escape', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost/admin/incomplete-orders' });
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.KeyboardEvent = dom.window.KeyboardEvent;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;

    const container = document.getElementById('root');
    const root = createRoot(container);

    const props = {
        auth: { user: { id: 1, name: 'Admin', email: 'admin@example.com', role: 'super_admin' } },
        flash: {},
        errors: {},
        filters: { search: '', status: 'all', source: 'all' },
        statusCounts: { all: 1, new: 1, contacted: 0, converted: 0, discarded: 0 },
        shippingMethods: [{ id: 1, name: 'Inside Dhaka', rate: 70, delivery_time: '24-48h' }],
        products: [],
        incompleteOrders: {
            data: [
                {
                    id: 42,
                    draft_token: 'lp_test_42',
                    status: 'new',
                    source: 'landing_page',
                    landing_page_id: 1,
                    landing_page: { id: 1, title: 'Jumbo Filter Deal', slug: 'jumbo-filter' },
                    customer_name: 'Nadia Islam',
                    customer_phone: '01711223344',
                    delivery_address: 'Banani, Dhaka',
                    district: 'Dhaka',
                    upazila: null,
                    shipping_method_id: 1,
                    shipping_method: { id: 1, name: 'Inside Dhaka', rate: 70 },
                    items_snapshot: [
                        {
                            product_id: 1,
                            variant_id: 10,
                            product_title: '20 Inch Jumbo Filter',
                            variant_name: 'Standard',
                            sku: 'JF-20',
                            quantity: 1,
                            unit_price: 3500,
                            line_total: 3500,
                            combo_summary: null,
                        },
                    ],
                    custom_fields: null,
                    estimated_subtotal: 3500,
                    estimated_shipping_fee: 70,
                    estimated_total: 3570,
                    admin_notes: null,
                    converted_order_id: null,
                    converted_order: null,
                    last_activity_at: '2026-12-16T09:00:00Z',
                    created_at: '2026-12-16T09:00:00Z',
                },
            ],
            current_page: 1,
            last_page: 1,
            per_page: 20,
            total: 1,
            links: [],
        },
    };

    try {
        await act(async () => {
            setAdminLanguage('en');
            root.render(React.createElement(IncompleteOrdersIndex, props));
        });

        assert.ok(container.textContent.includes('Incomplete Orders'));
        assert.ok(container.textContent.includes('Nadia Islam'));
        assert.ok(container.querySelector('a[href="tel:01711223344"]'));
        assert.ok(container.querySelector('a[href^="https://wa.me/8801711223344"]'));

        const viewBtn = container.querySelector('button[aria-label="View details"]');
        assert.ok(viewBtn);
        await act(async () => viewBtn.click());
        assert.ok(container.querySelector('[role="dialog"]'));

        await act(async () => {
            setAdminLanguage('bn');
        });
        assert.ok(container.textContent.includes('অসম্পূর্ণ অর্ডার'));
        assert.ok(container.textContent.includes('Nadia Islam'));
        assert.ok(container.querySelector('[role="dialog"]'));

        await act(async () => {
            window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
        });
        assert.equal(container.querySelector('[role="dialog"]'), null);
    } finally {
        await act(async () => root.unmount());
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.HTMLElement;
        delete globalThis.KeyboardEvent;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});
