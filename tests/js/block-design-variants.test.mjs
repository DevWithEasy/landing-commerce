import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const out = resolve('node_modules/.cache/builder-design-variants.mjs');
await build({
    stdin: {
        contents: `
            export { HeroBlock } from './resources/js/Builder/blocks/HeroBlock';
            export { OfferBundleBlock } from './resources/js/Builder/blocks/OfferBundleBlock';
            export { PriceBoxBlock } from './resources/js/Builder/blocks/PriceBoxBlock';
            export { ButtonBlock } from './resources/js/Builder/blocks/ButtonBlock';
            export { CountdownTimerBlock } from './resources/js/Builder/blocks/CountdownTimerBlock';
            export { GuaranteeBannerBlock } from './resources/js/Builder/blocks/GuaranteeBannerBlock';
            export { AnnouncementBarBlock } from './resources/js/Builder/blocks/AnnouncementBarBlock';
            export { FeatureBadgeListBlock } from './resources/js/Builder/blocks/FeatureBadgeListBlock';
            export { BeforeAfterBlock } from './resources/js/Builder/blocks/BeforeAfterBlock';
        `,
        resolveDir: resolve('.'),
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: out,
});
const {
    HeroBlock,
    OfferBundleBlock,
    PriceBoxBlock,
    ButtonBlock,
    CountdownTimerBlock,
    GuaranteeBannerBlock,
    AnnouncementBarBlock,
    FeatureBadgeListBlock,
    BeforeAfterBlock,
} = await import(`file://${out}`);
const h = React.createElement;

function renderComponent(element) {
    const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/' });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        HTMLElement: dom.window.HTMLElement,
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    return (async () => {
        const { createRoot } = await import('react-dom/client');
        const root = createRoot(document.getElementById('root'));
        await act(async () => root.render(element));
        const html = document.body.innerHTML;
        await act(async () => root.unmount());
        dom.window.close();
        return html;
    })();
}

const HERO_PROPS = {
    headline: 'Premium Product Headline',
    subheadline: 'Supporting line',
    badgeText: 'Limited',
    eyebrowText: 'Eyebrow copy',
    trustNote: 'Cash on delivery available',
    ctaText: 'Order Now',
    ctaTarget: '#cod-checkout',
    imageUrl: '/media/demo.jpg',
};

test('hero block renders every design variant safely in React with hooks intact', async () => {
    const cases = [
        ['editorial-split', 'font-serif leading-[1.1]', 'data-lc-el="verified-badge"'],
        ['spotlight-dark', 'shadow-[0_0_28px_color-mix(in_srgb,var(--lc-primary,#16a34a)_45%,transparent)]', 'data-lc-el="eyebrow"'],
        ['centered-minimal', 'rounded-full border px-4 py-1.5', 'data-lc-el="trust-note"'],
        ['immersive-banner', 'rounded-full border border-white/20 bg-white/10', 'data-lc-el="trust-note"'],
    ];
    for (const [variant, marker, hook] of cases) {
        const html = await renderComponent(h(HeroBlock, { props: { ...HERO_PROPS, designVariant: variant }, styles: {}, isEditor: false }));
        assert.ok(html.includes(marker), `variant ${variant} marker missing`);
        assert.ok(html.includes(hook), `variant ${variant} hook missing`);
        for (const el of ['eyebrow', 'badge', 'title', 'subtitle', 'cta', 'trust-note', 'image']) {
            assert.ok(html.includes(`data-lc-el="${el}"`), `variant ${variant} missing hook ${el}`);
        }
        assert.ok(!html.includes('<script'));
        assert.ok(!html.includes('javascript:'));
    }
});

test('legacy hero ast without designvariant renders the pre-variant layout exactly in React', async () => {
    const props = { ...HERO_PROPS };
    delete props.designVariant;
    delete props.eyebrowText;
    const html = await renderComponent(h(HeroBlock, { props, styles: {}, isEditor: false }));
    assert.ok(html.includes('data-lc-el="title"'));
    assert.ok(html.includes('data-lc-el="cta"'));
    assert.ok(!html.includes('data-lc-el="eyebrow"'));
    assert.ok(!html.includes('data-lc-el="verified-badge"'));
    assert.ok(!html.includes('font-serif'));
    assert.ok(!html.includes('radial-gradient(closest-side'));
    assert.ok(!html.includes('rounded-full border px-4 py-1.5'));
});

test('hero block hides empty showcase placeholder outside the editor canvas', async () => {
    const props = { ...HERO_PROPS, imageUrl: '', showImagePlaceholder: true, designVariant: 'editorial-split' };
    const publicHtml = await renderComponent(h(HeroBlock, { props, styles: {}, isEditor: false }));
    const editorHtml = await renderComponent(h(HeroBlock, { props, styles: {}, isEditor: true }));

    assert.ok(!publicHtml.includes('Add an image in Showcase Image settings'));
    assert.ok(!publicHtml.includes('data-lc-el="image"'));
    assert.ok(editorHtml.includes('Add an image in Showcase Image settings'));
    assert.ok(editorHtml.includes('data-lc-el="image"'));
});

test('offer bundle renders every design variant safely in React with hooks intact', async () => {
    const bundles = [
        {
            id: 'b1',
            name: 'Single Pack',
            salePrice: '৳৫০০',
            regularPrice: '৳৭০০',
            badge: 'জনপ্রিয়',
            savingsText: '২০০৳ সাশ্রয়',
            featuresText: 'ফ্রি ডেলিভারি\nরিপ্লেসমেন্ট',
            ctaText: 'অর্ডার করুন',
            ctaTarget: '#cod-checkout',
            highlighted: true,
        },
        { id: 'b2', name: 'Double Pack', salePrice: '৳৯০০', featuresText: 'ফ্রি ডেলিভারি', ctaText: 'অর্ডার করুন', highlighted: false },
    ];
    const cases = [
        ['spotlight-cards', 'border-t border-dashed border-slate-200'],
        ['clean-horizontal', '@min-[640px]:flex-row'],
        ['dark-luxury', 'shadow-[0_18px_40px_-18px_rgba(2,6,23,0.55)]'],
    ];
    for (const [variant, marker] of cases) {
        const html = await renderComponent(h(OfferBundleBlock, { props: { title: 'Choose your package', subtitle: 'Best value bundles', bundles, designVariant: variant }, styles: {}, isEditor: false }));
        assert.ok(html.includes(marker), `variant ${variant} marker missing`);
        for (const el of ['title', 'subtitle', 'card', 'badge', 'price', 'button']) {
            assert.ok(html.includes(`data-lc-el="${el}"`), `variant ${variant} missing hook ${el}`);
        }
        assert.ok(!html.includes('<script'));
        assert.ok(!html.includes('javascript:'));
    }
});

test('price box renders every design variant safely in React with hooks intact', async () => {
    const cases = [
        ['card', 'rounded-full px-3.5 py-1.5 shadow-sm'],
        ['ticket', 'border-2 border-dashed shadow-sm'],
        ['banner', 'border-l-4 shadow-sm'],
    ];
    for (const [variant, marker] of cases) {
        const html = await renderComponent(h(PriceBoxBlock, {
            props: {
                salePrice: '৳৩,৫০০',
                regularPrice: '৳৪,৫০০',
                discountBadge: '২২% ছাড়',
                offerNote: 'সারাদেশে ফ্রি ডেলিভারি',
                designVariant: variant,
            },
            styles: {},
        }));
        assert.ok(html.includes(marker), `variant ${variant} marker missing`);
        assert.ok(html.includes('tabular-nums'));
        for (const el of ['sale-price', 'regular-price', 'badge', 'note']) {
            assert.ok(html.includes(`data-lc-el="${el}"`), `variant ${variant} missing hook ${el}`);
        }
        assert.ok(!html.includes('<script'));
        assert.ok(!html.includes('javascript:'));
    }

    const legacyHtml = await renderComponent(h(PriceBoxBlock, {
        props: { salePrice: '৳৯৯', offerNote: 'ফ্রি ডেলিভারি' },
        styles: {},
    }));
    assert.ok(legacyHtml.includes('data-lc-el="note"'));
    assert.ok(!legacyHtml.includes('tabular-nums'));
    assert.ok(!legacyHtml.includes('rounded-full px-3.5 py-1.5'));
});

test('button block renders pill-glow and soft-glass variants safely in React with hooks intact', async () => {
    const cases = [
        ['pill-glow', '9999px'],
        ['soft-glass', 'rgba(255, 255, 255, 0.28)'],
    ];
    for (const [variant, marker] of cases) {
        const html = await renderComponent(h(ButtonBlock, {
            props: { text: 'অর্ডার করুন', subText: 'ক্যাশ অন ডেলিভারি', target: '#cod-checkout', designVariant: variant },
            styles: {},
            isEditor: false,
        }));
        assert.ok(html.includes(marker), `variant ${variant} marker missing`);
        assert.ok(html.includes('group relative overflow-hidden'));
        assert.ok(html.includes('data-lc-el="button"'));
        assert.ok(html.includes('অর্ডার করুন'));
        assert.ok(html.includes('ক্যাশ অন ডেলিভারি'));
        assert.ok(!html.includes('<script'));
        assert.ok(!html.includes('javascript:'));
    }

    const legacyHtml = await renderComponent(h(ButtonBlock, {
        props: { text: 'অর্ডার করুন', target: '#cod-checkout' },
        styles: {},
        isEditor: false,
    }));
    assert.ok(legacyHtml.includes('data-lc-el="button"'));
    assert.ok(!legacyHtml.includes('group relative overflow-hidden'));
    assert.ok(!legacyHtml.includes('9999px'));
});

test('phase 3 block hooks stay in parity across React and Blade sources', () => {
    const pairs = [
        ['resources/js/Builder/blocks/HeroBlock.tsx', 'resources/views/builder/blocks/hero.blade.php'],
        ['resources/js/Builder/blocks/OfferBundleBlock.tsx', 'resources/views/builder/blocks/offer-bundle.blade.php'],
        ['resources/js/Builder/blocks/PriceBoxBlock.tsx', 'resources/views/builder/blocks/price-box.blade.php'],
        ['resources/js/Builder/blocks/ButtonBlock.tsx', 'resources/views/builder/blocks/button.blade.php'],
    ];
    const hookRe = /data-lc-el="([a-z-]+)"/g;
    for (const [editor, page] of pairs) {
        const collect = (file) => {
            const src = readFileSync(resolve(file), 'utf8');
            return [...new Set([...src.matchAll(hookRe)].map((m) => m[1]))].sort();
        };
        assert.deepEqual(collect(editor), collect(page), `hook mismatch: ${editor} vs ${page}`);
    }
});

test('phase 3 variant markup keeps the security guardrails', () => {
    const files = [
        'resources/js/Builder/blocks/HeroBlock.tsx',
        'resources/views/builder/blocks/hero.blade.php',
        'resources/js/Builder/blocks/OfferBundleBlock.tsx',
        'resources/views/builder/blocks/offer-bundle.blade.php',
        'resources/js/Builder/blocks/PriceBoxBlock.tsx',
        'resources/views/builder/blocks/price-box.blade.php',
        'resources/js/Builder/blocks/ButtonBlock.tsx',
        'resources/views/builder/blocks/button.blade.php',
    ];
    for (const file of files) {
        const src = readFileSync(resolve(file), 'utf8');
        assert.ok(!/javascript:|data:text\/html|vbscript:/i.test(src), `unsafe url in ${file}`);
        assert.ok(!/@import|expression\s*\(/i.test(src), `unsafe css in ${file}`);
        assert.ok(!/position\s*:\s*fixed/i.test(src), `unexpected fixed positioning in ${file}`);
    }
});

test('builder theme scope overrides primary utilities and blocks fall back to lc-primary', async () => {
    const css = readFileSync(resolve('resources/css/app.css'), 'utf8');
    const canvas = readFileSync(resolve('resources/js/Builder/components/Canvas.tsx'), 'utf8');
    const modal = readFileSync(resolve('resources/js/Builder/components/TemplateLivePreviewModal.tsx'), 'utf8');

    assert.ok(css.includes('.lc-theme-scope'), '.lc-theme-scope missing from app.css');
    assert.ok(css.includes('--color-primary-600: var(--lc-primary'), 'primary-600 override missing');
    assert.ok(canvas.includes('lc-theme-scope'), 'Canvas.tsx missing lc-theme-scope');
    assert.ok(modal.includes('lc-theme-scope'), 'TemplateLivePreviewModal.tsx missing lc-theme-scope');

    const timerHtml = await renderComponent(h(CountdownTimerBlock, { props: { targetDate: new Date(Date.now() + 86400000).toISOString() }, styles: {} }));
    const guaranteeHtml = await renderComponent(h(GuaranteeBannerBlock, { props: { headline: 'Guaranteed' }, styles: {} }));
    const annHtml = await renderComponent(h(AnnouncementBarBlock, { props: { badgeText: 'New', message: 'Sale' }, styles: {} }));
    const btnHtml = await renderComponent(h(ButtonBlock, { props: { text: 'Order' }, styles: {} }));
    const featHtml = await renderComponent(h(FeatureBadgeListBlock, { props: { pillStyle: 'soft', items: [{ id: '1', text: 'Fast' }] }, styles: {} }));
    const baHtml = await renderComponent(h(BeforeAfterBlock, { props: {}, styles: {} }));

    assert.ok(timerHtml.includes('var(--lc-primary'), 'CountdownTimerBlock should fall back to --lc-primary');
    assert.ok(guaranteeHtml.includes('var(--lc-primary'), 'GuaranteeBannerBlock should fall back to --lc-primary');
    assert.ok(annHtml.includes('var(--lc-primary'), 'AnnouncementBarBlock should fall back to --lc-primary');
    assert.ok(btnHtml.includes('var(--lc-primary'), 'ButtonBlock should fall back to --lc-primary');
    assert.ok(featHtml.includes('var(--lc-primary'), 'FeatureBadgeListBlock should fall back to --lc-primary');
    assert.ok(baHtml.includes('var(--lc-primary'), 'BeforeAfterBlock should fall back to --lc-primary');
});
