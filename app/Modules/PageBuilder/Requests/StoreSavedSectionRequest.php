<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class StoreSavedSectionRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->canManageLandingPages() ?? false;
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return $this->adminValidationMessages();
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return $this->usesBengaliAdminLanguage() ? ['name' => 'সেকশনের নাম', 'block' => 'সেকশন'] : [];
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            // The block itself is checked by PageAstValidator, like any saved page.
            'block' => ['required', 'array'],
        ];
    }
}
