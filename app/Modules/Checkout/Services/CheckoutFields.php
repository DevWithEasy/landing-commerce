<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Services;

use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Settings\Services\SettingsService;

final class CheckoutFields
{
    public function __construct(private SettingsService $settings) {}

    /** @return list<array<string, mixed>> */
    public function global(): array
    {
        $raw = $this->settings->get('checkout.fields');
        if (! is_string($raw) || $raw === '') {
            return CheckoutFieldDefinitions::defaults();
        }
        $fields = json_decode($raw, true);

        // Invalid configuration must not silently disable required fields.
        return CheckoutFieldDefinitions::validate($fields);
    }

    /** @return list<array<string, mixed>> */
    public function forPage(?LandingPage $page): array
    {
        if ($page && $page->checkout_fields_mode === 'custom') {
            return CheckoutFieldDefinitions::validate($page->checkout_fields);
        }

        return $this->global();
    }

    public function usesBlockDefaults(?LandingPage $page): bool
    {
        return (! $page || $page->checkout_fields_mode !== 'custom') && ! $this->settings->has('checkout.fields');
    }

    /** @param list<array<string, mixed>> $fields @param array<string, mixed> $props @return list<array<string, mixed>> */
    public function withBlockDefaults(array $fields, array $props): array
    {
        $names = ['name' => ['nameLabel', 'namePlaceholder'], 'phone' => ['phoneLabel', 'phonePlaceholder'], 'address' => ['addressLabel', 'addressPlaceholder']];
        foreach ($fields as &$field) {
            if (! isset($names[$field['id']])) {
                continue;
            }
            [$label, $placeholder] = $names[$field['id']];
            if (is_string($props[$label] ?? null) && trim($props[$label]) !== '') {
                $field['label'] = $props[$label];
            }
            if (is_string($props[$placeholder] ?? null) && trim($props[$placeholder]) !== '') {
                $field['placeholder'] = $props[$placeholder];
            }
        }
        unset($field);

        return $fields;
    }

    /**
     * @param  array<string, mixed>  $messages
     * @param  array<string, string>  $attributes
     */
    public function saveGlobal(mixed $fields, array $messages = [], array $attributes = [], bool $bengali = false): void
    {
        $validated = CheckoutFieldDefinitions::validate($fields, $messages, $attributes, $bengali);
        $this->settings->set('checkout.fields', json_encode($validated, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'checkout');
    }
}
