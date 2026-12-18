<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

/** Conservative contact value validation shared by the AST validator and public renderer. */
class BusinessContactLinks
{
    public static function phone(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }
        $value = trim($value);
        if (! preg_match('/^\\+?[0-9() -]{3,32}$/', $value)) {
            return '';
        }
        $digits = preg_replace('/[^0-9]/', '', $value);
        if (strlen($digits) < 3 || strlen($digits) > 20) {
            return '';
        }

        return (str_starts_with($value, '+') ? '+' : '').$digits;
    }

    public static function email(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }
        $value = trim($value);

        return strlen($value) <= 254 && preg_match('/^[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,63}$/', $value) ? $value : '';
    }

    public static function web(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }
        $value = trim($value);
        if (strlen($value) > 2048 || preg_match('/[\\s\\x00-\\x1f\\x7f]/', $value) || strpbrk($value, "\\\"'<>")) {
            return '';
        }
        if (! preg_match('~^https?://[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::([0-9]{1,5}))?(?:[/?#][\\x21-\\x7e]*)?$~i', $value, $matches)) {
            return '';
        }
        if (isset($matches[1]) && ((int) $matches[1] < 1 || (int) $matches[1] > 65535)) {
            return '';
        }

        return $value;
    }

    /** Safe footer navigation: same-site paths, anchors and absolute HTTP(S) links. */
    public static function navigation(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }
        $value = trim($value);
        if (strlen($value) > 2048 || preg_match('/[\\s\\x00-\\x1f\\x7f]/', $value) || strpbrk($value, "\\\"'<>")) {
            return '';
        }
        if (preg_match('~^/(?!/)[\\x21-\\x7e]*$~', $value) || preg_match('/^#[a-zA-Z][a-zA-Z0-9_.:-]*$/', $value)) {
            return $value;
        }

        return self::web($value);
    }

    public static function galleryImage(mixed $value): string
    {
        $url = self::navigation($value);

        return str_starts_with($url, '#') ? '' : $url;
    }
}
