<?php

declare(strict_types=1);

namespace App\Modules\Tracking\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

/**
 * Remembers which campaign a shopper came from (last click wins) in an
 * encrypted first-party cookie, so an order placed later can name its source.
 */
final class CampaignAttribution
{
    public const COOKIE = 'lc_campaign';

    public const DIRECT = 'direct';

    private const LIFETIME_MINUTES = 30 * 24 * 60;

    private const TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

    /** Ad click ids and the source they imply when a link has no utm_source. */
    private const CLICK_IDS = ['fbclid' => 'facebook', 'gclid' => 'google', 'ttclid' => 'tiktok'];

    private const REFERRERS = [
        'facebook.com' => 'facebook', 'fb.com' => 'facebook', 'messenger.com' => 'facebook', 'instagram.com' => 'instagram',
        'google.com' => 'google', 'google.com.bd' => 'google', 'youtube.com' => 'youtube', 'tiktok.com' => 'tiktok',
        'whatsapp.com' => 'whatsapp', 'wa.me' => 'whatsapp', 'bing.com' => 'bing',
    ];

    public static function capture(Request $request): void
    {
        $found = self::fromRequest($request);
        if ($found === null) {
            return;
        }
        $request->attributes->set(self::COOKIE, $found);
        Cookie::queue(self::COOKIE, (string) json_encode($found, JSON_UNESCAPED_UNICODE), self::LIFETIME_MINUTES, null, null, null, true, false, 'lax');
    }

    /** @return array<string, string|int> */
    public static function current(Request $request): array
    {
        $captured = $request->attributes->get(self::COOKIE);
        if (is_array($captured)) {
            return $captured;
        }
        $cookie = $request->cookie(self::COOKIE);
        $stored = is_string($cookie) ? json_decode($cookie, true) : null;

        return is_array($stored) && is_string($stored['source'] ?? null) ? $stored : ['source' => self::DIRECT];
    }

    /** @return array<string, string|int>|null */
    private static function fromRequest(Request $request): ?array
    {
        $found = [];
        foreach (self::TAGS as $tag) {
            $value = self::clean($request->query($tag), $tag === 'utm_source' ? 60 : 120);
            if ($value !== '') {
                $found[$tag] = $value;
            }
        }
        $source = strtolower($found['utm_source'] ?? '');
        foreach (self::CLICK_IDS as $param => $implied) {
            $id = $request->query($param);
            if (is_string($id) && preg_match('/\A[A-Za-z0-9_.\-]{1,500}\z/', $id) === 1) {
                $found[$param] = $id;
                $source = $source !== '' ? $source : $implied;
            }
        }
        if ($source === '' && $found === []) {
            $source = self::referrerSource($request);
        }
        if ($source === '' && $found === []) {
            return null;
        }

        return ['source' => $source !== '' ? $source : 'other', 'clicked_at' => now()->getTimestamp()] + $found;
    }

    private static function referrerSource(Request $request): string
    {
        $host = strtolower((string) parse_url((string) $request->headers->get('referer'), PHP_URL_HOST));
        foreach (self::REFERRERS as $domain => $source) {
            if ($host === $domain || str_ends_with($host, '.'.$domain)) {
                return $source;
            }
        }

        return '';
    }

    private static function clean(mixed $value, int $limit): string
    {
        if (! is_string($value) || ! mb_check_encoding($value, 'UTF-8')) {
            return '';
        }

        return mb_substr(trim((string) preg_replace('/[\p{C}<>]+/u', '', $value)), 0, $limit);
    }
}
