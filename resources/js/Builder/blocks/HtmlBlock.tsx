import { Code } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useBuilderStore } from '../stores/useBuilderStore';
import type { BlockStyles, HtmlBlockProps, ViewportMode } from '@/types/builder';

/**
 * Virtual viewport heights used to resolve `vh` units inside the preview
 * iframe. The iframe height itself is driven by the rendered content, so
 * leaving `vh` untouched would make content using `100vh` grow every time the
 * height is measured. Converting to a fixed height keeps the preview stable.
 */
const PREVIEW_VIEWPORT_HEIGHTS: Record<ViewportMode, number> = {
    desktop: 900,
    tablet: 1024,
    mobile: 844,
};

export interface HtmlBlockComponentProps {
    props: HtmlBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

/**
 * Client-side sanitization helper to strip script tags and inline event handlers
 * ensuring safe canvas rendering in accordance with AGENTS.md security guardrails.
 */
function sanitizeHtmlForPreview(rawHtml: string): string {
    if (!rawHtml) return '';

    // Strip <script>...</script>
    let sanitized = rawHtml.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Strip inline event handlers: onclick, onerror, onload, etc.
    sanitized = sanitized.replace(/\bon[a-zA-Z]+\s*=\s*(['"]).*?\1/gi, '');
    sanitized = sanitized.replace(/\bon[a-zA-Z]+\s*=\s*[^ >]+/gi, '');

    // Strip javascript: and vbscript: URIs
    sanitized = sanitized.replace(/(javascript|vbscript):/gi, 'blocked:');

    return sanitized;
}

/**
 * Sanitize custom CSS for preview, blocking unsafe expressions and external imports.
 */
function sanitizeCssForPreview(rawCss?: string): string {
    if (!rawCss) return '';

    let clean = rawCss.replace(/@import\b[^;]*;/gi, '/* @import blocked */');
    clean = clean.replace(/expression\s*\(.*?\)/gi, 'none');
    clean = clean.replace(/javascript\s*:/gi, 'blocked:');
    clean = clean.replace(/position\s*:\s*(fixed|sticky)/gi, 'position: relative');
    // Never allow the CSS payload to escape its <style> element.
    clean = clean.replace(/[<>]/g, '');

    return clean;
}

/**
 * Convert viewport-height units to a fixed pixel height for the preview iframe.
 * The published page keeps the original `vh` values; this only affects the
 * builder canvas so auto-height measurement cannot feed back into the layout.
 */
function resolveViewportHeightUnits(css: string, viewportHeight: number): string {
    if (!css) return css;

    return css.replace(/(\d*\.?\d+)(d|s|l)?vh\b/gi, (match, value: string) => {
        const numeric = Number.parseFloat(value);

        if (!Number.isFinite(numeric)) return match;

        return `${Math.round((numeric / 100) * viewportHeight)}px`;
    });
}

function escapeStyleFont(font?: string | null): string {
    const clean = (font || '').trim();
    if (!clean || /[<>{};\\]/.test(clean)) {
        return "'Hind Siliguri', 'Inter', sans-serif";
    }
    return clean;
}

const LAYOUT_CONTAINER_MAX_WIDTH = /max-width\s*:\s*(?:(?:[6-9]\d{2}|1[0-4]\d{2})px|(?:4\d|[5-9]\d)rem)\b/i;
const LAYOUT_CONTAINER_AUTO_MARGIN = /margin(?:-(?:inline|left|right))?\s*:\s*[^;{}]*\bauto\b/i;

export function hasCenteredLayoutContainer(css?: string): boolean {
    if (!css) return false;
    const base = css.split('/* lc-visual-overrides */')[0] || css;
    const blocks = base.match(/\{[^{}]*\}/g) || [];
    return blocks.some(
        (block) => LAYOUT_CONTAINER_MAX_WIDTH.test(block) && LAYOUT_CONTAINER_AUTO_MARGIN.test(block)
    );
}

const CONTAINED_LAYOUT_TARGETS = [
    '.lc-html-stage.lc-html-contained > section',
    '.lc-html-stage.lc-html-contained > header',
    '.lc-html-stage.lc-html-contained > footer',
    '.lc-html-stage.lc-html-contained > main',
    '.lc-html-stage.lc-html-contained > article',
    '.lc-html-stage.lc-html-contained > aside',
    '.lc-html-stage.lc-html-contained > nav',
    '.lc-html-stage.lc-html-contained > div:not([class^="ai-design-"])',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"]:not(:has(> section, > header, > footer, > main, > article, > aside, > nav, > div))',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > section',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > header',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > footer',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > main',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > article',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > aside',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > nav',
    '.lc-html-stage.lc-html-contained > div[class^="ai-design-"] > div',
].join(',');

const CONTAINED_LAYOUT_CSS = [
    '.lc-html-stage.lc-html-contained{--lc-stage-pad:max(16px,calc(50% - 624px));}',
    '@media (min-width:640px){.lc-html-stage.lc-html-contained{--lc-stage-pad:max(24px,calc(50% - 616px));}}',
    '@media (min-width:1024px){.lc-html-stage.lc-html-contained{--lc-stage-pad:max(32px,calc(50% - 608px));}}',
    `${CONTAINED_LAYOUT_TARGETS}{box-sizing:border-box;padding-left:var(--lc-stage-pad);padding-right:var(--lc-stage-pad);}`,
].join('');

/**
 * Build a self-contained document for the preview iframe.
 *
 * Rendering custom HTML/CSS inside an iframe (instead of inline) is what makes
 * the responsive breakpoints behave like the published page: `@media` queries
 * are evaluated against the iframe width, which matches the selected builder
 * viewport (desktop / tablet / mobile) instead of the whole browser window.
 */
function buildPreviewDocument(
    html: string,
    css: string,
    baseFont: string,
    containerWidth: 'contained' | 'boxed' | 'full'
): string {
    const applyContainedAutoPad = containerWidth === 'contained' && !hasCenteredLayoutContainer(css);
    const stageClass = applyContainedAutoPad ? 'lc-html-stage lc-html-contained' : 'lc-html-stage';

    return [
        '<!DOCTYPE html>',
        '<html>',
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<link rel="preconnect" href="https://fonts.googleapis.com">',
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
        '<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700&family=Tiro+Bangla:ital@0;1&family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">',
        '<style>',
        'html,body{margin:0;padding:0;background:transparent;overflow:hidden;}',
        `body{font-family:${escapeStyleFont(baseFont)};}`,
        '*,*::before,*::after{box-sizing:border-box;}',
        css,
        applyContainedAutoPad ? CONTAINED_LAYOUT_CSS : '',
        '</style>',
        '</head>',
        `<body><div class="${stageClass}">${html}</div></body>`,
        '</html>',
    ].join('');
}

export function HtmlBlock({ props, styles = {}, isEditor = false }: HtmlBlockComponentProps) {
    const rawUniqueId = useId();
    const scopeId = `html-block-${rawUniqueId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const viewport = useBuilderStore((state) => state.viewport);
    const pageFontFamily = useBuilderStore((state) => state.ast.settings?.fontFamily);
    const themeFontFamily = useBuilderStore((state) => state.themeFontFamily);
    const effectiveFont = escapeStyleFont(
        pageFontFamily && pageFontFamily.trim() !== '' && pageFontFamily.trim() !== 'Inter'
            ? pageFontFamily
            : themeFontFamily
    );
    const frameRef = useRef<HTMLIFrameElement | null>(null);
    // Start compact to avoid oversized blank whitespace while initial ResizeObserver measurement runs.
    const [frameHeight, setFrameHeight] = useState(220);

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        color: styles.color,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        minHeight: styles.minHeight,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
        textAlign: styles.textAlign,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
    };

    const sanitizedHtml = useMemo(() => sanitizeHtmlForPreview(props.html || ''), [props.html]);

    const sanitizedCss = useMemo(() => sanitizeCssForPreview(props.css || ''), [props.css]);

    const containerWidth: 'contained' | 'boxed' | 'full' =
        props.containerWidth === 'boxed' || props.containerWidth === 'full'
            ? props.containerWidth
            : 'contained';

    const hasContent = Boolean(sanitizedHtml.trim());

    const previewDocument = useMemo(
        () =>
            buildPreviewDocument(
                sanitizedHtml,
                resolveViewportHeightUnits(
                    sanitizedCss,
                    PREVIEW_VIEWPORT_HEIGHTS[viewport] ?? PREVIEW_VIEWPORT_HEIGHTS.desktop
                ),
                effectiveFont,
                containerWidth
            ),
        [sanitizedCss, sanitizedHtml, viewport, effectiveFont, containerWidth]
    );

    const syncPreviewFrame = useCallback(() => {
        const frame = frameRef.current;
        const doc = frame?.contentDocument;

        if (!frame || !doc?.body) return;

        // Inherit the page typography so the preview matches published output.
        const source = frame.parentElement;
        if (source) {
            const computed = window.getComputedStyle(source);
            doc.body.style.fontFamily = computed.fontFamily;
            doc.body.style.fontSize = computed.fontSize;
            doc.body.style.fontWeight = computed.fontWeight;
            doc.body.style.color = computed.color;
            doc.body.style.textAlign = computed.textAlign;
        }

        const height = Math.max(
            doc.documentElement?.scrollHeight ?? 0,
            doc.body.scrollHeight ?? 0,
            doc.body.offsetHeight ?? 0
        );

        if (height > 0) {
            setFrameHeight((previous) => (Math.abs(previous - height) > 1 ? height : previous));
        }
    }, []);

    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return;

        let observer: ResizeObserver | null = null;
        let boundDoc: Document | null = null;

        const handlePreviewClick = (ev: MouseEvent) => {
            if (isEditor) return;
            const rawTarget = ev.target as { closest?: (selector: string) => Element | null } | null;
            const btn = rawTarget?.closest ? rawTarget.closest('[data-lc-order-product-id]') : null;
            if (!btn) return;

            const linkedPid = Number.parseInt(btn.getAttribute('data-lc-order-product-id') || '0', 10);
            if (!Number.isFinite(linkedPid) || linkedPid <= 0) return;

            window.dispatchEvent(
                new CustomEvent('landing-selection-updated', {
                    detail: {
                        productId: linkedPid,
                        isFreeShipping: btn.getAttribute('data-is-free-shipping') === '1',
                    },
                })
            );

            const href = (btn.getAttribute('href') || '#cod-checkout').trim();
            if (href.startsWith('#')) {
                ev.preventDefault();
                const targetEl = document.getElementById(href.slice(1));
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: 'smooth' });
                }
            }
        };

        const attach = () => {
            observer?.disconnect();
            if (boundDoc) {
                boundDoc.removeEventListener('click', handlePreviewClick);
                boundDoc = null;
            }
            syncPreviewFrame();

            const doc = frame.contentDocument;
            if (doc?.body && typeof ResizeObserver !== 'undefined') {
                observer = new ResizeObserver(() => syncPreviewFrame());
                observer.observe(doc.body);
                observer.observe(doc.documentElement);
            }
            if (doc && !isEditor) {
                doc.addEventListener('click', handlePreviewClick);
                boundDoc = doc;
            }
        };

        frame.addEventListener('load', attach);
        attach();

        return () => {
            frame.removeEventListener('load', attach);
            if (boundDoc) {
                boundDoc.removeEventListener('click', handlePreviewClick);
            }
            observer?.disconnect();
        };
    }, [previewDocument, syncPreviewFrame, isEditor]);

    const iframeNode = (
        <iframe
            ref={frameRef}
            title="Custom HTML/CSS preview"
            srcDoc={previewDocument}
            sandbox="allow-same-origin"
            referrerPolicy="no-referrer"
            scrolling="no"
            style={{
                width: '100%',
                height: `${frameHeight}px`,
                border: 0,
                display: 'block',
                overflow: 'hidden',
            }}
        />
    );

    return (
        <section
            id={scopeId}
            style={inlineStyles}
            data-lc-el="html"
            data-lc-container={containerWidth}
            className="lc-block-root w-full relative transition-all duration-150"
        >
            {/* Custom HTML Content or Placeholder */}
            {hasContent ? (
                containerWidth === 'boxed' ? (
                    <div className="w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                        {iframeNode}
                    </div>
                ) : (
                    iframeNode
                )
            ) : isEditor ? (
                <div className="max-w-2xl mx-auto my-2 p-4 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50/80 text-center select-none">
                    <div className="w-9 h-9 mx-auto rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 mb-2">
                        <Code className="w-5 h-5" />
                    </div>
                    <h4 className="text-xs font-bold text-gray-800">Custom HTML & CSS Section</h4>
                    <p className="text-[11px] text-gray-500 mt-1 max-w-md mx-auto">
                        Add your custom HTML and CSS in the Inspector panel. Changes preview live
                        here as you type.
                    </p>
                </div>
            ) : null}
        </section>
    );
}
