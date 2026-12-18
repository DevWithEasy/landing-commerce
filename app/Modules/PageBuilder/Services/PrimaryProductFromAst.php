<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

final class PrimaryProductFromAst
{
    /** @param list<array<string, mixed>> $blocks */
    public static function extract(array $blocks): ?int
    {
        return self::extractAll($blocks)[0] ?? null;
    }

    /**
     * Extract all explicit product IDs from the first configured commerce block.
     *
     * @param  list<array<string, mixed>>  $blocks
     * @return list<int>
     */
    public static function extractAll(array $blocks): array
    {
        foreach ($blocks as $block) {
            if (! is_array($block)) {
                continue;
            }
            if (in_array($block['type'] ?? '', ['ProductSelectorBlock', 'CodCheckoutBlock'], true)) {
                $ids = $block['props']['productIds'] ?? null;
                if (is_array($ids) && ! empty($ids)) {
                    $normalized = array_values(array_unique(array_filter(array_map('intval', $ids), static fn (int $id): bool => $id > 0)));
                    if ($normalized !== []) {
                        return $normalized;
                    }
                }
                if (! empty($block['props']['productId']) && (int) $block['props']['productId'] > 0) {
                    return [(int) $block['props']['productId']];
                }
            }
            if (! empty($block['children']) && is_array($block['children'])) {
                $ids = self::extractAll($block['children']);
                if ($ids !== []) {
                    return $ids;
                }
            }
        }

        return [];
    }
}
