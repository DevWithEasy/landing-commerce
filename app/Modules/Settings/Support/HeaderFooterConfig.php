<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

use App\Modules\Settings\Services\SettingsService;

/** Allowlisted, presentation-only storefront settings. Never render merchant text as HTML. */
final class HeaderFooterConfig
{
    /** @return array<string, mixed> */
    public static function defaultHeaderConfig(SettingsService $settings): array
    {
        return [
            'layout_preset' => 'clean_single_row',
            'sticky_enabled' => true,
            'announcement' => ['enabled' => true, 'text' => 'Free Delivery Over ৳2,000', 'link_url' => '', 'bg_color' => '#0b3b2e', 'text_color' => '#ffffff'],
            'branding' => ['logo_url' => '', 'logo_size' => 'md', 'show_store_name' => true],
            'elements' => ['show_categories_dropdown' => true, 'show_search' => true, 'show_hotline' => true, 'show_wishlist' => true, 'show_account' => true, 'show_cart' => true, 'show_mobile_bottom_bar' => true],
            'colors' => ['bg_color' => '#ffffff', 'text_color' => '#1c1917', 'nav_bg_color' => '#ffffff', 'nav_text_color' => '#1c1917', 'border_color' => '#e7e5e4'],
            'menu_items' => [
                ['id' => 'home', 'label' => 'Home', 'link_type' => 'custom', 'url' => '/', 'ref_id' => null, 'open_in_new_tab' => false, 'visible' => true],
                ['id' => 'new-arrivals', 'label' => 'New Arrivals', 'link_type' => 'custom', 'url' => '/shop?sort=latest', 'ref_id' => null, 'open_in_new_tab' => false, 'visible' => true],
                ['id' => 'sale', 'label' => 'Sale', 'link_type' => 'shop', 'url' => '/shop', 'ref_id' => null, 'open_in_new_tab' => false, 'visible' => true],
            ],
        ];
    }

    /** @return array<string, mixed> */
    public static function defaultFooterConfig(SettingsService $settings): array
    {
        return [
            'columns_count' => 4,
            'columns' => [
                ['id' => 'about', 'type' => 'about', 'title' => '', 'visible' => true, 'show_logo' => true, 'description' => 'Your trusted destination for modern fashion, footwear, and lifestyle accessories with fast Cash on Delivery across Bangladesh.', 'show_social_links' => false],
                ['id' => 'quick-links', 'type' => 'links', 'title' => 'Quick Links', 'visible' => true, 'links' => [
                    ['id' => 'about-us', 'label' => 'About Us', 'url' => '/pages/about', 'open_in_new_tab' => false],
                    ['id' => 'contact-us', 'label' => 'Contact Us', 'url' => '/pages/contact', 'open_in_new_tab' => false],
                    ['id' => 'all-products', 'label' => 'All Products', 'url' => '/shop', 'open_in_new_tab' => false],
                    ['id' => 'track-order', 'label' => 'Track Order', 'url' => '/track-order', 'open_in_new_tab' => false],
                ]],
                ['id' => 'shop', 'type' => 'links', 'title' => 'Shop', 'visible' => true, 'links' => [
                    ['id' => 'all-products-shop', 'label' => 'All Products', 'url' => '/shop', 'open_in_new_tab' => false],
                    ['id' => 'new-arrivals', 'label' => 'New Arrivals', 'url' => '/shop?sort=latest', 'open_in_new_tab' => false],
                    ['id' => 'popular-items', 'label' => 'Popular Items', 'url' => '/shop?sort=popular', 'open_in_new_tab' => false],
                    ['id' => 'wishlist-shop', 'label' => 'My Wishlist', 'url' => '/customer/wishlist', 'open_in_new_tab' => false],
                ]],
                ['id' => 'customer-care', 'type' => 'links', 'title' => 'Customer Care', 'visible' => true, 'links' => [
                    ['id' => 'refund', 'label' => 'Return & Refund', 'url' => '/pages/refund-policy', 'open_in_new_tab' => false],
                    ['id' => 'wishlist', 'label' => 'My Wishlist', 'url' => '/customer/wishlist', 'open_in_new_tab' => false],
                    ['id' => 'terms', 'label' => 'Terms & Conditions', 'url' => '/pages/terms', 'open_in_new_tab' => false],
                    ['id' => 'privacy', 'label' => 'Privacy Policy', 'url' => '/pages/privacy-policy', 'open_in_new_tab' => false],
                ]],
            ],
            'social_links' => ['facebook' => '', 'instagram' => '', 'youtube' => '', 'tiktok' => '', 'whatsapp' => ''],
            'bottom_bar' => ['copyright_text' => '', 'show_policy_links' => true],
            'colors' => ['bg_color' => '#0b3b2e', 'heading_color' => '#d1fae5', 'text_color' => '#d1fae5', 'link_hover_color' => '#ffffff', 'border_color' => '#40675b'],
        ];
    }

    /** Reject ambiguous browser URL parsing, encoded control characters and protocol-relative URLs. */
    public static function sanitizeSafeUrl(?string $url): string
    {
        if ($url === null || $url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) {
            return '';
        }
        $decoded = $url;
        for ($i = 0; $i < 3; $i++) {
            $next = rawurldecode(html_entity_decode($decoded, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            if (preg_match('/[\x00-\x1f\x7f\\\\]/', $next)) {
                return '';
            }
            if ($next === $decoded) {
                break;
            }
            $decoded = $next;
        }
        if (str_starts_with($url, '/') && ! str_starts_with($decoded, '//') && str_starts_with($decoded, '/')) {
            return $url;
        }
        if (str_starts_with($url, '#') && str_starts_with($decoded, '#')) {
            return $url;
        }
        if (preg_match('/^https?:\/\//i', $url)) {
            $parts = parse_url($url);
            if (is_array($parts) && ! empty($parts['host']) && ! isset($parts['user']) && ! isset($parts['pass']) && filter_var($url, FILTER_VALIDATE_URL)) {
                return $url;
            }
        }
        if (preg_match('/^(?:tel|mailto):[^?#]+(?:\?[^#]*)?$/i', $url)) {
            return $url;
        }

        return '';
    }

    /** @param array<string, mixed> $input @return array<string, mixed> */
    public static function sanitizeHeaderConfig(array $input, SettingsService $settings): array
    {
        $d = self::defaultHeaderConfig($settings);
        $a = self::section($input, 'announcement');
        $b = self::section($input, 'branding');
        $e = self::section($input, 'elements');
        $c = self::section($input, 'colors');
        $elements = [];
        foreach ($d['elements'] as $key => $fallback) {
            $elements[$key] = self::boolean($e[$key] ?? null, $fallback);
        }
        $items = [];
        $seenMenuIds = [];
        $menu = array_key_exists('menu_items', $input) && is_array($input['menu_items']) ? $input['menu_items'] : $d['menu_items'];
        foreach (array_slice($menu, 0, 12) as $index => $item) {
            if (! is_array($item)) {
                continue;
            }
            $ref = $item['ref_id'] ?? null;
            $itemId = self::uniqueId($item['id'] ?? null, 'menu-'.$index, $seenMenuIds);
            $items[] = [
                'id' => $itemId,
                'label' => self::text($item['label'] ?? '', 120),
                'link_type' => self::choice($item['link_type'] ?? null, ['custom', 'shop', 'track_order', 'category', 'landing_page', 'policy_page'], 'custom'),
                'url' => self::url($item['url'] ?? null),
                'ref_id' => (is_int($ref) || (is_string($ref) && ctype_digit($ref))) && (int) $ref > 0 ? (int) $ref : null,
                'open_in_new_tab' => self::boolean($item['open_in_new_tab'] ?? null, false),
                'visible' => self::boolean($item['visible'] ?? null, true),
            ];
        }

        return [
            'layout_preset' => self::choice($input['layout_preset'] ?? null, ['classic_two_row', 'clean_single_row', 'centered_logo'], $d['layout_preset']),
            'sticky_enabled' => self::boolean($input['sticky_enabled'] ?? null, $d['sticky_enabled']),
            'announcement' => [
                'enabled' => self::boolean($a['enabled'] ?? null, $d['announcement']['enabled']),
                'text' => self::text(array_key_exists('text', $a) ? $a['text'] : $d['announcement']['text'], 240),
                'link_url' => self::url($a['link_url'] ?? null),
                'bg_color' => self::color($a['bg_color'] ?? null, $d['announcement']['bg_color']),
                'text_color' => self::color($a['text_color'] ?? null, $d['announcement']['text_color']),
            ],
            'branding' => [
                'logo_url' => self::image($b['logo_url'] ?? null),
                'logo_size' => self::choice($b['logo_size'] ?? null, ['sm', 'md', 'lg'], 'md'),
                'show_store_name' => self::boolean($b['show_store_name'] ?? null, true),
            ],
            'elements' => $elements,
            'colors' => self::colors($c, $d['colors']),
            'menu_items' => $items,
        ];
    }

    /** @param array<string, mixed> $input @return array<string, mixed> */
    public static function sanitizeFooterConfig(array $input, SettingsService $settings): array
    {
        $d = self::defaultFooterConfig($settings);
        $columns = [];
        $seenColumnIds = [];
        $source = isset($input['columns']) && is_array($input['columns']) ? $input['columns'] : $d['columns'];
        $source = array_values(array_filter($source, 'is_array'));
        while (count($source) < 2) {
            $source[] = $d['columns'][count($source)];
        }
        foreach (array_slice($source, 0, 4) as $index => $col) {
            if (! is_array($col)) {
                continue;
            }
            $links = [];
            $seenLinkIds = [];
            foreach (array_slice(self::section($col, 'links'), 0, 10) as $linkIndex => $link) {
                if (! is_array($link)) {
                    continue;
                }
                $links[] = ['id' => self::uniqueId($link['id'] ?? null, 'link-'.$linkIndex, $seenLinkIds), 'label' => self::text($link['label'] ?? '', 120), 'url' => self::url($link['url'] ?? null), 'open_in_new_tab' => self::boolean($link['open_in_new_tab'] ?? null, false)];
            }
            $columns[] = [
                'id' => self::uniqueId($col['id'] ?? null, 'column-'.$index, $seenColumnIds),
                'type' => self::choice($col['type'] ?? null, ['about', 'links', 'contact', 'image_banner'], 'links'),
                'title' => self::text($col['title'] ?? '', 120),
                'visible' => self::boolean($col['visible'] ?? null, true),
                'show_logo' => self::boolean($col['show_logo'] ?? null, false),
                'description' => self::text($col['description'] ?? '', 1000),
                'show_social_links' => self::boolean($col['show_social_links'] ?? null, false),
                'links' => $links,
                'address' => self::text($col['address'] ?? '', 300), 'phone' => self::text($col['phone'] ?? '', 60),
                'email' => self::text($col['email'] ?? '', 254), 'hours' => self::text($col['hours'] ?? '', 150),
                'image_url' => self::image($col['image_url'] ?? null), 'image_alt' => self::text($col['image_alt'] ?? '', 180),
                'image_link_url' => self::url($col['image_link_url'] ?? null), 'caption' => self::text($col['caption'] ?? '', 300),
            ];
        }
        $social = self::section($input, 'social_links');
        $socialLinks = [];
        foreach ($d['social_links'] as $key => $_) {
            $socialLinks[$key] = self::url($social[$key] ?? null);
        }
        $bottom = self::section($input, 'bottom_bar');
        $count = $input['columns_count'] ?? 4;
        $count = is_int($count) || (is_string($count) && ctype_digit($count)) ? (int) $count : 4;

        return [
            'columns_count' => in_array($count, [2, 3, 4], true) ? $count : 4,
            'columns' => $columns,
            'social_links' => $socialLinks,
            'bottom_bar' => ['copyright_text' => self::text($bottom['copyright_text'] ?? '', 300), 'show_policy_links' => self::boolean($bottom['show_policy_links'] ?? null, true)],
            'colors' => self::colors(self::section($input, 'colors'), $d['colors']),
        ];
    }

    /** @return array<mixed> */
    private static function section(array $array, string $key): array
    {
        return is_array($array[$key] ?? null) ? $array[$key] : [];
    }

    private static function boolean(mixed $value, bool $fallback): bool
    {
        return match ($value) {
            true, 1, '1' => true,
            false, 0, '0' => false,
            default => $fallback,
        };
    }

    private static function choice(mixed $value, array $allowed, string $fallback): string
    {
        return is_string($value) && in_array($value, $allowed, true) ? $value : $fallback;
    }

    private static function text(mixed $value, int $length): string
    {
        return is_string($value) ? mb_substr(trim(strip_tags($value)), 0, $length) : '';
    }

    private static function id(mixed $value, string $fallback): string
    {
        return is_string($value) && preg_match('/\A[a-zA-Z0-9_-]{1,80}\z/', $value) ? $value : $fallback;
    }

    /** @param array<string, true> $seen */
    private static function uniqueId(mixed $value, string $fallback, array &$seen): string
    {
        $base = self::id($value, $fallback);
        $candidate = $base;
        $suffix = 2;
        while (isset($seen[$candidate])) {
            $candidate = substr($base, 0, 72).'-'.$suffix;
            $suffix++;
        }
        $seen[$candidate] = true;

        return $candidate;
    }

    private static function url(mixed $value): string
    {
        return is_string($value) ? self::sanitizeSafeUrl($value) : '';
    }

    private static function color(mixed $value, string $fallback): string
    {
        return is_string($value) && preg_match('/\A#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6})\z/', $value) ? $value : $fallback;
    }

    /** @param array<string, mixed> $input @param array<string, string> $defaults @return array<string, string> */
    private static function colors(array $input, array $defaults): array
    {
        $colors = [];
        foreach ($defaults as $key => $fallback) {
            $colors[$key] = self::color($input[$key] ?? null, $fallback);
        }

        return $colors;
    }

    private static function image(mixed $value): string
    {
        return self::sanitizeImageUrl($value);
    }

    /** Accept only PNG, JPEG and WebP links that are safe to use. */
    public static function sanitizeImageUrl(mixed $value): string
    {
        $url = self::url($value);
        if ($url === '' || str_starts_with($url, '#') || preg_match('/^(?:tel|mailto):/i', $url)) {
            return '';
        }
        $path = parse_url($url, PHP_URL_PATH);

        return is_string($path) && preg_match('/\.(?:png|jpe?g|webp)\z/i', $path) ? $url : '';
    }
}
