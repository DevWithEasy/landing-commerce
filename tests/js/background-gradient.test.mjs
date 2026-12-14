import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GRADIENT, formatBackgroundGradient, parseBackgroundGradient } from '../../resources/js/Builder/components/inspector/backgroundGradient.ts';
import { resolveBlockStyles, buildRootStyleCss } from '../../resources/js/Builder/styleSystem.ts';

test('editable gradients round-trip and preserve stops, angle and type', () => {
    const linear = formatBackgroundGradient(DEFAULT_GRADIENT);
    assert.deepEqual(parseBackgroundGradient(linear), DEFAULT_GRADIENT);
    const radial = { ...DEFAULT_GRADIENT, type: 'radial', firstPosition: 25, secondPosition: 80 };
    assert.deepEqual(parseBackgroundGradient(formatBackgroundGradient(radial)), radial);
    assert.equal(parseBackgroundGradient('linear-gradient(red, blue, green)'), null);
});

test('generated gradients reject unsafe values and render per-device overrides', () => {
    const bad = formatBackgroundGradient({ ...DEFAULT_GRADIENT, firstColor: 'red; position: fixed', angle: Infinity });
    assert.doesNotMatch(bad, /fixed|;/);
    const styles = { background: '#ffffff', backgroundColor: '#ffffff', responsive: { mobile: { background: bad, backgroundColor: 'transparent' } } };
    assert.equal(resolveBlockStyles(styles, 'desktop').background, '#ffffff');
    assert.equal(resolveBlockStyles(styles, 'mobile').background, bad);
    assert.match(buildRootStyleCss({ id: 'one', type: 'ContainerBlock', props: {}, styles: resolveBlockStyles(styles, 'mobile') }), /linear-gradient/);
});
