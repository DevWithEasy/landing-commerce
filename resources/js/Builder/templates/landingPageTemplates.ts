import type { Block, BlockDefinition, BlockType } from '@/types/builder';
import { safeGalleryImageUrl } from '../blocks/galleryImageUrl';

export interface TemplateSetup {
    productId: number;
    productIds?: number[];
    productTitle?: string;
    imageUrl?: string;
    businessName?: string;
    phone?: string;
    email?: string;
}

export interface LandingPageTemplate {
    id: string;
    name: string;
    badge: string;
    description: string;
    bestFor: string;
    sections: string[];
    usesSelectedProduct: boolean;
    buildBlocks: (definitions: Record<BlockType, BlockDefinition>, setup: TemplateSetup | number) => Block[];
}

type Category = 'general' | 'fashion' | 'cosmetics' | 'electronics' | 'food' | 'home' | 'collection';
/** full: every section; quick: straight to the order form; story: explains the product step by step. */
type Layout = 'full' | 'quick' | 'story';
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
function makeBlock(definitions: Record<BlockType, BlockDefinition>, type: BlockType, props: Record<string, unknown> = {}, styles: Record<string, unknown> = {}): Block {
    const definition = definitions[type];
    const id = typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID().replaceAll('-', '') : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    return { id: `blk_${id}`, type, props: { ...copy(definition?.defaultProps || {}), ...copy(props) }, styles: { ...copy(definition?.defaultStyles || {}), ...copy(styles) } };
}

function buildTemplate(defs: Record<BlockType, BlockDefinition>, initial: TemplateSetup | number, category: Category, layout: Layout = 'full'): Block[] {
    const setup: TemplateSetup = typeof initial === 'number' ? { productId: initial } : initial;
    const explicitIds = Array.isArray(setup.productIds)
        ? [...new Set(setup.productIds.map(Number).filter((id) => Number.isInteger(id) && id > 0))]
        : [];
    const resolvedIds =
        explicitIds.length > 0
            ? explicitIds
            : Number.isSafeInteger(setup.productId) && setup.productId > 0
              ? [setup.productId]
              : [];
    const productId = resolvedIds[0] ?? 0;
    const name = category === 'collection' ? '' : (setup.productTitle || '').trim();
    const image = category === 'collection' ? '' : safeGalleryImageUrl(setup.imageUrl);
    const imageAlt = [...name].slice(0, 200).join('');
    const businessName = (setup.businessName || '').trim();
    const phone = (setup.phone || '').trim();
    const email = (setup.email || '').trim();
    const make = (type: BlockType, props: Record<string, unknown> = {}, styles: Record<string, unknown> = {}) => makeBlock(defs, type, props, styles);
    const titles = {
        general: 'আপনার পণ্যের নাম এখানে লিখুন', fashion: 'পোশাকের নাম ও কালেকশন লিখুন', cosmetics: 'কসমেটিক পণ্যের নাম লিখুন', electronics: 'ইলেকট্রনিক পণ্যের নাম লিখুন', food: 'খাদ্যপণ্যের নাম লিখুন', home: 'আসবাব বা ঘরের পণ্যের নাম লিখুন', collection: 'আপনার পণ্যের কালেকশন',
    };
    const descriptions = {
        general: 'এখানে আপনার পণ্যের বিবরণ লিখুন।', fashion: 'পোশাকের ফিট, কাপড় ও সাইজ সম্পর্কে নিজের তথ্য লিখুন।', cosmetics: 'উপাদান, ব্যবহারবিধি ও প্রয়োজনীয় সতর্কতা লিখুন।', electronics: 'প্রযুক্তিগত বৈশিষ্ট্য ও ব্যবহার সম্পর্কে নিজের তথ্য লিখুন।', food: 'উপাদান, ওজন ও সংরক্ষণের নিয়ম লিখুন।', home: 'মাপ, উপকরণ ও বসানোর নিয়ম লিখুন।', collection: 'এখানে আপনার কালেকশনের বিবরণ লিখুন।',
    };
    const specLabels = category === 'cosmetics' ? ['উপাদান', 'পরিমাণ', 'ব্যবহারবিধি', 'সতর্কতা'] : category === 'electronics' ? ['মডেল', 'সামঞ্জস্য', 'পাওয়ার', 'বক্সে যা আছে'] : category === 'food' ? ['উপাদান', 'ওজন', 'মেয়াদ', 'সংরক্ষণ'] : category === 'home' ? ['উপকরণ', 'মাপ', 'রং', 'বসানোর নিয়ম'] : ['উপাদান', 'সাইজ', 'রং', 'অন্যান্য তথ্য'];
    // Phase 4.4 template showcase: premium designVariant + semantic surface rhythm (light/soft/tinted, dark hero/footer).
    const heroVariant: Record<Category, string> = {
        general: 'editorial-split', fashion: 'centered-minimal', cosmetics: 'immersive-banner', electronics: 'spotlight-dark', food: 'immersive-banner', home: 'centered-minimal', collection: 'editorial-split',
    };
    const surfaces = {
        light: { surfaceStyle: 'light', backgroundColor: '#ffffff' },
        soft: { surfaceStyle: 'soft', backgroundColor: '#f8fafc' },
        tinted: { surfaceStyle: 'tinted', backgroundColor: 'color-mix(in srgb, var(--lc-primary, #16a34a) 7%, #ffffff)' },
    } as const;
    const surfaceProps = (tone: keyof typeof surfaces) => ({ surfaceStyle: surfaces[tone].surfaceStyle });
    const surfaceStyleOf = (tone: keyof typeof surfaces) => ({ backgroundColor: surfaces[tone].backgroundColor });
    const hero = make('HeroBlock', {
        designVariant: heroVariant[category], badgeText: '', headline: name || titles[category], subheadline: descriptions[category], ctaText: 'অর্ডার করতে দেখুন', ctaTarget: '#cod-checkout',
        trustNote: '', secondaryCtaText: '', secondaryCtaTarget: '', imageUrl: image, imagePosition: 'right', showImagePlaceholder: !image,
    }, { backgroundColor: category === 'cosmetics' ? '#fff7f8' : category === 'fashion' ? '#faf7f2' : category === 'electronics' ? '#f1f5f9' : category === 'food' ? '#fffbeb' : '#f8fafc' });
    const details = make('ImageTextBlock', { ...surfaceProps('tinted'), title: 'পণ্যের বিস্তারিত', description: descriptions[category], imageUrl: image, altText: image ? imageAlt : '', imagePosition: 'left', mobileImagePosition: 'first', showButton: false, buttonText: '', buttonTarget: '' }, surfaceStyleOf('tinted'));
    const gallery = make('ImageGalleryBlock', { ...surfaceProps('soft'), title: 'পণ্যের ছবি', description: '', galleryImages: image ? [{ id: 'product-image', imageUrl: image, altText: imageAlt, caption: '', visible: true }] : [] }, surfaceStyleOf('soft'));
    const specs = make('ProductSpecificationsBlock', { ...surfaceProps('light'), title: category === 'cosmetics' ? 'উপাদান ও ব্যবহার' : 'পণ্যের তথ্য', description: '', specRows: specLabels.map((label, index) => ({ id: `spec-${index + 1}`, label, value: '', visible: true })) }, surfaceStyleOf('light'));
    const product = category === 'collection'
        ? make('ProductsBlock', { title: 'পণ্য দেখুন', subtitle: '', source: 'all', productIds: [], categoryIds: [], showCategoryTabs: true, orderButtonText: 'অর্ডার করুন', ...surfaceProps('light') }, surfaceStyleOf('light'))
        : make('ProductSelectorBlock', { usePageProductFallback: false, productId, productIds: resolvedIds, selectionMode: resolvedIds.length > 1 ? 'multiple' : 'single', defaultSelection: 'first', badgeText: '', productBadges: {}, orderButtonText: 'অর্ডার করুন', ...surfaceProps('light') }, surfaceStyleOf('light'));
    const checkout = make('CodCheckoutBlock', {
        usePageProductFallback: false, usePredefinedProducts: category !== 'collection', productId: category === 'collection' ? 0 : productId,
        productIds: category !== 'collection' ? resolvedIds : [], selectionMode: category === 'collection' || resolvedIds.length > 1 ? 'multiple' : 'single',
        defaultSelection: category === 'collection' ? 'none' : 'first', defaultSelectedId: 0,
        buttonText: 'অর্ডার কনফার্ম করুন', headerTitle: 'অর্ডারের তথ্য দিন', showHeaderBadge: false, showHeaderSubtitle: false, showTrustBadges: false,
        showDiscountBadge: false, badgeText: '', productBadges: {}, trustText1: '', trustText2: '', privacyNoticeText: '',
    }, surfaceStyleOf('soft'));
    const delivery = make('DeliveryPaymentBlock', { ...surfaceProps('tinted'), title: 'ডেলিভারি ও পেমেন্ট', items: [
        { id: 'area', title: 'ডেলিভারি এলাকা', description: '', visible: true, icon: 'map-pin' }, { id: 'time', title: 'ডেলিভারি সময়', description: '', visible: true, icon: 'clock' },
        { id: 'charge', title: 'ডেলিভারি চার্জ', description: '', visible: true, icon: 'banknote' }, { id: 'payment', title: 'পেমেন্ট পদ্ধতি', description: '', visible: true, icon: 'credit-card' },
    ] }, surfaceStyleOf('tinted'));
    const policy = make('DeliveryReturnPolicyBlock', { ...surfaceProps('light'), title: 'ডেলিভারি ও রিটার্ন নীতি', deliveryText: '', returnText: '', deliveryLink: '', returnLink: '', showDelivery: true, showReturn: true }, surfaceStyleOf('light'));
    const contact = make('BusinessContactBlock', { ...surfaceProps('light'), title: 'যোগাযোগ করুন', businessName, phone, email, address: '', businessHours: '', websiteUrl: '', contactLinks: [] }, surfaceStyleOf('light'));
    const footer = make('FooterBlock', { brandName: businessName, phone, email, address: '', copyright: '', groups: [] });
    const size = category === 'fashion' ? [make('SizeGuideBlock', { title: 'সাইজ গাইড', instructions: '', imageUrl: '', altText: '', sizeUnit: '', sizeChart: { columns: [{ id: 'size', label: 'সাইজ' }, { id: 'measure-1', label: 'মাপ ১' }, { id: 'measure-2', label: 'মাপ ২' }], rows: [{ id: 'row-1', cells: ['', '', ''], visible: true }] } }, surfaceStyleOf('soft'))] : [];
    if (layout === 'quick') return [hero, product, checkout, delivery, contact, footer];
    if (layout === 'story') {
        const steps = make('StepsTimelineBlock', { title: 'যেভাবে ব্যবহার করবেন', subtitle: '', steps: [1, 2, 3].map((number) => ({ id: `step-${number}`, badge: `ধাপ ${['১', '২', '৩'][number - 1]}`, title: 'ধাপের নাম লিখুন', description: '' })) }, surfaceStyleOf('light'));
        const faq = make('FaqBlock', { title: 'সাধারণ জিজ্ঞাসা', items: [1, 2, 3].map((number) => ({ id: `question-${number}`, question: 'ক্রেতারা যা জানতে চান তা লিখুন', answer: '' })) }, surfaceStyleOf('soft'));
        return [hero, details, steps, gallery, product, specs, delivery, faq, checkout, contact, footer];
    }
    return [hero, product, gallery, details, specs, ...size, delivery, policy, checkout, contact, footer];
}

const commonSections = ['Hero', 'পণ্য', 'ছবির গ্যালারি', 'পণ্যের বিস্তারিত', 'তথ্য ও বৈশিষ্ট্য', 'ডেলিভারি ও পেমেন্ট', 'ডেলিভারি ও রিটার্ন', 'Checkout', 'যোগাযোগ', 'Footer'];
export const LANDING_PAGE_TEMPLATE_LABELS: Record<
    string,
    { bnName: string; enBadge: string; enDescription: string; enBestFor: string }
> = {
    'single-product-cod-funnel': {
        bnName: 'একক পণ্য',
        enBadge: 'General product',
        enDescription: 'A simple, complete page for one product.',
        enBestFor: 'Single products and general campaigns',
    },
    'fashion-combo-pack': {
        bnName: 'ফ্যাশন ও পোশাক',
        enBadge: 'Fashion',
        enDescription: 'A page with clothing details and a size guide.',
        enBestFor: 'Clothing, fashion and apparel',
    },
    'cosmetics-product': {
        bnName: 'কসমেটিকস ও সৌন্দর্য',
        enBadge: 'Cosmetics',
        enDescription: 'Space for ingredients, directions and cautions.',
        enBestFor: 'Cosmetics and beauty products',
    },
    'electronics-product': {
        bnName: 'ইলেকট্রনিকস ও গ্যাজেট',
        enBadge: 'Electronics',
        enDescription: 'Space for model and technical details.',
        enBestFor: 'Gadgets and electronic products',
    },
    'multi-product-offer-page': {
        bnName: 'একাধিক পণ্যের কালেকশন',
        enBadge: 'Multiple products',
        enDescription: 'A page for selecting and checking out multiple products.',
        enBestFor: 'Multi-product collections',
    },
    'food-product': {
        bnName: 'খাবার ও গ্রোসারি',
        enBadge: 'Food',
        enDescription: 'Space for ingredients, weight, expiry and storage.',
        enBestFor: 'Food, honey, spices and groceries',
    },
    'home-furniture': {
        bnName: 'ঘর ও আসবাব',
        enBadge: 'Home',
        enDescription: 'Space for size, material and setup details.',
        enBestFor: 'Furniture, kitchen and home goods',
    },
    'quick-order': {
        bnName: 'দ্রুত অর্ডার',
        enBadge: 'Short page',
        enDescription: 'A short page that goes straight from the product to the order form.',
        enBestFor: 'Ads for products people already know',
    },
    'product-story': {
        bnName: 'পণ্যের গল্প',
        enBadge: 'Step by step',
        enDescription: 'Explains the product, how to use it and common questions before the order form.',
        enBestFor: 'New products that need explaining',
    },
};

export const LANDING_PAGE_TEMPLATES: LandingPageTemplate[] = [
    { id: 'single-product-cod-funnel', name: 'Single Product', badge: 'সাধারণ পণ্য', description: 'একটি পণ্যের জন্য সহজ ও সম্পূর্ণ পেজ।', bestFor: 'একক পণ্য ও সাধারণ ক্যাম্পেইন', sections: commonSections, usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'general') },
    { id: 'fashion-combo-pack', name: 'Fashion & Clothing', badge: 'ফ্যাশন', description: 'পোশাকের বিবরণ ও সাইজ গাইডসহ পেজ।', bestFor: 'পোশাক, ফ্যাশন ও অ্যাপারেল', sections: [...commonSections.slice(0, 5), 'সাইজ গাইড', ...commonSections.slice(5)], usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'fashion') },
    { id: 'cosmetics-product', name: 'Cosmetics & Beauty', badge: 'কসমেটিকস', description: 'উপাদান, ব্যবহারবিধি ও সতর্কতা লেখার জায়গাসহ পেজ।', bestFor: 'কসমেটিকস ও সৌন্দর্য পণ্য', sections: commonSections, usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'cosmetics') },
    { id: 'electronics-product', name: 'Electronics & Gadgets', badge: 'ইলেকট্রনিকস', description: 'মডেল ও প্রযুক্তিগত বৈশিষ্ট্য লেখার জায়গাসহ পেজ।', bestFor: 'গ্যাজেট ও ইলেকট্রনিক পণ্য', sections: commonSections, usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'electronics') },
    { id: 'multi-product-offer-page', name: 'Multi-Product Collection', badge: 'একাধিক পণ্য', description: 'পণ্য তালিকা থেকে একাধিক পণ্য বেছে checkout করার পেজ।', bestFor: 'একাধিক পণ্যের কালেকশন', sections: commonSections, usesSelectedProduct: false, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'collection') },
    { id: 'food-product', name: 'Food & Grocery', badge: 'খাবার', description: 'উপাদান, ওজন, মেয়াদ ও সংরক্ষণের তথ্যসহ পেজ।', bestFor: 'খাবার, মধু, মসলা ও গ্রোসারি', sections: commonSections, usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'food') },
    { id: 'home-furniture', name: 'Home & Furniture', badge: 'ঘর ও আসবাব', description: 'মাপ, উপকরণ ও বসানোর তথ্যসহ পেজ।', bestFor: 'আসবাব, রান্নাঘর ও ঘরের পণ্য', sections: commonSections, usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'home') },
    { id: 'quick-order', name: 'Quick Order', badge: 'ছোট পেজ', description: 'পণ্য দেখেই সরাসরি অর্ডার ফর্মে যাওয়ার ছোট পেজ।', bestFor: 'পরিচিত পণ্যের বিজ্ঞাপন', sections: ['Hero', 'পণ্য', 'Checkout', 'ডেলিভারি ও পেমেন্ট', 'যোগাযোগ', 'Footer'], usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'general', 'quick') },
    { id: 'product-story', name: 'Product Story', badge: 'ধাপে ধাপে', description: 'অর্ডারের আগে পণ্যের বিবরণ, ব্যবহারের ধাপ ও প্রশ্নোত্তরসহ পেজ।', bestFor: 'নতুন পণ্য, যা বুঝিয়ে বলতে হয়', sections: ['Hero', 'পণ্যের বিস্তারিত', 'ব্যবহারের ধাপ', 'ছবির গ্যালারি', 'পণ্য', 'তথ্য ও বৈশিষ্ট্য', 'ডেলিভারি ও পেমেন্ট', 'প্রশ্নোত্তর', 'Checkout', 'যোগাযোগ', 'Footer'], usesSelectedProduct: true, buildBlocks: (defs, setup) => buildTemplate(defs, setup, 'general', 'story') },
];
