import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('every fixed AST validator diagnostic has an admin Bengali translation', async () => {
    const validator = await readFile('app/Modules/PageBuilder/Services/PageAstValidator.php', 'utf8');
    const translations = await readFile('app/Modules/PageBuilder/Support/AdminAstValidation.php', 'utf8');
    const diagnostics = [...validator.matchAll(/\$errors\[[^\n]+?=\s*\['([^']+)'\]/g)].map(match => match[1]);
    assert.ok(diagnostics.length > 40, 'expected the known validator diagnostic set');
    const untranslated = [...new Set(diagnostics)].filter(message => !translations.includes(`'${message}' =>`));
    assert.deepEqual(untranslated, []);
});
