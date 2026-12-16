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

test('responsive shorthand and longhands keep published media-query declaration order', () => {
    const styles = { padding: '1px', paddingTop: '12px', marginTop: '9px', responsive: { tablet: { padding: '4px', margin: '3px 5px' }, mobile: { paddingTop: '7px' } }, elements: { title: { paddingTop: '20px', responsive: { tablet: { padding: '2px' }, mobile: { paddingLeft: '6px' } } } } };
    const mobile = resolveBlockStyles(styles, 'mobile');
    assert.equal(mobile.padding, '4px'); assert.equal(mobile.paddingTop, '7px'); assert.equal(mobile.marginTop, undefined);
    const css = buildRootStyleCss({ id: 'x', type: 'HeadingBlock', props: {}, styles: mobile });
    assert.ok(css.indexOf('padding: 4px') < css.indexOf('padding-top: 7px'));
    const inner = buildElementStyleCss('x', mobile, 'mobile');
    assert.doesNotMatch(inner, /padding-top: 20px/); assert.match(inner, /padding: 2px/); assert.match(inner, /padding-left: 6px/);
});


test('responsive spacing handles accepted kebab-case and camel-case aliases', () => {
    const styles = { 'padding-top': '20px', padding: '1px', responsive: { tablet: { padding: '4px' }, mobile: { paddingTop: '7px' } } };
    const css = buildRootStyleCss({ id: 'alias', type: 'HeadingBlock', props: {}, styles: resolveBlockStyles(styles, 'mobile') });
    assert.doesNotMatch(css, /padding-top: 20px/);
    assert.ok(css.indexOf('padding: 4px') < css.indexOf('padding-top: 7px'));
});
