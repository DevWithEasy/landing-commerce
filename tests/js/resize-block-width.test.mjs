import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resizedWidthPercent, setDeviceBlockWidth } from '../../resources/js/Builder/resizeBlockWidth.ts';

test('resizing respects preview scaling, parent width, alignment and bounds', () => {
    assert.equal(resizedWidthPercent(50, 50, 1000, 0.5), 60);
    assert.equal(resizedWidthPercent(50, 50, 1000, 0.5, 'center'), 70);
    assert.equal(resizedWidthPercent(50, -1000, 1000, 1), 1);
    assert.equal(resizedWidthPercent(50, 1000, 1000, 1), 100);
    assert.equal(resizedWidthPercent(50, 100, 0, 1), 50);
});

test('device width updates do not destroy existing styles or other breakpoints', () => {
    const styles = { width: '80%', color: 'red', elements: { title: { color: 'blue' } }, responsive: { tablet: { color: 'green', width: '70%' }, mobile: { paddingTop: '5px' } } };
    const mobile = setDeviceBlockWidth(styles, 'mobile', '45%');
    assert.equal(mobile.width, '80%');
    assert.deepEqual(mobile.responsive.mobile, { paddingTop: '5px', width: '45%' });
    assert.deepEqual(mobile.responsive.tablet, styles.responsive.tablet);
    assert.deepEqual(mobile.elements, styles.elements);
    assert.equal(styles.responsive.mobile.width, undefined);
    const desktop = setDeviceBlockWidth(styles, 'desktop', '30%');
    assert.equal(desktop.width, '30%');
    assert.deepEqual(desktop.responsive, styles.responsive);
});
