<?php

declare(strict_types=1);

namespace App\Modules\Orders\Requests;

use App\Modules\Orders\Models\Order;
use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class UpdateOrderPaymentStatusRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->can('updatePayment', Order::class) ?? false;
    }

    /** @return array<string, string|array<string, string>> */
    public function messages(): array
    {
        return $this->adminValidationMessages();
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return $this->adminValidationAttributes();
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'payment_status' => ['required', 'string', 'in:paid,unpaid'],
        ];
    }
}
