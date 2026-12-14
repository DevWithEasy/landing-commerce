<?php

declare(strict_types=1);

use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\Checkout\Support\CheckoutFormToken;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

uses(TestCase::class);

test('checkout form token round trips the server selected fields and context', function () {
    $fields = CheckoutFieldDefinitions::defaults();
    $token = CheckoutFormToken::issue($fields, 42, 'blk_checkout');
    expect(CheckoutFormToken::verify($token))->toBe([
        'fields' => $fields, 'landing_page_id' => 42, 'block_id' => 'blk_checkout',
    ]);
});

test('checkout form tokens reject tampering and expire', function () {
    $token = CheckoutFormToken::issue(CheckoutFieldDefinitions::defaults(), null, null);
    expect(fn () => CheckoutFormToken::verify($token.'x'))->toThrow(ValidationException::class);
    $this->travel(25)->hours();
    expect(fn () => CheckoutFormToken::verify($token))->toThrow(ValidationException::class);
});
