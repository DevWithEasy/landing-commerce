<?php

declare(strict_types=1);

namespace App\Modules\Ai\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class GenerateDesignRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return $this->user()?->canManageLandingPages() ?? false;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'mode' => ['sometimes', 'string', 'in:html,blocks'],
            'prompt' => ['required', 'string', 'min:5', 'max:2000'],
            'landing_page_id' => ['required', 'integer', 'exists:landing_pages,id'],
            'reference_image' => ['nullable', 'file', 'mimes:jpeg,jpg,png,webp', 'max:4096'],
            'current_design' => ['nullable', 'array'],
            'current_design.html' => ['nullable', 'string', 'max:90000'],
            'current_design.css' => ['nullable', 'string', 'max:45000'],
            'current_design.blocks' => ['nullable', 'array', 'max:100'],
        ];
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        return $this->usesBengaliAdminLanguage() ? [
            'mode' => 'ডিজাইনের ধরন', 'prompt' => 'ডিজাইনের নির্দেশনা',
            'landing_page_id' => 'ল্যান্ডিং পেজ', 'reference_image' => 'নমুনা ছবি',
            'current_design' => 'বিদ্যমান ডিজাইন',
        ] : [];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('prompt'))) {
            $this->merge(['prompt' => trim($this->input('prompt'))]);
        }

        $currentDesign = $this->input('current_design');
        if (is_string($currentDesign) && $currentDesign !== '' && strlen($currentDesign) <= 140_000) {
            $decoded = json_decode($currentDesign, true);
            if (is_array($decoded)) {
                $this->merge(['current_design' => $decoded]);
            }
        }
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        if ($this->usesBengaliAdminLanguage()) {
            return [...$this->adminValidationMessages(),
                'prompt.required' => 'কেমন ডিজাইন চান তা লিখুন।',
                'prompt.min' => 'ডিজাইনের নির্দেশনা আরেকটু বিস্তারিত লিখুন।',
                'prompt.max' => 'ডিজাইনের নির্দেশনা সর্বোচ্চ ২,০০০ অক্ষরের হতে হবে।',
                'landing_page_id.required' => 'ডিজাইন তৈরির আগে একটি ল্যান্ডিং পেজ খুলুন।',
                'landing_page_id.exists' => 'নির্বাচিত ল্যান্ডিং পেজ পাওয়া যায়নি।',
                'reference_image.file' => 'নমুনা ছবিটি বৈধ ফাইল হতে হবে।',
                'reference_image.mimes' => 'শুধু JPEG, PNG ও WebP নমুনা ছবি সমর্থিত।',
                'reference_image.max' => 'নমুনা ছবির আকার সর্বোচ্চ ৪ MB হতে হবে।',
            ];
        }

        return [
            'prompt.required' => 'Describe the design you want to generate.',
            'prompt.min' => 'Please write a slightly more detailed design prompt.',
            'prompt.max' => 'The design prompt may not be longer than 2,000 characters.',
            'landing_page_id.required' => 'Open a landing page before generating a design.',
            'landing_page_id.exists' => 'The selected landing page could not be found.',
            'reference_image.file' => 'The reference image must be a valid image file.',
            'reference_image.mimes' => 'Only JPEG, PNG, and WebP reference images are supported.',
            'reference_image.max' => 'Reference image size must not exceed 4 MB.',
        ];
    }
}
