<?php

declare(strict_types=1);

namespace App\Modules\Media\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class DeleteMediaRequest extends FormRequest
{
    use AdminValidationLanguage;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->canManageMedia() ?? false;
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return $this->adminValidationAttributes();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<mixed>>
     */
    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*' => ['required', 'string', 'regex:/^((product|library):\d+|combo:\d+:\d+)$/'],
        ];
    }

    /**
     * @return array<string, string|array<string, string>>
     */
    public function messages(): array
    {
        return $this->usesBengaliAdminLanguage() ? array_merge($this->adminValidationMessages(), [
            'items.required' => 'মুছে ফেলার জন্য অন্তত একটি ছবি বাছুন।',
            'items.*.regex' => 'এক বা একাধিক নির্বাচিত ছবি বৈধ নয়।',
        ]) : [
            'items.required' => 'Please select at least one image to delete.',
            'items.*.regex' => 'One or more selected images are invalid.',
        ];
    }
}
