<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Services;

use App\Modules\Checkout\Models\PhoneBlacklist;
use App\Modules\Checkout\Rules\BdPhoneRule;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Support\Facades\Schema;

class FraudShieldService
{
    public const PHONE_MODE_BD = 'bd_mobile';

    public const PHONE_MODE_INTERNATIONAL = 'international';

    public const DEFAULT_HOURS = 24;

    public const DEFAULT_LIMIT = 1;

    public function __construct(
        protected SettingsService $settings
    ) {}

    public function isPhoneValidationEnabled(): bool
    {
        return filter_var($this->settings->get('fraud.phone_validation_enabled', '1'), FILTER_VALIDATE_BOOLEAN);
    }

    public function phoneValidationMode(): string
    {
        $mode = (string) $this->settings->get('fraud.phone_validation_mode', self::PHONE_MODE_BD);

        return in_array($mode, [self::PHONE_MODE_BD, self::PHONE_MODE_INTERNATIONAL], true)
            ? $mode
            : self::PHONE_MODE_BD;
    }

    public function isValidPhone(string $phone): bool
    {
        $trimmed = trim($phone);
        if ($trimmed === '' || strlen($trimmed) > 30) {
            return false;
        }

        if (! $this->isPhoneValidationEnabled()) {
            $digits = preg_replace('/\D/', '', $trimmed) ?? '';

            return strlen($digits) >= 5;
        }

        if ($this->phoneValidationMode() === self::PHONE_MODE_BD) {
            return preg_match(BdPhoneRule::PATTERN, $trimmed) === 1;
        }

        if (preg_match('/^\+?[0-9\s\-().]{7,30}$/', $trimmed) !== 1) {
            return false;
        }

        $digits = preg_replace('/\D/', '', $trimmed) ?? '';

        return strlen($digits) >= 7 && strlen($digits) <= 15;
    }

    public function phoneValidationErrorMessage(): string
    {
        $base = $this->phoneValidationMode() === self::PHONE_MODE_INTERNATIONAL
            ? 'Please enter a valid international phone number (7 to 15 digits, optional + country code).'
            : 'The :attribute must be a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).';

        return $base;
    }

    public function normalizePhone(string $phone): string
    {
        $trimmed = trim($phone);
        if ($trimmed === '') {
            return '';
        }

        if (preg_match(BdPhoneRule::PATTERN, preg_replace('/[^\d+]/', '', $trimmed) ?? '', $matches) === 1) {
            return $matches[1];
        }

        $clean = preg_replace('/[^\d+]/', '', $trimmed) ?? '';

        return $clean !== '' ? $clean : $trimmed;
    }

    public function isPhoneBlockEnabled(): bool
    {
        return filter_var($this->settings->get('fraud.block_phones_enabled', '1'), FILTER_VALIDATE_BOOLEAN);
    }

    public function isEmailBlockEnabled(): bool
    {
        return filter_var($this->settings->get('fraud.block_emails_enabled', '0'), FILTER_VALIDATE_BOOLEAN);
    }

    public function isIpBlockEnabled(): bool
    {
        return filter_var($this->settings->get('fraud.block_ips_enabled', '0'), FILTER_VALIDATE_BOOLEAN);
    }

    public function isMultipleOrdersRestricted(): bool
    {
        return filter_var($this->settings->get('fraud.restrict_multiple_orders', '1'), FILTER_VALIDATE_BOOLEAN);
    }

    /**
     * Resolve effective rate limits; falls back to legacy constants until customized in Settings.
     *
     * @return array{
     *     enabled: bool,
     *     customized: bool,
     *     phone_max: int,
     *     phone_decay_seconds: int,
     *     ip_max: int,
     *     ip_decay_seconds: int
     * }
     */
    public function getRateLimitConfig(): array
    {
        if (! $this->isMultipleOrdersRestricted()) {
            return [
                'enabled' => false,
                'customized' => true,
                'phone_max' => PHP_INT_MAX,
                'phone_decay_seconds' => 60,
                'ip_max' => PHP_INT_MAX,
                'ip_decay_seconds' => 60,
            ];
        }

        $rawHours = $this->settings->get('fraud.multiple_orders_hours');
        $rawLimit = $this->settings->get('fraud.multiple_orders_limit');

        if ($rawHours === null && $rawLimit === null) {
            return [
                'enabled' => true,
                'customized' => false,
                'phone_max' => OrderRateLimiter::PHONE_MAX_ATTEMPTS,
                'phone_decay_seconds' => OrderRateLimiter::PHONE_DECAY_SECONDS,
                'ip_max' => OrderRateLimiter::IP_MAX_ATTEMPTS,
                'ip_decay_seconds' => OrderRateLimiter::IP_DECAY_SECONDS,
            ];
        }

        $hours = max(1, min(168, (int) ($rawHours ?? self::DEFAULT_HOURS)));
        $limit = max(1, min(100, (int) ($rawLimit ?? self::DEFAULT_LIMIT)));
        $decaySeconds = $hours * 3600;

        return [
            'enabled' => true,
            'customized' => true,
            'phone_max' => $limit,
            'phone_decay_seconds' => $decaySeconds,
            'ip_max' => $limit,
            'ip_decay_seconds' => $decaySeconds,
        ];
    }

    /**
     * @return list<string>
     */
    public function getBlockedEmails(): array
    {
        $raw = (string) $this->settings->get('fraud.blocked_emails', '');

        return array_values(array_unique(array_filter(array_map(
            static fn (string $item): string => strtolower(trim($item)),
            $this->parseList($raw)
        ), static fn (string $email): bool => $email !== '')));
    }

    public function isEmailBlocked(?string $email): bool
    {
        if (! $this->isEmailBlockEnabled() || $email === null) {
            return false;
        }

        $normalized = strtolower(trim($email));
        if ($normalized === '') {
            return false;
        }

        return in_array($normalized, $this->getBlockedEmails(), true);
    }

    /**
     * @return list<string>
     */
    public function getBlockedIps(): array
    {
        $raw = (string) $this->settings->get('fraud.blocked_ips', '');

        return array_values(array_unique(array_filter(array_map(
            static fn (string $item): string => trim($item),
            $this->parseList($raw)
        ), static fn (string $ip): bool => $ip !== '')));
    }

    public function isIpBlocked(?string $ip, bool $ignoreToggle = false): bool
    {
        if ((! $ignoreToggle && ! $this->isIpBlockEnabled()) || $ip === null) {
            return false;
        }

        $candidate = trim($ip);
        if ($candidate === '') {
            return false;
        }

        foreach ($this->getBlockedIps() as $pattern) {
            if ($this->ipMatchesPattern($candidate, $pattern)) {
                return true;
            }
        }

        return false;
    }

    public function isIpListed(string $ip): bool
    {
        return $this->isIpBlocked($ip, ignoreToggle: true);
    }

    public function blockIp(string $ip): bool
    {
        $clean = trim($ip);
        if ($clean === '') {
            return false;
        }

        $ips = $this->getBlockedIps();
        if (! in_array($clean, $ips, true)) {
            $ips[] = $clean;
        }

        $this->settings->set('fraud.block_ips_enabled', '1', 'fraud');
        $this->settings->set('fraud.blocked_ips', implode("\n", $ips), 'fraud');

        return true;
    }

    public function unblockIp(string $ip): bool
    {
        $clean = trim($ip);
        if ($clean === '') {
            return false;
        }

        $remaining = array_values(array_filter(
            $this->getBlockedIps(),
            fn (string $entry): bool => $entry !== $clean && ! $this->ipMatchesPattern($clean, $entry)
        ));

        $this->settings->set('fraud.blocked_ips', $remaining !== [] ? implode("\n", $remaining) : null, 'fraud');

        return true;
    }

    public function getBlockedPhonesText(): string
    {
        if (! Schema::hasTable('phone_blacklists')) {
            return '';
        }

        return PhoneBlacklist::query()
            ->orderBy('id')
            ->pluck('phone')
            ->implode("\n");
    }

    public function syncBlockedPhonesFromText(string $raw): void
    {
        if (! Schema::hasTable('phone_blacklists')) {
            return;
        }

        $entries = $this->parseList($raw);
        $normalized = [];

        foreach ($entries as $entry) {
            $phone = $this->normalizePhone($entry);
            if ($phone !== '') {
                $normalized[] = $phone;
            }
        }

        $normalized = array_values(array_unique($normalized));

        if ($normalized === []) {
            PhoneBlacklist::query()->delete();

            return;
        }

        PhoneBlacklist::query()
            ->whereNotIn('phone', $normalized)
            ->delete();

        $existing = PhoneBlacklist::query()
            ->whereIn('phone', $normalized)
            ->pluck('phone')
            ->all();

        foreach (array_diff($normalized, $existing) as $phoneToAdd) {
            PhoneBlacklist::updateOrCreate(
                ['phone' => $phoneToAdd],
                ['reason' => 'Blocked via Fraud Shield settings']
            );
        }
    }

    public function getErrorContactPhone(): string
    {
        return trim((string) $this->settings->get('fraud.error_contact_phone', ''));
    }

    public function appendContactHelp(string $message): string
    {
        $contact = $this->getErrorContactPhone();
        if ($contact === '') {
            return $message;
        }

        return rtrim($message).' Need help? Contact: '.$contact;
    }

    /**
     * @return list<string>
     */
    public function parseList(string $raw): array
    {
        $parts = preg_split('/[\r\n,]+/', $raw);
        if (! is_array($parts)) {
            return [];
        }

        return array_values(array_filter(array_map('trim', $parts), static fn (string $v): bool => $v !== ''));
    }

    protected function ipMatchesPattern(string $ip, string $pattern): bool
    {
        if ($ip === $pattern) {
            return true;
        }

        if (! str_contains($pattern, '*')) {
            return false;
        }

        $regex = '/^'.str_replace('\*', '[0-9a-fA-F:.]*', preg_quote($pattern, '/')).'$/';

        return preg_match($regex, $ip) === 1;
    }
}
