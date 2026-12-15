import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { resolve } from 'node:path';
const outfile = resolve('node_modules/.cache/admin-date-test.mjs');
await build({ entryPoints: ['resources/js/Shared/i18n/adminDate.ts'], bundle: true, format: 'esm', platform: 'node', outfile });
const { formatAdminDate } = await import(`file://${outfile}`);
test('admin dates follow the selected locale, preserve viewer timezone and tolerate invalid values', () => {
    const source = '2026-03-02T12:30:00Z'; const date = new Date(source);
    const opts = { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' };
    assert.equal(formatAdminDate(source, 'bn-BD', opts), date.toLocaleString('bn-BD', opts));
    assert.equal(formatAdminDate(source, 'en-GB', opts, true), date.toLocaleDateString('en-GB', opts));
    assert.match(formatAdminDate(source, 'bn-BD', opts), /[০-৯]/);
    assert.equal(formatAdminDate('invalid timestamp', 'bn-BD'), 'invalid timestamp');
    assert.equal(formatAdminDate(null, 'en-US'), '');
});
