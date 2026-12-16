import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const layout = readFileSync(new URL('../../resources/js/Layouts/AdminLayout.tsx', import.meta.url), 'utf8');

test('the sidebar brand and Dashboard both link to the admin home', () => {
    assert.match(layout, /const ADMIN_HOME = '\/admin';/);
    assert.match(layout, /name: bn \? 'ড্যাশবোর্ড' : 'Dashboard',\s*href: ADMIN_HOME/);
    assert.match(layout, /<Link href=\{ADMIN_HOME\}[^>]*>[\s\S]*?Landing Commerce[\s\S]*?<\/Link>/);
});
