<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

use App\Modules\Settings\Services\SettingsService;

/** Allowlisted presentation data; merchant text must always be rendered as text. */
final class StorefrontCustomizerConfig
{
    /** Shared allowlists for both request validation and defensive sanitization. */
    public const LAYOUT_CHOICES = [
        'hero_layout' => ['boxed_slider', 'bento_split', 'sidebar_mega_hero', 'compact_flash_hero', 'full_cover', 'gallery_frame', 'banner_row', 'photo_pair', 'product_stage', 'arch_window', 'deal_board', 'room_view', 'play_blocks', 'book_shelf', 'search_first', 'slant_split'],
        'category_layout' => ['grid_cards', 'circle_story', 'icon_pills', 'tall_lookbook', 'mosaic_tiles', 'name_index', 'directory', 'aisle_shelf', 'color_blocks', 'text_labels', 'need_list', 'slant_panels'],
        'promo_layout' => ['dual_split', 'full_strip', 'three_column_mini', 'asymmetric_showcase'],
        'section_heading_style' => ['classic', 'centered', 'accent_bar'],
        'trust_layout' => ['boxed', 'line'],
        'card_variant' => ['classic', 'editorial_minimal', 'tech_spec', 'grocery_quick_qty', 'bazaar_express'],
        'shop_layout' => ['left_sidebar', 'top_filter_bar', 'compact_catalog'],
        'shop_hero_style' => ['brand_banner', 'clean_minimal_header', 'compact_breadcrumb'],
        'default_view' => ['grid', 'list'],
        'detail_layout' => ['split_gallery', 'editorial_stacked', 'spec_first_wide'],
        'tabs_style' => ['accordion', 'tabs', 'stacked_cards'],
        'checkout_layout' => ['two_column_classic', 'express_single_column', 'compact_boxed'],
    ];

    /** @return array<string, mixed> */
    public static function defaultProductCardConfig(SettingsService $settings): array
    {
        $colors = $settings->getStorefrontColors();

        return [
            'card_variant' => 'classic', 'card_style' => 'bordered', 'image_aspect' => '4/5', 'hover_zoom' => true,
            'border_radius' => 'xl', 'text_align' => 'left', 'desktop_columns' => 4, 'mobile_columns' => 2,
            'show_discount_badge' => true, 'show_stock_badge' => true, 'show_category' => false, 'show_wishlist' => true,
            'button_mode' => 'both', 'button_style' => 'solid',
            'desktop_button_layout' => 'same_row', 'mobile_button_layout' => 'two_rows',
            'add_to_cart_label' => 'Add to Cart',
            'order_now_label' => 'Order Now', 'out_of_stock_label' => 'Stock Out',
            'colors' => [
                'card_bg' => $colors['surface'], 'card_border' => $colors['line'], 'title_color' => $colors['ink'],
                'sale_price_color' => $colors['price'], 'regular_price_color' => $colors['muted'],
                'badge_bg' => $colors['sale'], 'badge_text' => '#ffffff', 'button_bg' => $colors['cta'],
                'button_text' => $colors['cta-text'], 'secondary_button_bg' => $colors['brand'], 'secondary_button_text' => '#ffffff',
            ],
        ];
    }

    /** @return array<string, mixed> */
    public static function defaultHomepageConfig(): array
    {
        $sections = [
            ['hero_slider', ''], ['categories', ''], ['new_arrivals', 'New Arrivals'],
            ['category_sections', ''], ['other_products', 'Other Products'], ['promo_banners', ''], ['trust_badges', ''],
        ];

        return [
            'hero_layout' => 'boxed_slider', 'category_layout' => 'grid_cards',
            'promo_layout' => 'dual_split', 'section_heading_style' => 'classic', 'trust_layout' => 'boxed',
            'sections' => array_map(static fn (array $entry): array => [
                'key' => $entry[0], 'enabled' => true, 'title' => $entry[1], 'subtitle' => '',
                'view_all_label' => in_array($entry[0], ['new_arrivals', 'category_sections', 'other_products'], true) ? 'View All' : '',
            ] + (isset(HomepageSections::LAYOUTS[$entry[0]]) ? ['layout' => HomepageSections::LAYOUTS[$entry[0]][0]] : []), $sections),
            'trust_badges' => [
                ['id' => 'delivery', 'icon' => 'truck', 'title' => 'Fast Delivery', 'subtitle' => 'All over Bangladesh', 'visible' => true],
                ['id' => 'return', 'icon' => 'refresh', 'title' => 'Easy Return', 'subtitle' => '7 days hassle-free return', 'visible' => true],
                ['id' => 'payment', 'icon' => 'shield', 'title' => 'Secure Payment', 'subtitle' => '100% secure & COD options', 'visible' => true],
                ['id' => 'support', 'icon' => 'headphones', 'title' => 'Customer Support', 'subtitle' => 'Dedicated support anytime', 'visible' => true],
            ],
        ];
    }

    /** @return array<string, mixed> */
    public static function defaultProductCheckoutConfig(SettingsService $settings): array
    {
        $colors = $settings->getStorefrontColors();

        return [
            'shop' => ['shop_layout' => 'left_sidebar', 'shop_hero_style' => 'brand_banner', 'default_view' => 'grid'],
            'product_detail' => [
                'detail_layout' => 'split_gallery', 'tabs_style' => 'accordion',
                'show_delivery_box' => true, 'show_return_policy' => true, 'show_wishlist_button' => true,
                'show_whatsapp_order' => true, 'show_related_products' => true,
                'add_to_cart_label' => 'Add to Cart', 'order_now_label' => 'Order Now',
                'whatsapp_order_label' => 'Order via WhatsApp', 'related_title' => 'You Might Also Like',
                'colors' => [
                    'primary_btn_bg' => $colors['brand'], 'primary_btn_text' => '#ffffff',
                    'secondary_btn_bg' => $colors['cta'], 'secondary_btn_text' => $colors['cta-text'],
                    'whatsapp_btn_bg' => '#25d366', 'whatsapp_btn_text' => '#ffffff',
                ],
            ],
            'checkout' => [
                'checkout_layout' => 'two_column_classic',
                'page_title' => 'Checkout', 'page_subtitle' => 'Complete your order in a few simple steps.',
                'submit_button_label' => 'Place Order', 'submit_button_bg' => $colors['cta'],
                'submit_button_text' => $colors['cta-text'], 'show_trust_note' => true,
                'trust_note_text' => '',
            ],
        ];
    }

    /** @param array<string, mixed> $input @return array<string, mixed> */
    public static function sanitizeProductCardConfig(array $input, SettingsService $settings): array
    {
        $defaults = self::defaultProductCardConfig($settings);
        $result = self::sanitizeFields($input, $defaults, [
            'card_variant' => self::LAYOUT_CHOICES['card_variant'],
            'card_style' => ['bordered', 'shadow', 'minimal'], 'image_aspect' => ['1/1', '4/5', '4/3'],
            'border_radius' => ['none', 'md', 'xl', '2xl'], 'text_align' => ['left', 'center'],
            'button_mode' => ['icon_cart', 'add_to_cart', 'order_now', 'both', 'none'], 'button_style' => ['solid', 'outline'],
            'desktop_button_layout' => ['same_row', 'two_rows'], 'mobile_button_layout' => ['two_rows', 'same_row'],
        ], ['add_to_cart_label' => 120, 'order_now_label' => 120, 'out_of_stock_label' => 120]);
        foreach (['desktop_columns' => [3, 4, 5], 'mobile_columns' => [1, 2]] as $key => $allowed) {
            $value = $input[$key] ?? null;
            $number = is_int($value) || (is_string($value) && ctype_digit($value) && strlen($value) <= 2) ? (int) $value : null;
            $result[$key] = in_array($number, $allowed, true) ? $number : $defaults[$key];
        }
        $result['colors'] = self::colors(self::section($input, 'colors'), $defaults['colors']);

        return $result;
    }

    /** @param array<string, mixed> $input @return array<string, mixed> */
    public static function sanitizeHomepageConfig(array $input): array
    {
        $defaults = self::defaultHomepageConfig();
        $byKey = [];
        foreach ($defaults['sections'] as $section) {
            $byKey[$section['key']] = $section;
        }
        $sections = [];
        $addedIds = [];
        foreach (array_slice(self::section($input, 'sections'), 0, 100) as $item) {
            $added = is_array($item) ? HomepageSections::added($item) : null;
            if ($added !== null) {
                if (! isset($addedIds[$added['id']]) && count($addedIds) < HomepageSections::MAX_ADDED) {
                    $addedIds[$added['id']] = true;
                    $sections[] = $added;
                }

                continue;
            }
            if (! is_array($item) || ! is_string($item['key'] ?? null) || ! isset($byKey[$item['key']])) {
                continue;
            }
            $key = $item['key'];
            $sanitizedSection = self::sanitizeFields($item, $byKey[$key], [], ['title' => 160, 'subtitle' => 300, 'view_all_label' => 120]);
            if ($key === 'other_products' && $sanitizedSection['title'] === 'Others Product') {
                $sanitizedSection['title'] = 'Other Products';
            }
            if (isset(HomepageSections::LAYOUTS[$key])) {
                $sanitizedSection['layout'] = HomepageSections::layout($key, $item['layout'] ?? null);
            }
            $sections[] = $sanitizedSection;
            unset($byKey[$key]);
        }
        foreach ($byKey as $section) {
            $sections[] = $section;
        }
        $badges = [];
        $usedIds = [];
        $source = array_key_exists('trust_badges', $input) && is_array($input['trust_badges']) ? $input['trust_badges'] : $defaults['trust_badges'];
        foreach (array_slice($source, 0, 4) as $index => $badge) {
            if (! is_array($badge)) {
                continue;
            }
            $id = is_string($badge['id'] ?? null) && preg_match('/\A[a-zA-Z0-9_-]{1,80}\z/', $badge['id']) ? $badge['id'] : 'badge-'.$index;
            if (isset($usedIds[$id])) {
                $id = 'badge-'.$index;
                while (isset($usedIds[$id])) {
                    $id .= '-';
                }
            }
            $usedIds[$id] = true;
            $badges[] = [
                'id' => $id, 'icon' => self::choice($badge['icon'] ?? null, ['truck', 'shield', 'refresh', 'headphones'], 'truck'),
                'title' => self::text($badge['title'] ?? '', 120), 'subtitle' => self::text($badge['subtitle'] ?? '', 200),
                'visible' => self::boolean($badge['visible'] ?? null, true),
            ];
        }

        $result = self::sanitizeFields($input, $defaults, array_intersect_key(self::LAYOUT_CHOICES, array_flip(['hero_layout', 'category_layout', 'promo_layout', 'section_heading_style', 'trust_layout'])), []);
        $result['sections'] = $sections;
        $result['trust_badges'] = $badges;

        return $result;
    }

    /** @param array<string, mixed> $input @return array<string, mixed> */
    public static function sanitizeProductCheckoutConfig(array $input, SettingsService $settings): array
    {
        $defaults = self::defaultProductCheckoutConfig($settings);
        $shop = self::sanitizeFields(self::section($input, 'shop'), $defaults['shop'], array_intersect_key(self::LAYOUT_CHOICES, array_flip(['shop_layout', 'shop_hero_style', 'default_view'])), []);
        $detail = self::section($input, 'product_detail');
        $checkout = self::section($input, 'checkout');
        $product = self::sanitizeFields($detail, $defaults['product_detail'], array_intersect_key(self::LAYOUT_CHOICES, array_flip(['detail_layout', 'tabs_style'])), [
            'add_to_cart_label' => 120, 'order_now_label' => 120, 'whatsapp_order_label' => 120, 'related_title' => 160,
        ]);
        $product['colors'] = self::colors(self::section($detail, 'colors'), $defaults['product_detail']['colors']);
        $checkoutResult = self::sanitizeFields($checkout, $defaults['checkout'], ['checkout_layout' => self::LAYOUT_CHOICES['checkout_layout']], [
            'page_title' => 160, 'page_subtitle' => 300, 'submit_button_label' => 120, 'trust_note_text' => 300,
        ]);
        foreach (['submit_button_bg', 'submit_button_text'] as $key) {
            $checkoutResult[$key] = self::color($checkout[$key] ?? null, $defaults['checkout'][$key]);
        }

        return ['shop' => $shop, 'product_detail' => $product, 'checkout' => $checkoutResult];
    }

    /** @param array<string, mixed> $input @param array<string, mixed> $defaults @param array<string, list<string>> $choices @param array<string, int> $textLimits @return array<string, mixed> */
    private static function sanitizeFields(array $input, array $defaults, array $choices, array $textLimits): array
    {
        $result = $defaults;
        foreach ($defaults as $key => $default) {
            $value = array_key_exists($key, $input) ? $input[$key] : $default;
            if (isset($choices[$key])) {
                $result[$key] = self::choice($value, $choices[$key], $default);
            } elseif (isset($textLimits[$key])) {
                $result[$key] = $value === null ? '' : (is_string($value) ? self::text($value, $textLimits[$key]) : $default);
            } elseif (is_bool($default)) {
                $result[$key] = self::boolean($value, $default);
            }
        }

        return $result;
    }

    /** @return array<mixed> */
    private static function section(array $input, string $key): array
    {
        return is_array($input[$key] ?? null) ? $input[$key] : [];
    }

    private static function boolean(mixed $value, bool $default): bool
    {
        return match ($value) {
            true, 1, '1' => true, false, 0, '0' => false, default => $default
        };
    }

    /** @param list<string> $allowed */
    private static function choice(mixed $value, array $allowed, string $default): string
    {
        return is_string($value) && in_array($value, $allowed, true) ? $value : $default;
    }

    private static function text(mixed $value, int $limit): string
    {
        if (! is_string($value)) {
            return '';
        }
        $text = preg_replace('/[\x00-\x1f\x7f]/u', '', strip_tags($value));

        return mb_substr(trim($text ?? ''), 0, $limit);
    }

    private static function color(mixed $value, string $default): string
    {
        return is_string($value) && preg_match('/\A#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6})\z/', $value) ? $value : $default;
    }

    /** @param array<mixed> $input @param array<string, string> $defaults @return array<string, string> */
    private static function colors(array $input, array $defaults): array
    {
        $result = [];
        foreach ($defaults as $key => $default) {
            $result[$key] = self::color($input[$key] ?? null, $default);
        }

        return $result;
    }
}
