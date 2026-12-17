import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/admin/system-update' });
Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element,
    Node: dom.window.Node,
    IS_REACT_ACT_ENVIRONMENT: true,
});

const outfile = resolve(rootDir, 'node_modules/.cache/admin-system-update-test.mjs');
await build({
    stdin: {
        contents: `export { default as Page } from './resources/js/Pages/Admin/SystemUpdate/Index';`,
        resolveDir: rootDir,
        loader: 'tsx',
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
            setup(build) {
                build.onResolve({ filter: /^@inertiajs\/react$/ }, () => ({ path: 'inertia', namespace: 'stub' }));
                build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    loader: 'jsx',
                    resolveDir: rootDir,
                    contents: `import React from 'react'; export const Link = ({href,children,...props}) => <a href={href} {...props}>{children}</a>; export const Head = () => null; export const router = { post(...args) { globalThis.requests.push(args); } }; export const usePage = () => ({props:{auth:{user:{name:'Boss',role:'super_admin'}},flash:{},errors:{}}});`,
                }));
            },
        },
    ],
});

const { Page } = await import(`file://${outfile}`);
const { createRoot } = await import('react-dom/client');

test('system update page displays pending migrations, backups, bilingual text and submits actions', async () => {
    globalThis.requests = [];
    const root = createRoot(document.getElementById('root'));

    const props = {
        version: '1.0.0',
        schemaRevision: 39,
        migrationCount: 39,
        pendingMigrations: ['2026_12_18_000001_add_notes_col'],
        storageLinked: true,
        preflight: {
            passed: true,
            has_failures: false,
            has_warnings: false,
            checks: [
                { name: 'PHP Version', category: 'Runtime', status: 'PASS', message: 'PHP 8.3.33' },
            ],
        },
        backups: [
            {
                filename: 'backup_20261217_120000.zip',
                size_bytes: 204800,
                created_at: '2026-12-17 12:00:00',
                includes_media: true,
            },
        ],
    };

    try {
        await act(async () => root.render(React.createElement(Page, props)));

        assert.match(document.body.textContent, /v1\.0\.0/);
        assert.match(document.body.textContent, /2026_12_18_000001_add_notes_col/);
        assert.match(document.body.textContent, /backup_20261217_120000\.zip/);

        const migrateBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Backup & Run Pending Migrations'));
        assert.ok(migrateBtn);
        await act(async () => migrateBtn.click());
        assert.equal(globalThis.requests[0][0], '/admin/system-update/migrate');
        await act(async () => globalThis.requests[0][2].onFinish());

        const backupBtn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Create DB Backup'));
        assert.ok(backupBtn);
        await act(async () => backupBtn.click());
        assert.deepEqual(globalThis.requests[1].slice(0, 2), ['/admin/system-update/backup', { include_media: false }]);
        await act(async () => globalThis.requests[1][2].onFinish());

        await act(async () => {
            const langSelect = document.getElementById('admin-language');
            langSelect.value = 'bn';
            langSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
        });
        assert.match(document.body.textContent, /সিস্টেম ও আপডেট/);
    } finally {
        await act(async () => root.unmount());
        dom.window.close();
    }
});
