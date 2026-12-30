<?php

declare(strict_types=1);

namespace App\Modules\Settings\Services;

use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Settings\Models\Setting;
use App\Modules\Settings\Support\HeaderFooterConfig;
use App\Modules\Settings\Support\StorefrontCustomizerConfig;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SettingsService
{
    public const SECRET_MASK = '••••••••';

    /** @var array<string, ?string>|null */
    private ?array $memoryCache = null;

    /** @var array<string, string> Request-only values that win over stored settings and are never saved. */
    private array $previewValues = [];

    /**
     * Customer-facing storefront color tokens and their Velure defaults.
     * Keys must stay in sync with the `--color-*` tokens in resources/css/app.css.
     *
     * @var array<string, string>
     */
    public const STOREFRONT_COLOR_DEFAULTS = [
        'page' => '#faf7f2',
        'surface' => '#ffffff',
        'soft' => '#f3ede4',
        'line' => '#e7e5e4',
        'brand' => '#0b3b2e',
        'brand-hover' => '#082b21',
        'heading' => '#0b3b2e',
        'ink' => '#1c1917',
        'body' => '#57534e',
        'muted' => '#78716c',
        'cta' => '#f96d16',
        'cta-hover' => '#ea580c',
        'cta-text' => '#ffffff',
        'highlight' => '#f96d16',
        'price' => '#ea580c',
        'sale' => '#f96d16',
        'header' => '#ffffff',
        'footer' => '#0b3b2e',
        'footer-text' => '#d1fae5',
    ];

    protected const HEX_COLOR_PATTERN = '/^#[0-9a-fA-F]{6}$/';

    /**
     * Known sensitive keys that must always be encrypted in the database
     * and masked in UI / API representations.
     *
     * @var list<string>
     */
    protected static array $secretKeys = [
        'courier.steadfast.api_key',
        'courier.steadfast.secret_key',
        'courier.pathao.client_id',
        'courier.pathao.client_secret',
        'courier.pathao.username',
        'courier.pathao.password',
        'courier.redx.api_token',
        'sms.greenweb.token',
        'sms.ssl_wireless.api_token',
        'sms.ssl_wireless.sid',
        'sms.smspoh.token',
        'ai.gemini.api_key',
    ];

    /**
     * Mapping from database setting keys to runtime config paths.
     *
     * @var array<string, string>
     */
    protected static array $configKeyMap = [
        'courier.default' => 'courier.default',
        'courier.steadfast.api_key' => 'courier.drivers.steadfast.api_key',
        'courier.steadfast.secret_key' => 'courier.drivers.steadfast.secret_key',
        'courier.steadfast.base_url' => 'courier.drivers.steadfast.base_url',
        'courier.pathao.client_id' => 'courier.drivers.pathao.client_id',
        'courier.pathao.client_secret' => 'courier.drivers.pathao.client_secret',
        'courier.pathao.username' => 'courier.drivers.pathao.username',
        'courier.pathao.password' => 'courier.drivers.pathao.password',
        'courier.pathao.store_id' => 'courier.drivers.pathao.store_id',
        'courier.pathao.base_url' => 'courier.drivers.pathao.base_url',
        'courier.redx.api_token' => 'courier.drivers.redx.api_token',
        'courier.redx.base_url' => 'courier.drivers.redx.base_url',
        'sms.default' => 'sms.default',
        'sms.greenweb.token' => 'sms.drivers.greenweb.token',
        'sms.greenweb.base_url' => 'sms.drivers.greenweb.base_url',
        'sms.ssl_wireless.api_token' => 'sms.drivers.ssl_wireless.api_token',
        'sms.ssl_wireless.sid' => 'sms.drivers.ssl_wireless.sid',
        'sms.ssl_wireless.base_url' => 'sms.drivers.ssl_wireless.base_url',
        'sms.smspoh.token' => 'sms.drivers.smspoh.token',
        'sms.smspoh.sender_id' => 'sms.drivers.smspoh.sender_id',
        'sms.smspoh.base_url' => 'sms.drivers.smspoh.base_url',
        'store.name' => 'app.name',
        'store.whatsapp' => 'services.whatsapp.merchant_phone',
    ];

    /** @return array<string, mixed> */
    public function getHeaderConfig(): array
    {
        $raw = $this->get('storefront.header_config');
        $decoded = is_string($raw) ? json_decode($raw, true) : null;

        return HeaderFooterConfig::sanitizeHeaderConfig(is_array($decoded) ? $decoded : [], $this);
    }

    /** @return array<string, mixed> */
    public function getFooterConfig(): array
    {
        $raw = $this->get('storefront.footer_config');
        $decoded = is_string($raw) ? json_decode($raw, true) : null;

        return HeaderFooterConfig::sanitizeFooterConfig(is_array($decoded) ? $decoded : [], $this);
    }

    /** @return array<string, mixed> */
    public function getProductCardConfig(): array
    {
        $raw = $this->get('storefront.product_card_config');
        $decoded = is_string($raw) ? json_decode($raw, true) : null;

        return StorefrontCustomizerConfig::sanitizeProductCardConfig(is_array($decoded) ? $decoded : [], $this);
    }

    /** @return array<string, mixed> */
    public function getHomepageConfig(): array
    {
        $raw = $this->get('storefront.homepage_config');
        $decoded = is_string($raw) ? json_decode($raw, true) : null;

        return is_array($decoded) ? StorefrontCustomizerConfig::sanitizeHomepageConfig($decoded) : $this->getDefaultHomepageConfig();
    }

    /** Editor defaults respect the existing homepage switches until a custom config is saved. @return array<string, mixed> */
    public function getDefaultHomepageConfig(): array
    {
        $defaults = StorefrontCustomizerConfig::defaultHomepageConfig();
        $legacy = [
            'hero_slider' => 'homepage.hero_slider_enabled',
            'categories' => 'homepage.categories_enabled',
            'new_arrivals' => 'homepage.new_arrivals_enabled',
            'category_sections' => 'homepage.category_sections_enabled',
        ];
        foreach ($defaults['sections'] as &$section) {
            if (isset($legacy[$section['key']])) {
                $section['enabled'] = filter_var((string) $this->get($legacy[$section['key']], '1'), FILTER_VALIDATE_BOOLEAN);
            } elseif ($section['key'] === 'promo_banners') {
                $section['enabled'] = filter_var((string) $this->get('homepage.promo_banners.enabled', '1'), FILTER_VALIDATE_BOOLEAN);
            }
        }
        unset($section);

        return $defaults;
    }

    /** @return array<string, mixed> */
    public function getProductCheckoutConfig(): array
    {
        $raw = $this->get('storefront.product_checkout_config');
        $decoded = is_string($raw) ? json_decode($raw, true) : null;

        return StorefrontCustomizerConfig::sanitizeProductCheckoutConfig(is_array($decoded) ? $decoded : [], $this);
    }

    /**
     * Determine if a setting key contains sensitive secrets.
     */
    public function isSecretKey(string $key): bool
    {
        return in_array($key, static::$secretKeys, true);
    }

    /** @param array<string, string> $values */
    public function usePreviewValues(array $values): void
    {
        $this->previewValues = $values;
    }

    public function flushMemoryCache(): void
    {
        $this->memoryCache = null;
    }

    /** @return array<string, ?string>|null */
    private function loadSettingsMap(): ?array
    {
        if ($this->memoryCache !== null) {
            return $this->memoryCache;
        }

        try {
            if (! Schema::hasTable('settings')) {
                return null;
            }

            $map = [];
            foreach (Setting::query()->get(['key', 'value', 'is_encrypted']) as $setting) {
                $map[$setting->key] = $setting->getDecryptedValue();
            }

            return $this->memoryCache = $map;
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Retrieve a setting value by key, with optional fallback to default or config.
     */
    public function get(string $key, mixed $default = null): mixed
    {
        if (isset($this->previewValues[$key])) {
            return $this->previewValues[$key];
        }

        $map = $this->loadSettingsMap();
        if ($map !== null && array_key_exists($key, $map)) {
            $val = $map[$key];
            if ($val !== null && $val !== '') {
                return $val;
            }
        }

        // Fall back to config if mapped
        if (isset(static::$configKeyMap[$key])) {
            $configVal = config(static::$configKeyMap[$key]);
            if ($configVal !== null && $configVal !== '') {
                return $configVal;
            }
        }

        return $default;
    }

    /**
     * Store or update a setting.
     */
    public function set(
        string $key,
        ?string $value,
        string $group = 'general',
        ?bool $isEncrypted = null,
        ?string $description = null
    ): Setting {
        $shouldEncrypt = $isEncrypted ?? $this->isSecretKey($key);

        $setting = Setting::query()->firstOrNew(['key' => $key]);
        $setting->group = $group;
        if ($description !== null) {
            $setting->description = $description;
        }
        $setting->setEncryptedValue($value, $shouldEncrypt);
        $setting->save();

        if ($this->memoryCache !== null) {
            $this->memoryCache[$key] = $value;
        }

        return $setting;
    }

    /**
     * Determine whether a setting has a non-empty configured value.
     */
    public function has(string $key): bool
    {
        $val = $this->get($key);

        return $val !== null && $val !== '';
    }

    /**
     * Remove a setting from storage.
     */
    public function forget(string $key): bool
    {
        if (! Schema::hasTable('settings')) {
            return false;
        }

        $deleted = (bool) Setting::query()->where('key', $key)->delete();
        $this->flushMemoryCache();

        return $deleted;
    }

    /**
     * Get masked dictionary of settings tailored for the Admin UI props.
     * Guarantees zero secret leakage into JSON/props.
     *
     * @return array<string, mixed>
     */
    public function getMaskedSettingsForUi(): array
    {
        $settings = [
            // Couriers
            'courier_default' => (string) $this->get('courier.default', config('courier.default', 'mock')),
            'steadfast_api_key' => $this->has('courier.steadfast.api_key') ? static::SECRET_MASK : '',
            'steadfast_api_key_configured' => $this->has('courier.steadfast.api_key'),
            'steadfast_secret_key' => $this->has('courier.steadfast.secret_key') ? static::SECRET_MASK : '',
            'steadfast_secret_key_configured' => $this->has('courier.steadfast.secret_key'),
            'steadfast_base_url' => (string) $this->get('courier.steadfast.base_url', config('courier.drivers.steadfast.base_url', 'https://portal.steadfast.com.bd/api/v1')),

            'pathao_client_id' => $this->has('courier.pathao.client_id') ? static::SECRET_MASK : '',
            'pathao_client_id_configured' => $this->has('courier.pathao.client_id'),
            'pathao_client_secret' => $this->has('courier.pathao.client_secret') ? static::SECRET_MASK : '',
            'pathao_client_secret_configured' => $this->has('courier.pathao.client_secret'),
            'pathao_username' => $this->has('courier.pathao.username') ? static::SECRET_MASK : '',
            'pathao_username_configured' => $this->has('courier.pathao.username'),
            'pathao_password' => $this->has('courier.pathao.password') ? static::SECRET_MASK : '',
            'pathao_password_configured' => $this->has('courier.pathao.password'),
            'pathao_store_id' => (string) $this->get('courier.pathao.store_id', config('courier.drivers.pathao.store_id', '')),
            'pathao_base_url' => (string) $this->get('courier.pathao.base_url', config('courier.drivers.pathao.base_url', 'https://api-hermes.pathao.com')),

            'redx_api_token' => $this->has('courier.redx.api_token') ? static::SECRET_MASK : '',
            'redx_api_token_configured' => $this->has('courier.redx.api_token'),
            'redx_base_url' => (string) $this->get('courier.redx.base_url', config('courier.drivers.redx.base_url', 'https://openapi.redx.com.bd/v1.0.0-sandbox')),

            // SMS Gateways
            'sms_default' => (string) $this->get('sms.default', config('sms.default', 'mock')),
            'greenweb_token' => $this->has('sms.greenweb.token') ? static::SECRET_MASK : '',
            'greenweb_token_configured' => $this->has('sms.greenweb.token'),
            'greenweb_base_url' => (string) $this->get('sms.greenweb.base_url', config('sms.drivers.greenweb.base_url', 'https://api.greenweb.com.bd/api.php')),

            'ssl_wireless_api_token' => $this->has('sms.ssl_wireless.api_token') ? static::SECRET_MASK : '',
            'ssl_wireless_api_token_configured' => $this->has('sms.ssl_wireless.api_token'),
            'ssl_wireless_sid' => $this->has('sms.ssl_wireless.sid') ? static::SECRET_MASK : '',
            'ssl_wireless_sid_configured' => $this->has('sms.ssl_wireless.sid'),
            'ssl_wireless_base_url' => (string) $this->get('sms.ssl_wireless.base_url', config('sms.drivers.ssl_wireless.base_url', 'https://smsplus.sslwireless.com/api/v3/send-sms')),

            'smspoh_token' => $this->has('sms.smspoh.token') ? static::SECRET_MASK : '',
            'smspoh_token_configured' => $this->has('sms.smspoh.token'),
            'smspoh_sender_id' => (string) $this->get('sms.smspoh.sender_id', config('sms.drivers.smspoh.sender_id', 'LandingCommerce')),
            'smspoh_base_url' => (string) $this->get('sms.smspoh.base_url', config('sms.drivers.smspoh.base_url', 'https://v3.smspoh.com/api/rest/send')),

            // Store Info
            'store_name' => (string) $this->get('store.name', config('app.name', 'Landing Commerce')),
            'store_phone' => (string) $this->get('store.phone', ''),
            'store_whatsapp' => (string) $this->get('store.whatsapp', config('services.whatsapp.merchant_phone', '')),
            'store_language' => $this->get('store.language', 'en') === 'bn' ? 'bn' : 'en',
            'store_language_switcher' => filter_var($this->get('store.language_switcher', false), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',

            // Customer-owned AI Design Generator
            'ai_gemini_api_key' => $this->has('ai.gemini.api_key') ? static::SECRET_MASK : '',
            'ai_gemini_api_key_configured' => $this->has('ai.gemini.api_key'),
            'ai_enabled' => filter_var($this->get('ai.gemini.enabled', true), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',

            // Fraud Shield & Protection Rules
            'fraud_phone_validation_enabled' => filter_var($this->get('fraud.phone_validation_enabled', true), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',
            'fraud_phone_validation_mode' => (string) $this->get('fraud.phone_validation_mode', 'bd_mobile'),
            'fraud_block_phones_enabled' => filter_var($this->get('fraud.block_phones_enabled', true), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',
            'fraud_blocked_phones' => app(FraudShieldService::class)->getBlockedPhonesText(),
            'fraud_block_emails_enabled' => filter_var($this->get('fraud.block_emails_enabled', false), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',
            'fraud_blocked_emails' => (string) $this->get('fraud.blocked_emails', ''),
            'fraud_block_ips_enabled' => filter_var($this->get('fraud.block_ips_enabled', false), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',
            'fraud_blocked_ips' => (string) $this->get('fraud.blocked_ips', ''),
            'fraud_restrict_multiple_orders' => filter_var($this->get('fraud.restrict_multiple_orders', true), FILTER_VALIDATE_BOOLEAN) ? '1' : '0',
            'fraud_multiple_orders_hours' => (string) $this->get('fraud.multiple_orders_hours', '24'),
            'fraud_multiple_orders_limit' => (string) $this->get('fraud.multiple_orders_limit', '1'),
            'fraud_error_contact_phone' => (string) $this->get('fraud.error_contact_phone', ''),
        ];

        return $settings;
    }

    /**
     * Batch update settings from validated request inputs.
     * Ignores masked placeholder values so existing secrets are preserved.
     *
     * @param  array<string, mixed>  $inputs
     */
    public function updateSettings(array $inputs): void
    {
        $fieldMap = [
            'courier_default' => ['key' => 'courier.default', 'group' => 'courier', 'secret' => false],
            'steadfast_api_key' => ['key' => 'courier.steadfast.api_key', 'group' => 'courier', 'secret' => true],
            'steadfast_secret_key' => ['key' => 'courier.steadfast.secret_key', 'group' => 'courier', 'secret' => true],
            'steadfast_base_url' => ['key' => 'courier.steadfast.base_url', 'group' => 'courier', 'secret' => false],

            'pathao_client_id' => ['key' => 'courier.pathao.client_id', 'group' => 'courier', 'secret' => true],
            'pathao_client_secret' => ['key' => 'courier.pathao.client_secret', 'group' => 'courier', 'secret' => true],
            'pathao_username' => ['key' => 'courier.pathao.username', 'group' => 'courier', 'secret' => true],
            'pathao_password' => ['key' => 'courier.pathao.password', 'group' => 'courier', 'secret' => true],
            'pathao_store_id' => ['key' => 'courier.pathao.store_id', 'group' => 'courier', 'secret' => false],
            'pathao_base_url' => ['key' => 'courier.pathao.base_url', 'group' => 'courier', 'secret' => false],

            'redx_api_token' => ['key' => 'courier.redx.api_token', 'group' => 'courier', 'secret' => true],
            'redx_base_url' => ['key' => 'courier.redx.base_url', 'group' => 'courier', 'secret' => false],

            'sms_default' => ['key' => 'sms.default', 'group' => 'sms', 'secret' => false],
            'greenweb_token' => ['key' => 'sms.greenweb.token', 'group' => 'sms', 'secret' => true],
            'greenweb_base_url' => ['key' => 'sms.greenweb.base_url', 'group' => 'sms', 'secret' => false],

            'ssl_wireless_api_token' => ['key' => 'sms.ssl_wireless.api_token', 'group' => 'sms', 'secret' => true],
            'ssl_wireless_sid' => ['key' => 'sms.ssl_wireless.sid', 'group' => 'sms', 'secret' => true],
            'ssl_wireless_base_url' => ['key' => 'sms.ssl_wireless.base_url', 'group' => 'sms', 'secret' => false],

            'smspoh_token' => ['key' => 'sms.smspoh.token', 'group' => 'sms', 'secret' => true],
            'smspoh_sender_id' => ['key' => 'sms.smspoh.sender_id', 'group' => 'sms', 'secret' => false],
            'smspoh_base_url' => ['key' => 'sms.smspoh.base_url', 'group' => 'sms', 'secret' => false],

            'store_name' => ['key' => 'store.name', 'group' => 'general', 'secret' => false],
            'store_phone' => ['key' => 'store.phone', 'group' => 'general', 'secret' => false],
            'store_whatsapp' => ['key' => 'store.whatsapp', 'group' => 'general', 'secret' => false],
            'store_language' => ['key' => 'store.language', 'group' => 'general', 'secret' => false],
            'store_language_switcher' => ['key' => 'store.language_switcher', 'group' => 'general', 'secret' => false],

            'ai_gemini_api_key' => ['key' => 'ai.gemini.api_key', 'group' => 'ai', 'secret' => true],
            'ai_enabled' => ['key' => 'ai.gemini.enabled', 'group' => 'ai', 'secret' => false],

            'fraud_phone_validation_enabled' => ['key' => 'fraud.phone_validation_enabled', 'group' => 'fraud', 'secret' => false],
            'fraud_phone_validation_mode' => ['key' => 'fraud.phone_validation_mode', 'group' => 'fraud', 'secret' => false],
            'fraud_block_phones_enabled' => ['key' => 'fraud.block_phones_enabled', 'group' => 'fraud', 'secret' => false],
            'fraud_block_emails_enabled' => ['key' => 'fraud.block_emails_enabled', 'group' => 'fraud', 'secret' => false],
            'fraud_blocked_emails' => ['key' => 'fraud.blocked_emails', 'group' => 'fraud', 'secret' => false],
            'fraud_block_ips_enabled' => ['key' => 'fraud.block_ips_enabled', 'group' => 'fraud', 'secret' => false],
            'fraud_blocked_ips' => ['key' => 'fraud.blocked_ips', 'group' => 'fraud', 'secret' => false],
            'fraud_restrict_multiple_orders' => ['key' => 'fraud.restrict_multiple_orders', 'group' => 'fraud', 'secret' => false],
            'fraud_multiple_orders_hours' => ['key' => 'fraud.multiple_orders_hours', 'group' => 'fraud', 'secret' => false],
            'fraud_multiple_orders_limit' => ['key' => 'fraud.multiple_orders_limit', 'group' => 'fraud', 'secret' => false],
            'fraud_error_contact_phone' => ['key' => 'fraud.error_contact_phone', 'group' => 'fraud', 'secret' => false],
        ];

        $booleanInputs = [
            'store_language_switcher',
            'ai_enabled',
            'fraud_phone_validation_enabled',
            'fraud_block_phones_enabled',
            'fraud_block_emails_enabled',
            'fraud_block_ips_enabled',
            'fraud_restrict_multiple_orders',
        ];

        /** @var FraudShieldService|null $fraudShield */
        $fraudShield = null;

        foreach ($fieldMap as $inputKey => $meta) {
            if (! array_key_exists($inputKey, $inputs)) {
                continue;
            }

            $rawValue = $inputs[$inputKey];
            $value = is_string($rawValue) ? trim($rawValue) : (string) $rawValue;
            $isSecret = (bool) $meta['secret'];

            if (in_array($inputKey, $booleanInputs, true)) {
                $value = filter_var($rawValue, FILTER_VALIDATE_BOOLEAN) ? '1' : '0';
            }

            if ($inputKey === 'fraud_blocked_emails' || $inputKey === 'fraud_blocked_ips') {
                $fraudShield ??= app(FraudShieldService::class);
                $entries = $fraudShield->parseList($value);
                if ($inputKey === 'fraud_blocked_emails') {
                    $entries = array_map(static fn (string $email): string => strtolower($email), $entries);
                }
                $value = implode("\n", array_values(array_unique($entries)));
            }

            // If it is a secret and the input is empty or purely mask bullets, preserve the saved secret.
            // If the user pasted a new key next to mask bullets, strip the leading/trailing bullets instead of silently skipping.
            if ($isSecret) {
                if ($value === '' || $value === static::SECRET_MASK || preg_match('/^[•]+$/u', $value) === 1) {
                    continue;
                }

                $value = trim((string) preg_replace('/^[•]+|[•]+$/u', '', $value));
                if ($value === '') {
                    continue;
                }
            }

            $this->set(
                key: (string) $meta['key'],
                value: $value !== '' ? $value : null,
                group: (string) $meta['group'],
                isEncrypted: $isSecret
            );
        }

        if (array_key_exists('fraud_blocked_phones', $inputs)) {
            $fraudShield ??= app(FraudShieldService::class);
            $fraudShield->syncBlockedPhonesFromText((string) ($inputs['fraud_blocked_phones'] ?? ''));
        }

        $this->applyRuntimeOverrides();
    }

    /**
     * Push active database settings into Laravel's runtime config array.
     */
    public function applyRuntimeOverrides(): void
    {
        try {
            if (! Schema::hasTable('settings')) {
                return;
            }
        } catch (Throwable) {
            return;
        }

        foreach (static::$configKeyMap as $settingKey => $configPath) {
            try {
                $setting = Setting::query()->where('key', $settingKey)->first();
                if ($setting !== null) {
                    $val = $setting->getDecryptedValue();
                    if ($val !== null && $val !== '') {
                        config([$configPath => $val]);
                    }
                }
            } catch (Throwable) {
                // Ignore transient query or decryption issues
            }
        }
    }

    /**
     * Get storefront theme configuration.
     *
     * @return array<string, string>
     */
    public function getStorefrontTheme(): array
    {
        return [
            'store_name' => (string) $this->get('store.name', config('app.name', 'Landing Commerce')),
            'store_phone' => (string) $this->get('store.phone', ''),
            'store_whatsapp' => (string) $this->get('store.whatsapp', ''),
            'logo_url' => (string) $this->get('store.logo_url', ''),
            'favicon_url' => (string) $this->get('store.favicon_url', ''),
            'primary_color' => (string) $this->get('theme.primary_color', '#4f46e5'),
            'secondary_color' => (string) $this->get('theme.secondary_color', '#06b6d4'),
            'accent_color' => (string) $this->get('theme.accent_color', '#f59e0b'),
            'background_color' => (string) $this->get('theme.background_color', '#f8fafc'),
            'text_color' => (string) $this->get('theme.text_color', '#0f172a'),
            'font_family' => (string) $this->get('theme.font_family', 'Hind Siliguri, Inter, sans-serif'),
            'custom_css' => (string) $this->get('theme.custom_css', ''),
        ];
    }

    /**
     * Resolve storefront color tokens: defaults merged with valid saved overrides.
     *
     * @return array<string, string>
     */
    public function getStorefrontColors(): array
    {
        $colors = self::STOREFRONT_COLOR_DEFAULTS;
        $raw = $this->get('storefront.colors');

        if (! is_string($raw) || $raw === '') {
            return $colors;
        }

        $saved = json_decode($raw, true);
        if (! is_array($saved)) {
            return $colors;
        }

        foreach ($saved as $key => $value) {
            if (is_string($key) && isset($colors[$key]) && is_string($value) && preg_match(self::HEX_COLOR_PATTERN, $value) === 1) {
                $colors[$key] = strtolower($value);
            }
        }

        return $colors;
    }

    /**
     * Persist storefront color overrides. Only allowlisted keys with strict
     * #RRGGBB values are stored; values equal to the default are dropped.
     *
     * @param  array<array-key, mixed>  $input
     */
    public function saveStorefrontColors(array $input): void
    {
        $overrides = [];

        foreach (self::STOREFRONT_COLOR_DEFAULTS as $key => $default) {
            $value = $input[$key] ?? null;
            if (! is_string($value) || preg_match(self::HEX_COLOR_PATTERN, $value) !== 1) {
                continue;
            }
            $value = strtolower($value);
            if ($value !== $default) {
                $overrides[$key] = $value;
            }
        }

        $this->set(
            'storefront.colors',
            $overrides === [] ? null : (string) json_encode($overrides),
            'theme'
        );
    }

    /**
     * Render a safe `:root { --color-*: #hex }` CSS block containing only the
     * customized storefront tokens. Returns an empty string when nothing is customized.
     */
    public function renderStorefrontColorCss(): string
    {
        $colors = $this->getStorefrontColors();
        $declarations = [];

        foreach ($colors as $key => $value) {
            if ($value === self::STOREFRONT_COLOR_DEFAULTS[$key]) {
                continue;
            }
            // Re-validate at render time: key is from the allowlist, value is strict hex.
            if (preg_match(self::HEX_COLOR_PATTERN, $value) === 1) {
                $declarations[] = "--color-{$key}:{$value}";
            }
        }

        $brand = $colors['brand'] ?? self::STOREFRONT_COLOR_DEFAULTS['brand'];
        if (preg_match(self::HEX_COLOR_PATTERN, $brand) === 1) {
            $brandText = self::contrastingTextColor($brand);
            if ($brand !== self::STOREFRONT_COLOR_DEFAULTS['brand'] || $brandText !== '#ffffff') {
                $declarations[] = "--color-brand-text:{$brandText}";
            }
        }

        return $declarations === [] ? '' : ':root{'.implode(';', $declarations).'}';
    }

    private static function contrastingTextColor(string $hex): string
    {
        $clean = ltrim($hex, '#');
        if (strlen($clean) !== 6) {
            return '#ffffff';
        }

        $r = hexdec(substr($clean, 0, 2)) / 255;
        $g = hexdec(substr($clean, 2, 2)) / 255;
        $b = hexdec(substr($clean, 4, 2)) / 255;

        $linearize = static fn (float $c): float => $c <= 0.03928
            ? $c / 12.92
            : (($c + 0.055) / 1.055) ** 2.4;

        $luminance = 0.2126 * $linearize($r) + 0.7152 * $linearize($g) + 0.0722 * $linearize($b);

        return $luminance > 0.42 ? '#18181b' : '#ffffff';
    }

    public const LEGACY_DEFAULT_PAGE_PRIMARY_COLOR = '#16a34a';

    /**
     * Resolve an explicit page-level primary color override from AST `settings`,
     * returning `null` when the page should inherit the active Store Theme CTA color.
     *
     * Pages marked `primaryColorSource === 'theme'`, empty values, and legacy pages
     * whose stored default `#16a34a` was written before explicit source tracking
     * automatically inherit the active storefront theme.
     *
     * @param  array<string, mixed>  $settings
     */
    public function resolveExplicitAstPrimaryColor(array $settings): ?string
    {
        $source = is_string($settings['primaryColorSource'] ?? null)
            ? strtolower(trim((string) $settings['primaryColorSource']))
            : '';

        if ($source === 'theme') {
            return null;
        }

        $raw = is_string($settings['primaryColor'] ?? null)
            ? strtolower(trim((string) $settings['primaryColor']))
            : '';

        if (preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/', $raw) !== 1) {
            return null;
        }

        if ($source === 'custom') {
            return $raw;
        }

        return $raw !== self::LEGACY_DEFAULT_PAGE_PRIMARY_COLOR ? $raw : null;
    }

    /**
     * Resolve the default primary color for newly added Page Builder widgets and new landing pages.
     *
     * Uses the active Storefront Colors CTA token (`storefront.colors.cta`, defaulting to `#f96d16`)
     * so builder widgets always match the live storefront theme instead of stale legacy palette values.
     */
    public function resolveBuilderPrimaryColor(): string
    {
        $storefrontColors = $this->getStorefrontColors();
        $cta = strtolower($storefrontColors['cta'] ?? self::STOREFRONT_COLOR_DEFAULTS['cta']);
        if (preg_match('/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $cta) === 1) {
            return $cta;
        }

        return self::STOREFRONT_COLOR_DEFAULTS['cta'];
    }

    /**
     * Resolve the active theme palette tokens shared by the Builder Canvas
     * (`Editor.tsx` / `Canvas.tsx`) and the published landing page shell
     * (`resources/views/landing-page/show.blade.php`) as `--lc-*` custom properties.
     *
     * When a landing page revision carries an explicit AST `settings.primaryColor`,
     * pass it as `$astPrimaryColor` so it wins over the store CTA token while the
     * remaining tokens still follow the active storefront theme.
     *
     * @return array{
     *     primaryColor: string,
     *     primarySoft: string,
     *     brandColor: string,
     *     ctaColor: string,
     *     pageBgColor: string,
     *     surfaceColor: string,
     *     inkColor: string,
     *     mutedColor: string,
     *     headingFont: string,
     *     bodyFont: string
     * }
     */
    public function resolveBuilderThemeTokens(?string $astPrimaryColor = null): array
    {
        $colors = $this->getStorefrontColors();

        $hex = static function (string $value, string $fallback): string {
            $value = strtolower(trim($value));

            return preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/', $value) === 1 ? $value : $fallback;
        };

        $ctaColor = $hex($colors['cta'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['cta']);
        $primaryColor = is_string($astPrimaryColor) ? $hex($astPrimaryColor, $ctaColor) : $ctaColor;
        $brandColor = $hex($colors['brand'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['brand']);
        $bodyFont = $this->resolveBuilderFontFamily();

        return [
            'primaryColor' => $primaryColor,
            'primarySoft' => self::mixHexWithWhite($primaryColor, 0.12),
            'brandColor' => $brandColor,
            'ctaColor' => $ctaColor,
            'pageBgColor' => $hex($colors['page'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['page']),
            'surfaceColor' => $hex($colors['surface'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['surface']),
            'inkColor' => $hex($colors['ink'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['ink']),
            'mutedColor' => $hex($colors['muted'] ?? '', self::STOREFRONT_COLOR_DEFAULTS['muted']),
            // No separate heading-font setting exists yet; both layers share the body stack.
            'headingFont' => $bodyFont,
            'bodyFont' => $bodyFont,
        ];
    }

    /**
     * Resolve the sanitized global font family configured in Appearance -> Theme & Colors.
     */
    public function resolveBuilderFontFamily(): string
    {
        $font = trim((string) $this->get('theme.font_family', 'Hind Siliguri, Inter, sans-serif'));
        if ($font === '' || preg_match('/[<>{};\\\\]/', $font) === 1) {
            return 'Hind Siliguri, Inter, sans-serif';
        }

        return $font;
    }

    /**
     * Blend a hex color with white (`$ratio` = amount of the color, 0..1) to
     * produce soft tint tokens such as `--lc-primary-soft`.
     */
    private static function mixHexWithWhite(string $hex, float $ratio): string
    {
        $clean = ltrim($hex, '#');
        if (strlen($clean) === 3) {
            $clean = $clean[0].$clean[0].$clean[1].$clean[1].$clean[2].$clean[2];
        }
        if (strlen($clean) !== 6) {
            return '#ffffff';
        }

        $ratio = max(0.0, min(1.0, $ratio));
        $out = '#';
        foreach ([0, 2, 4] as $offset) {
            $channel = (int) round(hexdec(substr($clean, $offset, 2)) * $ratio + 255 * (1 - $ratio));
            $out .= str_pad(dechex($channel), 2, '0', STR_PAD_LEFT);
        }

        return $out;
    }

    /**
     * Get the default fallback hero configuration (shown when no active sliders exist).
     *
     * @return array<string, string>
     */
    public function getDefaultHeroConfig(): array
    {
        $storeName = (string) $this->get('store.name', config('app.name', 'Landing Commerce'));

        return [
            'badge_text' => (string) $this->get('homepage.default_hero.badge_text', 'NEW COLLECTION'),
            'title' => (string) $this->get('homepage.default_hero.title', 'Modern Fashion for Everyday Life'),
            'description' => (string) $this->get(
                'homepage.default_hero.description',
                "Discover premium clothing, shoes, watches and accessories curated by {$storeName} for a stylish lifestyle."
            ),
            'primary_button_text' => (string) $this->get('homepage.default_hero.primary_button_text', 'Shop Now'),
            'primary_button_url' => (string) $this->get('homepage.default_hero.primary_button_url', '/shop'),
            'secondary_button_text' => (string) $this->get('homepage.default_hero.secondary_button_text', 'Explore Collection'),
            'secondary_button_url' => (string) $this->get('homepage.default_hero.secondary_button_url', '/shop?sort=latest'),
            'card_title' => (string) $this->get('homepage.default_hero.card_title', 'Curated Essentials'),
            'card_subtitle' => (string) $this->get('homepage.default_hero.card_subtitle', '100% Authentic · Fast Cash on Delivery'),
            'image_path' => (string) $this->get('homepage.default_hero.image_path', ''),
            'image_url' => (string) $this->get('homepage.default_hero.image_url', ''),
        ];
    }

    /**
     * Get the dual promo banners configuration (Seasonal Sale & Combo Deals).
     *
     * @return array<string, mixed>
     */
    public function getPromoBannersConfig(): array
    {
        return [
            'enabled' => filter_var((string) $this->get('homepage.promo_banners.enabled', '1'), FILTER_VALIDATE_BOOLEAN),
            'seasonal' => [
                'badge' => (string) $this->get('homepage.promo_banners.seasonal.badge', 'SEASONAL SALE'),
                'title' => (string) $this->get('homepage.promo_banners.seasonal.title', 'Up to 50% OFF'),
                'subtitle' => (string) $this->get('homepage.promo_banners.seasonal.subtitle', 'On Selected Items'),
                'button_text' => (string) $this->get('homepage.promo_banners.seasonal.button_text', 'Shop the Sale'),
                'button_url' => (string) $this->get('homepage.promo_banners.seasonal.button_url', '/shop'),
                'image_path' => (string) $this->get('homepage.promo_banners.seasonal.image_path', ''),
                'image_url' => (string) $this->get('homepage.promo_banners.seasonal.image_url', ''),
            ],
            'combo' => [
                'title' => (string) $this->get('homepage.promo_banners.combo.title', 'Combo Deals'),
                'subtitle' => (string) $this->get('homepage.promo_banners.combo.subtitle', 'Buy More, Save More'),
                'button_text' => (string) $this->get('homepage.promo_banners.combo.button_text', 'Shop Combo'),
                'button_url' => (string) $this->get('homepage.promo_banners.combo.button_url', '/shop'),
                'badge_label' => (string) $this->get('homepage.promo_banners.combo.badge_label', 'SAVE'),
                'badge_value' => (string) $this->get('homepage.promo_banners.combo.badge_value', '30%'),
                'image_path' => (string) $this->get('homepage.promo_banners.combo.image_path', ''),
                'image_url' => (string) $this->get('homepage.promo_banners.combo.image_url', ''),
            ],
        ];
    }

    /**
     * Get configured homepage category showcase IDs in order.
     *
     * @return list<int>
     */
    public function getHomepageCategoryShowcaseIds(): array
    {
        $raw = $this->get('homepage.category_showcase_ids', null);

        if ($raw === null || $raw === '') {
            return [];
        }

        if (is_array($raw)) {
            return array_values(array_filter(array_map('intval', $raw)));
        }

        $decoded = json_decode((string) $raw, true);
        if (is_array($decoded)) {
            return array_values(array_filter(array_map('intval', $decoded)));
        }

        $parts = explode(',', (string) $raw);

        return array_values(array_filter(array_map('intval', $parts)));
    }

    /**
     * Set configured homepage category showcase IDs in order.
     *
     * @param  list<int>  $ids
     */
    public function setHomepageCategoryShowcaseIds(array $ids): void
    {
        $clean = array_values(array_unique(array_filter(array_map('intval', $ids))));
        $this->set('homepage.category_showcase_ids', json_encode($clean), 'homepage');
    }
}
