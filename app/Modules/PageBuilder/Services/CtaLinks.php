<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

/** Keep this allowlist in sync with Builder/blocks/ctaLinks.ts. */
class CtaLinks
{
    public static function target(mixed $raw): string
    {
        if (! is_string($raw)) {
            return '';
        }
        $value = trim($raw);
        if ($value === '' || strlen($value) > 2048 || preg_match('/[\s\x00-\x1f\x7f]/', $value) || strpbrk($value, "\\\"'<>")) {
            return '';
        }
        if ($value === '#' || preg_match('/^#[a-zA-Z][a-zA-Z0-9_.:-]*$/', $value)) {
            return $value;
        }
        if (preg_match('~^/(?!/)[\x21-\x7e]*$~', $value)) {
            return $value;
        }
        if (stripos($value, 'tel:') === 0) {
            $number = BusinessContactLinks::phone(substr($value, 4));

            return $number !== '' ? 'tel:'.$number : '';
        }
        if (stripos($value, 'mailto:') === 0) {
            $email = BusinessContactLinks::email(substr($value, 7));

            return $email !== '' ? 'mailto:'.$email : '';
        }
        $web = BusinessContactLinks::web($value);
        if ($web !== '') {
            return $web;
        }

        return preg_match('~^[a-zA-Z0-9._\~-][a-zA-Z0-9._\~\-/?#%&=+]*$~', $value) ? $value : '';
    }

    public static function whatsappNumber(mixed $raw): string
    {
        $number = BusinessContactLinks::phone($raw);
        $digits = ltrim($number, '+');

        return preg_match('/^[1-9][0-9]{7,14}$/', $digits) ? $digits : '';
    }

    public static function whatsappTarget(mixed $raw, string $message = ''): string
    {
        $number = self::whatsappNumber($raw);
        if ($number === '') {
            return '';
        }
        $message = trim($message);

        return 'https://wa.me/'.$number.($message !== '' ? '?text='.rawurlencode($message) : '');
    }
}
