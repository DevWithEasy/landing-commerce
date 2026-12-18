<?php

declare(strict_types=1);

namespace App\Modules\Settings\Requests;

use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    use AdminValidationLanguage;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null && $this->user()->canManageSettings();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            // Courier
            'courier_default' => ['nullable', 'string', 'in:mock,steadfast,pathao,redx'],
            'steadfast_api_key' => ['nullable', 'string', 'max:2048'],
            'steadfast_secret_key' => ['nullable', 'string', 'max:2048'],
            'steadfast_base_url' => ['nullable', 'string', 'url', 'max:255'],

            'pathao_client_id' => ['nullable', 'string', 'max:2048'],
            'pathao_client_secret' => ['nullable', 'string', 'max:2048'],
            'pathao_username' => ['nullable', 'string', 'max:255'],
            'pathao_password' => ['nullable', 'string', 'max:2048'],
            'pathao_store_id' => ['nullable', 'string', 'max:100'],
            'pathao_base_url' => ['nullable', 'string', 'url', 'max:255'],

            'redx_api_token' => ['nullable', 'string', 'max:2048'],
            'redx_base_url' => ['nullable', 'string', 'url', 'max:255'],

            // SMS
            'sms_default' => ['nullable', 'string', 'in:mock,greenweb,ssl_wireless,smspoh'],
            'greenweb_token' => ['nullable', 'string', 'max:2048'],
            'greenweb_base_url' => ['nullable', 'string', 'url', 'max:255'],

            'ssl_wireless_api_token' => ['nullable', 'string', 'max:2048'],
            'ssl_wireless_sid' => ['nullable', 'string', 'max:255'],
            'ssl_wireless_base_url' => ['nullable', 'string', 'url', 'max:255'],

            'smspoh_token' => ['nullable', 'string', 'max:2048'],
            'smspoh_sender_id' => ['nullable', 'string', 'max:50'],
            'smspoh_base_url' => ['nullable', 'string', 'url', 'max:255'],

            // Store Info
            'store_name' => ['nullable', 'string', 'max:100'],
            'store_phone' => ['nullable', 'string', 'max:50'],
            'store_whatsapp' => ['nullable', 'string', 'max:50'],
            'store_language' => ['nullable', 'string', 'in:en,bn'],
            'store_language_switcher' => ['nullable', 'boolean'],

            // Customer-owned AI Design Generator
            'ai_gemini_api_key' => ['nullable', 'string', 'max:2048'],
            'ai_enabled' => ['nullable', 'boolean'],

            // Fraud Shield & Protection Rules
            'fraud_phone_validation_enabled' => ['nullable', 'boolean'],
            'fraud_phone_validation_mode' => ['nullable', 'string', 'in:bd_mobile,international'],
            'fraud_block_phones_enabled' => ['nullable', 'boolean'],
            'fraud_blocked_phones' => ['nullable', 'string', 'max:20000'],
            'fraud_block_emails_enabled' => ['nullable', 'boolean'],
            'fraud_blocked_emails' => ['nullable', 'string', 'max:20000'],
            'fraud_block_ips_enabled' => ['nullable', 'boolean'],
            'fraud_blocked_ips' => ['nullable', 'string', 'max:20000'],
            'fraud_restrict_multiple_orders' => ['nullable', 'boolean'],
            'fraud_multiple_orders_hours' => ['nullable', 'integer', 'min:1', 'max:168'],
            'fraud_multiple_orders_limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'fraud_error_contact_phone' => ['nullable', 'string', 'max:30'],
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
