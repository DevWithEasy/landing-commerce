import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/builder-draft-publish-test.mjs', import.meta.url);
const stubs = new Map([['Canvas','Canvas'], ['LeftSidebar','LeftSidebar'], ['RevisionsDrawer','RevisionsDrawer'], ['TemplatesModal','TemplatesModal'], ['AiGenerateModal','AiGenerateModal']]);
await build({ stdin: { contents: `export { default as Editor } from './resources/js/Pages/Admin/Builder/Editor'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'draft-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output), plugins: [{ name: 'editor-stubs', setup(build) {
    build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
    build.onResolve({ filter: /^@\/Builder\/components\// }, args => { const name = args.path.split('/').pop(); return stubs.has(name) ? { path: name, namespace: 'stub' } : null; });
    build.onLoad({ filter: /.*/, namespace: 'stub' }, args => args.path === 'inertia' ? { contents: `import React from 'react'; export const Head = () => null; export const Link = ({ children, href, ...props }) => React.createElement('a', { href, ...props }, children);`, loader: 'jsx', resolveDir: resolve('.') } : { contents: `export const ${stubs.get(args.path)} = () => null;`, loader: 'jsx' });
} }] });
const { Editor, useBuilderStore } = await import(output.href);

test('builder saves a draft then explicitly publishes its saved revision', async () => {
    const dom = new JSDOM('<!doctype html><meta name="csrf-token" content="token"><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
    const initialAst = { version: 1, blocks: [{ id: 't', type: 'TextBlock', props: { content: 'Original' }, styles: {} }] };
    const revision = { id: 11, landing_page_id: 3, revision_number: 1, ast_content: initialAst, created_by: 'Admin', created_at: '2026-01-01T00:00:00Z' };
    const page = { id: 3, title: 'Page', slug: 'page', status: 'published', product_id: null, is_default: false, published_revision_id: 11, revisions: [revision] };
    const requests = []; globalThis.fetch = async (url, options) => { requests.push({ url, body: JSON.parse(options.body) }); return { ok: true, json: async () => url.endsWith('/publish') ? { published_revision_id: 12, message: 'Published' } : { revision: { id: 12, revision_number: 2, created_by: 'Admin', created_at: '2026-01-02T00:00:00Z' }, message: 'Draft saved', published_revision_id: 11 } }; };
    const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const find = text => [...document.querySelectorAll('button')].find(el => el.textContent.trim() === text);
    try {
        await act(async () => root.render(React.createElement(Editor, { landingPage: page, initialAst, blockDefinitions: {}, products: [] })));
        assert.equal(find('Canvas').getAttribute('aria-pressed'), 'true');
        await act(async () => find('Blocks & Settings').click()); assert.equal(find('Blocks & Settings').getAttribute('aria-pressed'), 'true');
        await act(async () => find('Canvas').click()); assert.equal(find('Canvas').getAttribute('aria-pressed'), 'true');
        await act(async () => useBuilderStore.getState().updateBlockProps('t', { content: 'Changed' }));
        await act(async () => find('Publish').click()); assert.equal(find('Confirm and publish').disabled, true);
        await act(async () => find('Back').click());
        await act(async () => find('Save Draft').click());
        assert.equal(requests.length, 1); assert.equal(requests[0].body.base_revision_id, 11); assert.equal(requests[0].body.ast.blocks[0].props.content, 'Changed');
        assert.ok(document.body.textContent.includes('Draft #2 not live')); assert.equal(page.published_revision_id, 11);
        assert.match(document.body.textContent, /Draft saved; it has not been published yet/);
        const language = document.getElementById('builder-language');
        await act(async () => { language.value = 'bn'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.body.textContent, /খসড়া সংরক্ষিত হয়েছে; এখনো প্রকাশ করা হয়নি/);
        assert.equal(useBuilderStore.getState().ast.blocks[0].props.content, 'Changed');
        await act(async () => { language.value = 'en'; language.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.match(document.body.textContent, /Draft saved; it has not been published yet/);
        await act(async () => find('Publish').click()); assert.equal(find('Confirm and publish').disabled, false);
        await act(async () => find('Confirm and publish').click());
        assert.equal(requests[1].url, '/admin/landing-pages/3/publish'); assert.deepEqual(requests[1].body, { revision_id: 12 });
        assert.ok(document.body.textContent.includes('Published'));
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});
