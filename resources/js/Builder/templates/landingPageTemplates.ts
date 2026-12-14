import type { Block, BlockDefinition, BlockType } from '@/types/builder';

export interface LandingPageTemplate {
    id: string;
    name: string;
    badge: string;
    description: string;
    bestFor: string;
    sections: string[];
    buildBlocks: (
        blockDefinitions: Record<BlockType, BlockDefinition>,
        defaultProductId: number
    ) => Block[];
}

function makeBlock(
    blockDefinitions: Record<BlockType, BlockDefinition>,
    type: BlockType,
    propOverrides: Record<string, unknown> = {},
    styleOverrides: Record<string, unknown> = {}
): Block {
    const def = blockDefinitions[type];
    const suffix = Math.random().toString(36).slice(2, 8);
    return {
        id: `blk_${type.toLowerCase().replace('block', '')}_${suffix}`,
        type,
        props: {
            ...(def?.defaultProps || {}),
            ...propOverrides,
        },
        styles: {
            ...(def?.defaultStyles || {}),
            ...styleOverrides,
        },
    };
}

export const LANDING_PAGE_TEMPLATES: LandingPageTemplate[] = [
    {
        id: 'single-product-cod-funnel',
        name: 'Single Product COD Funnel',
        badge: 'Highest Conversion',
        description:
            'একটি ফ্ল্যাগশিপ প্রোডাক্টের (গ্যাজেট, ফিল্টার, হোম অ্যাপ্লায়েন্স বা হেলথ প্রোডাক্ট) জন্য সম্পূর্ণ বাংলা কনভার্সন ফানেল।',
        bestFor: '১টি প্রোডাক্টের Facebook Ads / COD ক্যাম্পেইন',
        sections: [
            'Announcement Bar',
            'Hero Banner',
            'Stats Counter',
            'Benefits Grid',
            'Steps Timeline',
            'Comparison Table',
            'Guarantee Banner',
            'Reviews',
            'FAQ',
            'COD Checkout (Pre-loaded)',
            'WhatsApp & Call Helpline',
        ],
        buildBlocks: (defs, productId) => [
            makeBlock(defs, 'AnnouncementBarBlock'),
            makeBlock(defs, 'HeroBlock', {
                badgeText: 'সীমিত সময়ের বিশেষ অফার',
                headline: 'প্রিমিয়াম কোয়ালিটি — সরাসরি হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করুন',
                subheadline:
                    'কোনো অগ্রিম পেমেন্ট নয়। সারাদেশে ২৪–৭২ ঘণ্টার মধ্যে দ্রুত ক্যাশ অন ডেলিভারি ও অফিসিয়াল ওয়ারেন্টি।',
                ctaText: 'এখনই অর্ডার করুন — ক্যাশ অন ডেলিভারি',
                ctaTarget: '#cod-checkout',
                trustNote: '১০০% অরিজিনাল প্রোডাক্ট • ৭ দিনের সহজ রিপ্লেসমেন্ট',
            }),
            makeBlock(defs, 'StatsCounterBlock'),
            makeBlock(defs, 'BenefitsGridBlock', {
                title: 'কেন আমাদের কাছ থেকে অর্ডার করবেন?',
            }),
            makeBlock(defs, 'StepsTimelineBlock'),
            makeBlock(defs, 'ComparisonTableBlock'),
            makeBlock(defs, 'GuaranteeBannerBlock'),
            makeBlock(defs, 'ReviewsBlock', {
                title: 'আমাদের সম্মানিত ক্রেতাদের মতামত',
            }),
            makeBlock(defs, 'FaqBlock', {
                title: 'সাধারণ কিছু প্রশ্ন ও উত্তর',
            }),
            makeBlock(defs, 'CodCheckoutBlock', {
                usePredefinedProducts: true,
                productId,
                productIds: productId > 0 ? [productId] : [],
                selectionMode: 'single',
                defaultSelection: 'first',
                headerTitle: 'অর্ডার করতে নিচের ফর্মটি পূরণ করুন',
                headerSubtitle: 'কোনো অগ্রিম পেমেন্ট লাগবে না — পণ্য হাতে পেয়ে ডেলিভারি ম্যানকে টাকা দিন।',
            }),
            makeBlock(defs, 'WhatsAppCallCtaBlock'),
        ],
    },
    {
        id: 'fashion-combo-pack',
        name: 'Fashion & Combo Pack Funnel',
        badge: 'Combo & Bundles',
        description:
            'পোশাক, কম্বো প্যাক বা মাল্টি-প্যাক অফারের জন্য প্রোডাক্ট শোকেস, প্যাকেজ বান্ডেল ও স্টিকি অর্ডার বারসহ ফানেল।',
        bestFor: 'ফ্যাশন, টি-শার্ট/প্যান্ট কম্বো, ২/৩ পিস প্যাকেজ অফার',
        sections: [
            'Announcement Bar',
            'Hero Banner',
            'Countdown Timer',
            'Product Showcase (Single)',
            'Offer Bundle Packages',
            'Testimonial Carousel',
            'Guarantee Banner',
            'COD Checkout (Pre-loaded)',
            'Sticky Bottom Order Bar',
        ],
        buildBlocks: (defs, productId) => [
            makeBlock(defs, 'AnnouncementBarBlock', {
                badgeText: 'কম্বো অফার',
                message: '২ বা তার বেশি কম্বো প্যাকে সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি!',
            }),
            makeBlock(defs, 'HeroBlock', {
                badgeText: 'এক্সক্লুসিভ কম্বো কালেকশন',
                headline: 'প্রিমিয়াম ফেব্রিক ও আরামদায়ক ফিটিং — এখন সেরা কম্বো অফারে',
                subheadline:
                    'নিজের পছন্দের কালার ও সাইজ বেছে নিন। ডেলিভারি ম্যানের সামনে চেক করে তারপর মূল্য পরিশোধ করুন।',
                ctaText: 'পছন্দের কম্বো বাছাই করুন',
                ctaTarget: '#cod-checkout',
            }),
            makeBlock(defs, 'CountdownTimerBlock', {
                headline: 'কম্বো অফার শেষ হতে বাকি!',
                urgencyText: 'বিশেষ ডিসকাউন্ট শেষ হওয়ার আগেই অর্ডার কনফার্ম করুন:',
            }),
            makeBlock(defs, 'ProductSelectorBlock', {
                productId,
                productIds: productId > 0 ? [productId] : [],
                selectionMode: 'single',
            }),
            makeBlock(defs, 'OfferBundleBlock'),
            makeBlock(defs, 'TestimonialBlock'),
            makeBlock(defs, 'GuaranteeBannerBlock'),
            makeBlock(defs, 'CodCheckoutBlock', {
                usePredefinedProducts: true,
                productId,
                productIds: productId > 0 ? [productId] : [],
                selectionMode: 'single',
                defaultSelection: 'first',
                headerTitle: 'কম্বো অর্ডার কনফার্ম করুন',
            }),
            makeBlock(defs, 'StickyBarBlock', {
                message: 'বিশেষ কম্বো ডিসকাউন্ট চলছে — আজই অর্ডার করুন!',
                buttonText: 'অর্ডার করুন',
                buttonTarget: '#cod-checkout',
            }),
        ],
    },
    {
        id: 'multi-product-offer-page',
        name: 'Multi-Product Offer Storefront',
        badge: 'Cart Mode Ready',
        description:
            'এক পেজে অনেকগুলো প্রোডাক্ট (ক্যাটাগরি ট্যাব, Load More ও ভ্যারিয়েন্ট পপআপসহ) দেখিয়ে সরাসরি মাল্টি-আইটেম COD চেকআউটে অর্ডার নেওয়ার টেমপ্লেট।',
        bestFor: 'ঈদ/সিজনাল অফার পেজ, ক্যাটাগরি কালেকশন, মাল্টি-প্রোডাক্ট ক্যাম্পেইন',
        sections: [
            'Announcement Bar',
            'Hero Banner',
            'Products Grid (Category Tabs + Load More)',
            'Benefits Grid',
            'Reviews',
            'COD Checkout (Empty Cart Mode)',
            'WhatsApp & Call Helpline',
        ],
        buildBlocks: (defs) => [
            makeBlock(defs, 'AnnouncementBarBlock', {
                badgeText: 'মেগা সেল',
                message: 'পছন্দের একাধিক প্রোডাক্ট একসাথে অর্ডার করুন — ক্যাশ অন ডেলিভারি সুবিধা!',
            }),
            makeBlock(defs, 'HeroBlock', {
                badgeText: 'স্পেশাল কালেকশন',
                headline: 'আপনার পছন্দের সব সেরা প্রোডাক্ট এখন এক পেজে',
                subheadline:
                    'নিচের কালেকশন থেকে যেকোনো ১টি বা একাধিক প্রোডাক্টের অর্ডার বাটনে ক্লিক করে সরাসরি চেকআউটে অর্ডার কনফার্ম করুন।',
                ctaText: 'কালেকশন দেখুন',
                ctaTarget: '#cod-checkout',
            }),
            makeBlock(defs, 'ProductsBlock', {
                title: 'আমাদের জনপ্রিয় প্রোডাক্টসমূহ',
                subtitle: 'যেকোনো প্রোডাক্টের অর্ডার বাটনে ক্লিক করলে সরাসরি নিচের চেকআউটে যুক্ত হয়ে যাবে',
                source: 'all',
                limit: 8,
                columns: 4,
                showCategoryTabs: true,
                allCategoryTabLabel: 'সবগুলো',
                orderButtonText: 'অর্ডার করুন',
            }),
            makeBlock(defs, 'BenefitsGridBlock', {
                title: 'আমাদের সেবার নিশ্চয়তা',
            }),
            makeBlock(defs, 'ReviewsBlock', {
                title: 'সন্তুষ্ট ক্রেতাদের রিভিউ',
            }),
            makeBlock(defs, 'CodCheckoutBlock', {
                usePredefinedProducts: false,
                productId: 0,
                productIds: [],
                selectionMode: 'multiple',
                defaultSelection: 'none',
                headerTitle: 'আপনার অর্ডার কনফার্ম করুন',
                headerSubtitle: 'উপরের যেকোনো প্রোডাক্টের অর্ডার বাটনে ক্লিক করে কার্টে যোগ করুন এবং নিচে তথ্য দিন।',
            }),
            makeBlock(defs, 'WhatsAppCallCtaBlock'),
        ],
    },
];
