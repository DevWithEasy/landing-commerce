import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outfile = fileURLToPath(new URL('../../node_modules/.cache/template-live-preview.mjs', import.meta.url));

await build({
    stdin: {
        contents: `
            export { default as TemplateLivePreviewModal } from './resources/js/Builder/components/TemplateLivePreviewModal';
            export { LANDING_PAGE_TEMPLATES } from './resources/js/Builder/templates/landingPageTemplates';
            export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage';
        `,
        resolveDir: rootDir,
        loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve(rootDir, 'resources/js') },
    outfile,
    plugins: [
        {
            name: 'inertia-stub',
            setup(b) {
                b.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
                b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    loader: 'jsx',
                    resolveDir: rootDir,
                    contents: 'export const usePage = () => ({ props: {} });',
                }));
            },
        },
    ],
});

const { TemplateLivePreviewModal, LANDING_PAGE_TEMPLATES, setAdminLanguage } = await import(
    new URL('../../node_modules/.cache/template-live-preview.mjs', import.meta.url).href
);

const h = React.createElement;

test('live template preview renders real blocks, toggles Desktop/Mobile and triggers action or Escape', async () => {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/landing-pages' });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        IS_REACT_ACT_ENVIRONMENT: true,
    });

    const { createRoot } = await import('react-dom/client');
    const root = createRoot(document.getElementById('root'));
    const products = [
        { id: 12, title: 'Premium Panjabi', slug: 'premium-panjabi', regular_price: '1600', sale_price: '1290', variants: [], images: [] },
    ];
    const fashionTpl = LANDING_PAGE_TEMPLATES.find((t) => t.id === 'fashion-combo-pack');
    const blocks = fashionTpl.buildBlocks({}, { productId: 12, productTitle: 'Premium Panjabi', imageUrl: '/media/panjabi.jpg' });

    let selected = false;
    let closed = false;

    try {
        await act(async () => {
            root.render(
                h(TemplateLivePreviewModal, {
                    isOpen: true,
                    onClose: () => {
                        closed = true;
                    },
                    title: 'Fashion & Clothing',
                    badge: 'Fashion',
                    blocks,
                    products,
                    actions: [
                        {
                            label: 'Select This Design',
                            variant: 'primary',
                            icon: 'select',
                            onClick: () => {
                                selected = true;
                            },
                        },
                    ],
                })
            );
        });

        const dialog = document.querySelector('[role="dialog"]');
        assert.ok(dialog);
        assert.match(dialog.textContent, /Fashion & Clothing/);
        assert.match(dialog.textContent, /Premium Panjabi/);
        assert.match(dialog.textContent, /সাইজ গাইড/);
        assert.match(dialog.innerHTML, /max-w-5xl/);

        const mobileBtn = [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes('Mobile'));
        await act(async () => mobileBtn.click());
        assert.equal(mobileBtn.getAttribute('aria-pressed'), 'true');
        assert.match(dialog.innerHTML, /max-w-\[390px\]/);

        await act(async () => setAdminLanguage('bn'));
        assert.match(dialog.textContent, /মোবাইল/);

        const selectBtn = [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes('Select This Design'));
        await act(async () => selectBtn.click());
        assert.equal(selected, true);

        await act(async () => {
            document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        });
        assert.equal(closed, true);
    } finally {
        await act(async () => {
            setAdminLanguage('en');
            root.unmount();
        });
        dom.window.close();
    }
});
