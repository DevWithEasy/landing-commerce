<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

final class PrimaryProductFromAst
{
    /** @param list<array<string, mixed>> $blocks */
    public static function extract(array $blocks): ?int
    {
        foreach ($blocks as $block) {
            if (! is_array($block)) {
                continue;
            }
            if (in_array($block['type'] ?? '', ['ProductSelectorBlock', 'CodCheckoutBlock'], true)) {
                $ids = $block['props']['productIds'] ?? null;
                if (is_array($ids) && ! empty($ids)) {
                    return (int) $ids[0];
                }
                if (! empty($block['props']['productId'])) {
                    return (int) $block['props']['productId'];
                }
            }
            if (! empty($block['children']) && is_array($block['children'])) {
                $id = self::extract($block['children']);
                if ($id !== null) {
                    return $id;
                }
            }
        }

        return null;
    }
}
