<?php

declare(strict_types=1);

use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class);

test('ordered custom fields validate and snapshot values with labels', function () {
    $fields = [...CheckoutFieldDefinitions::defaults(),
        ['id' => 'size', 'type' => 'select', 'label' => 'Size', 'required' => true, 'options' => ['Small', 'Large']],
        ['id' => 'gift', 'type' => 'checkbox', 'label' => 'Gift wrap', 'required' => false],
    ];
    $snapshot = CheckoutFieldDefinitions::validateValues($fields, ['size' => 'Large', 'gift' => '1']);
    expect($snapshot)->toBe([
        ['id' => 'size', 'label' => 'Size', 'type' => 'select', 'value' => 'Large'],
        ['id' => 'gift', 'label' => 'Gift wrap', 'type' => 'checkbox', 'value' => true],
    ]);
});

test('definitions cannot remove or weaken the mandatory built-in fields', function () {
    $fields = CheckoutFieldDefinitions::defaults();
    $fields[0]['required'] = false;
    expect(fn () => CheckoutFieldDefinitions::validate($fields))->toThrow(ValidationException::class);
    expect(fn () => CheckoutFieldDefinitions::validate(array_slice($fields, 1)))->toThrow(ValidationException::class);
});

test('values must conform to server defined fields and allowed choices', function () {
    $fields = [...CheckoutFieldDefinitions::defaults(),
        ['id' => 'size', 'type' => 'select', 'label' => 'Size', 'required' => true, 'options' => ['Small', 'Large']],
    ];
    expect(fn () => CheckoutFieldDefinitions::validateValues($fields, ['size' => 'Other']))->toThrow(ValidationException::class);
    expect(fn () => CheckoutFieldDefinitions::validateValues($fields, ['size' => 'Small', 'unknown' => 'value']))->toThrow(ValidationException::class);
    expect(fn () => CheckoutFieldDefinitions::validateValues($fields, []))->toThrow(ValidationException::class);
});

test('different dropdowns may reuse choices but each dropdown must not repeat an option', function () {
    $first = ['id' => 'size_one', 'type' => 'select', 'label' => 'First size', 'required' => false, 'options' => ['Small', 'Large']];
    $second = ['id' => 'size_two', 'type' => 'select', 'label' => 'Second size', 'required' => false, 'options' => ['Small', 'Large']];
    expect(CheckoutFieldDefinitions::validate([...CheckoutFieldDefinitions::defaults(), $first, $second]))->toHaveCount(5);
    $second['options'] = ['Small', 'Small'];
    expect(fn () => CheckoutFieldDefinitions::validate([...CheckoutFieldDefinitions::defaults(), $first, $second]))->toThrow(ValidationException::class);
});
