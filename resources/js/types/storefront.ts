import type {
    Category,
    DefaultHeroConfig,
    PaginatedData,
    PolicyPage,
    Product,
    PromoBannersConfig,
    SharedProps,
    Slider,
} from '@/types';

export interface StorefrontTheme {
    store_name: string;
    store_phone: string;
    store_whatsapp: string;
    logo_url: string;
    favicon_url?: string;
    primary_color: string;
    secondary_color?: string;
    accent_color?: string;
    font_family?: string;
    custom_css?: string;
}

export interface SectionsConfig {
    hero_slider_enabled: boolean;
    categories_enabled: boolean;
    featured_enabled: boolean;
    new_arrivals_enabled: boolean;
    best_sellers_enabled: boolean;
    category_sections_enabled: boolean;
}

export interface StorefrontHomeProps extends SharedProps {
    sliders: Slider[];
    defaultHero?: DefaultHeroConfig;
    promoBanners?: PromoBannersConfig;
    categories: Category[];
    featuredProducts?: Product[];
    newArrivals: Product[];
    bestSellers?: Product[];
    categorySections: Category[];
    remainingCategoryIds?: number[];
    otherProducts?: Product[];
    /** Products of the sections the merchant added, keyed by section id. */
    sectionProducts?: Record<string, Product[]>;
    theme: StorefrontTheme;
    sectionsConfig: SectionsConfig;
}

export interface StorefrontShopProps extends SharedProps {
    products: PaginatedData<Product>;
    categories: Category[];
    selectedCategory: {
        id: number;
        name: string;
        slug: string;
        description: string | null;
        image_url: string | null;
    } | null;
    filters: {
        search: string;
        category: string;
        sort: string;
        in_stock: boolean;
        min_price?: string;
        max_price?: string;
    };
    theme: StorefrontTheme;
}

export interface StorefrontProductProps extends SharedProps {
    product: Product;
    relatedProducts: Product[];
    deliveryInfo: {
        inside_dhaka_fee: number;
        outside_dhaka_fee: number;
        cod_available: boolean;
        return_policy_days: number;
    };
    theme: StorefrontTheme;
}

export interface StorefrontPolicyProps extends SharedProps {
    page: Pick<PolicyPage, 'id' | 'title' | 'slug' | 'is_published' | 'is_protected'>;
    content: string;
    categories: Category[];
    theme: StorefrontTheme;
}

export type HeaderLayoutPreset = 'classic_two_row' | 'clean_single_row' | 'centered_logo';
export type HeaderLinkType = 'custom' | 'shop' | 'track_order' | 'category' | 'landing_page' | 'policy_page';
export interface HeaderMenuItem {
    id: string; label: string; link_type: HeaderLinkType; url: string;
    ref_id: number | null; open_in_new_tab: boolean; visible: boolean;
}
export interface StorefrontHeaderConfig {
    layout_preset: HeaderLayoutPreset; sticky_enabled: boolean;
    announcement: { enabled: boolean; text: string; link_url: string; bg_color: string; text_color: string };
    branding: { logo_url: string; logo_size: 'sm' | 'md' | 'lg'; show_store_name: boolean };
    elements: { show_categories_dropdown: boolean; show_search: boolean; show_hotline: boolean; show_wishlist: boolean; show_account: boolean; show_cart: boolean; show_mobile_bottom_bar: boolean };
    colors: { bg_color: string; text_color: string; nav_bg_color: string; nav_text_color: string; border_color: string };
    menu_items: HeaderMenuItem[];
}
export type FooterColumnType = 'about' | 'links' | 'contact' | 'image_banner';
export interface FooterLinkItem { id: string; label: string; url: string; open_in_new_tab: boolean }
export interface FooterColumn {
    id: string; type: FooterColumnType; title: string; visible: boolean;
    show_logo: boolean; description: string; show_social_links: boolean; links: FooterLinkItem[];
    address: string; phone: string; email: string; hours: string;
    image_url: string; image_alt: string; image_link_url: string; caption: string;
}
export interface StorefrontFooterConfig {
    columns_count: 2 | 3 | 4; columns: FooterColumn[];
    social_links: { facebook: string; instagram: string; youtube: string; tiktok: string; whatsapp: string };
    bottom_bar: { copyright_text: string; show_policy_links: boolean };
    colors: { bg_color: string; heading_color: string; text_color: string; link_hover_color: string; border_color: string };
}

export type HeroLayoutVariant = 'boxed_slider' | 'bento_split' | 'sidebar_mega_hero' | 'compact_flash_hero' | 'full_cover' | 'gallery_frame' | 'banner_row'
    | 'photo_pair' | 'product_stage' | 'arch_window' | 'deal_board' | 'room_view' | 'play_blocks' | 'book_shelf' | 'search_first' | 'slant_split';
export type CategoryStripVariant = 'grid_cards' | 'circle_story' | 'icon_pills' | 'tall_lookbook' | 'mosaic_tiles' | 'name_index' | 'directory' | 'aisle_shelf' | 'color_blocks' | 'text_labels' | 'need_list' | 'slant_panels';
export type PromoBannerLayoutVariant = 'dual_split' | 'full_strip' | 'three_column_mini' | 'asymmetric_showcase';
export type TrustLayoutVariant = 'boxed' | 'line';
export type ProductSectionLayout = 'grid' | 'carousel' | 'price_list' | 'directory_list' | 'feature' | 'lookbook' | 'staggered' | 'wide_cards' | 'shelf' | 'dense';
export type CategorySectionLayout = Exclude<ProductSectionLayout, 'directory_list'> | 'aisles' | 'tabs';
export type BannerSectionLayout = 'boxed' | 'full' | 'split';
export type SectionProductSource = 'latest' | 'on_sale' | 'best_selling' | 'category';
export type SectionHeadingStyle = 'classic' | 'centered' | 'accent_bar';
export type ProductCardVariant = 'classic' | 'editorial_minimal' | 'tech_spec' | 'grocery_quick_qty' | 'bazaar_express';
export type ShopLayoutVariant = 'left_sidebar' | 'top_filter_bar' | 'compact_catalog';
export type ShopHeroStyle = 'brand_banner' | 'clean_minimal_header' | 'compact_breadcrumb';
export type ProductDetailLayoutVariant = 'split_gallery' | 'editorial_stacked' | 'spec_first_wide';
export type ProductTabsStyle = 'accordion' | 'tabs' | 'stacked_cards';
export type CheckoutLayoutVariant = 'two_column_classic' | 'express_single_column' | 'compact_boxed';

export type ProductCardStyle = 'bordered' | 'shadow' | 'minimal';
export type ProductCardAspect = '1/1' | '4/5' | '4/3';
export type ProductCardRadius = 'none' | 'md' | 'xl' | '2xl';
export type ProductCardAlign = 'left' | 'center';
export type ProductCardButtonMode = 'icon_cart' | 'add_to_cart' | 'order_now' | 'both' | 'none';
export type ProductCardButtonStyle = 'solid' | 'outline';
export type ProductCardButtonLayout = 'same_row' | 'two_rows';
export interface StorefrontProductCardConfig {
    card_variant: ProductCardVariant; card_style: ProductCardStyle; image_aspect: ProductCardAspect; hover_zoom: boolean;
    border_radius: ProductCardRadius; text_align: ProductCardAlign; desktop_columns: 3 | 4 | 5; mobile_columns: 1 | 2;
    show_discount_badge: boolean; show_stock_badge: boolean; show_category: boolean; show_wishlist: boolean;
    button_mode: ProductCardButtonMode; button_style: ProductCardButtonStyle;
    desktop_button_layout?: ProductCardButtonLayout; mobile_button_layout?: ProductCardButtonLayout;
    add_to_cart_label: string; order_now_label: string; out_of_stock_label: string;
    colors: { card_bg: string; card_border: string; title_color: string; sale_price_color: string; regular_price_color: string; badge_bg: string; badge_text: string; button_bg: string; button_text: string; secondary_button_bg: string; secondary_button_text: string };
}
export type HomepageSectionKey = 'hero_slider' | 'trust_badges' | 'categories' | 'new_arrivals' | 'promo_banners' | 'category_sections' | 'other_products';
interface HomepageSectionText { enabled: boolean; title: string; subtitle: string; view_all_label: string }
/** One of the seven sections every store has exactly once. */
export interface BuiltInSectionItem extends HomepageSectionText { key: HomepageSectionKey; id?: undefined; layout?: ProductSectionLayout | CategorySectionLayout }
/** Sections a merchant can add as often as needed. */
export interface ProductsSectionItem extends HomepageSectionText { key: 'products'; id: string; layout: ProductSectionLayout; source: SectionProductSource; category_id: number | null; limit: number }
export interface BannerSectionItem extends HomepageSectionText { key: 'image_banner'; id: string; layout: BannerSectionLayout; image_url: string; link_url: string }
export type AddedSectionItem = ProductsSectionItem | BannerSectionItem;
export type HomepageSectionItem = BuiltInSectionItem | AddedSectionItem;
export interface HomepageTrustBadge { id: string; icon: 'truck' | 'shield' | 'refresh' | 'headphones'; title: string; subtitle: string; visible: boolean }
export interface StorefrontHomepageConfig {
    hero_layout: HeroLayoutVariant; category_layout: CategoryStripVariant; promo_layout: PromoBannerLayoutVariant;
    section_heading_style: SectionHeadingStyle; trust_layout?: TrustLayoutVariant; sections: HomepageSectionItem[]; trust_badges: HomepageTrustBadge[];
}
export interface StorefrontProductCheckoutConfig {
    shop: { shop_layout: ShopLayoutVariant; shop_hero_style: ShopHeroStyle; default_view: 'grid' | 'list' };
    product_detail: {
        detail_layout: ProductDetailLayoutVariant; tabs_style: ProductTabsStyle;
        show_delivery_box: boolean; show_return_policy: boolean; show_wishlist_button: boolean; show_whatsapp_order: boolean; show_related_products: boolean;
        add_to_cart_label: string; order_now_label: string; whatsapp_order_label: string; related_title: string;
        colors: { primary_btn_bg: string; primary_btn_text: string; secondary_btn_bg: string; secondary_btn_text: string; whatsapp_btn_bg: string; whatsapp_btn_text: string };
    };
    checkout: { checkout_layout: CheckoutLayoutVariant; page_title: string; page_subtitle: string; submit_button_label: string; submit_button_bg: string; submit_button_text: string; show_trust_note: boolean; trust_note_text: string };
}
