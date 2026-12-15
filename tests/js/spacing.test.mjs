import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spacingInputValue, spacingUnit, formatSpacingValue, expandSpacingShorthand, spacingForViewport } from '../../resources/js/Builder/components/controls/spacing.ts';

test('detects uniform, mixed, and nonstandard existing units', () => {
    assert.equal(spacingUnit(['1rem', '2rem', '', '0rem'], 'px'), 'rem');
    assert.equal(spacingUnit(['12px', '2rem', '', ''], 'px'), 'mixed');
    assert.equal(spacingUnit(['2vw', '', '', ''], 'px'), 'vw');
    assert.equal(spacingUnit(['', '', '', ''], 'px'), 'px');
});

test('preserves keywords and CSS expressions and formats numeric input', () => {
    assert.equal(spacingInputValue('1.5rem'), '1.5');
    assert.equal(spacingInputValue('auto'), 'auto');
    assert.equal(spacingInputValue('calc(100% - 10px)'), 'calc(100% - 10px)');
    assert.equal(formatSpacingValue('-2.5', 'rem'), '-2.5rem');
    assert.equal(formatSpacingValue('auto', 'px'), 'auto');
    assert.equal(formatSpacingValue('calc(100% - 10px)', 'px'), 'calc(100% - 10px)');
    assert.equal(formatSpacingValue('', 'px'), '');
});


test('expands common shorthand without losing unchanged sides or splitting CSS functions', () => {
    assert.deepEqual(expandSpacingShorthand('12px'), ['12px', '12px', '12px', '12px']);
    assert.deepEqual(expandSpacingShorthand('10px 20px 30px'), ['10px', '20px', '30px', '20px']);
    assert.deepEqual(expandSpacingShorthand('calc(100% - 10px) 2rem'), ['calc(100% - 10px)', '2rem', 'calc(100% - 10px)', '2rem']);
    assert.deepEqual(spacingForViewport({ padding: '10px 20px', paddingRight: '5px' }, 'padding', 'desktop'), ['10px', '5px', '10px', '20px']);
    assert.equal(expandSpacingShorthand('var(--spacing)'), null);
    assert.equal(expandSpacingShorthand('calc(20px'), null);
});


test('device shorthand resets inherited longhands in the same cascade as CSS', () => {
    const styles = { padding: '1px 2px', paddingTop: '9px', responsive: { tablet: { padding: '12px 24px' }, mobile: { paddingLeft: '8px' } } };
    assert.deepEqual(spacingForViewport(styles, 'padding', 'desktop'), ['9px', '2px', '1px', '2px']);
    assert.deepEqual(spacingForViewport(styles, 'padding', 'tablet'), ['12px', '24px', '12px', '24px']);
    assert.deepEqual(spacingForViewport(styles, 'padding', 'mobile'), ['12px', '24px', '12px', '8px']);
});
