<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class StoreSliderRequest extends FormRequest
{
    use AdminValidationLanguage;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->canManageAppearance() ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<mixed>>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'image' => ['required_without:image_path', 'nullable', 'file', 'mimes:jpeg,png,webp', 'max:10240'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'mobile_image' => ['nullable', 'file', 'mimes:jpeg,png,webp', 'max:10240'],
            'mobile_image_path' => ['nullable', 'string', 'max:500'],
            'link_url' => ['nullable', 'string', 'max:2048'],
            'button_text' => ['nullable', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
    public function messages(): array
    {
        return $this->adminValidationMessages();
    }

    public function attributes(): array
    {
        return $this->usesBengaliAdminLanguage() ? ['title' => 'শিরোনাম', 'image' => 'ছবি', 'mobile_image' => 'মোবাইলের ছবি', 'sort_order' => 'সাজানোর ক্রম'] : [];
    }

}
