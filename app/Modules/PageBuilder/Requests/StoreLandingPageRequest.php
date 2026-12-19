<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Requests;

use App\Modules\PageBuilder\Controllers\PublicLandingPageController;
use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLandingPageRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->canManageLandingPages() ?? false;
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

        return $this->usesBengaliAdminLanguage() ? [...$attributes,
            'title' => 'পেজের শিরোনাম', 'slug' => 'URL স্লাগ', 'product_id' => 'সংযুক্ত পণ্য', 'product_ids' => 'সংযুক্ত পণ্যসমূহ',
            'template_blocks' => 'টেমপ্লেটের ব্লক',
            'meta_seo' => 'SEO তথ্য', 'meta_seo.title' => 'মেটা শিরোনাম',
            'meta_seo.description' => 'মেটা বিবরণ', 'meta_seo.keywords' => 'মেটা কীওয়ার্ড',
            'settings' => 'পেজের সেটিংস', 'settings.primaryColor' => 'থিমের প্রধান রঙ',
            'settings.fontFamily' => 'ফন্ট ফ্যামিলি', 'settings.containerMaxWidth' => 'কনটেইনারের সর্বোচ্চ প্রস্থ',
        ] : $attributes;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => [
                'required',
                'string',
                'max:100',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/i',
                Rule::unique('landing_pages', 'slug'),
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $slug = strtolower(trim((string) $value));
                    if (str_starts_with($slug, '.') || in_array($slug, PublicLandingPageController::RESERVED_SLUGS, true)) {
                        $fail($this->usesBengaliAdminLanguage()
                            ? 'নির্বাচিত URL স্লাগটি সিস্টেমের জন্য সংরক্ষিত।'
                            : 'The selected URL slug is reserved by the system.');
                    }
                },
            ],
            'product_id' => ['nullable', 'exists:products,id'],
            'product_ids' => ['nullable', 'array', 'max:100'],
            'product_ids.*' => ['integer', 'min:1', 'distinct', 'exists:products,id'],
            'status' => ['nullable', 'in:draft,published'],
            'is_default' => ['nullable', 'boolean'],
            'meta_seo' => ['nullable', 'array'],
            'meta_seo.title' => ['nullable', 'string', 'max:255'],
            'meta_seo.description' => ['nullable', 'string', 'max:500'],
            'meta_seo.keywords' => ['nullable', 'string', 'max:255'],
            'settings' => ['nullable', 'array'],
            'settings.primaryColor' => ['nullable', 'string', 'max:50'],
            'settings.primaryColorSource' => ['nullable', 'string', 'in:theme,custom'],
            'settings.fontFamily' => ['nullable', 'string', 'max:120'],
            'settings.containerMaxWidth' => ['nullable', 'string', 'max:50'],
            'template_blocks' => ['nullable', 'array', 'max:100'],
            'template_blocks.*' => ['array'],
        ];
    }
}
