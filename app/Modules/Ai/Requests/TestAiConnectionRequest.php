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
            'api_key' => ['nullable', 'string', 'max:2048'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $apiKey = $this->input('api_key');

        if (is_string($apiKey)) {
            $trimmed = trim($apiKey);
            if ($trimmed === '' || $trimmed === SettingsService::SECRET_MASK || preg_match('/^[•]+$/u', $trimmed) === 1) {
                $this->merge(['api_key' => null]);
            } else {
                $cleaned = trim((string) preg_replace('/^[•]+|[•]+$/u', '', $trimmed));
                $this->merge(['api_key' => $cleaned !== '' ? $cleaned : null]);
            }
        }
    }
}
