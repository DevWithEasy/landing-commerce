<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Support;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Validation\ValidationException;
use JsonException;

/**
 * Authenticated snapshot of the server-selected form. The browser must never
 * choose its own validation rules or order labels. Callers must require a token
 * for a configured form and verify the expected context before accepting it.
 */
final class CheckoutFormToken
{
    private const LIFETIME_SECONDS = 86400;

    /** @param list<array<string, mixed>> $fields */
    public static function issue(array $fields, ?int $landingPageId, ?string $blockId): string
    {
        $fields = CheckoutFieldDefinitions::validate($fields);
        if (($landingPageId === null) !== ($blockId === null) || ($landingPageId !== null && ($landingPageId < 1 || ! preg_match('/^[a-zA-Z0-9_-]{1,100}$/D', $blockId)))) {
            throw ValidationException::withMessages(['checkout_form' => 'Invalid checkout context.']);
        }

        return Crypt::encryptString(json_encode([
            'version' => 1,
            'expires' => now()->timestamp + self::LIFETIME_SECONDS,
            'landing_page_id' => $landingPageId,
            'block_id' => $blockId,
            'fields' => $fields,
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
    }

    /**
     * @return array{fields: list<array<string, mixed>>, landing_page_id: int|null, block_id: string|null}
     *
     * @throws ValidationException
     */
    public static function verify(string $token): array
    {
        if ($token === '' || strlen($token) > 65536) {
            throw self::invalid();
        }
        try {
            $data = json_decode(Crypt::decryptString($token), true, 32, JSON_THROW_ON_ERROR);
        } catch (DecryptException|JsonException) {
            throw self::invalid();
        }
        if (! is_array($data) || ($data['version'] ?? null) !== 1 || ! is_int($data['expires'] ?? null) || $data['expires'] <= now()->timestamp) {
            throw self::invalid();
        }
        $pageId = $data['landing_page_id'] ?? null;
        $blockId = $data['block_id'] ?? null;
        if (($pageId === null) !== ($blockId === null) || ($pageId !== null && (! is_int($pageId) || $pageId < 1 || ! is_string($blockId) || ! preg_match('/^[a-zA-Z0-9_-]{1,100}$/D', $blockId)))) {
            throw self::invalid();
        }
        try {
            $fields = CheckoutFieldDefinitions::validate($data['fields'] ?? null);
        } catch (ValidationException) {
            throw self::invalid();
        }

        return ['fields' => $fields, 'landing_page_id' => $pageId, 'block_id' => $blockId];
    }

    private static function invalid(): ValidationException
    {
        return ValidationException::withMessages(['checkout_form' => 'This checkout form is invalid or expired. Please refresh the page.']);
    }
}
