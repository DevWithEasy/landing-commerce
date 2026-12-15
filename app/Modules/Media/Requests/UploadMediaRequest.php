<?php

declare(strict_types=1);

namespace App\Modules\Media\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class UploadMediaRequest extends FormRequest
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
            'images' => ['required', 'array', 'min:1', 'max:20'],
            'images.*' => ['required', 'file', 'mimes:jpeg,png,webp', 'max:10240'],
        ];
    }

    /**
     * @return array<string, string|array<string, string>>
     */
    public function messages(): array
    {
        return $this->usesBengaliAdminLanguage() ? array_merge($this->adminValidationMessages(), [
            'images.required' => 'আপলোডের জন্য অন্তত একটি ছবি বাছুন।',
            'images.max' => 'একবারে সর্বোচ্চ ২০টি ছবি আপলোড করা যাবে।',
            'images.*.mimes' => 'শুধু JPEG, PNG ও WebP ছবি আপলোড করা যাবে।',
            'images.*.max' => 'প্রতিটি ছবি সর্বোচ্চ ১০ MB হতে পারবে।',
        ]) : [
            'images.required' => 'Please choose at least one image to upload.',
            'images.max' => 'You can upload up to 20 images at a time.',
            'images.*.mimes' => 'Only JPEG, PNG, and WebP images are allowed.',
            'images.*.max' => 'Each image may not be larger than 10 MB.',
        ];
    }
}
