<?php

declare(strict_types=1);

namespace App\Modules\Ai\Requests;

use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Http\FormRequest;

class TestAiConnectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->canManageSettings() ?? false;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'api_key' => ['nullable', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $apiKey = $this->input('api_key');

        if (is_string($apiKey) && (
            $apiKey === SettingsService::SECRET_MASK
            || str_starts_with($apiKey, '••••')
        )) {
            $this->merge(['api_key' => null]);
        }

        if (is_string($this->input('api_key'))) {
            $this->merge(['api_key' => trim($this->input('api_key'))]);
        }
    }
}
