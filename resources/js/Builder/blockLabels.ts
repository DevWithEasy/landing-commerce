/** Presentation labels only: never change registry definitions or saved block content. */
const names: Record<string, string> = {
    HeroBlock: 'হিরো ব্যানার', ProductSelectorBlock: 'পণ্য প্রদর্শনী', ProductsBlock: 'পণ্যসমূহ',
    CodCheckoutBlock: 'ক্যাশ অন ডেলিভারি চেকআউট', BenefitsGridBlock: 'আস্থা ও সুবিধা', ReviewsBlock: 'গ্রাহকের রিভিউ',
    ScreenshotReviewCarouselBlock: 'স্ক্রিনশট রিভিউ ক্যারোজেল', TestimonialBlock: 'মতামত ক্যারোজেল', VideoBlock: 'ভিডিও প্রদর্শনী', FaqBlock: 'সাধারণ প্রশ্নোত্তর', AccordionBlock: 'অ্যাকর্ডিয়ন',
    CountdownTimerBlock: 'কাউন্টডাউন', StickyBarBlock: 'স্থির নিচের বার', HtmlBlock: 'কাস্টম HTML / CSS', ContainerBlock: 'কনটেইনার',
    GridBlock: 'গ্রিড', HeadingBlock: 'শিরোনাম', TextBlock: 'টেক্সট ব্লক', ImageBlock: 'ছবি', ImageTextBlock: 'ছবি ও লেখা',
    DeliveryPaymentBlock: 'ডেলিভারি ও পেমেন্ট', ProductSpecificationsBlock: 'পণ্যের বৈশিষ্ট্য', SizeGuideBlock: 'সাইজ গাইড',
    BusinessContactBlock: 'যোগাযোগ ও ব্যবসার তথ্য', FooterBlock: 'ফুটার', ImageGalleryBlock: 'ছবির গ্যালারি',
    DeliveryReturnPolicyBlock: 'ডেলিভারি ও রিটার্ন নীতি', ButtonBlock: 'বাটন', IconListBlock: 'বৈশিষ্ট্যের তালিকা',
    ImageCarouselBlock: 'ছবির ক্যারোজেল', PriceBoxBlock: 'মূল্য ও অফার বক্স', FeatureBadgeListBlock: 'আস্থা ও বৈশিষ্ট্য',
    ComparisonTableBlock: 'তুলনামূলক টেবিল', AnnouncementBarBlock: 'ঘোষণা বার', DividerBlock: 'বিভাজক / ফাঁকা জায়গা',
    StepsTimelineBlock: 'কাজের ধাপ', GuaranteeBannerBlock: 'গ্যারান্টি ও আস্থার ব্যানার', WhatsAppCallCtaBlock: 'কল ও WhatsApp অর্ডার বার',
    StatsCounterBlock: 'পরিসংখ্যান ও সামাজিক প্রমাণ', BeforeAfterBlock: 'আগে / পরে স্লাইডার', OfferBundleBlock: 'অফার বান্ডেল / প্যাকেজ',
    FloatingChatBlock: 'ভাসমান চ্যাট',
};
const categories: Record<string, string> = { Header: 'হেডার', Commerce: 'বাণিজ্য', Content: 'কনটেন্ট', 'Social Proof': 'সামাজিক প্রমাণ', Media: 'মিডিয়া', Marketing: 'মার্কেটিং', Advanced: 'উন্নত', Layout: 'লেআউট', Basic: 'মৌলিক', General: 'সাধারণ' };
export function blockLabel(type: string, fallback: string, bn: boolean): string { return bn ? names[type] ?? fallback : fallback; }
export function categoryLabel(category: string, bn: boolean): string { return bn ? categories[category] ?? category : category; }
