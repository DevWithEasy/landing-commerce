<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Support;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Support\Collection;

/** Stored configuration is untrusted; checkout must independently validate and lock inventory. */
final class LandingPageFunnelConfig
{
    public static function defaults(): array
    {
        return [
            'checkout_product_source' => 'block_default',
            'product_selection_mode' => 'block_default',
            'shipping_mode' => 'global',
            'free_shipping_label' => 'Free Delivery',
            'shipping_method_ids' => [],
            'payment_mode' => 'global',
            'payment_method_codes' => [],
            'order_bump' => [
                'enabled' => false, 'product_id' => null, 'variant_id' => null,
                'badge_text' => '', 'headline' => '', 'description' => '',
                'offer_price' => null, 'highlight_color' => '#f59e0b',
            ],
            'upsell' => [
                'enabled' => false, 'product_id' => null, 'variant_id' => null, 'headline' => '', 'description' => '', 'offer_price' => null,
            ],
            'thank_you' => [
                'custom_title' => '', 'custom_message' => '', 'whatsapp_button_text' => '', 'whatsapp_message_prefix' => '',
            ],
        ];
    }

    /** @param array<string, mixed> $input */
    public static function sanitize(array $input): array
    {
        $defaults = self::defaults();
        $bump = is_array($input['order_bump'] ?? null) ? $input['order_bump'] : [];
        $upsell = is_array($input['upsell'] ?? null) ? $input['upsell'] : [];
        $thanks = is_array($input['thank_you'] ?? null) ? $input['thank_you'] : [];
        $ids = [];
        foreach (is_array($input['shipping_method_ids'] ?? null) ? $input['shipping_method_ids'] : [] as $value) {
            $id = self::positiveId($value);
            if ($id !== null) {
                $ids[$id] = $id;
            }
        }
        $codes = [];
        foreach (is_array($input['payment_method_codes'] ?? null) ? $input['payment_method_codes'] : [] as $code) {
            if (is_string($code) && preg_match('/\A[a-z0-9][a-z0-9_-]{0,49}\z/', $code) === 1) {
                $codes[$code] = $code;
            }
        }
        $color = $bump['highlight_color'] ?? null;

        return [
            'checkout_product_source' => in_array($input['checkout_product_source'] ?? null, ['block_default', 'linked', 'widgets'], true) ? $input['checkout_product_source'] : 'block_default',
            'product_selection_mode' => in_array($input['product_selection_mode'] ?? null, ['block_default', 'single', 'multiple'], true) ? $input['product_selection_mode'] : 'block_default',
            'shipping_mode' => in_array($input['shipping_mode'] ?? null, ['global', 'free', 'custom_methods'], true) ? $input['shipping_mode'] : 'global',
            'free_shipping_label' => self::text($input['free_shipping_label'] ?? $defaults['free_shipping_label'], 120),
            'shipping_method_ids' => array_values($ids),
            'payment_mode' => in_array($input['payment_mode'] ?? null, ['global', 'cod_only', 'custom_methods'], true) ? $input['payment_mode'] : 'global',
            'payment_method_codes' => array_values($codes),
            'order_bump' => [
                'enabled' => in_array($bump['enabled'] ?? false, [true, 1, '1'], true),
                'product_id' => self::positiveId($bump['product_id'] ?? null),
                'variant_id' => self::positiveId($bump['variant_id'] ?? null),
                'badge_text' => self::text($bump['badge_text'] ?? '', 80),
                'headline' => self::text($bump['headline'] ?? '', 160),
                'description' => self::text($bump['description'] ?? '', 500),
                'offer_price' => self::money($bump['offer_price'] ?? null),
                'highlight_color' => is_string($color) && preg_match('/\A#[0-9a-f]{6}\z/i', $color) === 1 ? strtolower($color) : '#f59e0b',
            ],
            'upsell' => [
                'enabled' => in_array($upsell['enabled'] ?? false, [true, 1, '1'], true),
                'product_id' => self::positiveId($upsell['product_id'] ?? null),
                'variant_id' => self::positiveId($upsell['variant_id'] ?? null),
                'headline' => self::text($upsell['headline'] ?? '', 160),
                'description' => self::text($upsell['description'] ?? '', 500),
                'offer_price' => self::money($upsell['offer_price'] ?? null),
            ],
            'thank_you' => [
                'custom_title' => self::text($thanks['custom_title'] ?? '', 160),
                'custom_message' => self::text($thanks['custom_message'] ?? '', 2000),
                'whatsapp_button_text' => self::text($thanks['whatsapp_button_text'] ?? '', 120),
                'whatsapp_message_prefix' => self::text($thanks['whatsapp_message_prefix'] ?? '', 500),
            ],
        ];
    }

    /**
     * The optional already-loaded active methods avoid an extra public query.
     * An empty custom allowlist remains empty (fail closed), never global.
     *
     * @param  Collection<int, ShippingMethod>|null  $activeMethods
     * @return array{mode: string, methods: Collection<int, ShippingMethod>, free_label: string}
     */
    public static function resolveShippingMethods(LandingPage $page, ?Collection $activeMethods = null): array
    {
        $config = self::sanitize(is_array($page->funnel_settings) ? $page->funnel_settings : []);
        $mode = $config['shipping_mode'];
        if ($mode === 'free') {
            return ['mode' => $mode, 'methods' => new Collection, 'free_label' => $config['free_shipping_label'] ?: 'Free Delivery'];
        }
        $methods = $activeMethods ?? ShippingMethod::query()->active()->orderBy('sort_order')->orderBy('id')->get();
        $methods = $methods->filter(static fn (ShippingMethod $method): bool => (bool) $method->is_active
            && ($mode !== 'custom_methods' || in_array((int) $method->id, $config['shipping_method_ids'], true)))->values();

        return ['mode' => $mode, 'methods' => $methods, 'free_label' => $config['free_shipping_label'] ?: 'Free Delivery'];
    }

    /**
     * Preview only; checkout must reload and lock the variant and recompute its price.
     * When available, pass a variant with product.primaryImage and images already loaded.
     *
     * @return array<string, mixed>|null
     */
    public static function resolveOrderBump(LandingPage $page, ?ProductVariant $preloadedVariant = null): ?array
    {
        $config = self::sanitize(is_array($page->funnel_settings) ? $page->funnel_settings : []);
        $bump = $config['order_bump'];
        $offer = self::resolveOffer($bump, $preloadedVariant);

        return $offer === null ? null : $offer + ['badge_text' => $bump['badge_text'], 'highlight_color' => $bump['highlight_color']];
    }

    /**
     * The thank-you page offer, with the price shown to the customer. Accepting it checks everything again.
     *
     * @return array<string, mixed>|null
     */
    public static function resolveUpsell(LandingPage $page): ?array
    {
        return self::resolveOffer(self::sanitize(is_array($page->funnel_settings) ? $page->funnel_settings : [])['upsell']);
    }

    /**
     * @param  array<string, mixed>  $bump
     * @return array<string, mixed>|null
     */
    private static function resolveOffer(array $bump, ?ProductVariant $preloadedVariant = null): ?array
    {
        if (! $bump['enabled'] || $bump['product_id'] === null || $bump['variant_id'] === null) {
            return null;
        }
        $variant = $preloadedVariant ?? ProductVariant::query()->with(['product.primaryImage', 'images'])->whereKey($bump['variant_id'])->first();
        if ($variant === null || (int) $variant->id !== $bump['variant_id'] || (int) $variant->product_id !== $bump['product_id']) {
            return null;
        }
        $variant->loadMissing(['product.primaryImage', 'images']);
        $product = $variant->product;
        if ($product === null || $product->status !== 'active' || ($variant->manage_stock && $variant->stock_quantity < 1)) {
            return null;
        }
        $regular = self::money($variant->regular_price);
        $current = self::money($variant->sale_price ?? $variant->regular_price);
        if ($regular === null || $current === null) {
            return null;
        }
        $offer = $bump['offer_price'];
        $effective = $offer !== null && self::cents($offer) < self::cents($current) ? $offer : $current;
        $image = $variant->images->first() ?? $product->primaryImage;

        return [
            'product_id' => (int) $product->id, 'variant_id' => (int) $variant->id,
            'product_title' => $product->title, 'variant_name' => $variant->name,
            'image_url' => $image?->url, 'regular_price' => $regular, 'current_price' => $current,
            'offer_price' => $effective, 'headline' => $bump['headline'], 'description' => $bump['description'],
        ];
    }

    private static function text(mixed $value, int $limit): string
    {
        return is_string($value) ? mb_substr(trim(strip_tags($value)), 0, $limit, 'UTF-8') : '';
    }

    private static function positiveId(mixed $value): ?int
    {
        if ((! is_string($value) && ! is_int($value)) || preg_match('/\A[1-9][0-9]*\z/', (string) $value) !== 1) {
            return null;
        }
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        return $id === false ? null : $id;
    }

    /** Canonical decimal(12,2) string; never convert money to binary floating point. */
    private static function money(mixed $value): ?string
    {
        if (! is_string($value) && ! is_int($value) && ! is_float($value)) {
            return null;
        }
        $value = trim((string) $value);
        if (preg_match('/\A(0|[1-9][0-9]{0,9})(?:\.([0-9]{1,2}))?\z/', $value, $parts) !== 1) {
            return null;
        }

        return $parts[1].'.'.str_pad($parts[2] ?? '', 2, '0');
    }

    private static function cents(string $value): int
    {
        [$whole, $fraction] = explode('.', $value);

        return (int) $whole * 100 + (int) $fraction;
    }
}
