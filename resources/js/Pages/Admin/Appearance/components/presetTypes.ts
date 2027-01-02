import type { CategoryStripVariant, CheckoutLayoutVariant, HeroLayoutVariant, ProductCardVariant, ProductDetailLayoutVariant, ShopLayoutVariant } from '@/types/storefront';

export interface Localized<T> { en: T; bn: T }
export type PresetGroup = 'fashion' | 'beauty' | 'electronics' | 'grocery' | 'home' | 'general';
export interface Preset {
    id: string;
    group: PresetGroup;
    name: Localized<string>;
    tagline: Localized<string>;
    best_for: Localized<string[]>;
    swatch_colors: string[];
    theme: { font_family: string };
    storefront_colors: Record<string, string>;
    header: { layout_preset: string; sticky_enabled: boolean; announcement: { bg_color: string; text_color: string }; colors: { bg_color: string; text_color: string; nav_bg_color: string; nav_text_color: string; border_color: string } };
    footer: { columns_count: number; colors: { bg_color: string; heading_color: string; text_color: string } };
    product_card: { card_variant: ProductCardVariant; card_style: string; image_aspect: string; desktop_columns: number; mobile_columns: number; button_mode: string; button_style: string; desktop_button_layout?: string; mobile_button_layout?: string; border_radius: string; text_align: string; colors: Record<string, string> };
    homepage: { hero_layout: HeroLayoutVariant; category_layout: CategoryStripVariant; promo_layout: string; section_heading_style: string };
    product_checkout: { shop: { shop_layout: ShopLayoutVariant }; product_detail: { detail_layout: ProductDetailLayoutVariant }; checkout: { checkout_layout: CheckoutLayoutVariant } };
    homepage_order: string[];
    /** Product section layouts; sections not listed use a plain grid. */
    homepage_layouts?: Record<string, string> | never[];
    homepage_extra?: Array<{ after: string; section: { key: string; id: string; layout: string } }>;
}
export type PresetScope = 'all' | 'layout' | 'colors';
export type PreviewPage = 'home' | 'shop' | 'product' | 'checkout';
export interface PresetSamples {
    products: Array<{ title: string; image: string }>;
    pages: Record<PreviewPage, string | null>;
}
export type Translate = (en: string, bn: string) => string;
