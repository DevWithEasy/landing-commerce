import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';

const output = new URL('../../node_modules/.cache/background-controls-test.mjs', import.meta.url);
await build({ entryPoints: [fileURLToPath(new URL('../../resources/js/Builder/components/inspector/BackgroundControls.tsx', import.meta.url))],
    bundle: true, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', outfile: fileURLToPath(output) });
const { BackgroundControls } = await import(output.href);
const h = React.createElement;

test('background UI switches modes, edits stops and preserves non-editable existing gradients', async () => {
    const dom = new JSDOM('<!doctype html><div id="root"></div>');
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.getElementById('root');
    const root = createRoot(container);
    let current;
    function Fixture({ initial }) {
        const [styles, setStyles] = useState(initial);
        current = styles;
        return h(BackgroundControls, { styles, onChange: (patch) => setStyles((prev) => ({ ...prev, ...patch })) });
    }
    const button = (label) => [...container.querySelectorAll('button')].find((el) => el.textContent === label);
    try {
        await act(async () => root.render(h(Fixture, { initial: { backgroundColor: '#ffffff' } })));
        await act(async () => button('Gradient').click());
        assert.match(current.background, /^linear-gradient\(/);
        assert.equal(button('Gradient').getAttribute('aria-pressed'), 'true');
        await act(async () => button('Sunset').click());
        assert.match(current.background, /#fef3c7/);
        await act(async () => button('Solid').click());
        assert.equal(current.background, '#ffffff');
        assert.equal(current.backgroundColor, '#ffffff');
        await act(async () => root.render(h(Fixture, { key: 'custom', initial: { background: 'linear-gradient(red, blue, green)' } })));
        assert.equal(current.background, 'linear-gradient(red, blue, green)');
        assert.ok(container.textContent.includes('custom gradient is preserved'));
        await act(async () => button('Replace with editable gradient').click());
        assert.match(current.background, /^linear-gradient\(135deg/);
    } finally {
        await act(async () => root.unmount());
        dom.window.close();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
});
