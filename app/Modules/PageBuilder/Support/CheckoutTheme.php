<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Support;

/**
 * Lets the checkout block follow the active theme colour.
 *
 * Older checkout blocks stored copies of the theme colour that was active when
 * they were added, so they kept that colour after the preset changed. Those
 * untouched copies are dropped here; colours the merchant picked are kept.
 * Mirrors `followCheckoutTheme` in resources/js/Builder/blocks/codCheckoutDesign.ts.
 */
final class CheckoutTheme
{
    /** Props that follow the accent/theme colour while they are empty. */
    public const THEME_KEYS = [
        'highlightColor', 'accentColor', 'badgeBgColor', 'badgeTextColor', 'cardBorderColor',
        'inputFocusColor', 'inputFocusRingColor', 'selectedMarkColor', 'productCardSelectedBgColor',
        'productCardSelectedBorderColor', 'productPriceColor', 'variantSelectedBgColor',
        'variantSelectedBorderColor', 'shippingBgColor', 'shippingBorderColor', 'summaryTotalColor',
        'buttonBgColor', 'buttonHoverBgColor', 'buttonBorderColor', 'buttonShadow', 'trustIconColor',
    ];

    public const LEGACY_CARD_SHADOW = '0 25px 50px -12px rgb(0 0 0 / 0.25)';

    /**
     * @param  array<string, mixed>  $props
     * @return array<string, mixed>
     */
    public static function follow(array $props): array
    {
        $copies = self::legacyCopies($props);

        if ($copies !== []) {
            $borderWasDefault = self::isCopy($props['cardBorderColor'] ?? null, $copies);

            foreach (self::THEME_KEYS as $key) {
                if (self::isCopy($props[$key] ?? null, $copies)) {
                    unset($props[$key]);
                }
            }

            if ($borderWasDefault && ($props['cardBorderWidth'] ?? null) === '2px' && ($props['cardBorderStyle'] ?? 'solid') === 'solid') {
                unset($props['cardBorderWidth']);
            }

            if (($props['cardShadow'] ?? null) === self::LEGACY_CARD_SHADOW) {
                unset($props['cardShadow']);
            }
        }

        foreach ([...self::THEME_KEYS, 'cardBorderWidth', 'cardShadow'] as $key) {
            if (is_string($props[$key] ?? null) && trim($props[$key]) === '') {
                unset($props[$key]);
            }
        }

        return $props;
    }

    /**
     * Every colour the old defaults derived from one theme colour. The focus ring
     * and button shadow stored that colour as RGB, which identifies it.
     *
     * @param  array<string, mixed>  $props
     * @return list<string>
     */
    private static function legacyCopies(array $props): array
    {
        foreach (['inputFocusRingColor' => '/^rgba\((\d+), ?(\d+), ?(\d+), ?0\.18\)$/', 'buttonShadow' => '/^0 20px 25px -5px rgba\((\d+), ?(\d+), ?(\d+), ?0\.3\)$/'] as $key => $pattern) {
            if (! is_string($props[$key] ?? null) || preg_match($pattern, $props[$key], $match) !== 1) {
                continue;
            }

            $rgb = array_map(static fn (string $channel): int => min(255, (int) $channel), array_slice($match, 1));
            $hex = sprintf('#%02x%02x%02x', ...$rgb);
            $tint = sprintf('#%02x%02x%02x', ...array_map(
                static fn (int $channel): int => (int) round(255 * 0.92 + $channel * 0.08),
                $rgb
            ));

            $short = $hex[1] === $hex[2] && $hex[3] === $hex[4] && $hex[5] === $hex[6]
                ? ['#'.$hex[1].$hex[3].$hex[5]]
                : [];

            return [
                $hex,
                ...$short,
                $tint,
                sprintf('rgba(%d, %d, %d, 0.18)', ...$rgb),
                sprintf('0 20px 25px -5px rgba(%d, %d, %d, 0.3)', ...$rgb),
                // Blocks added while no theme colour was set used these greens.
                ...($hex === '#10b981' ? ['#16a34a', '#059669', '#047857', '#065f46', '#d1fae5', '#ecfdf5'] : []),
            ];
        }

        return [];
    }

    /** @param list<string> $copies */
    private static function isCopy(mixed $value, array $copies): bool
    {
        return is_string($value) && in_array(strtolower(trim($value)), $copies, true);
    }
}
