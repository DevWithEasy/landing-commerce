import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/builder-usability-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { TopBar } from './resources/js/Builder/components/TopBar'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { AiGenerateModal } from './resources/js/Builder/components/AiGenerateModal'; export { RevisionsDrawer } from './resources/js/Builder/components/RevisionsDrawer'; export { LeftSidebar } from './resources/js/Builder/components/LeftSidebar'; export { DndContext } from '@dnd-kit/core';`, resolveDir: resolve('.'), sourcefile: 'usability-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { TopBar, setAdminLanguage, AiGenerateModal, RevisionsDrawer, LeftSidebar, DndContext } = await import(output.href);
const h = React.createElement;
function setup() {
    const dom = new JSDOM('<!doctype html><button id="opener">Open</button><div id="root"></div>', { url: 'https://example.test' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement, Element: dom.window.Element, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true });
    return dom;
}
const page = { id: 1, title: 'দোকান', slug: 'shop', status: 'draft', revisions: [] };
const key = (dom, value, shiftKey = false) => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: value, shiftKey, bubbles: true, cancelable: true }));

test('toolbar distinguishes draft, live and unsaved state; actions and feedback have accessible names', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let saved = 0;
    const props = { landingPage: page, isSaving: false, saveSuccess: null, saveError: 'সংরক্ষণ করা যায়নি', onSave: () => saved++, onOpenAi() {}, onOpenTemplates() {}, onOpenRevisions() {}, onOpenPublish() {}, savedRevisionNumber: 3, hasUnpublishedDraft: true };
    try {
        await act(async () => root.render(h(TopBar, props)));
        assert.match(document.querySelector('header').textContent, /Draft #3 not live/);
        assert.equal(document.querySelector('[role=alert]').textContent, 'সংরক্ষণ করা যায়নি');
        assert.ok(document.querySelector('[aria-label="Undo"]')); assert.ok(document.querySelector('[aria-label="Templates"]')); assert.ok(document.querySelector('[aria-label="Generate with AI"]'));
        const preview = document.querySelector('a[href="/p/shop?preview=1"]'); assert.match(preview.title, /latest saved draft/); assert.equal(preview.target, '_blank');
        await act(async () => [...document.querySelectorAll('button')].find(el => el.getAttribute('aria-label') === 'Save Draft').click()); assert.equal(saved, 1);
        await act(async () => root.render(h(TopBar, { ...props, hasUnsavedChanges: true, saveError: null, saveSuccess: 'সংরক্ষিত' })));
        assert.match(document.querySelector('header').textContent, /Unsaved changes/); assert.equal(document.querySelector('[role=status]').textContent, 'সংরক্ষিত');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('toolbar keeps responsive controls accessible and invokes each action', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const calls = []; const props = { landingPage: page, isSaving: false, saveSuccess: null, saveError: null,
        onSave: () => calls.push('save'), onOpenPublish: () => calls.push('publish'), onOpenAi: () => calls.push('ai'),
        onOpenTemplates: () => calls.push('templates'), onOpenRevisions: () => calls.push('revisions') };
    try {
        await act(async () => root.render(h(TopBar, props)));
        const tools = document.querySelector('[aria-label="Builder tools"]');
        assert.ok(tools.classList.contains('flex-wrap')); assert.ok(tools.classList.contains('row-start-2'));
        for (const label of ['Save Draft', 'Publish checklist', 'Generate with AI', 'Templates', 'Revisions (0)']) {
            await act(async () => document.querySelector(`[aria-label="${label}"]`).click());
        }
        assert.deepEqual(calls, ['save', 'publish', 'ai', 'templates', 'revisions']);
        for (const label of ['Desktop', 'Tablet preview', 'Mobile preview']) {
            const button = document.querySelector(`[aria-label="${label}"]`);
            await act(async () => button.click()); assert.equal(button.getAttribute('aria-pressed'), 'true');
        }
        await act(async () => root.render(h(TopBar, { ...props, isSaving: true })));
        assert.equal(document.querySelector('[aria-label="Saving draft"]').disabled, true);
        assert.equal(document.querySelector('[aria-label="Publish checklist"]').disabled, true);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('builder language selector updates toolbar while preserving viewport and actions', async () => {
    const dom = setup(); window.history.replaceState({}, '', '/admin/landing-pages/1/builder'); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    const calls = []; const props = { landingPage: { ...page, title: 'Merchant page', slug: 'merchant-slug' }, isSaving: false, saveSuccess: 'Original server feedback', saveError: null,
        onSave: () => calls.push('save'), onOpenPublish: () => calls.push('publish'), onOpenAi: () => calls.push('ai'),
        onOpenTemplates: () => calls.push('templates'), onOpenRevisions: () => calls.push('revisions'), savedRevisionNumber: 4, hasUnpublishedDraft: true };
    try {
        await act(async () => root.render(h(TopBar, props)));
        await act(async () => document.querySelector('[aria-label="Tablet preview"]').click());
        const select = document.getElementById('builder-language');
        await act(async () => { select.value = 'bn'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(window.localStorage.getItem('admin-language'), 'bn'); assert.match(document.cookie, /admin_language=bn/);
        assert.match(document.querySelector('header').textContent, /Merchant page/); assert.match(document.querySelector('header').textContent, /খসড়া #4 প্রকাশিত নয়/);
        assert.equal(document.querySelector('[aria-label="ট্যাবলেট প্রিভিউ"]').getAttribute('aria-pressed'), 'true');
        assert.equal(document.querySelector('a[href="/p/merchant-slug?preview=1"]').getAttribute('href'), '/p/merchant-slug?preview=1');
        assert.equal(document.querySelector('[role=status]').textContent, 'Original server feedback');
        for (const label of ['খসড়া সংরক্ষণ করুন', 'প্রকাশনার চেকলিস্ট', 'AI দিয়ে তৈরি করুন', 'টেমপ্লেট', 'সংস্করণ (0)']) {
            await act(async () => document.querySelector(`[aria-label="${label}"]`).click());
        }
        assert.deepEqual(calls, ['save', 'publish', 'ai', 'templates', 'revisions']);
        await act(async () => { select.value = 'en'; select.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
        assert.equal(document.querySelector('[aria-label="Tablet preview"]').getAttribute('aria-pressed'), 'true');
        assert.match(document.querySelector('header').textContent, /Draft #4 not live/);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('AI dialog traps keyboard focus, restores it on close and keeps both design modes', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let closed = 0;
    const props = { isOpen: true, onClose: () => closed++, onInsert() {}, landingPageId: 1, aiConfig: { configured: false, enabled: false, model: null } };
    try {
        const opener = document.getElementById('opener'); opener.focus(); await act(async () => root.render(h(AiGenerateModal, props)));
        const dialog = document.querySelector('[role=dialog]'); assert.equal(dialog.getAttribute('aria-modal'), 'true'); assert.equal(document.activeElement.getAttribute('aria-label'), 'Close AI designer');
        assert.ok(dialog.querySelector('input[value=html]')); assert.ok(dialog.querySelector('input[value=blocks]')); assert.match(dialog.textContent, /API key required/);
        await act(async () => key(dom, 'Tab', true)); assert.ok(dialog.contains(document.activeElement)); assert.notEqual(document.activeElement.getAttribute('aria-label'), 'Close AI designer');
        await act(async () => key(dom, 'Tab')); assert.equal(document.activeElement.getAttribute('aria-label'), 'Close AI designer');
        await act(async () => key(dom, 'Escape')); assert.equal(closed, 1);
        await act(async () => root.render(h(AiGenerateModal, { ...props, isOpen: false }))); assert.equal(document.activeElement, opener);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('revision drawer exposes focus-managed dialog and warns before replacing unsaved work', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let closed = 0; let confirmMessage = '';
    dom.window.confirm = message => { confirmMessage = message; return false; };
    const revision = { id: 4, revision_number: 2, created_at: '2026-01-01', ast_content: { version: 1, blocks: [] } };
    const props = { isOpen: true, landingPage: { ...page, revisions: [revision] }, onClose: () => closed++ };
    try {
        const opener = document.getElementById('opener'); opener.focus(); await act(async () => root.render(h(RevisionsDrawer, props)));
        const dialog = document.querySelector('[role=dialog]'); assert.ok(dialog); assert.equal(document.activeElement.getAttribute('aria-label'), 'Close previous drafts');
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('Load into page')).click()); assert.match(confirmMessage, /unsaved changes/); assert.equal(closed, 0);
        await act(async () => setAdminLanguage('bn')); assert.ok(dialog.querySelector('[aria-label="পূর্বের খসড়া বন্ধ করুন"]'));
        await act(async () => [...dialog.querySelectorAll('button')].find(el => el.textContent.includes('পেজে আনুন')).click()); assert.match(confirmMessage, /অসংরক্ষিত পরিবর্তন/); assert.equal(closed, 0);
        await act(async () => setAdminLanguage('en'));
        await act(async () => key(dom, 'Tab', true)); assert.match(document.activeElement.textContent, /Load into page/);
        await act(async () => key(dom, 'Escape')); assert.equal(closed, 1);
        await act(async () => root.render(h(RevisionsDrawer, { ...props, isOpen: false }))); assert.equal(document.activeElement, opener);
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('palette provides persistent step-by-step guidance and named navigation controls', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(h(DndContext, null, h(LeftSidebar, { blockDefinitions: {}, products: [], onAddBlock() {}, onAddSection() {} }))));
        assert.ok(document.querySelector('[aria-label="Blocks and sections"]')); assert.ok(document.querySelector('[aria-label="Page settings"]')); assert.match(document.querySelector('details').textContent, /Saving alone does not publish/);
        await act(async () => document.querySelector('summary').click()); assert.ok(document.querySelector('details').open);
        await act(async () => document.querySelector('[aria-label="Page settings"]').click()); assert.equal(document.querySelector('[aria-label="Page settings"]').getAttribute('aria-pressed'), 'true');
    } finally { await act(async () => root.unmount()); dom.window.close(); }
});

test('Escape cancels an in-flight AI request without inserting anything', async () => {
    const dom = setup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let closed = 0, inserted = 0, signal;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (_url, options) => { signal = options.signal; return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('cancelled'), { name: 'AbortError' })))); };
    try {
        await act(async () => root.render(h(AiGenerateModal, { isOpen: true, onClose: () => closed++, onInsert: () => inserted++, landingPageId: 1, aiConfig: { configured: true, enabled: true, model: null } })));
        const prompt = document.getElementById('ai-design-prompt');
        await act(async () => prompt[Object.keys(prompt).find(key => key.startsWith('__reactProps$'))].onChange({ target: { value: 'একটি নতুন পেজ তৈরি করুন' } }));
        await act(async () => [...document.querySelectorAll('button')].find(button => button.textContent.includes('Generate design')).click());
        assert.ok(signal); assert.equal(signal.aborted, false);
        await act(async () => key(dom, 'Escape'));
        assert.equal(signal.aborted, true); assert.equal(closed, 1); assert.equal(inserted, 0);
    } finally { globalThis.fetch = originalFetch; await act(async () => root.unmount()); dom.window.close(); }
});
