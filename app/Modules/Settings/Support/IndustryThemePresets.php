<?php

declare(strict_types=1);

namespace App\Modules\Settings\Support;

/** Server-owned presentation presets; merchant content is never part of a preset. */
final class IndustryThemePresets
{
    /** Shop type used to filter the gallery. */
    private const GROUPS = [
        'velure_fashion' => 'fashion', 'techpulse_gadgets' => 'electronics', 'silicon_pc' => 'electronics',
        'freshmart_grocery' => 'grocery', 'bloom_cosmetics' => 'beauty', 'bazaar_cod' => 'general',
        'noir_jewelry' => 'beauty', 'nordic_home' => 'home', 'playbox_kids' => 'general',
        'bookhaven_stationery' => 'general', 'medicare_health' => 'grocery', 'apex_sports' => 'fashion',
    ];

    /** How a preset lays out its product sections, and the extra sections it brings. Sections not named here use a plain grid. */
    private const ARRANGEMENTS = [
        'noir_jewelry' => [
            'layouts' => ['new_arrivals' => 'lookbook', 'category_sections' => 'feature', 'other_products' => 'carousel'],
            'trust' => 'line',
        ],
        'freshmart_grocery' => [
            'layouts' => ['category_sections' => 'aisles', 'new_arrivals' => 'carousel'],
            'extra' => [
                ['after' => 'category_sections', 'section' => ['key' => 'products', 'id' => 'preset-freshmart-sale', 'layout' => 'carousel', 'source' => 'on_sale', 'limit' => 12]],
            ],
            'trust' => 'line',
        ],
        'silicon_pc' => [
            'layouts' => ['new_arrivals' => 'directory_list', 'category_sections' => 'price_list', 'other_products' => 'price_list'],
            'extra' => [
                ['after' => 'category_sections', 'section' => ['key' => 'products', 'id' => 'preset-silicon-sale', 'layout' => 'carousel', 'source' => 'on_sale', 'limit' => 12]],
            ],
            'trust' => 'line',
        ],
        'velure_fashion' => [
            'layouts' => ['new_arrivals' => 'staggered', 'category_sections' => 'carousel'],
        ],
        'techpulse_gadgets' => [
            'layouts' => ['category_sections' => 'tabs', 'new_arrivals' => 'carousel'],
            'extra' => [
                ['after' => 'categories', 'section' => ['key' => 'products', 'id' => 'preset-techpulse-sale', 'layout' => 'wide_cards', 'source' => 'on_sale', 'limit' => 6]],
            ],
            'trust' => 'line',
        ],
        'bloom_cosmetics' => [
            'layouts' => ['new_arrivals' => 'carousel', 'category_sections' => 'feature'],
            'trust' => 'line',
        ],
        'bazaar_cod' => [
            'layouts' => ['new_arrivals' => 'dense', 'category_sections' => 'dense', 'other_products' => 'dense'],
        ],
        'nordic_home' => [
            'layouts' => ['new_arrivals' => 'feature', 'category_sections' => 'carousel'],
            'trust' => 'line',
        ],
        'playbox_kids' => [
            'layouts' => ['category_sections' => 'tabs'],
        ],
        'bookhaven_stationery' => [
            'layouts' => ['category_sections' => 'shelf', 'new_arrivals' => 'price_list', 'other_products' => 'shelf'],
            'trust' => 'line',
        ],
        'medicare_health' => [
            'layouts' => ['new_arrivals' => 'dense', 'category_sections' => 'wide_cards', 'other_products' => 'dense'],
            'trust' => 'line',
        ],
        'apex_sports' => [
            'layouts' => ['new_arrivals' => 'carousel', 'category_sections' => 'feature'],
            'extra' => [
                ['after' => 'categories', 'section' => ['key' => 'products', 'id' => 'preset-apex-sale', 'layout' => 'dense', 'source' => 'on_sale', 'limit' => 12]],
            ],
        ],
    ];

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
                'homepage_order' => ['hero_slider', 'categories', 'category_sections', 'promo_banners', 'new_arrivals', 'other_products', 'trust_badges'],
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
                'homepage_order' => ['new_arrivals', 'category_sections', 'hero_slider', 'categories', 'other_products', 'promo_banners', 'trust_badges'],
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
                'homepage_order' => ['categories', 'hero_slider', 'category_sections', 'trust_badges', 'new_arrivals', 'promo_banners', 'other_products'],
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
                'homepage_order' => ['hero_slider', 'trust_badges', 'new_arrivals', 'categories', 'promo_banners', 'category_sections', 'other_products'],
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
                'homepage_order' => ['hero_slider', 'categories', 'new_arrivals', 'trust_badges', 'promo_banners', 'category_sections', 'other_products'],
            ],
            ...self::compactPresets(),
        ];

        return array_map(static function (array $preset): array {
            // Layout identities contain presentation choices only, never merchant-authored copy.
            $layouts = [
                'velure_fashion' => ['photo_pair', 'tall_lookbook', 'dual_split', 'centered', 'editorial_minimal', 'top_filter_bar', 'clean_minimal_header', 'grid', 'editorial_stacked', 'tabs', 'two_column_classic'],
                'techpulse_gadgets' => ['product_stage', 'icon_pills', 'three_column_mini', 'accent_bar', 'tech_spec', 'left_sidebar', 'brand_banner', 'grid', 'spec_first_wide', 'tabs', 'two_column_classic'],
                'silicon_pc' => ['compact_flash_hero', 'directory', 'full_strip', 'accent_bar', 'tech_spec', 'compact_catalog', 'compact_breadcrumb', 'list', 'spec_first_wide', 'stacked_cards', 'compact_boxed'],
                'freshmart_grocery' => ['banner_row', 'aisle_shelf', 'asymmetric_showcase', 'classic', 'grocery_quick_qty', 'left_sidebar', 'brand_banner', 'grid', 'split_gallery', 'accordion', 'two_column_classic'],
                'bloom_cosmetics' => ['arch_window', 'circle_story', 'asymmetric_showcase', 'centered', 'editorial_minimal', 'top_filter_bar', 'clean_minimal_header', 'grid', 'editorial_stacked', 'stacked_cards', 'two_column_classic'],
                'bazaar_cod' => ['deal_board', 'grid_cards', 'full_strip', 'accent_bar', 'bazaar_express', 'top_filter_bar', 'compact_breadcrumb', 'grid', 'split_gallery', 'accordion', 'two_column_classic'],
                'noir_jewelry' => ['gallery_frame', 'name_index', 'asymmetric_showcase', 'centered', 'editorial_minimal', 'top_filter_bar', 'clean_minimal_header', 'grid', 'editorial_stacked', 'tabs', 'two_column_classic'],
                'nordic_home' => ['room_view', 'mosaic_tiles', 'dual_split', 'classic', 'classic', 'left_sidebar', 'clean_minimal_header', 'grid', 'split_gallery', 'stacked_cards', 'two_column_classic'],
                'playbox_kids' => ['play_blocks', 'color_blocks', 'three_column_mini', 'centered', 'classic', 'top_filter_bar', 'brand_banner', 'grid', 'split_gallery', 'accordion', 'express_single_column'],
                'bookhaven_stationery' => ['book_shelf', 'text_labels', 'dual_split', 'classic', 'classic', 'left_sidebar', 'compact_breadcrumb', 'grid', 'split_gallery', 'tabs', 'compact_boxed'],
                'medicare_health' => ['search_first', 'need_list', 'three_column_mini', 'accent_bar', 'grocery_quick_qty', 'left_sidebar', 'compact_breadcrumb', 'grid', 'spec_first_wide', 'accordion', 'express_single_column'],
                'apex_sports' => ['slant_split', 'slant_panels', 'full_strip', 'accent_bar', 'bazaar_express', 'top_filter_bar', 'brand_banner', 'grid', 'split_gallery', 'tabs', 'two_column_classic'],
            ];
            [$hero, $category, $promo, $heading, $card, $shop, $shopHeader, $view, $detail, $tabs, $checkout] = $layouts[$preset['id']];
            $arrangement = self::ARRANGEMENTS[$preset['id']] ?? [];
            $preset['homepage_layouts'] = $arrangement['layouts'] ?? [];
            $preset['homepage_extra'] = array_map(static fn (array $extra): array => [
                'after' => $extra['after'], 'section' => HomepageSections::added($extra['section']),
            ], $arrangement['extra'] ?? []);
            $preset['group'] = self::GROUPS[$preset['id']];
            $preset['homepage'] = ['hero_layout' => $hero, 'category_layout' => $category, 'promo_layout' => $promo, 'section_heading_style' => $heading, 'trust_layout' => $arrangement['trust'] ?? 'boxed'];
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

    /** @return list<array<string, mixed>> */
    private static function compactPresets(): array
    {
        return [
            [
                'id' => 'noir_jewelry',
                'name' => ['en' => 'Noir Jewelry & Watches', 'bn' => 'নোয়ার জুয়েলারি ও ঘড়ি'],
                'tagline' => ['en' => 'Black and gold drama for premium pieces.', 'bn' => 'দামি পণ্যের জন্য কালো ও সোনালি অভিজাত সাজ।'],
                'best_for' => [
                    'en' => ['Jewelry', 'Luxury Watches', 'Perfume', 'Gifts', 'Sunglasses'],
                    'bn' => ['গয়না', 'দামি ঘড়ি', 'পারফিউম', 'উপহার', 'সানগ্লাস'],
                ],
                'swatch_colors' => ['#14110f', '#b8893b', '#f1ece2', '#8a6423'],
                'theme' => [
                    'primary_color' => '#14110f', 'secondary_color' => '#2b2520', 'accent_color' => '#b8893b',
                    'background_color' => '#faf8f4', 'text_color' => '#1c1917', 'font_family' => "'Inter', 'Hind Siliguri', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#faf8f4', 'surface' => '#ffffff', 'soft' => '#f1ece2', 'line' => '#e4dccd',
                    'brand' => '#14110f', 'brand-hover' => '#2b2520', 'heading' => '#14110f', 'ink' => '#1c1917',
                    'body' => '#57504a', 'muted' => '#756c63', 'cta' => '#b8893b', 'cta-hover' => '#c99a4a',
                    'cta-text' => '#14110f', 'highlight' => '#8a6423', 'price' => '#8a6423', 'sale' => '#9f1239',
                    'header' => '#14110f', 'footer' => '#14110f', 'footer-text' => '#d9cfbf',
                ],
                'header' => [
                    'layout_preset' => 'centered_logo', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#b8893b', 'text_color' => '#14110f'],
                    'colors' => ['bg_color' => '#14110f', 'text_color' => '#f5efe4', 'nav_bg_color' => '#14110f', 'nav_text_color' => '#d9cfbf', 'border_color' => '#2b2520'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#14110f', 'heading_color' => '#e3c07f', 'text_color' => '#d9cfbf', 'link_hover_color' => '#e3c07f', 'border_color' => '#2b2520'],
                ],
                'product_card' => [
                    'card_style' => 'minimal', 'image_aspect' => '4/5', 'hover_zoom' => true, 'border_radius' => 'none', 'text_align' => 'center',
                    'desktop_columns' => 4, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => false,
                    'show_category' => false, 'show_wishlist' => true, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'new_arrivals', 'categories', 'category_sections', 'promo_banners', 'other_products', 'trust_badges'],
            ],
            [
                'id' => 'nordic_home',
                'name' => ['en' => 'Nordic Home & Furniture', 'bn' => 'নর্ডিক হোম ও ফার্নিচার'],
                'tagline' => ['en' => 'Calm, spacious rooms for home and decor.', 'bn' => 'ঘর সাজানোর পণ্যের জন্য শান্ত ও খোলামেলা ডিজাইন।'],
                'best_for' => [
                    'en' => ['Furniture', 'Home Decor', 'Lighting', 'Bedding', 'Kitchenware'],
                    'bn' => ['ফার্নিচার', 'হোম ডেকর', 'লাইটিং', 'বিছানার চাদর', 'রান্নাঘরের পণ্য'],
                ],
                'swatch_colors' => ['#3f4f45', '#b4532a', '#ece7de', '#2b352f'],
                'theme' => [
                    'primary_color' => '#3f4f45', 'secondary_color' => '#303d35', 'accent_color' => '#b4532a',
                    'background_color' => '#f7f5f1', 'text_color' => '#26302a', 'font_family' => "'Inter', 'Hind Siliguri', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#f7f5f1', 'surface' => '#ffffff', 'soft' => '#ece7de', 'line' => '#ddd6ca',
                    'brand' => '#3f4f45', 'brand-hover' => '#303d35', 'heading' => '#2b352f', 'ink' => '#26302a',
                    'body' => '#56605a', 'muted' => '#6d756f', 'cta' => '#b4532a', 'cta-hover' => '#98441f',
                    'cta-text' => '#ffffff', 'highlight' => '#b4532a', 'price' => '#b4532a', 'sale' => '#b4532a',
                    'header' => '#ffffff', 'footer' => '#2b352f', 'footer-text' => '#d8dfd9',
                ],
                'header' => [
                    'layout_preset' => 'clean_single_row', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#3f4f45', 'text_color' => '#ffffff'],
                    'colors' => ['bg_color' => '#ffffff', 'text_color' => '#26302a', 'nav_bg_color' => '#ffffff', 'nav_text_color' => '#26302a', 'border_color' => '#ddd6ca'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#2b352f', 'heading_color' => '#ffffff', 'text_color' => '#d8dfd9', 'link_hover_color' => '#e8b59c', 'border_color' => '#414d46'],
                ],
                'product_card' => [
                    'card_style' => 'minimal', 'image_aspect' => '4/3', 'hover_zoom' => true, 'border_radius' => 'md', 'text_align' => 'left',
                    'desktop_columns' => 3, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => true,
                    'show_category' => false, 'show_wishlist' => true, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'new_arrivals', 'promo_banners', 'category_sections', 'other_products', 'trust_badges'],
            ],
            [
                'id' => 'playbox_kids',
                'name' => ['en' => 'PlayBox Kids & Toys', 'bn' => 'প্লেবক্স কিডস ও খেলনা'],
                'tagline' => ['en' => 'Bright, friendly and easy for busy parents.', 'bn' => 'ব্যস্ত অভিভাবকদের জন্য উজ্জ্বল ও সহজ ডিজাইন।'],
                'best_for' => [
                    'en' => ['Toys', 'Baby Care', 'Kids Clothing', 'School Supplies'],
                    'bn' => ['খেলনা', 'শিশুর যত্ন', 'বাচ্চাদের পোশাক', 'স্কুলের জিনিস'],
                ],
                'swatch_colors' => ['#0369a1', '#facc15', '#e0f2fe', '#0c4a6e'],
                'theme' => [
                    'primary_color' => '#0369a1', 'secondary_color' => '#075985', 'accent_color' => '#facc15',
                    'background_color' => '#f5fbff', 'text_color' => '#1f2937', 'font_family' => "'Hind Siliguri', 'Inter', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#f5fbff', 'surface' => '#ffffff', 'soft' => '#e0f2fe', 'line' => '#bae6fd',
                    'brand' => '#0369a1', 'brand-hover' => '#075985', 'heading' => '#0c4a6e', 'ink' => '#1f2937',
                    'body' => '#475569', 'muted' => '#5b6b7f', 'cta' => '#facc15', 'cta-hover' => '#eab308',
                    'cta-text' => '#1f2937', 'highlight' => '#f59e0b', 'price' => '#c2410c', 'sale' => '#dc2626',
                    'header' => '#ffffff', 'footer' => '#0c4a6e', 'footer-text' => '#e0f2fe',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#facc15', 'text_color' => '#1f2937'],
                    'colors' => ['bg_color' => '#ffffff', 'text_color' => '#0c4a6e', 'nav_bg_color' => '#0369a1', 'nav_text_color' => '#ffffff', 'border_color' => '#bae6fd'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#0c4a6e', 'heading_color' => '#fde047', 'text_color' => '#e0f2fe', 'link_hover_color' => '#fde047', 'border_color' => '#155e85'],
                ],
                'product_card' => [
                    'card_style' => 'shadow', 'image_aspect' => '1/1', 'hover_zoom' => true, 'border_radius' => '2xl', 'text_align' => 'center',
                    'desktop_columns' => 4, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => false,
                    'show_category' => true, 'show_wishlist' => true, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'category_sections', 'promo_banners', 'new_arrivals', 'other_products', 'trust_badges'],
            ],
            [
                'id' => 'bookhaven_stationery',
                'name' => ['en' => 'BookHaven Books & Stationery', 'bn' => 'বুকহ্যাভেন বই ও স্টেশনারি'],
                'tagline' => ['en' => 'A warm reading-room feel with a dense shelf.', 'bn' => 'পাঠাগারের উষ্ণতা, এক সারিতে বেশি বই।'],
                'best_for' => [
                    'en' => ['Books', 'Stationery', 'Art Supplies', 'Islamic Books', 'Gifts'],
                    'bn' => ['বই', 'স্টেশনারি', 'আঁকার সরঞ্জাম', 'ইসলামি বই', 'উপহার'],
                ],
                'swatch_colors' => ['#1e3a5f', '#9a3412', '#f1eadb', '#14263f'],
                'theme' => [
                    'primary_color' => '#1e3a5f', 'secondary_color' => '#162c49', 'accent_color' => '#9a3412',
                    'background_color' => '#fbf8f1', 'text_color' => '#1f2933', 'font_family' => "'Hind Siliguri', 'Inter', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#fbf8f1', 'surface' => '#ffffff', 'soft' => '#f1eadb', 'line' => '#e3d9c4',
                    'brand' => '#1e3a5f', 'brand-hover' => '#162c49', 'heading' => '#14263f', 'ink' => '#1f2933',
                    'body' => '#4b5563', 'muted' => '#6b6f76', 'cta' => '#9a3412', 'cta-hover' => '#7c2d12',
                    'cta-text' => '#ffffff', 'highlight' => '#b45309', 'price' => '#9a3412', 'sale' => '#9a3412',
                    'header' => '#ffffff', 'footer' => '#14263f', 'footer-text' => '#d6deea',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#14263f', 'text_color' => '#f1eadb'],
                    'colors' => ['bg_color' => '#fbf8f1', 'text_color' => '#14263f', 'nav_bg_color' => '#1e3a5f', 'nav_text_color' => '#ffffff', 'border_color' => '#e3d9c4'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#14263f', 'heading_color' => '#ffffff', 'text_color' => '#d6deea', 'link_hover_color' => '#f3c98b', 'border_color' => '#2a4060'],
                ],
                'product_card' => [
                    'card_style' => 'bordered', 'image_aspect' => '4/5', 'hover_zoom' => true, 'border_radius' => 'md', 'text_align' => 'left',
                    'desktop_columns' => 5, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => true,
                    'show_category' => true, 'show_wishlist' => true, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'two_rows', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'categories', 'category_sections', 'promo_banners', 'new_arrivals', 'other_products', 'trust_badges'],
            ],
            [
                'id' => 'medicare_health',
                'name' => ['en' => 'MediCare Health & Pharmacy', 'bn' => 'মেডিকেয়ার হেলথ ও ফার্মেসি'],
                'tagline' => ['en' => 'Clean, reassuring and quick to reorder.', 'bn' => 'পরিচ্ছন্ন, ভরসার আর বারবার কেনার জন্য সহজ।'],
                'best_for' => [
                    'en' => ['Health Devices', 'Supplements', 'Personal Care', 'Baby Care'],
                    'bn' => ['স্বাস্থ্যযন্ত্র', 'সাপ্লিমেন্ট', 'ব্যক্তিগত যত্ন', 'শিশুর যত্ন'],
                ],
                'swatch_colors' => ['#0f766e', '#0f766e', '#e6f6f4', '#134e4a'],
                'theme' => [
                    'primary_color' => '#0f766e', 'secondary_color' => '#115e59', 'accent_color' => '#0f766e',
                    'background_color' => '#f6fbfb', 'text_color' => '#1e293b', 'font_family' => "'Hind Siliguri', 'Inter', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#f6fbfb', 'surface' => '#ffffff', 'soft' => '#e6f6f4', 'line' => '#cfe9e6',
                    'brand' => '#0f766e', 'brand-hover' => '#115e59', 'heading' => '#134e4a', 'ink' => '#1e293b',
                    'body' => '#475569', 'muted' => '#5f6f80', 'cta' => '#0f766e', 'cta-hover' => '#115e59',
                    'cta-text' => '#ffffff', 'highlight' => '#0284c7', 'price' => '#0f766e', 'sale' => '#dc2626',
                    'header' => '#ffffff', 'footer' => '#134e4a', 'footer-text' => '#d5f0ec',
                ],
                'header' => [
                    'layout_preset' => 'classic_two_row', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#134e4a', 'text_color' => '#ffffff'],
                    'colors' => ['bg_color' => '#ffffff', 'text_color' => '#134e4a', 'nav_bg_color' => '#e6f6f4', 'nav_text_color' => '#134e4a', 'border_color' => '#cfe9e6'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#134e4a', 'heading_color' => '#ffffff', 'text_color' => '#d5f0ec', 'link_hover_color' => '#99f6e4', 'border_color' => '#21665f'],
                ],
                'product_card' => [
                    'card_style' => 'bordered', 'image_aspect' => '1/1', 'hover_zoom' => true, 'border_radius' => 'xl', 'text_align' => 'left',
                    'desktop_columns' => 5, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => true,
                    'show_category' => true, 'show_wishlist' => false, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'two_rows', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'trust_badges', 'categories', 'new_arrivals', 'category_sections', 'promo_banners', 'other_products'],
            ],
            [
                'id' => 'apex_sports',
                'name' => ['en' => 'Apex Sports & Fitness', 'bn' => 'এপেক্স স্পোর্টস ও ফিটনেস'],
                'tagline' => ['en' => 'High-energy black and lime for active brands.', 'bn' => 'খেলাধুলার ব্র্যান্ডের জন্য কালো ও লাইমের জোরালো ডিজাইন।'],
                'best_for' => [
                    'en' => ['Sportswear', 'Sneakers', 'Gym Gear', 'Cycling', 'Jerseys'],
                    'bn' => ['খেলার পোশাক', 'স্নিকার', 'জিমের সরঞ্জাম', 'সাইক্লিং', 'জার্সি'],
                ],
                'swatch_colors' => ['#111111', '#c6f135', '#ececea', '#c81e1e'],
                'theme' => [
                    'primary_color' => '#111111', 'secondary_color' => '#2a2a2a', 'accent_color' => '#c6f135',
                    'background_color' => '#f7f7f5', 'text_color' => '#18181b', 'font_family' => "'Inter', 'Hind Siliguri', sans-serif",
                ],
                'storefront_colors' => [
                    'page' => '#f7f7f5', 'surface' => '#ffffff', 'soft' => '#ececea', 'line' => '#dcdcd8',
                    'brand' => '#111111', 'brand-hover' => '#2a2a2a', 'heading' => '#111111', 'ink' => '#18181b',
                    'body' => '#52525b', 'muted' => '#6b6b73', 'cta' => '#c6f135', 'cta-hover' => '#b4de22',
                    'cta-text' => '#111111', 'highlight' => '#4d7c0f', 'price' => '#c81e1e', 'sale' => '#c81e1e',
                    'header' => '#111111', 'footer' => '#111111', 'footer-text' => '#d4d4d0',
                ],
                'header' => [
                    'layout_preset' => 'clean_single_row', 'sticky_enabled' => true,
                    'announcement' => ['bg_color' => '#c6f135', 'text_color' => '#111111'],
                    'colors' => ['bg_color' => '#111111', 'text_color' => '#ffffff', 'nav_bg_color' => '#111111', 'nav_text_color' => '#ffffff', 'border_color' => '#2a2a2a'],
                ],
                'footer' => [
                    'columns_count' => 4,
                    'colors' => ['bg_color' => '#111111', 'heading_color' => '#c6f135', 'text_color' => '#d4d4d0', 'link_hover_color' => '#c6f135', 'border_color' => '#2a2a2a'],
                ],
                'product_card' => [
                    'card_style' => 'bordered', 'image_aspect' => '4/5', 'hover_zoom' => true, 'border_radius' => 'md', 'text_align' => 'left',
                    'desktop_columns' => 4, 'mobile_columns' => 2, 'show_discount_badge' => true, 'show_stock_badge' => true,
                    'show_category' => true, 'show_wishlist' => true, 'button_mode' => 'both', 'button_style' => 'solid',
                    'desktop_button_layout' => 'same_row', 'mobile_button_layout' => 'two_rows',
                ],
                'homepage_order' => ['hero_slider', 'new_arrivals', 'categories', 'promo_banners', 'category_sections', 'other_products', 'trust_badges'],
            ],
        ];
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
