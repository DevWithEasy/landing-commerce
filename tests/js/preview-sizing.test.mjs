import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_DESIGN_WIDTHS, PREVIEW_WIDTH_LIMITS, clampPreviewWidth, previewScale } from '../../resources/js/Builder/previewSizing.ts';

test('device widths follow the published breakpoint boundaries', () => {
    assert.equal(clampPreviewWidth('mobile', 768), 767);
    assert.equal(clampPreviewWidth('tablet', 767), 768);
    assert.equal(clampPreviewWidth('tablet', 1025), 1024);
    assert.equal(clampPreviewWidth('desktop', 1024), 1025);
    for (const mode of ['mobile', 'tablet', 'desktop']) {
        assert.equal(clampPreviewWidth(mode, NaN), DEVICE_DESIGN_WIDTHS[mode]);
        assert.ok(DEVICE_DESIGN_WIDTHS[mode] >= PREVIEW_WIDTH_LIMITS[mode].min);
        assert.ok(DEVICE_DESIGN_WIDTHS[mode] <= PREVIEW_WIDTH_LIMITS[mode].max);
    }
});

test('fit scales the preview without changing its design width; 100% never scales', () => {
    assert.equal(previewScale(720, 1440, true), 0.5);
    assert.equal(previewScale(1000, 390, true), 1);
    assert.equal(previewScale(300, 390, false), 1);
    assert.equal(previewScale(0, 390, true), 1);
});
