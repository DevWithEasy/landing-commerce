<?php

declare(strict_types=1);

namespace App\Modules\Sms\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SendOrderSmsRequest extends FormRequest
{
    use AdminValidationLanguage;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null && $this->user()->canManageOrders();
    }

    /** @return array<string, string|array<string, string>> */
    public function messages(): array
    {
        return $this->adminValidationMessages();
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        $attributes = $this->adminValidationAttributes();

        return $this->usesBengaliAdminLanguage()
            ? [...$attributes, 'driver' => 'SMS গেটওয়ে', 'template' => 'SMS টেমপ্লেট', 'message' => 'SMS বার্তা']
            : $attributes;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'template' => ['nullable', 'string'],
            'message' => ['nullable', 'string', 'max:500'],
            'driver' => ['nullable', 'string', 'in:mock,greenweb,ssl_wireless,smspoh'],
        ];
    }

    /**
     * Configure the validator instance.
     *
     * @param  Validator  $validator
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $template = $this->input('template');
            $message = $this->input('message');

            if ((empty($template) || $template === 'custom') && empty(trim((string) $message))) {
                $validator->errors()->add('message', $this->usesBengaliAdminLanguage()
                    ? 'কাস্টম টেমপ্লেট ব্যবহারের জন্য SMS বার্তা লিখতে হবে।'
                    : 'Custom SMS message content is required when using custom template.');
            }
        });
    }
}
