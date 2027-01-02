<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

/** Allowlists and sanitizing for the homepage's sections: seven built-in ones plus any the merchant adds. */
final class HomepageSections
{
    /** Each of these exists once: it can be moved or hidden, never deleted. */
    public const BUILT_IN = ['hero_slider', 'categories', 'new_arrivals', 'category_sections', 'other_products', 'promo_banners', 'trust_badges'];

    /** Merchants may add several of these; every one has its own id. */
    public const ADDED = ['products', 'image_banner'];

    public const MAX_ADDED = 12;

    public const MAX_TOTAL = 19;

    /** Sections added by a theme preset carry this prefix, so the next preset can replace them. */
    public const PRESET_PREFIX = 'preset-';

    public const ID_PATTERN = '/\A[a-zA-Z0-9_-]{1,80}\z/';

    public const FIELDS = ['key', 'id', 'enabled', 'title', 'subtitle', 'view_all_label', 'layout', 'source', 'category_id', 'limit', 'image_url', 'link_url'];

    private const PRODUCT_LAYOUTS = ['grid', 'carousel', 'price_list', 'directory_list', 'feature', 'lookbook', 'staggered', 'wide_cards', 'shelf', 'dense'];

    /** The first layout is the default. */
    public const LAYOUTS = [
        'new_arrivals' => self::PRODUCT_LAYOUTS,
        'other_products' => self::PRODUCT_LAYOUTS,
        'products' => self::PRODUCT_LAYOUTS,
        'category_sections' => ['grid', 'carousel', 'price_list', 'feature', 'lookbook', 'staggered', 'wide_cards', 'shelf', 'dense', 'aisles', 'tabs'],
        'image_banner' => ['boxed', 'full', 'split'],
    ];

    public const SOURCES = ['latest', 'on_sale', 'best_selling', 'category'];

    public const LIMITS = [4, 6, 8, 12];

    /**
     * Clean one added section. Returns null when it cannot be identified.
     *
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>|null
     */
    public static function added(array $item): ?array
    {
        $key = $item['key'] ?? null;
        $id = $item['id'] ?? null;
        if (! in_array($key, self::ADDED, true) || ! is_string($id) || ! preg_match(self::ID_PATTERN, $id)) {
            return null;
        }
        $section = [
            'key' => $key, 'id' => $id, 'enabled' => self::boolean($item['enabled'] ?? true),
            'title' => self::text($item['title'] ?? '', 160), 'subtitle' => self::text($item['subtitle'] ?? '', 300),
            'view_all_label' => self::text($item['view_all_label'] ?? '', 120), 'layout' => self::layout($key, $item['layout'] ?? null),
        ];
        if ($key === 'image_banner') {
            return $section + [
                'image_url' => HeaderFooterConfig::sanitizeImageUrl($item['image_url'] ?? null),
                'link_url' => is_string($item['link_url'] ?? null) ? HeaderFooterConfig::sanitizeSafeUrl($item['link_url']) : '',
            ];
        }
        $categoryId = filter_var($item['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $limit = filter_var($item['limit'] ?? null, FILTER_VALIDATE_INT);

        return $section + [
            'source' => in_array($item['source'] ?? null, self::SOURCES, true) ? $item['source'] : 'latest',
            'category_id' => $categoryId === false ? null : $categoryId,
            'limit' => in_array($limit, self::LIMITS, true) ? $limit : 8,
        ];
    }

    public static function layout(string $key, mixed $value): string
    {
        return in_array($value, self::LAYOUTS[$key], true) ? $value : self::LAYOUTS[$key][0];
    }

    /**
     * Put a preset's sections in order while keeping the merchant's own ones.
     *
     * @param  list<array<string, mixed>>  $current  sanitized sections in use now
     * @param  array<string, mixed>  $preset
     * @return list<array<string, mixed>>
     */
    public static function arrange(array $current, array $preset): array
    {
        $builtIn = $kept = [];
        $shipped = self::shippedByPresets();
        foreach ($current as $section) {
            if (! isset($section['id'])) {
                $builtIn[$section['key']] = $section;
            } elseif (! in_array($section, $shipped, false)) {
                // The merchant added this section, or changed one that a preset had added.
                $kept[$section['id']] = $section;
            }
        }
        $result = [];
        foreach ($preset['homepage_order'] as $key) {
            $section = $builtIn[$key];
            if (isset(self::LAYOUTS[$key])) {
                $section['layout'] = self::layout($key, $preset['homepage_layouts'][$key] ?? null);
            }
            $result[] = $section;
            foreach ($preset['homepage_extra'] as $extra) {
                if ($extra['after'] === $key) {
                    $id = $extra['section']['id'];
                    $result[] = $kept[$id] ?? $extra['section'];
                    unset($kept[$id]);
                }
            }
        }

        return [...$result, ...array_values($kept)];
    }

    /** @return list<array<string, mixed>> */
    private static function shippedByPresets(): array
    {
        $sections = [];
        foreach (IndustryThemePresets::all() as $preset) {
            foreach ($preset['homepage_extra'] as $extra) {
                $sections[] = $extra['section'];
            }
        }

        return $sections;
    }

    private static function boolean(mixed $value): bool
    {
        return ! in_array($value, [false, 0, '0'], true);
    }

    private static function text(mixed $value, int $limit): string
    {
        return is_string($value) ? mb_substr(trim(preg_replace('/[\x00-\x1f\x7f]/u', '', strip_tags($value)) ?? ''), 0, $limit) : '';
    }
}
