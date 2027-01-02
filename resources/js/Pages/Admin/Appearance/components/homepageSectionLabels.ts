import type { HomepageSectionItem } from '@/types/storefront';
import type { Translate } from './StorefrontCustomizerControls';

type SectionKey = HomepageSectionItem['key'];

const NAMES: Record<SectionKey, [string, string]> = {
    hero_slider: ['Hero slider', 'হিরো স্লাইডার'], trust_badges: ['Trust badges', 'আস্থার ব্যাজ'], categories: ['Categories', 'ক্যাটাগরি'],
    new_arrivals: ['New arrivals', 'নতুন পণ্য'], promo_banners: ['Promo banners', 'প্রমো ব্যানার'], category_sections: ['Category sections', 'ক্যাটাগরি সেকশন'], other_products: ['Other products', 'অন্যান্য পণ্য'],
    products: ['Product section', 'পণ্যের সেকশন'], image_banner: ['Image banner', 'ছবির ব্যানার'],
};

export const LAYOUT_NAMES: Record<string, [string, string]> = {
    grid: ['Grid', 'গ্রিড'], carousel: ['Side-scrolling row', 'পাশে সরানো সারি'], price_list: ['Price list', 'দামের তালিকা'],
    directory_list: ['Category menu and price list', 'ক্যাটাগরি মেনু ও দামের তালিকা'], feature: ['One large product and four small', 'একটি বড় ও চারটি ছোট পণ্য'],
    lookbook: ['Large photos', 'বড় ছবির লুকবুক'], aisles: ['Category tabs on the side', 'পাশে ক্যাটাগরি, সামনে পণ্য'],
    staggered: ['Photos at two heights', 'উঁচু-নিচু ছবি'], wide_cards: ['Wide cards', 'চওড়া কার্ড'], shelf: ['Covers on a shelf', 'তাকে সাজানো কভার'],
    dense: ['Many small tiles', 'অনেক ছোট টাইল'], tabs: ['Category tabs on top', 'উপরে ক্যাটাগরি ট্যাব'],
    boxed: ['Boxed', 'বক্সের ভেতর'], full: ['Full width', 'পুরো চওড়া'], split: ['Image beside text', 'ছবির পাশে লেখা'],
};

/** Hero and category looks made for one kind of shop; any shop can use them. */
export const SHOP_HERO_NAMES: Record<string, [string, string]> = {
    photo_pair: ['Two hanging photos', 'পাশাপাশি দুই ছবি'], product_stage: ['Product on stage', 'মঞ্চে একটি পণ্য'], arch_window: ['Arched picture', 'খিলান আকৃতির ছবি'],
    deal_board: ['Offer board', 'অফারের বোর্ড'], room_view: ['Wide room with card', 'চওড়া ছবি ও কার্ড'], play_blocks: ['Colorful toy blocks', 'রঙিন খেলনা ব্লক'],
    book_shelf: ['Book shelf', 'বইয়ের তাক'], search_first: ['Search first', 'আগে সার্চ'], slant_split: ['Slanted cut', 'কোনাকুনি ছবি'],
};
export const SHOP_CATEGORY_NAMES: Record<string, [string, string]> = {
    color_blocks: ['Color blocks', 'রঙিন ব্লক'], text_labels: ['Names only', 'শুধু নাম'], need_list: ['List with details', 'বিবরণসহ তালিকা'], slant_panels: ['Slanted photos', 'কোনাকুনি ছবি'],
};

/** Mirrors HomepageSections::LAYOUTS on the server; the first one is the default. */
const PRODUCT_LAYOUTS = ['grid', 'carousel', 'price_list', 'directory_list', 'feature', 'lookbook', 'staggered', 'wide_cards', 'shelf', 'dense'];
const LAYOUTS: Partial<Record<SectionKey, string[]>> = {
    new_arrivals: PRODUCT_LAYOUTS, other_products: PRODUCT_LAYOUTS, products: PRODUCT_LAYOUTS,
    category_sections: ['grid', 'carousel', 'price_list', 'feature', 'lookbook', 'staggered', 'wide_cards', 'shelf', 'dense', 'aisles', 'tabs'],
    image_banner: ['boxed', 'full', 'split'],
};

export const sectionName = (key: SectionKey, t: Translate): string => t(...NAMES[key]);
export const sectionLayouts = (key: SectionKey, t: Translate): [string, string][] => (LAYOUTS[key] ?? []).map((layout) => [layout, t(...LAYOUT_NAMES[layout])]);
export const sectionSources = (t: Translate): [string, string][] => [
    ['latest', t('Newest products', 'নতুন পণ্য')], ['on_sale', t('Products on sale', 'অফারের পণ্য')],
    ['best_selling', t('Best sellers', 'সবচেয়ে বেশি বিক্রি')], ['category', t('One category', 'একটি ক্যাটাগরির পণ্য')],
];
