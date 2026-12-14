<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Support;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Server-side contract for configurable checkout fields.
 *
 * Definitions are validated before saving; submitted values must always be
 * checked against the server's chosen definition, not the browser's copy.
 */
final class CheckoutFieldDefinitions
{
    private const BUILT_INS = ['name', 'phone', 'address'];

    /** @return list<array<string, mixed>> */
    public static function defaults(): array
    {
        return [
            ['id' => 'name', 'type' => 'builtin', 'label' => 'আপনার নাম', 'required' => true],
            ['id' => 'phone', 'type' => 'builtin', 'label' => 'মোবাইল নাম্বার', 'required' => true],
            ['id' => 'address', 'type' => 'builtin', 'label' => 'সম্পূর্ণ ডেলিভারি ঠিকানা', 'required' => true],
        ];
    }

    /**
     * Validate an ordered list of merchant-managed fields. IDs are stable and
     * never derived from labels, so label changes cannot overwrite old orders.
     *
     * @param  mixed  $fields
     * @return list<array<string, mixed>>
     *
     * @throws ValidationException
     */
    public static function validate(mixed $fields): array
    {
        $data = Validator::make(['fields' => $fields], [
            'fields' => ['required', 'array', 'list', 'min:3', 'max:23'],
            'fields.*' => ['required', 'array:id,type,label,placeholder,required,options'],
            'fields.*.id' => ['required', 'string', 'max:48', 'regex:/^[a-z][a-z0-9_]*$/', 'distinct:strict'],
            'fields.*.type' => ['required', Rule::in(['builtin', 'text', 'textarea', 'select', 'checkbox'])],
            'fields.*.label' => ['required', 'string', 'max:120', 'not_regex:/[<>]/'],
            'fields.*.placeholder' => ['nullable', 'string', 'max:200', 'not_regex:/[<>]/'],
            'fields.*.required' => ['required', 'boolean'],
            'fields.*.options' => ['sometimes', 'array', 'list', 'max:30'],
            'fields.*.options.*' => ['required', 'string', 'max:120', 'not_regex:/[<>]/'],
        ])->validate()['fields'];

        $errors = [];
        $seenBuiltins = [];
        foreach ($data as $index => $field) {
            $id = $field['id'];
            $builtin = in_array($id, self::BUILT_INS, true);
            if ($builtin) {
                $seenBuiltins[] = $id;
                if ($field['type'] !== 'builtin' || ! $field['required']) {
                    $errors["fields.$index"] = 'Name, phone and address must remain required built-in fields.';
                }
            } elseif ($field['type'] === 'builtin') {
                $errors["fields.$index.type"] = 'Unknown built-in field.';
            }
            if ($field['type'] === 'select' && count($field['options'] ?? []) < 1) {
                $errors["fields.$index.options"] = 'A dropdown must have at least one option.';
            }
            if ($field['type'] === 'select' && count(array_unique($field['options'] ?? [])) !== count($field['options'] ?? [])) {
                $errors["fields.$index.options"] = 'Dropdown options must be unique within the field.';
            }
            if ($field['type'] !== 'select' && ! empty($field['options'])) {
                $errors["fields.$index.options"] = 'Only dropdown fields can have options.';
            }
        }
        if (count(array_unique($seenBuiltins)) !== count(self::BUILT_INS)) {
            $errors['fields'] = 'Name, phone and address must all be present.';
        }
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        if (strlen(json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)) > 16000) {
            throw ValidationException::withMessages(['fields' => 'The combined field configuration is too large.']);
        }

        return array_values($data);
    }

    /**
     * Validate only custom field values and snapshot their labels and types.
     * Built-in fields remain subject to the existing checkout validation.
     *
     * @param  list<array<string, mixed>>  $definitions
     * @return list<array{id: string, label: string, type: string, value: string|bool|null}>
     *
     * @throws ValidationException
     */
    public static function validateValues(array $definitions, mixed $values): array
    {
        $definitions = self::validate($definitions);
        $custom = array_values(array_filter($definitions, fn (array $field): bool => $field['type'] !== 'builtin'));
        $keys = array_column($custom, 'id');
        $rules = ['values' => ['present', 'array', 'max:20']];
        $attributes = [];
        foreach ($custom as $field) {
            $key = 'values.'.$field['id'];
            $attributes[$key] = $field['label'];
            $required = (bool) $field['required'];
            if ($field['type'] === 'checkbox') {
                $rules[$key] = [$required ? 'accepted' : 'nullable', 'boolean'];
            } else {
                $rules[$key] = [$required ? 'required' : 'nullable', 'string', 'max:'.($field['type'] === 'textarea' ? '2000' : '255')];
                if ($field['type'] === 'select') {
                    $rules[$key][] = Rule::in($field['options']);
                }
            }
        }
        if (! is_array($values) || array_diff(array_keys($values), $keys) !== []) {
            throw ValidationException::withMessages(['values' => 'The submitted checkout fields are invalid.']);
        }
        $valid = Validator::make(['values' => $values], $rules, [], $attributes)->validate()['values'];
        return array_map(static function (array $field) use ($valid): array {
            $value = $valid[$field['id']] ?? null;
            if ($field['type'] === 'checkbox') {
                $value = $value === null ? false : filter_var($value, FILTER_VALIDATE_BOOLEAN);
            }
            return ['id' => $field['id'], 'label' => $field['label'], 'type' => $field['type'], 'value' => $value];
        }, $custom);
    }
}
