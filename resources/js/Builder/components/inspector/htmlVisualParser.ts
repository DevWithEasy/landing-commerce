import { sanitizeBackgroundImageUrl } from '../../styleSystem';
import { safeCtaTarget } from '../../blocks/ctaLinks';

export interface HtmlEditableText {
    id: string;
    path: number[];
    textNodeIndex: number | null;
    tag: string;
    text: string;
    multiline: boolean;
    nodeId: string | null;
}

export interface HtmlEditableLink {
    id: string;
    path: number[];
    tag: 'a' | 'button';
    text: string;
    href: string;
    productId: number;
    isFreeShipping: boolean;
    nodeId: string | null;
}

export interface HtmlEditableImage {
    id: string;
    path: number[];
    src: string;
    alt: string;
    nodeId: string | null;
}

export interface HtmlEditableBox {
    id: string;
    path: number[];
    tag: string;
    label: string;
    nodeId: string | null;
}

export interface CssColorToken {
    color: string;
    count: number;
    hints: string[];
}

export interface CssColorOccurrence {
    index: number;
    color: string;
    rawHex: string;
    selector: string;
    property: string;
    role: 'background' | 'text' | 'border' | 'shadow' | 'accent';
    start: number;
    end: number;
}

export interface ParsedHtmlVisualData {
    texts: HtmlEditableText[];
    links: HtmlEditableLink[];
    images: HtmlEditableImage[];
    boxes: HtmlEditableBox[];
}

export interface HtmlElementStyleValues {
    color?: string;
    backgroundColor?: string;
    fontSize?: string;
    fontWeight?: string;
    fontFamily?: string;
    textAlign?: string;
    borderRadius?: string;
    padding?: string;
    borderWidth?: string;
    borderStyle?: string;
    borderColor?: string;
    boxShadow?: string;
    width?: string;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'EMBED']);
const ACTION_TAGS = new Set(['A', 'BUTTON']);
const BOX_TAGS = new Set(['SECTION', 'HEADER', 'FOOTER', 'ARTICLE', 'ASIDE', 'DIV', 'NAV', 'MAIN']);
const TEXT_ELEMENT_TAGS = new Set([
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'P',
    'LI',
    'SPAN',
    'STRONG',
    'B',
    'EM',
    'SMALL',
    'LABEL',
    'TD',
    'TH',
    'DT',
    'DD',
    'FIGCAPTION',
    'BLOCKQUOTE',
    'DIV',
]);

const UNSAFE_CSS_VALUE = /(?:expression\s*\(|@import|url\s*\(|javascript\s*:|behavior\s*:|-moz-binding|[;{}<>\\])/i;
const OVERRIDE_MARKER = '/* lc-visual-overrides */';
const NODE_ID_ATTR = 'data-lc-node';
const VALID_NODE_ID = /^lc-[a-z0-9_-]{1,32}$/;

function sanitizeElementCssValue(value: string | undefined): string {
    const clean = (value || '').trim();
    if (clean === '' || UNSAFE_CSS_VALUE.test(clean)) {
        return '';
    }
    return clean;
}

function parseBody(html: string): { doc: Document; body: HTMLElement } | null {
    if (typeof DOMParser === 'undefined') {
        return null;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(html || '', 'text/html');
    return { doc, body: doc.body };
}

function resolveElementByPath(body: HTMLElement, path: number[]): HTMLElement | null {
    let current: Element | null = body;
    for (const index of path) {
        if (!current || !current.children[index]) {
            return null;
        }
        current = current.children[index];
    }
    return current instanceof HTMLElement || (current && 'tagName' in current)
        ? (current as HTMLElement)
        : null;
}

function buildBoxLabel(el: Element, index: number): string {
    const tag = el.tagName.toLowerCase();
    const className = (el.getAttribute('class') || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)[0];
    const previewText = (el.querySelector('h1,h2,h3,h4,p')?.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 26);

    const tagLabel = tag === 'section' ? 'Section' : tag === 'header' ? 'Header' : tag === 'footer' ? 'Footer' : 'Box';
    const classPart = className ? ` .${className}` : '';
    const previewPart = previewText ? ` — ${previewText}` : '';
    return `${tagLabel} #${index + 1}${classPart}${previewPart}`;
}

export function parseHtmlForVisualEditor(html: string): ParsedHtmlVisualData {
    const parsed = parseBody(html);
    if (!parsed) {
        return { texts: [], links: [], images: [], boxes: [] };
    }

    const texts: HtmlEditableText[] = [];
    const links: HtmlEditableLink[] = [];
    const images: HtmlEditableImage[] = [];
    const boxes: HtmlEditableBox[] = [];

    const walk = (node: Element, path: number[], insideAction: boolean) => {
        const tagUpper = node.tagName.toUpperCase();
        if (SKIP_TAGS.has(tagUpper)) {
            return;
        }

        const existingNodeId = node.getAttribute(NODE_ID_ATTR);
        const nodeId = existingNodeId && VALID_NODE_ID.test(existingNodeId) ? existingNodeId : null;

        if (tagUpper === 'IMG') {
            images.push({
                id: `img_${path.join('_')}`,
                path,
                src: node.getAttribute('src') || '',
                alt: node.getAttribute('alt') || '',
                nodeId,
            });
            return;
        }

        if (ACTION_TAGS.has(tagUpper)) {
            const label = (node.textContent || '').replace(/\s+/g, ' ').trim();
            const rawPid = Number.parseInt(node.getAttribute('data-lc-order-product-id') || '0', 10);
            const productId = Number.isFinite(rawPid) && rawPid > 0 ? rawPid : 0;
            const isFreeShipping = node.getAttribute('data-is-free-shipping') === '1';
            links.push({
                id: `link_${path.join('_')}`,
                path,
                tag: tagUpper === 'A' ? 'a' : 'button',
                text: label,
                href: tagUpper === 'A' ? (node.getAttribute('href') || '') : '',
                productId,
                isFreeShipping,
                nodeId,
            });
            Array.from(node.children).forEach((child, idx) => {
                walk(child, [...path, idx], true);
            });
            return;
        }

        const children = Array.from(node.children);
        const hasChildElements = children.length > 0;
        const isAiScopeWrapper =
            tagUpper === 'DIV'
            && path.length === 1
            && (node.getAttribute('class') || '').split(/\s+/).some((cls) => /^ai-design-/i.test(cls))
            && children.some((child) => BOX_TAGS.has(child.tagName.toUpperCase()));

        if (!insideAction && !isAiScopeWrapper && BOX_TAGS.has(tagUpper) && (hasChildElements || path.length === 1)) {
            boxes.push({
                id: `box_${path.join('_')}`,
                path,
                tag: tagUpper.toLowerCase(),
                label: buildBoxLabel(node, boxes.length),
                nodeId,
            });
        }

        if (!insideAction && TEXT_ELEMENT_TAGS.has(tagUpper)) {
            const rawFull = (node.textContent || '').trim();

            if (!hasChildElements) {
                if (rawFull !== '' && /[\p{L}\p{N}]/u.test(rawFull)) {
                    texts.push({
                        id: `txt_${path.join('_')}`,
                        path,
                        textNodeIndex: null,
                        tag: tagUpper.toLowerCase(),
                        text: node.textContent || '',
                        multiline: rawFull.length > 60 || rawFull.includes('\n'),
                        nodeId,
                    });
                }
                return;
            }

            let elIdx = 0;
            Array.from(node.childNodes).forEach((childNode, nodeIdx) => {
                if (childNode.nodeType === 3) {
                    const value = (childNode.nodeValue || '').trim();
                    if (value !== '' && /[\p{L}\p{N}]/u.test(value)) {
                        texts.push({
                            id: `txt_${path.join('_')}_n${nodeIdx}`,
                            path,
                            textNodeIndex: nodeIdx,
                            tag: tagUpper.toLowerCase(),
                            text: value,
                            multiline: value.length > 60 || value.includes('\n'),
                            nodeId,
                        });
                    }
                } else if (childNode.nodeType === 1) {
                    walk(childNode as Element, [...path, elIdx], insideAction);
                    elIdx += 1;
                }
            });
            return;
        }

        children.forEach((child, idx) => {
            walk(child, [...path, idx], insideAction);
        });
    };

    Array.from(parsed.body.children).forEach((child, idx) => {
        walk(child, [idx], false);
    });

    return { texts, links, images, boxes };
}

export function applyHtmlTextChange(
    html: string,
    target: Pick<HtmlEditableText, 'path' | 'textNodeIndex'>,
    nextText: string
): string {
    const parsed = parseBody(html);
    if (!parsed) return html;

    const el = resolveElementByPath(parsed.body, target.path);
    if (!el) return html;

    if (target.textNodeIndex !== null) {
        const textNode = el.childNodes[target.textNodeIndex];
        if (textNode && textNode.nodeType === 3) {
            const raw = textNode.nodeValue || '';
            const leadingSpace = /^\s+/.test(raw) ? ' ' : '';
            const trailingSpace = /\s+$/.test(raw) ? ' ' : '';
            textNode.nodeValue = `${leadingSpace}${nextText}${trailingSpace}`;
        }
    } else {
        el.textContent = nextText;
    }

    return parsed.body.innerHTML;
}

export function applyHtmlLinkChange(
    html: string,
    path: number[],
    patch: { text?: string; href?: string; productId?: number; isFreeShipping?: boolean }
): string {
    const parsed = parseBody(html);
    if (!parsed) return html;

    const el = resolveElementByPath(parsed.body, path);
    if (!el) return html;

    if (typeof patch.text === 'string') {
        if (el.children.length === 0) {
            el.textContent = patch.text;
        } else {
            let updated = false;
            const childNodes = Array.from(el.childNodes);
            for (const node of childNodes) {
                if (node.nodeType === 3 && (node.nodeValue || '').trim() !== '') {
                    node.nodeValue = patch.text;
                    updated = true;
                    break;
                }
            }
            if (!updated) {
                const leaf = Array.from(el.querySelectorAll('span, strong, b')).find(
                    (c) => c.children.length === 0 && (c.textContent || '').trim() !== ''
                );
                if (leaf) {
                    leaf.textContent = patch.text;
                } else {
                    el.textContent = patch.text;
                }
            }
        }
    }

    if (typeof patch.href === 'string' && el.tagName.toUpperCase() === 'A') {
        const trimmed = patch.href.trim();
        if (trimmed === '') {
            el.removeAttribute('href');
        } else {
            const safeHref = safeCtaTarget(trimmed);
            if (safeHref) {
                el.setAttribute('href', safeHref);
            }
        }
    }

    if (typeof patch.productId === 'number') {
        const pid = Number.isFinite(patch.productId) ? Math.trunc(patch.productId) : 0;
        if (pid > 0) {
            el.setAttribute('data-lc-order-product-id', String(pid));
            if (el.tagName.toUpperCase() === 'A') {
                const currentHref = (el.getAttribute('href') || '').trim();
                if (currentHref === '' || currentHref === '#') {
                    el.setAttribute('href', '#cod-checkout');
                }
            }
        } else {
            el.removeAttribute('data-lc-order-product-id');
            el.removeAttribute('data-is-free-shipping');
        }
    }

    if (typeof patch.isFreeShipping === 'boolean') {
        const hasPid = Number.parseInt(el.getAttribute('data-lc-order-product-id') || '0', 10) > 0;
        if (patch.isFreeShipping && hasPid) {
            el.setAttribute('data-is-free-shipping', '1');
        } else {
            el.removeAttribute('data-is-free-shipping');
        }
    }

    return parsed.body.innerHTML;
}

export function applyHtmlImageChange(
    html: string,
    path: number[],
    patch: { src?: string; alt?: string }
): string {
    const parsed = parseBody(html);
    if (!parsed) return html;

    const el = resolveElementByPath(parsed.body, path);
    if (!el || el.tagName.toUpperCase() !== 'IMG') return html;

    if (typeof patch.src === 'string') {
        const trimmed = patch.src.trim();
        if (trimmed === '') {
            el.setAttribute('src', '/placeholder.png');
        } else {
            const safeSrc = sanitizeBackgroundImageUrl(trimmed);
            if (safeSrc) {
                el.setAttribute('src', safeSrc);
            }
        }
    }

    if (typeof patch.alt === 'string') {
        el.setAttribute('alt', patch.alt);
    }

    return parsed.body.innerHTML;
}

const STYLE_KEY_TO_CSS: Record<keyof HtmlElementStyleValues, string> = {
    color: 'color',
    backgroundColor: 'background-color',
    fontSize: 'font-size',
    fontWeight: 'font-weight',
    fontFamily: 'font-family',
    textAlign: 'text-align',
    borderRadius: 'border-radius',
    padding: 'padding',
    borderWidth: 'border-width',
    borderStyle: 'border-style',
    borderColor: 'border-color',
    boxShadow: 'box-shadow',
    width: 'width',
};

const CSS_TO_STYLE_KEY: Record<string, keyof HtmlElementStyleValues> = Object.fromEntries(
    Object.entries(STYLE_KEY_TO_CSS).map(([k, v]) => [v, k as keyof HtmlElementStyleValues])
) as Record<string, keyof HtmlElementStyleValues>;

function parseOverrideSection(css: string): { baseCss: string; rules: Map<string, HtmlElementStyleValues> } {
    const rules = new Map<string, HtmlElementStyleValues>();
    if (!css) {
        return { baseCss: '', rules };
    }

    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const baseCss = (markerIdx >= 0 ? css.slice(0, markerIdx) : css).trimEnd();
    const overrideChunk = markerIdx >= 0 ? css.slice(markerIdx + OVERRIDE_MARKER.length) : '';

    if (overrideChunk) {
        const rulePattern = /\[data-lc-node="(lc-[a-z0-9_-]{1,32})"\]\s*\{([^}]*)\}/gi;
        let match: RegExpExecArray | null;
        while ((match = rulePattern.exec(overrideChunk)) !== null) {
            const nodeId = match[1];
            const body = match[2];
            const vals: HtmlElementStyleValues = {};
            body.split(';').forEach((decl) => {
                const colonIdx = decl.indexOf(':');
                if (colonIdx <= 0) return;
                const prop = decl.slice(0, colonIdx).trim().toLowerCase();
                const val = decl.slice(colonIdx + 1).replace(/\s*!important\s*$/i, '').trim();
                const styleKey = CSS_TO_STYLE_KEY[prop];
                if (styleKey && val !== '') {
                    vals[styleKey] = val;
                }
            });
            if (Object.keys(vals).length > 0) {
                rules.set(nodeId, vals);
            }
        }
    }

    return { baseCss, rules };
}

function serializeOverrideSection(baseCss: string, rules: Map<string, HtmlElementStyleValues>): string {
    const lines: string[] = [];
    rules.forEach((vals, nodeId) => {
        const decls: string[] = [];
        (Object.entries(vals) as Array<[keyof HtmlElementStyleValues, string | undefined]>).forEach(
            ([key, rawVal]) => {
                const cssProp = STYLE_KEY_TO_CSS[key];
                const safeVal = sanitizeElementCssValue(rawVal);
                if (cssProp && safeVal) {
                    decls.push(`${cssProp}: ${safeVal} !important;`);
                    if (key === 'backgroundColor') {
                        // Ensure solid color override wins cleanly over gradient backgrounds if any
                        decls.push('background-image: none !important;');
                    }
                }
            }
        );
        if (decls.length > 0) {
            lines.push(`[${NODE_ID_ATTR}="${nodeId}"] { ${decls.join(' ')} }`);
        }
    });

    if (lines.length === 0) {
        return baseCss;
    }

    return `${baseCss ? `${baseCss}\n\n` : ''}${OVERRIDE_MARKER}\n${lines.join('\n')}`;
}

export function getHtmlElementStyles(css: string, nodeId: string | null): HtmlElementStyleValues {
    if (!nodeId || !css) return {};
    const { rules } = parseOverrideSection(css);
    return rules.get(nodeId) || {};
}

function nextUniqueNodeId(parsedBody: HTMLElement, path: number[]): string {
    const used = new Set<string>();
    parsedBody.querySelectorAll(`[${NODE_ID_ATTR}]`).forEach((el) => {
        const val = el.getAttribute(NODE_ID_ATTR);
        if (val) used.add(val);
    });
    const base = `lc-${path.join('-')}`;
    if (!used.has(base)) return base;
    let suffix = 2;
    while (used.has(`${base}-${suffix}`)) {
        suffix += 1;
    }
    return `${base}-${suffix}`;
}

export function applyHtmlElementStyleChange(
    html: string,
    css: string,
    path: number[],
    patch: Partial<HtmlElementStyleValues>
): { html: string; css: string } {
    const parsed = parseBody(html);
    if (!parsed) return { html, css };

    const el = resolveElementByPath(parsed.body, path);
    if (!el) return { html, css };

    let nodeId = el.getAttribute(NODE_ID_ATTR);
    if (!nodeId || !VALID_NODE_ID.test(nodeId)) {
        nodeId = nextUniqueNodeId(parsed.body, path);
        el.setAttribute(NODE_ID_ATTR, nodeId);
    }

    const { baseCss, rules } = parseOverrideSection(css);
    const existing = { ...(rules.get(nodeId) || {}) };

    (Object.entries(patch) as Array<[keyof HtmlElementStyleValues, string | undefined]>).forEach(
        ([key, val]) => {
            if (val === undefined || val.trim() === '') {
                delete existing[key];
            } else {
                const safeVal = sanitizeElementCssValue(val);
                if (safeVal) {
                    existing[key] = safeVal;
                }
            }
        }
    );

    if (Object.keys(existing).length === 0) {
        rules.delete(nodeId);
        el.removeAttribute(NODE_ID_ATTR);
    } else {
        rules.set(nodeId, existing);
    }

    return {
        html: parsed.body.innerHTML,
        css: serializeOverrideSection(baseCss, rules),
    };
}

export function clearHtmlElementStyles(
    html: string,
    css: string,
    path: number[]
): { html: string; css: string } {
    const parsed = parseBody(html);
    if (!parsed) return { html, css };

    const el = resolveElementByPath(parsed.body, path);
    if (!el) return { html, css };

    const nodeId = el.getAttribute(NODE_ID_ATTR);
    if (!nodeId) return { html, css };

    el.removeAttribute(NODE_ID_ATTR);
    const { baseCss, rules } = parseOverrideSection(css);
    rules.delete(nodeId);

    return {
        html: parsed.body.innerHTML,
        css: serializeOverrideSection(baseCss, rules),
    };
}

function expandShortHex(hex: string): string {
    if (hex.length === 4) {
        return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase();
    }
    return hex.slice(0, 7).toLowerCase();
}

function formatSelectorHint(rawSelector: string): string {
    const cleaned = rawSelector
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\.(?:ai-design|lc-html)-[a-z0-9_-]+\s*/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

    if (!cleaned) return 'Rule';
    const firstPart = cleaned.split(',')[0].trim();
    return firstPart.length > 34 ? `${firstPart.slice(0, 31)}...` : firstPart;
}

function classifyCssColorRole(prop: string): CssColorOccurrence['role'] {
    if (prop.includes('background')) return 'background';
    if (prop === 'color' || prop === 'fill') return 'text';
    if (prop.includes('border') || prop === 'outline' || prop === 'stroke') return 'border';
    if (prop.includes('shadow')) return 'shadow';
    return 'accent';
}

function scanDeclarationValueHexes(
    source: string,
    declStart: number,
    declEnd: number,
    selector: string,
    results: CssColorOccurrence[]
): void {
    // Find first ':' outside quotes/parens/comments
    let colonIdx = -1;
    let inQuote: string | null = null;
    let parenDepth = 0;

    for (let i = declStart; i < declEnd; i += 1) {
        const ch = source[i];
        const next = source[i + 1];
        if (!inQuote && ch === '/' && next === '*') {
            const closeIdx = source.indexOf('*/', i + 2);
            i = closeIdx >= 0 ? closeIdx + 1 : declEnd;
            continue;
        }
        if (inQuote) {
            if (ch === '\\') {
                i += 1;
            } else if (ch === inQuote) {
                inQuote = null;
            }
            continue;
        }
        if (ch === '"' || ch === "'") {
            inQuote = ch;
            continue;
        }
        if (ch === '(') parenDepth += 1;
        else if (ch === ')' && parenDepth > 0) parenDepth -= 1;
        else if (ch === ':' && parenDepth === 0) {
            colonIdx = i;
            break;
        }
    }

    if (colonIdx < 0) return;

    const rawProp = source
        .slice(declStart, colonIdx)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim()
        .toLowerCase();

    if (!rawProp || !/^(?:--)?[a-z-][a-z0-9_-]*$/i.test(rawProp)) {
        return;
    }

    const role = classifyCssColorRole(rawProp);
    let idx = colonIdx + 1;
    inQuote = null;

    while (idx < declEnd) {
        const ch = source[idx];
        const next = source[idx + 1];

        if (!inQuote && ch === '/' && next === '*') {
            const closeIdx = source.indexOf('*/', idx + 2);
            idx = closeIdx >= 0 ? closeIdx + 2 : declEnd;
            continue;
        }
        if (inQuote) {
            if (ch === '\\') {
                idx += 2;
                continue;
            }
            if (ch === inQuote) inQuote = null;
            idx += 1;
            continue;
        }
        if (ch === '"' || ch === "'") {
            inQuote = ch;
            idx += 1;
            continue;
        }
        // Skip url(...) to avoid SVG #id fragments
        if (
            (ch === 'u' || ch === 'U')
            && source.slice(idx, idx + 4).toLowerCase() === 'url('
        ) {
            let depth = 1;
            let k = idx + 4;
            let urlQuote: string | null = null;
            while (k < declEnd && depth > 0) {
                const uc = source[k];
                if (urlQuote) {
                    if (uc === '\\') k += 2;
                    else if (uc === urlQuote) {
                        urlQuote = null;
                        k += 1;
                    } else k += 1;
                } else if (uc === '"' || uc === "'") {
                    urlQuote = uc;
                    k += 1;
                } else if (uc === '(') {
                    depth += 1;
                    k += 1;
                } else if (uc === ')') {
                    depth -= 1;
                    k += 1;
                } else {
                    k += 1;
                }
            }
            idx = k;
            continue;
        }

        if (ch === '#') {
            const prevChar = idx > colonIdx + 1 ? source[idx - 1] : ' ';
            if (!/[a-z0-9_-]/i.test(prevChar)) {
                let end = idx + 1;
                while (end < declEnd && /[0-9a-f]/i.test(source[end])) {
                    end += 1;
                }
                const afterChar = end < declEnd ? source[end] : ' ';
                const rawHex = source.slice(idx, end);
                if (!/[a-z0-9_-]/i.test(afterChar) && [4, 7, 9].includes(rawHex.length)) {
                    const normalized = rawHex.length === 4 ? expandShortHex(rawHex) : rawHex.toLowerCase();
                    results.push({
                        index: results.length,
                        color: normalized,
                        rawHex,
                        selector,
                        property: rawProp,
                        role,
                        start: idx,
                        end,
                    });
                }
                idx = end;
                continue;
            }
        }

        idx += 1;
    }
}

export function extractCssColorOccurrences(css: string): CssColorOccurrence[] {
    if (!css) return [];

    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const basePart = markerIdx >= 0 ? css.slice(0, markerIdx) : css;
    const results: CssColorOccurrence[] = [];

    const stack: Array<{ header: string; isAtRule: boolean }> = [];
    let stmtStart = 0;
    let inQuote: string | null = null;
    let parenDepth = 0;

    for (let i = 0; i < basePart.length; i += 1) {
        const ch = basePart[i];
        const next = basePart[i + 1];

        if (!inQuote && ch === '/' && next === '*') {
            const closeIdx = basePart.indexOf('*/', i + 2);
            i = closeIdx >= 0 ? closeIdx + 1 : basePart.length;
            continue;
        }
        if (inQuote) {
            if (ch === '\\') i += 1;
            else if (ch === inQuote) inQuote = null;
            continue;
        }
        if (ch === '"' || ch === "'") {
            inQuote = ch;
            continue;
        }
        if (ch === '(') {
            parenDepth += 1;
            continue;
        }
        if (ch === ')' && parenDepth > 0) {
            parenDepth -= 1;
            continue;
        }
        if (parenDepth > 0) continue;

        if (ch === '{') {
            const rawHeader = basePart.slice(stmtStart, i);
            const cleanHeader = rawHeader.replace(/\/\*[\s\S]*?\*\//g, '').trim();
            const isAtRule = cleanHeader.startsWith('@');
            stack.push({
                header: isAtRule ? cleanHeader : formatSelectorHint(rawHeader),
                isAtRule,
            });
            stmtStart = i + 1;
            continue;
        }

        if (ch === ';' || ch === '}') {
            const top = stack[stack.length - 1];
            if (top && !top.isAtRule) {
                scanDeclarationValueHexes(basePart, stmtStart, i, top.header, results);
            }
            if (ch === '}' && stack.length > 0) {
                stack.pop();
            }
            stmtStart = i + 1;
        }
    }

    return results;
}

export function replaceCssColorOccurrence(css: string, occurrenceIndex: number, newColor: string): string {
    const cleanNew = newColor.trim().toLowerCase();
    if (!css || !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(cleanNew)) {
        return css;
    }

    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const basePart = markerIdx >= 0 ? css.slice(0, markerIdx) : css;
    const overridesPart = markerIdx >= 0 ? css.slice(markerIdx) : '';

    const occurrences = extractCssColorOccurrences(basePart);
    const target = occurrences.find((occ) => occ.index === occurrenceIndex);
    if (!target) {
        return css;
    }

    const updatedBase = `${basePart.slice(0, target.start)}${cleanNew}${basePart.slice(target.end)}`;
    return overridesPart ? `${updatedBase}${overridesPart}` : updatedBase;
}

export function extractCssColors(css: string): CssColorToken[] {
    if (!css) return [];

    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const sourceCss = (markerIdx >= 0 ? css.slice(0, markerIdx) : css).replace(/\/\*[\s\S]*?\*\//g, '');
    const map = new Map<string, { count: number; hints: Set<string> }>();
    const declPattern = /([a-z-]+)\s*:\s*([^;{}]+)/gi;

    let declMatch: RegExpExecArray | null;
    while ((declMatch = declPattern.exec(sourceCss)) !== null) {
        const prop = declMatch[1].toLowerCase();
        const val = declMatch[2];
        const hexMatches = val.match(/#[0-9a-f]{3,8}\b/gi) || [];

        for (const rawHex of hexMatches) {
            if (![4, 7, 9].includes(rawHex.length)) continue;
            const normalized = rawHex.length === 4 ? expandShortHex(rawHex) : rawHex.toLowerCase();
            const entry = map.get(normalized) || { count: 0, hints: new Set<string>() };
            entry.count += 1;
            if (prop.includes('background')) entry.hints.add('background');
            else if (prop === 'color') entry.hints.add('text');
            else if (prop.includes('border')) entry.hints.add('border');
            else if (prop.includes('shadow')) entry.hints.add('shadow');
            map.set(normalized, entry);
        }
    }

    return Array.from(map.entries())
        .map(([color, data]) => ({
            color,
            count: data.count,
            hints: Array.from(data.hints),
        }))
        .sort((a, b) => b.count - a.count);
}

export function replaceCssHexColor(css: string, oldColor: string, newColor: string): string {
    if (!css || !oldColor || !/^#[0-9a-f]{3,8}$/i.test(newColor.trim())) {
        return css;
    }

    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const basePart = markerIdx >= 0 ? css.slice(0, markerIdx) : css;
    const overridesPart = markerIdx >= 0 ? css.slice(markerIdx) : '';

    const escapedTarget = oldColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const shortEquiv =
        oldColor.length === 7
        && oldColor[1] === oldColor[2]
        && oldColor[3] === oldColor[4]
        && oldColor[5] === oldColor[6]
            ? `#${oldColor[1]}${oldColor[3]}${oldColor[5]}`
            : null;

    const patternStr = shortEquiv
        ? `(?:${escapedTarget}|${shortEquiv.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![0-9a-fA-F])`
        : `${escapedTarget}(?![0-9a-fA-F])`;

    const updatedBase = basePart.replace(new RegExp(patternStr, 'gi'), newColor.trim().toLowerCase());
    return overridesPart ? `${updatedBase}${overridesPart}` : updatedBase;
}

export function getCssBaseWithoutOverrides(css: string): string {
    if (!css) return '';
    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    return (markerIdx >= 0 ? css.slice(0, markerIdx) : css).trimEnd();
}

export function replaceCssBasePreservingOverrides(currentCss: string, nextBaseCss: string): string {
    const markerIdx = currentCss.indexOf(OVERRIDE_MARKER);
    const overridesPart = markerIdx >= 0 ? currentCss.slice(markerIdx) : '';
    const cleanBase = nextBaseCss.trimEnd();
    if (!overridesPart) return cleanBase;
    return cleanBase ? `${cleanBase}\n\n${overridesPart}` : overridesPart;
}

export function extractCssFontFamily(css: string): string {
    if (!css) return '';
    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const basePart = markerIdx >= 0 ? css.slice(0, markerIdx) : css;
    const match = /font-family\s*:\s*([^;{}]+)/i.exec(basePart);
    return match ? match[1].trim() : '';
}

export function updateCssFontFamily(css: string, fontFamily: string): string {
    const cleanFont = fontFamily.trim().replace(/[<>{};\\]/g, '');
    const markerIdx = css.indexOf(OVERRIDE_MARKER);
    const basePart = markerIdx >= 0 ? css.slice(0, markerIdx) : css;
    const overridesPart = markerIdx >= 0 ? css.slice(markerIdx) : '';

    let nextBase: string;
    if (cleanFont === '') {
        nextBase = basePart.replace(/font-family\s*:\s*[^;{}]+;\s*/gi, '');
    } else if (/font-family\s*:\s*[^;{}]+/i.test(basePart)) {
        nextBase = basePart.replace(/font-family\s*:\s*[^;{}]+/gi, `font-family: ${cleanFont}`);
    } else {
        nextBase = `.lc-html-font-scope { font-family: ${cleanFont}; }\n${basePart}`.trim();
    }

    return overridesPart ? `${nextBase.trimEnd()}\n\n${overridesPart}` : nextBase;
}
