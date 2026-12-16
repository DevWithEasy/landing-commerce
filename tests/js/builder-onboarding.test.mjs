import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act, useState } from 'react';
import { JSDOM } from 'jsdom';
import { resolve } from 'node:path';
const output = new URL('../../node_modules/.cache/builder-onboarding-test.mjs', import.meta.url);
await build({ stdin: { contents: `export { BuilderStartChoices } from './resources/js/Builder/components/BuilderStartChoices'; export { setAdminLanguage } from './resources/js/Shared/i18n/adminLanguage'; export { TemplatesModal } from './resources/js/Builder/components/TemplatesModal'; export { AiGenerateModal } from './resources/js/Builder/components/AiGenerateModal'; export { applyTemplateChoice } from './resources/js/Builder/applyTemplate'; export { useBuilderStore } from './resources/js/Builder/stores/useBuilderStore';`, resolveDir: resolve('.'), sourcefile: 'onboarding-entry.ts', loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': resolve('resources/js') }, outfile: fileURLToPath(output) });
const { BuilderStartChoices, setAdminLanguage, TemplatesModal, AiGenerateModal, applyTemplateChoice, useBuilderStore } = await import(output.href); const h = React.createElement;
const original = { version: 1, settings: { primaryColor: '#123456' }, blocks: [{ id: 'old', type: 'TextBlock', props: { content: 'Existing work' }, styles: {} }] };

function domSetup() { const dom = new JSDOM('<!doctype html><div id="root"></div>'); globalThis.window = dom.window; globalThis.document = dom.window.document; globalThis.HTMLElement = dom.window.HTMLElement; globalThis.IS_REACT_ACT_ENVIRONMENT = true; return dom; }
function cleanup(dom) { dom.window.close(); delete globalThis.window; delete globalThis.document; delete globalThis.HTMLElement; delete globalThis.IS_REACT_ACT_ENVIRONMENT; }

test('onboarding offers template, AI and blank choices without changing content', async () => {
    const dom = domSetup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); const selected = [];
    try {
        await act(async () => root.render(h(BuilderStartChoices, { onTemplates: () => selected.push('template'), onAi: () => selected.push('ai'), onBlank: () => selected.push('blank') })));
        assert.match(document.body.textContent, /HTML\/CSS or editable blocks/);
        for (const text of ['Start with a template', 'Design with AI', 'Blank page']) await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text)).click());
        await act(async () => setAdminLanguage('bn'));
        assert.match(document.body.textContent, /HTML\/CSS অথবা সম্পাদনাযোগ্য ব্লক/);
        for (const text of ['টেমপ্লেট দিয়ে শুরু', 'AI দিয়ে ডিজাইন', 'খালি পেজ']) await act(async () => [...document.querySelectorAll('button')].find(el => el.textContent.includes(text)).click());
        assert.deepEqual(selected, ['template', 'ai', 'blank', 'template', 'ai', 'blank']);
        await act(async () => setAdminLanguage('en'));
    } finally { await act(async () => { setAdminLanguage('en'); root.unmount(); }); cleanup(dom); }
});

test('template replace asks before discarding, cancellation keeps modal and undo restores prior work', async () => {
    const dom = domSetup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let approved = false; let confirmations = 0;
    useBuilderStore.getState().setAst(original);
    function App() {
        const [open, setOpen] = useState(true); const ast = useBuilderStore(state => state.ast);
        return h(TemplatesModal, { isOpen: open, onClose: () => setOpen(false), blockDefinitions: {}, defaultProductId: 0, hasCanvasContent: ast.blocks.length > 0,
            onApplyTemplate: (blocks, mode) => applyTemplateChoice(blocks, mode, { hasContent: () => useBuilderStore.getState().ast.blocks.length > 0, confirmReplace: () => { confirmations++; return approved; }, replace: blocks => useBuilderStore.getState().replaceBlocks(blocks), append: blocks => useBuilderStore.getState().addBlocks(blocks), close: () => setOpen(false) }) });
    }
    try {
        await act(async () => root.render(h(App)));
        assert.ok(document.querySelector('[role="dialog"][aria-modal="true"]'));
        const replace = () => [...document.querySelectorAll('button')].find(el => el.textContent.includes('Replace Canvas'));
        await act(async () => replace().click()); assert.equal(confirmations, 1); assert.deepEqual(useBuilderStore.getState().ast, original); assert.ok(document.querySelector('[role="dialog"]'));
        approved = true; await act(async () => replace().click());
        assert.equal(confirmations, 2); assert.equal(document.querySelector('[role="dialog"]'), null);
        assert.equal(useBuilderStore.getState().ast.settings.primaryColor, '#123456'); assert.notEqual(useBuilderStore.getState().ast.blocks[0].id, 'old');
        await act(async () => useBuilderStore.getState().undo()); assert.deepEqual(useBuilderStore.getState().ast, original);
        await act(async () => useBuilderStore.getState().redo()); assert.notEqual(useBuilderStore.getState().ast.blocks[0].id, 'old');
    } finally { await act(async () => root.unmount()); cleanup(dom); }
});

test('append is non-destructive and empty-canvas replace does not ask for confirmation', () => {
    useBuilderStore.getState().setAst(original); let confirms = 0; let closes = 0;
    const blocks = [{ id: 'old', type: 'TextBlock', props: { content: 'Added' }, styles: {} }];
    const actions = { hasContent: () => useBuilderStore.getState().ast.blocks.length > 0, confirmReplace: () => { confirms++; return false; }, replace: value => useBuilderStore.getState().replaceBlocks(value), append: value => useBuilderStore.getState().addBlocks(value), close: () => closes++ };
    assert.equal(applyTemplateChoice(blocks, 'append', actions), true); assert.equal(confirms, 0); assert.equal(closes, 1);
    assert.equal(useBuilderStore.getState().ast.blocks.length, 2); assert.notEqual(useBuilderStore.getState().ast.blocks[0].id, useBuilderStore.getState().ast.blocks[1].id);
    useBuilderStore.getState().undo(); assert.deepEqual(useBuilderStore.getState().ast, original);
    useBuilderStore.getState().setAst({ ...original, blocks: [] });
    assert.equal(applyTemplateChoice(blocks, 'replace', actions), true); assert.equal(confirms, 0); assert.equal(closes, 2);
    assert.equal(useBuilderStore.getState().ast.settings.primaryColor, '#123456');
    useBuilderStore.getState().undo(); assert.equal(useBuilderStore.getState().ast.blocks.length, 0);
});


test('AI entry retains HTML/CSS and editable native block modes', async () => {
    const dom = domSetup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root'));
    try {
        await act(async () => root.render(h(AiGenerateModal, { isOpen: true, onClose: () => {}, onInsert: () => {}, landingPageId: 1, aiConfig: { configured: true, enabled: true, model: null } })));
        const html = document.querySelector('input[name="ai-design-mode"][value="html"]'); const blocks = document.querySelector('input[name="ai-design-mode"][value="blocks"]');
        assert.ok(html.checked); assert.ok(!blocks.checked);
        await act(async () => blocks.click()); assert.ok(blocks.checked); assert.ok(!html.checked);
        await act(async () => html.click()); assert.ok(html.checked);
    } finally { await act(async () => root.unmount()); cleanup(dom); }
});

test('template dialog focuses controls, traps tab and closes with Escape', async () => {
    const dom = domSetup(); const { createRoot } = await import('react-dom/client'); const root = createRoot(document.getElementById('root')); let closed = 0;
    try {
        await act(async () => root.render(h(TemplatesModal, { isOpen: true, onClose: () => closed++, blockDefinitions: {}, defaultProductId: 0, hasCanvasContent: false, onApplyTemplate: () => {} })));
        assert.equal(document.activeElement.getAttribute('aria-label'), 'Close templates');
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })));
        assert.match(document.activeElement.textContent, /Add to Canvas/);
        await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
        assert.equal(closed, 1);
    } finally { await act(async () => root.unmount()); cleanup(dom); }
});
