<?php

declare(strict_types=1);

namespace App\Modules\Shipping\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class UpdateShippingMethodRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->canManageShippingAndPayments() ?? false;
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

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'zone_code' => ['nullable', 'string', 'in:inside_dhaka,sub_dhaka,outside_dhaka,all'],
            'shipping_zone_id' => ['nullable', 'integer', 'exists:shipping_zones,id'],
            'rate' => ['required', 'numeric', 'min:0'],
            'delivery_time' => ['nullable', 'string', 'max:100'],
            'is_active' => ['boolean'],
            'is_default' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
