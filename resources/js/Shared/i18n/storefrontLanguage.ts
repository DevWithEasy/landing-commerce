import { router, usePage } from '@inertiajs/react';
import type { SharedProps } from '@/types';

export type StorefrontLanguage = 'en' | 'bn';

/**
 * Fixed customer-facing storefront UI copy translations (English -> Bangla).
 * Never apply to merchant-entered product titles, descriptions, or custom copy.
 */
const storefrontBnLabels: Record<string, string> = {
    'Home': 'হোম',
    'Home Page': 'হোম পেজ',
    'Shop': 'শপ',
    'Shop All': 'সব পণ্য',
    'Shop / All Products': 'শপ / সব পণ্য',
    'All Products': 'সব পণ্য',
    'Categories': 'ক্যাটাগরি',
    'New Arrivals': 'নতুন কালেকশন',
    'Sale': 'অফার',
    'Cart': 'কার্ট',
    'Wishlist': 'উইশলিস্ট',
    'My Wishlist': 'আমার উইশলিস্ট',
    'Account': 'অ্যাকাউন্ট',
    'My Account': 'আমার অ্যাকাউন্ট',
    'Login': 'লগইন',
    'Login / Register': 'লগইন / রেজিস্টার',
    'Login / Create Account': 'লগইন / অ্যাকাউন্ট তৈরি করুন',
    'Logout': 'লগআউট',
    'Track Order': 'অর্ডার ট্র্যাকিং',
    'Search': 'খুঁজুন',
    'Search for products...': 'পণ্য খুঁজুন...',
    'Menu & Categories': 'মেনু ও ক্যাটাগরি',
    'Important Pages': 'গুরুত্বপূর্ণ পেইজ',
    'About Us': 'আমাদের সম্পর্কে',
    'Contact Us': 'যোগাযোগ',
    'Privacy Policy': 'গোপনীয়তা নীতি',
    'Terms & Conditions': 'ব্যবহারের শর্তাবলী',
    'Return & Refund Policy': 'রিটার্ন ও রিফান্ড নীতি',
    'Return & Refund': 'রিটার্ন ও রিফান্ড',
    'Hotline': 'হটলাইন',
    'Order on WhatsApp': 'WhatsApp-এ অর্ডার করুন',
    'Free Delivery Over ৳2,000': '৳২,০০০+ অর্ডারে ফ্রি ডেলিভারি',
    '100% Authentic Products': '১০০% আসল পণ্য',
    'Quick Links': 'প্রয়োজনীয় লিংক',
    'Customer Care': 'গ্রাহক সেবা',
    'Subscribe & Get Offers': 'নতুন অফার পেতে সাবস্ক্রাইব করুন',
    'Enter your email': 'আপনার ইমেইল লিখুন',
    'Your Shopping Cart': 'আপনার শপিং কার্ট',
    'Your Cart is Empty': 'কার্টটি বর্তমানে খালি',
    'Add Your Favorite Products': 'আপনার পছন্দের পণ্য বাছাই করে কার্টে যোগ করুন এবং কেনাকাটা শুরু করুন।',
    'Start Shopping': 'শপিং শুরু করুন',
    'Continue Shopping': 'আরও পণ্য কিনুন',
    'View Cart': 'কার্ট পেজ',
    'Proceed to Checkout': 'চেকআউট করুন',
    'Order Now': 'অর্ডার করুন',
    'Clear Cart': 'কার্ট খালি করুন',
    'Subtotal': 'সাবটোটাল',
    'Delivery Charge': 'ডেলিভারি চার্জ',
    'Total Payable': 'সর্বমোট প্রদেয়',
    'Total Price': 'মোট মূল্য',
    'Order Summary': 'অর্ডার সামারি',
    'Calculated at checkout': 'চেকআউটে নির্ধারিত হবে',
    'Nationwide Home Delivery': 'সারা দেশে হোম ডেলিভারি',
    'Delivery fee is calculated once you select your district and area at checkout.': 'পরবর্তী ধাপে জেলা ও থানা নির্বাচন করলে সঠিক ডেলিভারি চার্জ যুক্ত হবে।',
    'Cash on Delivery available': 'ক্যাশ অন ডেলিভারি সুবিধা রয়েছে',
    'Add to Cart': 'কার্টে যোগ করুন',
    'Adding...': 'যোগ হচ্ছে...',
    'Add to Wishlist': 'উইশলিস্টে রাখুন',
    'Saved to Wishlist': 'উইশলিস্টে যুক্ত',
    'In Stock': 'স্টকে আছে',
    'Out of Stock': 'স্টক শেষ',
    'In Stock Only': 'শুধু স্টকে থাকা পণ্য',
    'Apply Filters': 'ফিল্টার প্রয়োগ করুন',
    'Reset Filters': 'ফিল্টার রিসেট',
    'You Might Also Like': 'আরও পছন্দ হতে পারে',
    'View All →': 'সব দেখুন →',
    'Variant': 'ভ্যারিয়েন্ট',
    'Remove item': 'পণ্যটি সরান',
    'Decrease quantity': 'পরিমাণ কমান',
    'Increase quantity': 'পরিমাণ বাড়ান',
    'Delivery & Return Policy': 'ডেলিভারি ও রিটার্ন নীতিমালা',
    'Delivery & Return Guidelines:': 'ডেলিভারি ও রিটার্ন নির্দেশিকা:',
    'Cash on Delivery available — inspect your parcel before payment.': 'ক্যাশ অন ডেলিভারি সুবিধা — পণ্য হাতে পেয়ে দেখে মূল্য পরিশোধের সুযোগ।',
    'Place Order': 'অর্ডার কনফার্ম করুন',
    'Secure Payment': 'নিরাপদ পেমেন্ট',
    '100% secure & multiple payment options': '১০০% নিরাপদ ও একাধিক পেমেন্ট সুবিধা',
    'Free': 'ফ্রি',
    'Free Shipping': 'ফ্রি ডেলিভারি',
    'Delivery Note (Optional)': 'ডেলিভারি নোট (ঐচ্ছিক)',
    'Shipping & Delivery Method': 'ডেলিভারি পদ্ধতি',
    'Payment Method': 'পেমেন্ট পদ্ধতি',
    'Admin Panel': 'অ্যাডমিন প্যানেল',
    'Admin Dashboard': 'অ্যাডমিন ড্যাশবোর্ড',
    'Products & Stock': 'পণ্য তালিকা ও স্টক',
    'Order Management': 'অর্ডার ব্যবস্থাপনা',
    'Store & Theme Settings': 'স্টোর ও থিম সেটিংস',
    'Customer Account': 'কাস্টমার একাউন্ট',
    'Admin Logout': 'অ্যাডমিন লগআউট',
    'My Dashboard': 'আমার ড্যাশবোর্ড',
    'My Orders': 'আমার অর্ডারসমূহ',
    'Open Admin Menu': 'অ্যাডমিন মেনু খুলুন',
    'Open Account Menu': 'একাউন্ট মেনু খুলুন',
    'Mobile navigation menu': 'মোবাইল নেভিগেশন মেনু',
    'Open navigation menu': 'মেনু খুলুন',
    'Close menu': 'মেনু বন্ধ করুন',
    'Toggle search': 'সার্চ খুলুন',
    'Open Shopping Cart': 'শপিং কার্ট খুলুন',
    'On Sale': 'অফারের পণ্য',
    'Best Sellers': 'সবচেয়ে বেশি বিক্রি',
    'Other Products': 'অন্যান্য পণ্য',
    'All categories': 'সব ক্যাটাগরি',
    'Shop Now': 'কিনুন',
    'Select options': 'অপশন বাছুন',
    'Featured': 'বাছাই করা',
    'Offers': 'অফার',
    'Choose a product': 'পণ্য বাছুন',
    'See details': 'বিস্তারিত দেখুন',
    'Search products': 'পণ্য খুঁজুন',
    'Type a product name': 'পণ্যের নাম লিখুন',
    'Previous slide': 'আগের ছবি',
    'Next slide': 'পরের ছবি',
    'Previous products': 'আগের পণ্য',
    'Next products': 'পরের পণ্য',
    'Try again': 'আবার চেষ্টা করুন',
    'These products did not load. Check your connection and try again.': 'পণ্যগুলো লোড হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
};

export function useStorefrontLanguage() {
    const page = usePage<SharedProps>();
    const lang: StorefrontLanguage = page.props.storefrontLanguage === 'bn' ? 'bn' : 'en';
    const bn = lang === 'bn';
    const switcherEnabled = Boolean(page.props.storefrontLanguageSwitcher);

    const setLanguage = (next: StorefrontLanguage) => {
        if (typeof document !== 'undefined') {
            document.cookie = `storefront_language=${next}; path=/; max-age=31536000; SameSite=Lax`;
        }
        router.reload();
    };

    const t = (enText: string, bnText?: string): string => {
        if (!bn) {
            return enText;
        }
        if (bnText !== undefined) {
            return bnText;
        }
        return Object.prototype.hasOwnProperty.call(storefrontBnLabels, enText)
            ? storefrontBnLabels[enText]
            : enText;
    };

    return { lang, bn, switcherEnabled, setLanguage, t };
}
