import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';

const bundleOut = resolve('node_modules/.cache/html-visual-editor-test.mjs');
await build({
    stdin: {
        contents: `
            export {
                parseHtmlForVisualEditor,
                applyHtmlTextChange,
                applyHtmlLinkChange,
                applyHtmlImageChange,
                applyHtmlElementStyleChange,
                clearHtmlElementStyles,
                getHtmlElementStyles,
                extractCssColors,
                extractCssColorOccurrences,
                replaceCssHexColor,
                replaceCssColorOccurrence,
                extractCssFontFamily,
                updateCssFontFamily,
            } from './resources/js/Builder/components/inspector/htmlVisualParser';
            export { HtmlBlockInspector } from './resources/js/Builder/components/inspector/SocialAndMarketingInspectors';
            export { HtmlBlock, hasCenteredLayoutContainer } from './resources/js/Builder/blocks/HtmlBlock';
        `,
        resolveDir: resolve('.'),
        sourcefile: 'html-visual-entry.ts',
        loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    alias: { '@': resolve('resources/js') },
    outfile: bundleOut,
});

const {
    parseHtmlForVisualEditor,
    applyHtmlTextChange,
    applyHtmlLinkChange,
    applyHtmlImageChange,
    applyHtmlElementStyleChange,
    clearHtmlElementStyles,
    getHtmlElementStyles,
    extractCssColors,
    extractCssColorOccurrences,
    replaceCssHexColor,
    replaceCssColorOccurrence,
    extractCssFontFamily,
    updateCssFontFamily,
    HtmlBlockInspector,
    HtmlBlock,
    hasCenteredLayoutContainer,
} = await import(`file://${bundleOut}`);
const h = React.createElement;

function withDom(fn) {
    const dom = new JSDOM('<!doctype html><div id="root"></div>', {
        url: 'https://example.test/admin/landing-pages/1/builder',
        pretendToBeVisual: true,
    });
    Object.assign(globalThis, {
        window: dom.window,
        document: dom.window.document,
        DOMParser: dom.window.DOMParser,
        HTMLElement: dom.window.HTMLElement,
        Element: dom.window.Element,
        Node: dom.window.Node,
        MutationObserver: dom.window.MutationObserver,
        Window: dom.window.Window,
        requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
        cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
        IS_REACT_ACT_ENVIRONMENT: true,
    });
    dom.window.Range.prototype.getClientRects = () => [];
    dom.window.Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 });

    return fn(dom).finally(() => {
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.DOMParser;
        delete globalThis.HTMLElement;
        delete globalThis.Element;
        delete globalThis.Node;
        delete globalThis.MutationObserver;
        delete globalThis.Window;
        delete globalThis.requestAnimationFrame;
        delete globalThis.cancelAnimationFrame;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    });
}

test('htmlVisualParser extracts texts, links, images, and CSS colors cleanly and preserves inline markup', async () => {
    await withDom(async () => {
        const html = `
            <section class="hero">
                <h2>স্পেশাল অফার</h2>
                <ul><li><span>✓</span> ফ্রি হোম ডেলিভারি</li></ul>
                <img src="/placeholder.png" alt="Watch photo" />
                <a href="#old-link" class="cta">এখনই কিনুন</a>
            </section>
        `;
        const css = `.hero { background: #ffffff; color: #0f172a; font-family: 'Inter', sans-serif; } .cta { background-color: #16a34a; color: #fff; }`;

        const parsed = parseHtmlForVisualEditor(html);
        assert.equal(parsed.texts.length, 2); // h2 and li text node (skipping standalone symbol ✓ and button text)
        assert.equal(parsed.links.length, 1);
        assert.equal(parsed.images.length, 1);

        const nextHtmlText = applyHtmlTextChange(html, parsed.texts[1], 'সারা দেশে ক্যাশ অন ডেলিভারি');
        assert.match(nextHtmlText, /<span>✓<\/span>\s*সারা দেশে ক্যাশ অন ডেলিভারি/);

        // Safe link & image updates, rejecting javascript:
        const nextLinkHtml = applyHtmlLinkChange(nextHtmlText, parsed.links[0].path, { text: 'অর্ডার করুন', href: '#cod-checkout' });
        assert.match(nextLinkHtml, /href="#cod-checkout"/);
        assert.match(nextLinkHtml, /অর্ডার করুন/);

        const rejectedLinkHtml = applyHtmlLinkChange(nextLinkHtml, parsed.links[0].path, { href: 'javascript:alert(1)' });
        assert.match(rejectedLinkHtml, /href="#cod-checkout"/);

        const updatedImgHtml = applyHtmlImageChange(nextLinkHtml, parsed.images[0].path, { src: '/storage/watch.webp', alt: 'Smart Watch' });
        assert.match(updatedImgHtml, /src="\/storage\/watch\.webp"/);
        assert.match(updatedImgHtml, /alt="Smart Watch"/);

        const rejectedImgHtml = applyHtmlImageChange(updatedImgHtml, parsed.images[0].path, { src: 'data:text/html,<script>' });
        assert.match(rejectedImgHtml, /src="\/storage\/watch\.webp"/);

        const colors = extractCssColors(css);
        assert.ok(colors.some((c) => c.color === '#ffffff'));
        assert.ok(colors.some((c) => c.color === '#16a34a'));

        const recoloredCss = replaceCssHexColor(css, '#16a34a', '#e11d48');
        assert.match(recoloredCss, /background-color:\s*#e11d48/);
        assert.doesNotMatch(recoloredCss, /#16a34a/);

        assert.equal(extractCssFontFamily(css), "'Inter', sans-serif");
        const updatedFontCss = updateCssFontFamily(css, "'Hind Siliguri', sans-serif");
        assert.match(updatedFontCss, /font-family:\s*'Hind Siliguri', sans-serif/);
    });
});

test('HtmlBlockInspector defaults to Visual Editor and edits custom HTML/CSS without coding, with Code tab toggle', async () => {
    await withDom(async (dom) => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        function Fixture() {
            const [props, setProps] = useState({
                html: '<section class="card"><h2>কাস্টম হেডিং</h2><a href="#old">কিনুন</a></section>',
                css: '.card { background: #ffffff; }',
            });
            latestProps = props;
            return h(HtmlBlockInspector, {
                block: { id: 'blk_html_vis', type: 'HtmlBlock', props, styles: {} },
                props,
                viewport: 'desktop',
                onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
            });
        }

        await act(async () => root.render(h(Fixture)));

        // Visual Editor tab is active by default
        const visualBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('Visual Editor'));
        assert.equal(visualBtn.getAttribute('aria-pressed'), 'true');

        // Edit H2 text visually
        const headingInput = [...container.querySelectorAll('input[type="text"]')].find((el) => el.value === 'কাস্টম হেডিং');
        assert.ok(headingInput, 'Detected H2 text input should render');
        const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
        await act(async () => {
            setter.call(headingInput, 'নতুন হেডিং');
            headingInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
        });
        // Check React onChange triggered cleanly or test via React __reactProps$ if needed
        const propsKey = Object.keys(headingInput).find((k) => k.startsWith('__reactProps$'));
        await act(async () => headingInput[propsKey].onChange({ target: { value: 'নতুন হেডিং' } }));
        assert.match(latestProps.html, /নতুন হেডিং/);

        // Click quick Checkout link button for <a>
        const checkoutBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('Link to Checkout'));
        assert.ok(checkoutBtn);
        await act(async () => checkoutBtn.click());
        assert.match(latestProps.html, /href="#cod-checkout"/);

        // Switch to Code tab
        const codeBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.includes('HTML & CSS Code'));
        assert.ok(codeBtn);
        await act(async () => codeBtn.click());
        assert.equal(codeBtn.getAttribute('aria-pressed'), 'true');
        assert.ok(container.querySelector('[aria-label="Custom HTML code"]'));

        await act(async () => root.unmount());
    });
});

test('HtmlVisualEditor box controls customize rounded corners, border width/style/color, and shadow on individual main divs without wrapper clutter', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        const html = [
            '<div class="ai-design-deadbeef1234">',
            '  <section class="hero-main">',
            '    <div class="card-one"><h3>কার্ড ১</h3></div>',
            '    <div class="card-two"><h3>কার্ড ২</h3></div>',
            '  </section>',
            '</div>',
        ].join('');

        // Server scope wrapper div.ai-design-* is filtered out when wrapping real sections/cards
        const parsed = parseHtmlForVisualEditor(html);
        assert.equal(
            parsed.boxes.some((b) => b.label.includes('.ai-design-')),
            false,
            'Server .ai-design-* scope wrapper should not clutter box list'
        );
        assert.ok(parsed.boxes.some((b) => b.label.includes('.hero-main')));
        assert.ok(parsed.boxes.some((b) => b.label.includes('.card-one')));

        function BoxFixture() {
            const [props, setProps] = useState({
                html,
                css: '.ai-design-deadbeef1234 .hero-main { background: #ffffff; }',
            });
            latestProps = props;
            return h(HtmlBlockInspector, {
                block: { id: 'blk_html_boxes', type: 'HtmlBlock', props, styles: {} },
                props,
                viewport: 'desktop',
                onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
            });
        }

        await act(async () => root.render(h(BoxFixture)));

        // Sections & Card Boxes is open by default when <= 6 boxes
        const heroLabel = [...container.querySelectorAll('span')].find((el) =>
            el.textContent.includes('.hero-main')
        );
        assert.ok(heroLabel, '.hero-main box row should be expanded by default');
        const heroRow = heroLabel.closest('.rounded-lg');
        const heroStyleBtn = [...heroRow.querySelectorAll('button')].find(
            (b) => b.textContent.trim() === 'Style' || b.textContent.trim() === 'Styled'
        );
        await act(async () => heroStyleBtn.click());

        // Click 24px quick rounded corner chip
        const radiusChip = [...heroRow.querySelectorAll('button')].find((b) => b.textContent.trim() === '24px');
        assert.ok(radiusChip, '24px rounded corner quick button should render');
        await act(async () => radiusChip.click());
        assert.match(latestProps.css, /border-radius:\s*24px\s*!important/);

        // Set border color on borderless box -> auto-enables solid 1px border
        const borderColorInput = heroRow.querySelector('input[aria-label="Border Color value"]');
        assert.ok(borderColorInput, 'Border Color input should appear in box Style drawer');
        const bcKey = Object.keys(borderColorInput).find((k) => k.startsWith('__reactProps$'));
        await act(async () => borderColorInput[bcKey].onChange({ target: { value: '#16a34a' } }));
        assert.match(latestProps.css, /border-color:\s*#16a34a\s*!important/);
        assert.match(latestProps.css, /border-style:\s*solid\s*!important/);
        assert.match(latestProps.css, /border-width:\s*1px\s*!important/);

        // Change Box Shadow preset to Card
        const shadowSelect = [...heroRow.querySelectorAll('select')].find((s) =>
            [...s.options].some((o) => o.textContent.trim() === 'Card')
        );
        assert.ok(shadowSelect, 'Box Shadow select should appear in box Style drawer');
        const shadowKey = Object.keys(shadowSelect).find((k) => k.startsWith('__reactProps$'));
        await act(async () =>
            shadowSelect[shadowKey].onChange({ target: { value: '0 12px 28px -6px rgba(15, 23, 42, 0.14)' } })
        );
        assert.match(latestProps.css, /box-shadow:\s*0 12px 28px -6px rgba\(15, 23, 42, 0\.14\)\s*!important/);

        await act(async () => root.unmount());
    });
});

test('HtmlBlock applies centered 1280px container alignment across contained, boxed, and full modes and updates via HtmlBlockInspector', async () => {
    assert.equal(hasCenteredLayoutContainer('.hero { background: #0b2d1a; padding: 48px 32px; }'), false);
    assert.equal(hasCenteredLayoutContainer('.card { max-width: 420px; margin: 0 auto; }'), false);
    assert.equal(hasCenteredLayoutContainer('.custom-promo { max-width: 720px; margin: 4px auto; }'), true);
    assert.equal(hasCenteredLayoutContainer('.section-container { max-width: 1216px; margin-inline: auto; }'), true);

    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        function CombinedFixture() {
            const [props, setProps] = useState({
                html: '<div class="ai-design-abc123def456"><section class="hero"><h2>হিরো</h2></section></div>',
                css: '.ai-design-abc123def456 .hero { background: #0b2d1a; padding: 48px 24px; }',
            });
            latestProps = props;
            return h(
                'div',
                null,
                h(HtmlBlock, { props }),
                h(HtmlBlockInspector, {
                    block: { id: 'blk_html_container', type: 'HtmlBlock', props, styles: {} },
                    props,
                    viewport: 'desktop',
                    onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
                })
            );
        }

        await act(async () => root.render(h(CombinedFixture)));

        // Default mode is 'contained': keeps outer 100% width & injects centered 1280px stage CSS
        const sectionEl = container.querySelector('section[data-lc-el="html"]');
        assert.equal(sectionEl.getAttribute('data-lc-container'), 'contained');
        const iframeContained = container.querySelector('iframe');
        assert.match(iframeContained.getAttribute('srcdoc') || '', /lc-html-contained/);
        assert.match(iframeContained.getAttribute('srcdoc') || '', /--lc-stage-pad:max\(32px,calc\(50% - 608px\)\)/);

        // Switch via Inspector to Boxed
        const boxedBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Boxed');
        assert.ok(boxedBtn, 'Boxed button should appear inside Container & Width control');
        await act(async () => boxedBtn.click());
        assert.equal(latestProps.containerWidth, 'boxed');
        assert.equal(container.querySelector('section[data-lc-el="html"]').getAttribute('data-lc-container'), 'boxed');
        assert.ok(container.querySelector('.max-w-7xl.mx-auto iframe'), 'Boxed mode wraps iframe in max-w-7xl mx-auto');

        // Switch to Full 100%
        const fullBtn = [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Full 100%');
        assert.ok(fullBtn);
        await act(async () => fullBtn.click());
        assert.equal(latestProps.containerWidth, 'full');
        assert.doesNotMatch(container.querySelector('iframe').getAttribute('srcdoc') || '', /lc-html-contained/);

        await act(async () => root.unmount());
    });
});

test('per-element scoped styling updates only targeted card or heading without affecting siblings', async () => {
    await withDom(async () => {
        const html = [
            '<section class="wrap">',
            '  <div class="card"><h3>কার্ড ১</h3><p>বিবরণ ১</p></div>',
            '  <div class="card"><h3>কার্ড ২</h3><p>বিবরণ ২</p></div>',
            '</section>',
        ].join('');
        const css = '.card { background: #ffffff; border-radius: 12px; } .card h3 { color: #111827; font-size: 20px; }';

        const parsed = parseHtmlForVisualEditor(html);
        assert.ok(parsed.boxes.length >= 2, 'Should extract multiple card/section boxes');
        assert.equal(parsed.texts.filter((t) => t.tag === 'h3').length, 2);

        const firstCard = parsed.boxes.find((b) => b.tag === 'div' && b.label.includes('কার্ড ১'));
        const secondCard = parsed.boxes.find((b) => b.tag === 'div' && b.label.includes('কার্ড ২'));
        const firstHeading = parsed.texts.find((t) => t.tag === 'h3' && t.text === 'কার্ড ১');
        assert.ok(firstCard);
        assert.ok(secondCard);
        assert.ok(firstHeading);

        // Style only the first card's background + radius
        const cardStyled = applyHtmlElementStyleChange(html, css, firstCard.path, {
            backgroundColor: '#fef3c7',
            borderRadius: '20px',
        });
        const reparsedAfterCard = parseHtmlForVisualEditor(cardStyled.html);
        const updatedCard1 = reparsedAfterCard.boxes.find((b) => b.tag === 'div' && b.label.includes('কার্ড ১'));
        const untouchedCard2 = reparsedAfterCard.boxes.find((b) => b.tag === 'div' && b.label.includes('কার্ড ২'));
        assert.ok(updatedCard1.nodeId, 'Edited card receives a unique data-lc-node id');
        assert.equal(untouchedCard2.nodeId, null, 'Sibling card stays untouched without nodeId');
        assert.match(cardStyled.css, new RegExp(`\\[data-lc-node="${updatedCard1.nodeId}"\\]`));
        assert.match(cardStyled.css, /background-color:\s*#fef3c7\s*!important/);
        assert.match(cardStyled.css, /background-image:\s*none\s*!important/);

        // Global color replacement must NOT overwrite scoped /* lc-visual-overrides */
        const globalRecolored = replaceCssHexColor(cardStyled.css, '#ffffff', '#f1f5f9');
        assert.match(globalRecolored, /\.card\s*\{\s*background:\s*#f1f5f9;/);
        assert.match(globalRecolored, /background-color:\s*#fef3c7\s*!important/);

        // Unsafe CSS injection like url(...) is rejected cleanly
        const unsafeAttempt = applyHtmlElementStyleChange(cardStyled.html, cardStyled.css, firstHeading.path, {
            color: 'url(https://evil.test/x.png)',
        });
        assert.doesNotMatch(unsafeAttempt.css, /evil\.test/);

        // Apply color only to first heading and verify getHtmlElementStyles + clearHtmlElementStyles
        const headingStyled = applyHtmlElementStyleChange(cardStyled.html, cardStyled.css, firstHeading.path, {
            color: '#dc2626',
            fontSize: '28px',
            fontWeight: '800',
        });
        const reparsedAfterHeading = parseHtmlForVisualEditor(headingStyled.html);
        const h1 = reparsedAfterHeading.texts.find((t) => t.text === 'কার্ড ১');
        const h2 = reparsedAfterHeading.texts.find((t) => t.text === 'কার্ড ২');
        assert.ok(h1.nodeId);
        assert.equal(h2.nodeId, null);
        const headingStyles = getHtmlElementStyles(headingStyled.css, h1.nodeId);
        assert.equal(headingStyles.color, '#dc2626');
        assert.equal(headingStyles.fontSize, '28px');
        assert.equal(headingStyles.fontWeight, '800');

        const cleared = clearHtmlElementStyles(headingStyled.html, headingStyled.css, h1.path);
        assert.equal(parseHtmlForVisualEditor(cleared.html).texts.find((t) => t.text === 'কার্ড ১').nodeId, null);
        assert.doesNotMatch(cleared.css, new RegExp(`data-lc-node="${h1.nodeId}"`));
    });
});

test('HtmlBlockInspector UI expands Style drawer on one heading and leaves sibling heading unchanged', async () => {
    await withDom(async (dom) => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        function Fixture() {
            const [props, setProps] = useState({
                html: '<section class="grid"><div class="box"><h3>প্রথম কার্ড</h3></div><div class="box"><h3>দ্বিতীয় কার্ড</h3></div></section>',
                css: '.box { background: #ffffff; } .box h3 { color: #111827; }',
            });
            latestProps = props;
            return h(HtmlBlockInspector, {
                block: { id: 'blk_html_scoped', type: 'HtmlBlock', props, styles: {} },
                props,
                viewport: 'desktop',
                onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
            });
        }

        await act(async () => root.render(h(Fixture)));

        const firstHeadingInput = [...container.querySelectorAll('input[type="text"]')].find(
            (el) => el.value === 'প্রথম কার্ড'
        );
        assert.ok(firstHeadingInput, 'First heading text input should be rendered');
        const headingRowCard = firstHeadingInput.closest('.rounded-lg');
        assert.ok(headingRowCard, 'Heading row container should exist');
        const headingStyleBtn = [...headingRowCard.querySelectorAll('button')].find(
            (b) => b.textContent.trim() === 'Style' || b.textContent.trim() === 'Styled'
        );
        assert.ok(headingStyleBtn, 'Style button should exist on the heading row');

        // Expand Style drawer for the first H3 heading
        await act(async () => headingStyleBtn.click());

        // Enter custom hex color in drawer input
        const colorHexInput = headingRowCard.querySelector('input[aria-label="Text Color value"]');
        assert.ok(colorHexInput, 'Text Color hex input should appear inside opened heading Style drawer');
        const propsKey = Object.keys(colorHexInput).find((k) => k.startsWith('__reactProps$'));
        await act(async () => colorHexInput[propsKey].onChange({ target: { value: '#b91c1c' } }));

        const reparsed = parseHtmlForVisualEditor(latestProps.html);
        const h1 = reparsed.texts.find((t) => t.text === 'প্রথম কার্ড');
        const h2 = reparsed.texts.find((t) => t.text === 'দ্বিতীয় কার্ড');
        assert.ok(h1.nodeId, 'First heading got scoped data-lc-node');
        assert.equal(h2.nodeId, null, 'Second heading remained unscoped');
        assert.match(latestProps.css, /color:\s*#b91c1c\s*!important/);

        await act(async () => root.unmount());
    });
});

test('Global Theme Colors & Font per-row Reset button and Reset Global button restore original styles while preserving scoped overrides', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        function Fixture() {
            const [props, setProps] = useState({
                html: '<section class="hero"><h2 data-lc-node="lc-0-0">শিরোনাম</h2><span class="badge">নতুন</span></section>',
                css: [
                    '.ai-design-x .hero { background: #16a34a; }',
                    '.ai-design-x .badge { background: #ffffff; color: #ffffff; border: 1px solid #4ade80; }',
                    '.ai-design-x .pill { color: #ffffff; }',
                    '',
                    '/* lc-visual-overrides */',
                    '[data-lc-node="lc-0-0"] { color: #991b1b !important; }',
                ].join('\n'),
            });
            latestProps = props;
            return h(HtmlBlockInspector, {
                block: { id: 'blk_global_reset', type: 'HtmlBlock', props, styles: {} },
                props,
                viewport: 'desktop',
                onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
            });
        }

        await act(async () => root.render(h(Fixture)));

        // Open Global Theme Colors & Font section
        const globalToggle = [...container.querySelectorAll('button')].find((b) =>
            b.textContent.includes('Global Theme Colors & Font')
        );
        assert.ok(globalToggle, 'Global Theme Colors & Font section toggle should render');
        await act(async () => globalToggle.click());

        // Each occurrence of #ffffff appears separately instead of one shared "(3×)" group
        const heroBgInput = () => container.querySelector('input[aria-label=".hero — Background value"]');
        const heroResetBtn = () => container.querySelector('button[aria-label="Reset .hero — Background"]');
        const badgeBgInput = () => container.querySelector('input[aria-label=".badge — Background value"]');
        const badgeColorInput = () => container.querySelector('input[aria-label=".badge — Text Color value"]');
        const pillColorInput = () => container.querySelector('input[aria-label=".pill — Text Color value"]');

        assert.ok(heroBgInput(), '.hero Background control should render');
        assert.ok(badgeBgInput(), '.badge Background control should render');
        assert.ok(badgeColorInput(), '.badge Text Color control should render separately');
        assert.ok(pillColorInput(), '.pill Text Color control should render separately');
        assert.equal(heroResetBtn().disabled, true, 'Per-color Reset button starts disabled when unmodified');

        // Edit ONLY .badge — Background (#ffffff -> #fef08a) and verify .badge Text Color and .pill Text Color remain #ffffff
        const badgeBgKey = Object.keys(badgeBgInput()).find((k) => k.startsWith('__reactProps$'));
        await act(async () => badgeBgInput()[badgeBgKey].onChange({ target: { value: '#fef08a' } }));
        assert.match(latestProps.css, /\.badge\s*\{\s*background:\s*#fef08a;\s*color:\s*#ffffff;/);
        assert.match(latestProps.css, /\.pill\s*\{\s*color:\s*#ffffff;\s*\}/);

        // Type partial hex on .hero — Background first — should NOT write invalid 5-digit hex into CSS
        let propsKey = Object.keys(heroBgInput()).find((k) => k.startsWith('__reactProps$'));
        await act(async () => heroBgInput()[propsKey].onChange({ target: { value: '#e11d4' } }));
        assert.match(latestProps.css, /\.hero\s*\{\s*background:\s*#16a34a;/, 'Partial hex leaves CSS valid until complete hex is entered');
        assert.equal(heroResetBtn().disabled, false, 'Reset enables once draft differs');

        // Change .hero color twice (#16a34a -> #e11d48 -> #2563eb)
        propsKey = Object.keys(heroBgInput()).find((k) => k.startsWith('__reactProps$'));
        await act(async () => heroBgInput()[propsKey].onChange({ target: { value: '#e11d48' } }));
        assert.match(latestProps.css, /\.hero\s*\{\s*background:\s*#e11d48;/);

        propsKey = Object.keys(heroBgInput()).find((k) => k.startsWith('__reactProps$'));
        await act(async () => heroBgInput()[propsKey].onChange({ target: { value: '#2563eb' } }));
        assert.match(latestProps.css, /\.hero\s*\{\s*background:\s*#2563eb;/);
        assert.equal(heroResetBtn().disabled, false, 'Reset button stays enabled after modifying color');

        // Click per-color Reset button -> restores ONLY .hero back to #16a34a, leaving .badge (#fef08a) alone
        await act(async () => heroResetBtn().click());
        assert.match(latestProps.css, /\.hero\s*\{\s*background:\s*#16a34a;/, 'Clicking per-row Reset restores original CSS hex color');
        assert.match(latestProps.css, /\.badge\s*\{\s*background:\s*#fef08a;/, 'Other independently edited rules remain intact');
        assert.equal(heroResetBtn().disabled, true, 'Per-row Reset returns to disabled once back at original color');
        assert.match(latestProps.css, /\[data-lc-node="lc-0-0"\]/, 'Per-element override remains intact');

        // Now modify .hero color AND font, then test "Reset Global Colors & Font"
        propsKey = Object.keys(heroBgInput()).find((k) => k.startsWith('__reactProps$'));
        await act(async () => heroBgInput()[propsKey].onChange({ target: { value: '#7c3aed' } }));
        const fontSelect = [...container.querySelectorAll('select')].find((s) =>
            [...s.options].some((o) => o.value.includes('Hind Siliguri'))
        );
        assert.ok(fontSelect);
        const fontKey = Object.keys(fontSelect).find((k) => k.startsWith('__reactProps$'));
        await act(async () => fontSelect[fontKey].onChange({ target: { value: "'Hind Siliguri', sans-serif" } }));
        assert.match(latestProps.css, /#7c3aed/);
        assert.match(latestProps.css, /Hind Siliguri/);

        const resetAllBtn = [...container.querySelectorAll('button')].find((b) =>
            b.textContent.includes('Reset Global Colors & Font')
        );
        assert.ok(resetAllBtn, 'Reset Global Colors & Font button should appear when modified');
        await act(async () => resetAllBtn.click());

        assert.match(latestProps.css, /\.hero\s*\{\s*background:\s*#16a34a;/, 'Reset Global restores original color');
        assert.match(latestProps.css, /\.badge\s*\{\s*background:\s*#ffffff;/, 'Reset Global restores all global rule colors');
        assert.doesNotMatch(latestProps.css, /Hind Siliguri/, 'Reset Global restores original font state');
        assert.match(
            latestProps.css,
            /\[data-lc-node="lc-0-0"\]\s*\{\s*color:\s*#991b1b\s*!important;\s*\}/,
            'Reset Global preserves per-element scoped overrides'
        );

        await act(async () => root.unmount());
    });
});

test('HtmlBlockInspector links AI HTML anchor and button elements to store products cleanly', async () => {
    await withDom(async () => {
        const { createRoot } = await import('react-dom/client');
        const container = document.getElementById('root');
        const root = createRoot(container);
        let latestProps;

        const products = [
            { id: 12, title: 'Spearmint Tea Pack', slug: 'spearmint-tea', regular_price: 990, sale_price: 690 },
            { id: 27, title: 'Combo Honey Jar', slug: 'combo-honey', regular_price: 1200, sale_price: null },
        ];

        function ProductLinkFixture() {
            const [props, setProps] = useState({
                html: '<section class="hero"><a href="#">Order Now</a><button type="button" data-lc-order-product-id="27" data-is-free-shipping="1">Buy Combo</button></section>',
                css: '.hero { padding: 24px; }',
            });
            latestProps = props;
            return h(HtmlBlockInspector, {
                block: { id: 'blk_html_prod', type: 'HtmlBlock', props, styles: {} },
                props,
                viewport: 'desktop',
                products,
                onChange: (key, val) => setProps((prev) => ({ ...prev, [key]: val })),
            });
        }

        await act(async () => root.render(h(ProductLinkFixture)));

        // Parsed initial attributes include button product 27 + free shipping
        const initialParsed = parseHtmlForVisualEditor(latestProps.html);
        assert.equal(initialParsed.links.length, 2);
        assert.equal(initialParsed.links[0].productId, 0);
        assert.equal(initialParsed.links[1].productId, 27);
        assert.equal(initialParsed.links[1].isFreeShipping, true);

        const productSelects = [...container.querySelectorAll('select')].filter((s) =>
            [...s.options].some((o) => o.textContent.includes('Spearmint Tea Pack (#12)'))
        );
        assert.equal(productSelects.length, 2, 'Both <a> and <button> links expose product selector');

        // Link first <a> button to product #12 -> sets data-lc-order-product-id="12" and defaults href="#" to "#cod-checkout"
        const firstSelect = productSelects[0];
        const selectKey = Object.keys(firstSelect).find((k) => k.startsWith('__reactProps$'));
        await act(async () => firstSelect[selectKey].onChange({ target: { value: '12' } }));

        assert.match(latestProps.html, /<a[^>]*data-lc-order-product-id="12"/);
        assert.match(latestProps.html, /<a[^>]*href="#cod-checkout"/);

        // Toggle free shipping on linked <a> button
        const checkboxes = [...container.querySelectorAll('input[type="checkbox"]')];
        assert.equal(checkboxes.length, 2, 'Free shipping toggles render for both linked elements');
        const firstCheckbox = checkboxes[0];
        const cbKey = Object.keys(firstCheckbox).find((k) => k.startsWith('__reactProps$'));
        await act(async () => firstCheckbox[cbKey].onChange({ target: { checked: true } }));
        assert.match(latestProps.html, /<a[^>]*data-is-free-shipping="1"/);

        // Unlink product -> removes both data-lc-order-product-id and data-is-free-shipping
        const updatedSelectKey = Object.keys(firstSelect).find((k) => k.startsWith('__reactProps$'));
        await act(async () => firstSelect[updatedSelectKey].onChange({ target: { value: '0' } }));
        assert.doesNotMatch(latestProps.html, /<a[^>]*data-lc-order-product-id/);
        assert.doesNotMatch(latestProps.html, /<a[^>]*data-is-free-shipping/);

        await act(async () => root.unmount());
    });
});
