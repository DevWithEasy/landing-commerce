<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

/** Server-owned presentation presets; merchant content is never part of a preset. */
final class IndustryThemePresets
{
    /** @return list<array<string, mixed>> */
    public static function all(): array
    {
        // Orange CTA/announcement backgrounds from the design use dark text to meet WCAG AA.
        $presets = [
            [
                'id' => 'velure_fashion',
                'name' => [
                    'en' => 'Velure Fashion & Apparel',
                    'bn' => 'ভেলুর ফ্যাশন ও পোশাক',
                ],
                'tagline' => [
                    'en' => 'Editorial warmth for fashion and lifestyle stores.',
                    'bn' => 'ফ্যাশন ও লাইফস্টাইল স্টোরের জন্য পরিশীলিত ডিজাইন।',
                ],
                'best_for' => [
                    'en' => ['Clothing', 'Panjabi', 'Saree', 'Footwear', 'Bags', 'Lifestyle'],
                    'bn' => ['পোশাক', 'পাঞ্জাবি', 'শাড়ি', 'জুতা', 'ব্যাগ', 'লাইফস্টাইল'],
                ],
                'swatch_colors' => ['#0b3b2e', '#f96d16', '#faf7f2', '#1c1917'],
                'theme' => [
                    'primary_color' => '#0b3b2e',
                    'secondary_color' => '#14532d',
                    'accent_color' => '#f96d16',
                    'background_color' => '#faf7f2',
                    'text_color' => '#1c1917',
                    'font_family' => '\'Hind Siliguri\', \'Inter\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#faf7f2',
                    'surface' => '#ffffff',
                    'soft' => '#f3ede4',
                    'line' => '#e7e5e4',
                    'brand' => '#0b3b2e',
                    'brand-hover' => '#082b21',
                    'heading' => '#0b3b2e',
                    'ink' => '#1c1917',
                    'body' => '#57534e',
                    'muted' => '#78716c',
                    'cta' => '#f96d16',
                    'cta-hover' => '#ea580c',
                    'cta-text' => '#1c1917',
                    'highlight' => '#f96d16',
                    'price' => '#ea580c',
                    'sale' => '#f96d16',
                    'header' => '#ffffff',
                    'footer' => '#0b3b2e',
                    'footer-text' => '#d1fae5',
                ],
                'header' => [
                    'layout_preset' => 'centered_logo',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#0b3b2e',
                        'text_color' => '#ffffff',
                    ],
                    'colors' => [
                        'bg_color' => '#ffffff',
                        'text_color' => '#1c1917',
                        'nav_bg_color' => '#ffffff',
                        'nav_text_color' => '#1c1917',
                        'border_color' => '#e7e5e4',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#0b3b2e',
                        'heading_color' => '#ecfdf5',
                        'text_color' => '#d1fae5',
                        'link_hover_color' => '#ffffff',
                        'border_color' => '#2b594b',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'minimal',
                    'image_aspect' => '4/5',
                    'hover_zoom' => true,
                    'border_radius' => 'xl',
                    'text_align' => 'left',
                    'desktop_columns' => 4,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => true,
                    'show_category' => false,
                    'show_wishlist' => true,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'new_arrivals', 'promo_banners', 'category_sections', 'other_products', 'trust_badges'],
            ],
            [
                'id' => 'techpulse_gadgets',
                'name' => [
                    'en' => 'TechPulse Electronics & Gadgets',
                    'bn' => 'টেকপালস ইলেকট্রনিকস ও গ্যাজেট',
                ],
                'tagline' => [
                    'en' => 'A crisp, modern storefront for electronics.',
                    'bn' => 'ইলেকট্রনিকসের জন্য আধুনিক ও পরিচ্ছন্ন স্টোরফ্রন্ট।',
                ],
                'best_for' => [
                    'en' => ['Smartwatches', 'Earbuds', 'Mobile Accessories', 'Home Appliances', 'Water Filters'],
                    'bn' => ['স্মার্টওয়াচ', 'ইয়ারবাড', 'মোবাইল এক্সেসরিজ', 'গৃহস্থালি যন্ত্র', 'পানি ফিল্টার'],
                ],
                'swatch_colors' => ['#1d4ed8', '#f97316', '#f8fafc', '#0f172a'],
                'theme' => [
                    'primary_color' => '#1d4ed8',
                    'secondary_color' => '#0f172a',
                    'accent_color' => '#f97316',
                    'background_color' => '#f8fafc',
                    'text_color' => '#0f172a',
                    'font_family' => '\'Inter\', \'Hind Siliguri\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#f8fafc',
                    'surface' => '#ffffff',
                    'soft' => '#f1f5f9',
                    'line' => '#e2e8f0',
                    'brand' => '#1d4ed8',
                    'brand-hover' => '#1e40af',
                    'heading' => '#0f172a',
                    'ink' => '#0f172a',
                    'body' => '#475569',
                    'muted' => '#64748b',
                    'cta' => '#1d4ed8',
                    'cta-hover' => '#1e40af',
                    'cta-text' => '#ffffff',
                    'highlight' => '#f97316',
                    'price' => '#dc2626',
                    'sale' => '#dc2626',
                    'header' => '#ffffff',
                    'footer' => '#0f172a',
                    'footer-text' => '#cbd5e1',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#0f172a',
                        'text_color' => '#f8fafc',
                    ],
                    'colors' => [
                        'bg_color' => '#ffffff',
                        'text_color' => '#0f172a',
                        'nav_bg_color' => '#1d4ed8',
                        'nav_text_color' => '#ffffff',
                        'border_color' => '#e2e8f0',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#0f172a',
                        'heading_color' => '#ffffff',
                        'text_color' => '#cbd5e1',
                        'link_hover_color' => '#38bdf8',
                        'border_color' => '#1e293b',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'bordered',
                    'image_aspect' => '1/1',
                    'hover_zoom' => true,
                    'border_radius' => 'md',
                    'text_align' => 'left',
                    'desktop_columns' => 4,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => true,
                    'show_category' => true,
                    'show_wishlist' => true,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'trust_badges', 'categories', 'category_sections', 'new_arrivals', 'promo_banners', 'other_products'],
            ],
            [
                'id' => 'silicon_pc',
                'name' => [
                    'en' => 'Silicon Computer & Hardware',
                    'bn' => 'সিলিকন কম্পিউটার ও হার্ডওয়্যার',
                ],
                'tagline' => [
                    'en' => 'A dense, professional catalog for hardware.',
                    'bn' => 'কম্পিউটার হার্ডওয়্যারের জন্য গোছানো ক্যাটালগ।',
                ],
                'best_for' => [
                    'en' => ['Laptops', 'PC Components', 'Monitors', 'Gaming Gear', 'Networking'],
                    'bn' => ['ল্যাপটপ', 'পিসি পার্টস', 'মনিটর', 'গেমিং গিয়ার', 'নেটওয়ার্কিং'],
                ],
                'swatch_colors' => ['#111827', '#4f46e5', '#f3f4f6', '#030712'],
                'theme' => [
                    'primary_color' => '#4f46e5',
                    'secondary_color' => '#111827',
                    'accent_color' => '#ef4444',
                    'background_color' => '#f3f4f6',
                    'text_color' => '#111827',
                    'font_family' => '\'Inter\', \'Hind Siliguri\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#f3f4f6',
                    'surface' => '#ffffff',
                    'soft' => '#e5e7eb',
                    'line' => '#d1d5db',
                    'brand' => '#111827',
                    'brand-hover' => '#030712',
                    'heading' => '#111827',
                    'ink' => '#111827',
                    'body' => '#374151',
                    'muted' => '#6b7280',
                    'cta' => '#4f46e5',
                    'cta-hover' => '#4338ca',
                    'cta-text' => '#ffffff',
                    'highlight' => '#ef4444',
                    'price' => '#dc2626',
                    'sale' => '#ef4444',
                    'header' => '#111827',
                    'footer' => '#030712',
                    'footer-text' => '#d1d5db',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#4f46e5',
                        'text_color' => '#ffffff',
                    ],
                    'colors' => [
                        'bg_color' => '#111827',
                        'text_color' => '#f9fafb',
                        'nav_bg_color' => '#1f2937',
                        'nav_text_color' => '#f9fafb',
                        'border_color' => '#374151',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#030712',
                        'heading_color' => '#ffffff',
                        'text_color' => '#9ca3af',
                        'link_hover_color' => '#ffffff',
                        'border_color' => '#1f2937',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'bordered',
                    'image_aspect' => '1/1',
                    'hover_zoom' => false,
                    'border_radius' => 'md',
                    'text_align' => 'left',
                    'desktop_columns' => 5,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => true,
                    'show_category' => true,
                    'show_wishlist' => false,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'two_rows',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'category_sections', 'new_arrivals', 'trust_badges', 'promo_banners', 'other_products'],
            ],
            [
                'id' => 'freshmart_grocery',
                'name' => [
                    'en' => 'FreshMart Grocery & Organic',
                    'bn' => 'ফ্রেশমার্ট গ্রোসারি ও অর্গানিক',
                ],
                'tagline' => [
                    'en' => 'A fresh, trustworthy shopping experience.',
                    'bn' => 'গ্রোসারি কেনাকাটায় সতেজ ও আস্থার পরিবেশ।',
                ],
                'best_for' => [
                    'en' => ['Organic Food', 'Honey', 'Spices', 'Grocery', 'Tea', 'Dates', 'Health Products'],
                    'bn' => ['অর্গানিক খাবার', 'মধু', 'মসলা', 'গ্রোসারি', 'চা', 'খেজুর', 'স্বাস্থ্যপণ্য'],
                ],
                'swatch_colors' => ['#15803d', '#84cc16', '#f7faf7', '#14532d'],
                'theme' => [
                    'primary_color' => '#15803d',
                    'secondary_color' => '#166534',
                    'accent_color' => '#d97706',
                    'background_color' => '#f7faf7',
                    'text_color' => '#14532d',
                    'font_family' => '\'Hind Siliguri\', \'Inter\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#f7faf7',
                    'surface' => '#ffffff',
                    'soft' => '#ecfdf5',
                    'line' => '#d1fae5',
                    'brand' => '#15803d',
                    'brand-hover' => '#166534',
                    'heading' => '#14532d',
                    'ink' => '#1e293b',
                    'body' => '#475569',
                    'muted' => '#64748b',
                    'cta' => '#15803d',
                    'cta-hover' => '#166534',
                    'cta-text' => '#ffffff',
                    'highlight' => '#d97706',
                    'price' => '#15803d',
                    'sale' => '#dc2626',
                    'header' => '#ffffff',
                    'footer' => '#14532d',
                    'footer-text' => '#dcfce7',
                ],
                'header' => [
                    'layout_preset' => 'clean_single_row',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#15803d',
                        'text_color' => '#ffffff',
                    ],
                    'colors' => [
                        'bg_color' => '#ffffff',
                        'text_color' => '#14532d',
                        'nav_bg_color' => '#ecfdf5',
                        'nav_text_color' => '#14532d',
                        'border_color' => '#d1fae5',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#14532d',
                        'heading_color' => '#ffffff',
                        'text_color' => '#bbf7d0',
                        'link_hover_color' => '#ffffff',
                        'border_color' => '#166534',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'bordered',
                    'image_aspect' => '1/1',
                    'hover_zoom' => true,
                    'border_radius' => 'xl',
                    'text_align' => 'center',
                    'desktop_columns' => 4,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => true,
                    'show_category' => false,
                    'show_wishlist' => false,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'trust_badges', 'new_arrivals', 'category_sections', 'promo_banners', 'other_products'],
            ],
            [
                'id' => 'bloom_cosmetics',
                'name' => [
                    'en' => 'Bloom Cosmetics & Beauty',
                    'bn' => 'ব্লুম কসমেটিকস ও বিউটি',
                ],
                'tagline' => [
                    'en' => 'Soft editorial styling for beauty brands.',
                    'bn' => 'বিউটি ব্র্যান্ডের জন্য কোমল ও মার্জিত ডিজাইন।',
                ],
                'best_for' => [
                    'en' => ['Skincare', 'Makeup', 'Perfume', 'Personal Care', 'Jewelry'],
                    'bn' => ['স্কিনকেয়ার', 'মেকআপ', 'পারফিউম', 'পার্সোনাল কেয়ার', 'গয়না'],
                ],
                'swatch_colors' => ['#be185d', '#f43f5e', '#fffbfc', '#4c0519'],
                'theme' => [
                    'primary_color' => '#be185d',
                    'secondary_color' => '#831843',
                    'accent_color' => '#db2777',
                    'background_color' => '#fffbfc',
                    'text_color' => '#1f2937',
                    'font_family' => '\'Hind Siliguri\', \'Inter\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#fffbfc',
                    'surface' => '#ffffff',
                    'soft' => '#fdf2f8',
                    'line' => '#fce7f3',
                    'brand' => '#be185d',
                    'brand-hover' => '#9d174d',
                    'heading' => '#4c0519',
                    'ink' => '#1f2937',
                    'body' => '#4b5563',
                    'muted' => '#6b7280',
                    'cta' => '#be185d',
                    'cta-hover' => '#9d174d',
                    'cta-text' => '#ffffff',
                    'highlight' => '#db2777',
                    'price' => '#be185d',
                    'sale' => '#e11d48',
                    'header' => '#ffffff',
                    'footer' => '#4c0519',
                    'footer-text' => '#fce7f3',
                ],
                'header' => [
                    'layout_preset' => 'centered_logo',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#831843',
                        'text_color' => '#fdf2f8',
                    ],
                    'colors' => [
                        'bg_color' => '#ffffff',
                        'text_color' => '#4c0519',
                        'nav_bg_color' => '#ffffff',
                        'nav_text_color' => '#4c0519',
                        'border_color' => '#fce7f3',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#4c0519',
                        'heading_color' => '#ffffff',
                        'text_color' => '#fbcfe8',
                        'link_hover_color' => '#ffffff',
                        'border_color' => '#831843',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'shadow',
                    'image_aspect' => '4/5',
                    'hover_zoom' => true,
                    'border_radius' => '2xl',
                    'text_align' => 'center',
                    'desktop_columns' => 4,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => false,
                    'show_category' => false,
                    'show_wishlist' => true,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'new_arrivals', 'promo_banners', 'category_sections', 'trust_badges', 'other_products'],
            ],
            [
                'id' => 'bazaar_cod',
                'name' => [
                    'en' => 'BazaarPro High-Conversion COD',
                    'bn' => 'বাজারপ্রো হাই-কনভার্সন শপ',
                ],
                'tagline' => [
                    'en' => 'A clear, conversion-focused COD storefront.',
                    'bn' => 'ক্যাশ অন ডেলিভারি শপের জন্য স্পষ্ট ও আকর্ষণীয় ডিজাইন।',
                ],
                'best_for' => [
                    'en' => ['General Multi-Product E-Commerce', 'Viral BD COD Products', 'Home & Kitchen', 'Kids & Toys'],
                    'bn' => ['বহু-পণ্য ই-কমার্স', 'সিওডি পণ্য', 'হোম ও কিচেন', 'শিশুদের খেলনা'],
                ],
                'swatch_colors' => ['#ea580c', '#16a34a', '#fafafa', '#18181b'],
                'theme' => [
                    'primary_color' => '#ea580c',
                    'secondary_color' => '#18181b',
                    'accent_color' => '#16a34a',
                    'background_color' => '#fafafa',
                    'text_color' => '#18181b',
                    'font_family' => '\'Hind Siliguri\', \'Inter\', sans-serif',
                ],
                'storefront_colors' => [
                    'page' => '#fafafa',
                    'surface' => '#ffffff',
                    'soft' => '#fff7ed',
                    'line' => '#e4e4e7',
                    'brand' => '#ea580c',
                    'brand-hover' => '#c2410c',
                    'heading' => '#18181b',
                    'ink' => '#18181b',
                    'body' => '#52525b',
                    'muted' => '#71717a',
                    'cta' => '#ea580c',
                    'cta-hover' => '#f97316',
                    'cta-text' => '#1c1917',
                    'highlight' => '#16a34a',
                    'price' => '#ea580c',
                    'sale' => '#dc2626',
                    'header' => '#ffffff',
                    'footer' => '#18181b',
                    'footer-text' => '#e4e4e7',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row',
                    'sticky_enabled' => true,
                    'announcement' => [
                        'bg_color' => '#ea580c',
                        'text_color' => '#18181b',
                    ],
                    'colors' => [
                        'bg_color' => '#ffffff',
                        'text_color' => '#18181b',
                        'nav_bg_color' => '#18181b',
                        'nav_text_color' => '#ffffff',
                        'border_color' => '#e4e4e7',
                    ],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => [
                        'bg_color' => '#18181b',
                        'heading_color' => '#ffffff',
                        'text_color' => '#d4d4d8',
                        'link_hover_color' => '#fb923c',
                        'border_color' => '#27272a',
                    ],
                ],
                'product_card' => [
                    'card_style' => 'shadow',
                    'image_aspect' => '1/1',
                    'hover_zoom' => true,
                    'border_radius' => 'xl',
                    'text_align' => 'left',
                    'desktop_columns' => 4,
                    'mobile_columns' => 2,
                    'show_discount_badge' => true,
                    'show_stock_badge' => true,
                    'show_category' => false,
                    'show_wishlist' => false,
                    'button_mode' => 'both',
                    'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row',
                    'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'trust_badges', 'new_arrivals', 'categories', 'category_sections', 'promo_banners', 'other_products'],
            ],
        ];

        return array_map(static function (array $preset): array {
            // Layout identities contain presentation choices only, never merchant-authored copy.
            $layouts = [
                'velure_fashion' => ['boxed_slider', 'circle_story', 'dual_split', 'centered', 'editorial_minimal', 'top_filter_bar', 'clean_minimal_header', 'grid', 'editorial_stacked', 'tabs', 'two_column_classic'],
                'techpulse_gadgets' => ['bento_split', 'icon_pills', 'three_column_mini', 'accent_bar', 'tech_spec', 'left_sidebar', 'brand_banner', 'grid', 'spec_first_wide', 'tabs', 'two_column_classic'],
                'silicon_pc' => ['bento_split', 'icon_pills', 'full_strip', 'accent_bar', 'tech_spec', 'compact_catalog', 'compact_breadcrumb', 'list', 'spec_first_wide', 'stacked_cards', 'compact_boxed'],
                'freshmart_grocery' => ['sidebar_mega_hero', 'grid_cards', 'asymmetric_showcase', 'classic', 'grocery_quick_qty', 'left_sidebar', 'brand_banner', 'grid', 'split_gallery', 'accordion', 'two_column_classic'],
                'bloom_cosmetics' => ['boxed_slider', 'circle_story', 'asymmetric_showcase', 'centered', 'editorial_minimal', 'top_filter_bar', 'clean_minimal_header', 'grid', 'editorial_stacked', 'stacked_cards', 'express_single_column'],
                'bazaar_cod' => ['compact_flash_hero', 'icon_pills', 'full_strip', 'accent_bar', 'bazaar_express', 'top_filter_bar', 'compact_breadcrumb', 'grid', 'split_gallery', 'accordion', 'express_single_column'],
            ];
            [$hero, $category, $promo, $heading, $card, $shop, $shopHeader, $view, $detail, $tabs, $checkout] = $layouts[$preset['id']];
            $preset['homepage'] = ['hero_layout' => $hero, 'category_layout' => $category, 'promo_layout' => $promo, 'section_heading_style' => $heading];
            $preset['product_card']['card_variant'] = $card;
            $c = $preset['storefront_colors'];
            $contrast = static fn (string $background): string => self::contrastText($background);
            $preset['product_card']['colors'] = [
                'card_bg' => $c['surface'], 'card_border' => $c['line'], 'title_color' => $c['ink'],
                'sale_price_color' => $c['price'], 'regular_price_color' => $c['muted'],
                'badge_bg' => $c['sale'], 'badge_text' => $contrast($c['sale']),
                'button_bg' => $c['cta'], 'button_text' => $c['cta-text'],
                'secondary_button_bg' => $c['brand'], 'secondary_button_text' => $contrast($c['brand']),
            ];
            $preset['product_checkout'] = [
                'shop' => ['shop_layout' => $shop, 'shop_hero_style' => $shopHeader, 'default_view' => $view],
                'product_detail' => ['detail_layout' => $detail, 'tabs_style' => $tabs, 'colors' => [
                    'primary_btn_bg' => $c['brand'], 'primary_btn_text' => $contrast($c['brand']),
                    'secondary_btn_bg' => $c['cta'], 'secondary_btn_text' => $c['cta-text'],
                ]],
                'checkout' => ['checkout_layout' => $checkout, 'submit_button_bg' => $c['cta'], 'submit_button_text' => $c['cta-text']],
            ];

            return $preset;
        }, $presets);
    }

    /** @return array<string, mixed>|null */
    public static function find(string $id): ?array
    {
        foreach (self::all() as $preset) {
            if ($preset['id'] === $id) {
                return $preset;
            }
        }

        return null;
    }

    /** @return list<string> */
    public static function ids(): array
    {
        return array_column(self::all(), 'id');
    }

    private static function contrastText(string $background): string
    {
        $rgb = array_map(static function (int $offset) use ($background): float {
            $v = hexdec(substr($background, $offset, 2)) / 255;

            return $v <= 0.04045 ? $v / 12.92 : (($v + 0.055) / 1.055) ** 2.4;
        }, [1, 3, 5]);
        $luminance = 0.2126 * $rgb[0] + 0.7152 * $rgb[1] + 0.0722 * $rgb[2];

        return 1.05 / ($luminance + 0.05) >= 4.5 ? '#ffffff' : '#000000';
    }
}
