import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

const output = new URL('../../node_modules/.cache/inspector-accordion-test.mjs', import.meta.url);
await build({
    entryPoints: [fileURLToPath(new URL('../../resources/js/Builder/components/controls/index.tsx', import.meta.url))],
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
    outfile: fileURLToPath(output),
});
const { ControlAccordion, ControlSection } = await import(output.href);
const h = React.createElement;

test('sections start with only the first open; toggles and nested groups work independently', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.getElementById('root');
    const root = createRoot(container);
    const section = (title, child) => h(ControlSection, { title, key: title, defaultOpen: true }, child);
    const button = (name) => [...container.querySelectorAll('button')].find((el) => el.textContent === name);
    const expanded = (name) => button(name).getAttribute('aria-expanded');
    const click = async (name) => act(async () => button(name).click());

    try {
        await act(async () => root.render(h(React.StrictMode, null, h(ControlAccordion, null,
            section('First', h('p', null, 'first content')),
            section('Second', h(React.Fragment, null,
                section('Nested one', h('p', null, 'nested content')),
                section('Nested two', h('p', null, 'other content')))),
            section('Third', h('p', null, 'third content')),
        ))));
        assert.equal(expanded('First'), 'true');
        assert.equal(expanded('Second'), 'false');
        assert.equal(expanded('Third'), 'false');
        await click('Second');
        assert.equal(expanded('First'), 'false');
        assert.equal(expanded('Second'), 'true');
        assert.equal(expanded('Nested one'), 'true');
        assert.equal(expanded('Nested two'), 'false');
        await click('Nested two');
        assert.equal(expanded('Second'), 'true');
        assert.equal(expanded('Nested one'), 'false');
        assert.equal(expanded('Nested two'), 'true');
        await click('Second');
        assert.equal(expanded('Second'), 'false');
        assert.equal(expanded('First'), 'false');
        await click('Third');
        assert.equal(expanded('Third'), 'true');
    } finally {
        await act(async () => root.unmount());
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});
