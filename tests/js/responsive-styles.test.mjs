import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveBlockStyles, resolveBlocksForViewport, resolveElementStyles, buildRootStyleCss, buildElementStyleCss } from '../../resources/js/Builder/styleSystem.ts';

test('desktop, tablet, mobile resolve in the same cascade as published CSS', () => {
    const styles = { fontSize: '40px', color: 'red', responsive: { tablet: { fontSize: '30px', color: 'blue' }, mobile: { fontSize: '20px' } } };
    assert.equal(resolveBlockStyles(styles, 'desktop').fontSize, '40px');
    assert.equal(resolveBlockStyles(styles, 'tablet').fontSize, '30px');
    assert.equal(resolveBlockStyles(styles, 'mobile').fontSize, '20px');
    assert.equal(resolveBlockStyles(styles, 'mobile').color, 'blue');
    assert.equal(styles.fontSize, '40px');
});

test('inner elements and nested blocks inherit tablet styles on mobile', () => {
    const styles = { elements: { title: { color: 'red', responsive: { tablet: { color: 'blue', fontSize: '30px' }, mobile: { fontSize: '20px' } } } } };
    assert.equal(resolveElementStyles(styles, 'title', 'mobile').color, 'blue');
    assert.equal(resolveElementStyles(styles, 'title', 'mobile').fontSize, '20px');
    const [parent] = resolveBlocksForViewport([{ id: 'parent', type: 'ContainerBlock', props: {}, children: [{ id: 'child', type: 'HeadingBlock', props: {}, styles: { responsive: { tablet: { color: 'blue' } } } }] }], 'mobile');
    assert.equal(parent.children[0].styles.color, 'blue');
});

test('preview root and inner styles are scoped and reject unsafe CSS', () => {
    const block = { id: 'a', type: 'HeadingBlock', props: {}, styles: { color: '#123456', width: '60%', background: 'url(https://evil.test/x)' } };
    const css = buildRootStyleCss(block);
    assert.match(css, /data-lc-block-scope="lc-scope-a"/);
    assert.match(css, /color: #123456 !important/);
    assert.doesNotMatch(css, /url\(|width: 60%/);
    const inner = buildElementStyleCss('a', { elements: { title: { responsive: { tablet: { color: 'blue' } } } } }, 'mobile');
    assert.match(inner, /color: blue !important/);
});
