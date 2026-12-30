<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Support;

use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\PageBuilder\Services\BusinessContactLinks;

/**
 * Finds blocks the merchant has not filled in yet. The Builder and the preview
 * still show them; customers never see a bare heading or an empty frame.
 */
final class EmptyBlock
{
    /** @param  array<string, mixed>  $props */
    public static function check(string $type, array $props): bool
    {
        return match ($type) {
            'ImageBlock' => ! self::image($props['imageUrl'] ?? null),
            'BeforeAfterBlock' => ! self::image($props['beforeImageUrl'] ?? null) || ! self::image($props['afterImageUrl'] ?? null),
            'VideoBlock' => BlockRendererService::formatVideoEmbedUrl(self::text($props['videoUrl'] ?? null)) === '',
            'ScreenshotReviewCarouselBlock' => ! self::any($props['items'] ?? null, static fn (array $item): bool => self::image($item['imageUrl'] ?? null)),
            'ImageGalleryBlock' => ! self::any($props['galleryImages'] ?? null, static fn (array $item): bool => self::image($item['imageUrl'] ?? null)),
            'DeliveryPaymentBlock' => ! self::any($props['items'] ?? null, static fn (array $item): bool => self::text($item['description'] ?? null) !== ''),
            'ProductSpecificationsBlock' => ! self::any($props['specRows'] ?? null, static fn (array $row): bool => self::text($row['label'] ?? null) !== '' && self::text($row['value'] ?? null) !== ''),
            'SizeGuideBlock' => ! self::image($props['imageUrl'] ?? null)
                && ! self::any(is_array($props['sizeChart'] ?? null) ? ($props['sizeChart']['rows'] ?? null) : null, static fn (array $row): bool => is_array($row['cells'] ?? null) && self::text($row['cells'][0] ?? null) !== ''),
            'DeliveryReturnPolicyBlock' => ! self::filled($props, ['deliveryText' => 'showDelivery', 'deliveryLink' => 'showDelivery', 'returnText' => 'showReturn', 'returnLink' => 'showReturn']),
            'BusinessContactBlock' => ! self::filled($props, ['businessName' => 'showBusinessName', 'address' => 'showAddress', 'phone' => 'showPhone', 'email' => 'showEmail', 'businessHours' => 'showBusinessHours', 'websiteUrl' => 'showWebsite'])
                && ! self::any($props['contactLinks'] ?? null, static fn (array $link): bool => self::text($link['label'] ?? null) !== '' && BusinessContactLinks::web($link['url'] ?? null) !== ''),
            'FooterBlock' => ! self::filled($props, ['brandName' => '', 'brandDescription' => '', 'address' => '', 'phone' => '', 'email' => '', 'copyright' => ''])
                && ! self::any($props['groups'] ?? null, static fn (array $group): bool => self::any($group['links'] ?? null, static fn (array $link): bool => self::text($link['label'] ?? null) !== '' && BusinessContactLinks::navigation($link['url'] ?? null) !== '')),
            default => false,
        };
    }

    private static function text(mixed $value): string
    {
        return is_string($value) ? trim($value) : '';
    }

    private static function image(mixed $value): bool
    {
        return ! in_array(BlockRendererService::sanitizeUrl(self::text($value)), ['', '#'], true);
    }

    /** @param  callable(array<string, mixed>): bool  $hasContent */
    private static function any(mixed $items, callable $hasContent): bool
    {
        foreach (is_array($items) ? $items : [] as $item) {
            if (is_array($item) && ($item['visible'] ?? true) !== false && $hasContent($item)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $props
     * @param  array<string, string>  $fields  value key => visibility key ('' when always shown)
     */
    private static function filled(array $props, array $fields): bool
    {
        foreach ($fields as $key => $visibleKey) {
            if (self::text($props[$key] ?? null) !== '' && ($visibleKey === '' || ($props[$visibleKey] ?? true) !== false)) {
                return true;
            }
        }

        return false;
    }
}
