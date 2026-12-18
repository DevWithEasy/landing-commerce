<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Rules;

use App\Modules\Checkout\Services\FraudShieldService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

class CheckoutPhoneRule implements ValidationRule
{
    public function __construct(
        protected ?FraudShieldService $fraudShield = null
    ) {
        $this->fraudShield = $fraudShield ?? app(FraudShieldService::class);
    }

    /**
     * Run the validation rule.
     *
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! $this->fraudShield->isValidPhone($value)) {
            $fail($this->fraudShield->phoneValidationErrorMessage());
        }
    }
}
