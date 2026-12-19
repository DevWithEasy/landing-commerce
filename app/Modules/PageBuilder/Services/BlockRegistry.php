<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

class BlockRegistry
{
    /**
     * Complete list of registered and approved block types.
     * Any block type outside this registry is strictly prohibited.
     *
     * @var list<string>
     */
    public const APPROVED_BLOCKS = [
        'HeroBlock',
        'ProductSelectorBlock',
        'ProductsBlock',
        'CodCheckoutBlock',
        'BenefitsGridBlock',
        'ReviewsBlock',
        'VideoBlock',
        'FaqBlock',
        'AccordionBlock',
        'CountdownTimerBlock',
        'StickyBarBlock',
        'HtmlBlock',
        'ContainerBlock',
        'GridBlock',
        'HeadingBlock',
        'TextBlock',
        'ImageBlock',
        'ImageTextBlock',
        'DeliveryPaymentBlock',
        'ProductSpecificationsBlock',
        'SizeGuideBlock',
        'BusinessContactBlock',
        'FooterBlock',
        'ImageGalleryBlock',
        'DeliveryReturnPolicyBlock',
        'ButtonBlock',
        'IconListBlock',
        'ImageCarouselBlock',
        'TestimonialBlock',
        'ScreenshotReviewCarouselBlock',
        'PriceBoxBlock',
        'FeatureBadgeListBlock',
        'ComparisonTableBlock',
        'AnnouncementBarBlock',
        'DividerBlock',
        'StepsTimelineBlock',
        'GuaranteeBannerBlock',
        'WhatsAppCallCtaBlock',
        'StatsCounterBlock',
        'BeforeAfterBlock',
        'OfferBundleBlock',
        'FloatingChatBlock',
    ];

    /**
     * Check if a block type is in the approved allowlist.
     */
    public static function isApproved(string $blockType): bool
    {
        return in_array($blockType, self::APPROVED_BLOCKS, true);
    }

    /**
     * Get the full list of approved block types.
     *
     * @return list<string>
     */
    public static function getApprovedBlocks(): array
    {
        return self::APPROVED_BLOCKS;
    }

    /**
     * Validate and normalize a hex color string (#RGB or #RRGGBB).
     */
    private static function normalizeHexColor(?string $color): ?string
    {
        if ($color === null) {
            return null;
        }

        $trimmed = trim($color);
        if (preg_match('/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $trimmed) !== 1) {
            return null;
        }

        return strtolower($trimmed);
    }

    /**
     * Get default properties for a block type.
     *
     * @return array<string, mixed>
     */
    public static function getDefaultProps(string $blockType, ?string $themePrimaryColor = null): array
    {
        $themePrimary = self::normalizeHexColor($themePrimaryColor);
        $primary = $themePrimary ?? '#16a34a';
        $primaryDeep = $themePrimary ?? '#059669';
        $primaryLight = $themePrimary ?? '#10b981';
        $hex = ltrim($themePrimary ?? '#10b981', '#');
        if (strlen($hex) === 3) {
            $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
        }
        $rgb = array_map('hexdec', str_split($hex, 2));
        $tint = sprintf('#%02x%02x%02x', ...array_map(
            static fn ($channel) => (int) round(255 * 0.92 + $channel * 0.08),
            $rgb
        ));
        $borderTint = sprintf('#%02x%02x%02x', ...array_map(
            static fn ($channel) => (int) round(255 * 0.74 + $channel * 0.26),
            $rgb
        ));
        $primaryDark = sprintf('#%02x%02x%02x', ...array_map(
            static fn ($channel, $idx) => (int) round(([15, 23, 42][$idx]) * 0.65 + $channel * 0.35),
            $rgb,
            [0, 1, 2]
        ));
        $focusRing = sprintf('rgba(%d, %d, %d, 0.18)', ...$rgb);

        $defaults = match ($blockType) {
            'HeroBlock' => [
                'headline' => 'প্রিমিয়াম কোয়ালিটির পণ্য, সারা বাংলাদেশে হোম ডেলিভারি',
                'subheadline' => '১০০% অরিজিনাল ও মানসম্মত পণ্যের নিশ্চয়তা। ক্যাশ অন ডেলিভারিতে সহজেই অর্ডার করুন — পণ্য হাতে পেয়ে পেমেন্ট।',
                'badgeText' => 'সীমিত সময়ের অফার',
                'eyebrowText' => 'আজকের বিশেষ অফার',
                'designVariant' => 'editorial-split',
                'ctaText' => 'অর্ডার করুন — ক্যাশ অন ডেলিভারি',
                'ctaTarget' => '#cod-checkout',
                'imageUrl' => '',
                'imagePosition' => 'right',
                'showImagePlaceholder' => true,
                'overlayOpacity' => 75,
                'secondaryCtaText' => '',
                'secondaryCtaTarget' => '#cod-checkout',
                'secondaryCtaStyle' => 'outline',
                'trustNote' => 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি • ৭ দিনের সহজ রিপ্লেসমেন্ট',
                'headlineColor' => '#0f172a',
                'headlineFontSize' => '',
                'headlineFontWeight' => '',
                'headlineLineHeight' => '',
                'headlineAlign' => 'left',
                'subheadlineColor' => '#475569',
                'subheadlineFontSize' => '',
                'subheadlineFontWeight' => '',
                'badgeTextColor' => $themePrimary !== null ? $primaryDeep : '#1e40af',
                'badgeBgColor' => $themePrimary !== null ? $tint : '#dbeafe',
                'badgeBorderRadius' => '9999px',
                'buttonSize' => 'lg',
                'buttonWidth' => 'auto',
                'buttonBgColor' => $primary,
                'buttonTextColor' => '#ffffff',
                'buttonBorderRadius' => '12px',
                'buttonPulseAnimation' => false,
            ],
            'ProductSelectorBlock' => [
                'productId' => 0,
                'productIds' => [],
                'selectionMode' => 'single',
                'defaultSelection' => 'first',
                'defaultSelectedId' => 0,
                'showDescription' => true,
                'showPrice' => true,
                'showDiscountBadge' => true,
                'badgeText' => 'Most Popular',
                'productBadges' => [],
                'orderButtonText' => 'অর্ডার করুন — ক্যাশ অন ডেলিভারি',
                'displayMode' => 'grid',
            ],
            'ProductsBlock' => [
                'title' => '',
                'subtitle' => '',
                'source' => 'all',
                'categoryIds' => [],
                'manualQuery' => '',
                'productIds' => [],
                'limit' => 0,
                'orderBy' => 'name',
                'order' => 'asc',
                'columns' => 4,
                'tabletColumns' => 2,
                'mobileColumns' => 2,
                'showPrice' => true,
                'showDiscountBadge' => true,
                'showDescription' => false,
                'showCategoryTabs' => false,
                'allCategoryTabLabel' => 'সবগুলো',
                'orderButtonText' => 'অর্ডার করুন',
                'loadMoreText' => 'আরও দেখুন',
                'accentColor' => $primary,
            ],
            'CodCheckoutBlock' => [
                'usePredefinedProducts' => true,
                'productId' => 0,
                'productIds' => [],
                'selectionMode' => 'single',
                'defaultSelection' => 'first',
                'defaultSelectedId' => 0,
                'showDiscountBadge' => true,
                'badgeText' => 'Best Value',
                'productBadges' => [],
                'variantSelectionType' => 'swatches',
                'showQuantity' => true,
                'buttonText' => 'অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি',
                'nameLabel' => 'আপনার নাম (Your Name)',
                'namePlaceholder' => 'আপনার পুরো নাম লিখুন...',
                'phoneLabel' => 'মোবাইল নাম্বার (Mobile Number)',
                'phonePlaceholder' => '01XXXXXXXXX (১১ ডিজিট)',
                'addressLabel' => 'সম্পূর্ণ ডেলিভারি ঠিকানা (Full Address)',
                'addressPlaceholder' => 'বাসা/হোল্ডিং নং, রোড নং, এলাকা, থানা ও জেলা...',
                'shippingLabel' => 'শিপিং মেথড (Shipping Method)',
                'highlightColor' => $primary,

                // Content visibility & copy
                'showHeader' => true,
                'showHeaderBadge' => true,
                'showHeaderTitle' => true,
                'showHeaderSubtitle' => true,
                'headerBadgeText' => 'Fast & Secure Checkout',
                'headerTitle' => 'Cash On Delivery Available Nationwide',
                'headerSubtitle' => 'Pay in cash only after receiving and inspecting your parcel.',
                'headerAlign' => 'center',
                'showProductSelector' => true,
                'showVariants' => true,
                'showSummary' => true,
                'showTrustBadges' => true,
                'showRequiredMark' => true,
                'trustText1' => '১০০% ক্যাশ অন ডেলিভারি',
                'trustText2' => 'প্রোডাক্ট দেখে মূল্য পরিশোধ',
                'productsSectionTitle' => 'Your Products',
                'productsSectionHintSingle' => 'Select Product',
                'productsSectionHintMultiple' => 'Multiple Selection',
                'billingTitle' => 'Billing details',
                'orderSummaryTitle' => 'Your order',
                'summaryProductLabel' => 'Product',
                'summarySubtotalLabel' => 'Subtotal',
                'summaryShipmentLabel' => 'Shipment',
                'summaryTotalLabel' => 'Total',
                'paymentTitle' => 'Cash on delivery',
                'paymentDescription' => 'Pay with cash upon delivery.',
                'privacyNoticeText' => 'Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy.',
                'emptyProductMessage' => 'অর্ডার করতে উপরে থেকে একটি প্রোডাক্ট সিলেক্ট করুন অথবা অর্ডার বাটনে ক্লিক করুন।',

                // Typography & layout
                'checkoutLayout' => 'two-column',
                'shippingLayout' => 'one-column',
                'fontFamily' => '',
                'accentColor' => $primaryDeep,
                'containerMaxWidth' => '1280px',
                'containerPaddingX' => '16px',
                'fieldGap' => '16px',

                // Header design
                'headerPaddingTop' => '0px',
                'headerPaddingBottom' => '24px',
                'headerBorderColor' => '#f1f5f9',
                'headerBorderWidth' => '1px',
                'bodyPaddingTop' => '24px',
                'badgeBgColor' => $tint,
                'badgeTextColor' => $primaryDeep,
                'badgeBorderRadius' => '9999px',
                'badgeFontSize' => '11px',
                'badgeFontWeight' => '700',
                'badgePaddingX' => '12px',
                'badgePaddingY' => '4px',
                'titleColor' => '#0f172a',
                'titleFontSize' => '30px',
                'titleFontWeight' => '800',
                'titleLineHeight' => '1.2',
                'titleLetterSpacing' => '-0.02em',
                'titleMarginBottom' => '4px',
                'subtitleColor' => '#64748b',
                'subtitleFontSize' => '13px',
                'subtitleLineHeight' => '1.5',
                'subtitleLetterSpacing' => '0px',

                // Card design
                'cardBgColor' => '#ffffff',
                'cardBorderColor' => $primaryLight,
                'cardBorderWidth' => '2px',
                'cardBorderStyle' => 'solid',
                'cardBorderRadius' => '24px',
                'cardMinHeight' => '',
                'cardPaddingTop' => '32px',
                'cardPaddingBottom' => '32px',
                'cardPaddingLeft' => '32px',
                'cardPaddingRight' => '32px',
                'cardShadow' => '0 25px 50px -12px rgb(0 0 0 / 0.25)',

                // Labels
                'labelColor' => '#334155',
                'labelFontSize' => '11px',
                'labelFontWeight' => '700',
                'labelLineHeight' => '1.35',
                'labelLetterSpacing' => '0.05em',
                'labelTextTransform' => 'uppercase',
                'labelMarginBottom' => '4px',
                'requiredMarkColor' => '#f43f5e',

                // Inputs
                'inputBgColor' => '#ffffff',
                'inputTextColor' => '#0f172a',
                'inputBorderColor' => '#cbd5e1',
                'inputBorderWidth' => '1px',
                'inputBorderRadius' => '12px',
                'inputPaddingX' => '12px',
                'inputPaddingY' => '10px',
                'inputFontSize' => '14px',
                'inputFontWeight' => '400',
                'inputMinHeight' => '44px',
                'inputIconColor' => '#94a3b8',
                'inputPlaceholderColor' => '#94a3b8',
                'inputFocusColor' => $primaryLight,
                'inputFocusRingColor' => $focusRing,
                'inputFocusRingWidth' => '3px',

                // Product cards
                'productPanelBgColor' => '#f8fafc',
                'productPanelBorderColor' => '#e2e8f0',
                'productPanelBorderRadius' => '12px',
                'productPanelPadding' => '12px',
                'productPanelTitleColor' => '#334155',
                'productCardBgColor' => '#ffffff',
                'productCardSelectedBgColor' => $tint,
                'productCardBorderColor' => '#e2e8f0',
                'productCardSelectedBorderColor' => $primaryLight,
                'productCardBorderWidth' => '1px',
                'productCardSelectedBorderWidth' => '2px',
                'productCardBorderRadius' => '12px',
                'productCardPadding' => '10px',
                'productCardGap' => '8px',
                'productTitleColor' => '#0f172a',
                'productTitleFontSize' => '12px',
                'productTitleFontWeight' => '700',
                'productPriceColor' => $primaryDeep,
                'productPriceFontSize' => '14px',
                'productOldPriceColor' => '#94a3b8',
                'productInfoTextColor' => '#64748b',
                'productInfoFontSize' => '10px',
                'productImageSize' => '40px',
                'productImageRadius' => '8px',
                'productImageFit' => 'cover',
                'productBadgeBgColor' => '#fef3c7',
                'productBadgeTextColor' => '#92400e',
                'productBadgeBorderRadius' => '9999px',
                'productBadgeFontSize' => '9px',
                'variantBgColor' => '#ffffff',
                'variantTextColor' => '#334155',
                'variantBorderColor' => '#e2e8f0',
                'variantSelectedBgColor' => $primaryDeep,
                'variantSelectedTextColor' => '#ffffff',
                'variantSelectedBorderColor' => $primaryDeep,
                'variantBorderRadius' => '6px',
                'variantFontSize' => '10px',

                // Shipping select
                'shippingBgColor' => $tint,
                'shippingTextColor' => '#0f172a',
                'shippingBorderColor' => $primaryLight,
                'shippingBorderWidth' => '2px',
                'shippingBorderRadius' => '12px',
                'shippingPadding' => '10px',
                'shippingFontSize' => '14px',
                'shippingFontWeight' => '600',

                // Summary
                'summaryBgColor' => '#f8fafc',
                'summaryBorderColor' => '#e2e8f0',
                'summaryBorderWidth' => '1px',
                'summaryBorderRadius' => '12px',
                'summaryPadding' => '16px',
                'summaryRowGap' => '8px',
                'summaryTextColor' => '#475569',
                'summaryValueColor' => '#1e293b',
                'summaryTotalColor' => $primaryDeep,
                'summaryTotalFontSize' => '18px',
                'summaryFontSize' => '12px',

                // Submit button
                'buttonBgColor' => $primaryDeep,
                'buttonTextColor' => '#ffffff',
                'buttonHoverBgColor' => $themePrimary ?? '#047857',
                'buttonBorderWidth' => '0px',
                'buttonBorderColor' => $primaryDeep,
                'buttonBorderRadius' => '12px',
                'buttonMinHeight' => '',
                'buttonPaddingY' => '16px',
                'buttonPaddingX' => '24px',
                'buttonFontSize' => '16px',
                'buttonFontWeight' => '800',
                'buttonShadow' => sprintf('0 20px 25px -5px rgba(%d, %d, %d, 0.3)', ...$rgb),
                'buttonWidth' => 'full',
                'buttonTextTransform' => 'none',
                'buttonLetterSpacing' => '0px',

                // Trust row
                'trustTextColor' => '#64748b',
                'trustFontSize' => '11px',
                'trustFontWeight' => '400',
                'trustIconColor' => $primaryDeep,
                'trustIconSize' => '14px',
                'trustGap' => '16px',
                'trustPaddingTop' => '8px',
            ],
            'BenefitsGridBlock' => [
                'title' => 'কেন আমাদের থেকে অর্ডার করবেন?',
                'columns' => 3,
                'layout' => 'centered',
                'sectionTitleColor' => '',
                'cardBgColor' => '#ffffff',
                'cardBorderColor' => '#f1f5f9',
                'iconBgColor' => '',
                'iconColor' => $themePrimary ?? '',
                'titleColor' => '#0f172a',
                'textColor' => '#475569',
                'items' => [
                    [
                        'id' => 'b1',
                        'icon' => 'ShieldCheck',
                        'title' => '১০০% অরিজিনাল পণ্যের নিশ্চয়তা',
                        'description' => 'প্রতিটি পণ্য ডেলিভারির আগে মান যাচাই করা হয়।',
                    ],
                    [
                        'id' => 'b2',
                        'icon' => 'Truck',
                        'title' => 'দ্রুত ক্যাশ অন ডেলিভারি',
                        'description' => 'ঢাকায় ২৪-৪৮ ঘণ্টা এবং সারা দেশে ৪৮-৭২ ঘণ্টায় ডেলিভারি।',
                    ],
                    [
                        'id' => 'b3',
                        'icon' => 'RotateCcw',
                        'title' => '৭ দিনের সহজ রিটার্ন',
                        'description' => 'সন্তুষ্ট না হলে ৭ দিনের মধ্যে সহজেই রিটার্ন করতে পারবেন।',
                    ],
                ],
            ],
            'ReviewsBlock' => [
                'title' => 'গ্রাহকদের মতামত',
                'layout' => 'grid',
                'starColor' => '#f59e0b',
                'starEmptyColor' => '#d1d5db',
                'starSize' => '16px',
                'starStyle' => 'filled',
                'showStars' => true,
                'showRatingSummary' => true,
                'ratingSummaryText' => 'ভেরিফায়েড ক্রেতাদের রেটিং ৪.৯/৫',
                'ratingSummaryColor' => '#334155',
                'items' => [
                    [
                        'id' => 'r1',
                        'authorName' => 'তানভীর হাসান',
                        'location' => 'ঢাকা',
                        'rating' => 5,
                        'comment' => 'মাত্র ২৪ ঘণ্টার মধ্যে পণ্য পেয়েছি। প্যাকেজিং ও পণ্যের মান দুটোই দারুণ ছিল!',
                        'verifiedPurchase' => true,
                    ],
                    [
                        'id' => 'r2',
                        'authorName' => 'নুসরাত জাহান',
                        'location' => 'চট্টগ্রাম',
                        'rating' => 5,
                        'comment' => 'সার্ভিস খুবই নির্ভরযোগ্য। ক্যাশ অন ডেলিভারি সুবিধাটা দারুণ কাজ করেছে।',
                        'verifiedPurchase' => true,
                    ],
                ],
            ],
            'ScreenshotReviewCarouselBlock' => [
                'title' => 'Customer Reviews', 'subtitle' => 'See what our customers are saying.',
                'showTitle' => true, 'showSubtitle' => true,
                'items' => [
                    ['id' => 'review_1', 'imageUrl' => '', 'authorName' => '', 'source' => '', 'label' => ''],
                    ['id' => 'review_2', 'imageUrl' => '', 'authorName' => '', 'source' => '', 'label' => ''],
                    ['id' => 'review_3', 'imageUrl' => '', 'authorName' => '', 'source' => '', 'label' => ''],
                ],
                'titleColor' => '#b94026', 'subtitleColor' => '#6b625d', 'cardColor' => '#ffffff',
                'textColor' => '#302019', 'accentColor' => '#b94026', 'labelColor' => '#f4e8a8',
                'cardRadius' => '14px', 'titleSize' => '48px', 'autoplay' => false, 'autoplayInterval' => 5000,
            ],
            'TestimonialBlock' => [
                'items' => [
                    [
                        'id' => 'testimonial_1',
                        'quote' => 'The quality is outstanding and the delivery was faster than expected. I will definitely order again!',
                        'authorName' => 'Tanvir Hasan',
                        'authorRole' => 'Verified Customer',
                        'location' => 'Dhaka',
                        'rating' => 5,
                        'avatarUrl' => '',
                        'verifiedPurchase' => true,
                    ],
                    [
                        'id' => 'testimonial_2',
                        'quote' => 'Cash on delivery was seamless and the product matched the photos perfectly. Highly recommended!',
                        'authorName' => 'Nusrat Jahan',
                        'authorRole' => 'Repeat Buyer',
                        'location' => 'Chattogram',
                        'rating' => 5,
                        'avatarUrl' => '',
                        'verifiedPurchase' => true,
                    ],
                    [
                        'id' => 'testimonial_3',
                        'quote' => 'Excellent packaging and very responsive support. My order arrived within 48 hours.',
                        'authorName' => 'Rafiq Ahmed',
                        'authorRole' => 'Verified Customer',
                        'location' => 'Sylhet',
                        'rating' => 4,
                        'avatarUrl' => '',
                        'verifiedPurchase' => true,
                    ],
                ],
                'showQuoteIcon' => true,
                'showRating' => true,
                'layout' => 'card',
                'accentColor' => $primaryDeep,
                'cardBgColor' => '#ffffff',
                'quoteColor' => '#1e293b',
                'authorColor' => '#0f172a',
                'quoteFontSize' => '20px',
                'avatarSize' => '52px',
                'cardRadius' => '20px',
                'cardPadding' => '32px',
                'autoplay' => true,
                'autoplayInterval' => 5000,
                'showArrows' => true,
                'showDots' => true,
                'loop' => true,
                'starColor' => $primaryDeep,
                'starSize' => '16px',
                'starStyle' => 'filled',
            ],
            'VideoBlock' => [
                'videoUrl' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                'aspectRatio' => '16:9',
                'posterUrl' => '',
                'useFacade' => false,
                'playButtonColor' => '#dc2626',
                'caption' => '',
                'autoplay' => false,
                'controls' => true,
            ],
            'FaqBlock' => [
                'title' => 'সাধারণ জিজ্ঞাসা',
                'items' => [
                    [
                        'id' => 'f1',
                        'question' => 'পেমেন্ট কীভাবে করব?',
                        'answer' => 'পণ্য হাতে পেয়ে ডেলিভারি ম্যানকে ক্যাশ অন ডেলিভারির টাকা পরিশোধ করতে হবে।',
                    ],
                    [
                        'id' => 'f2',
                        'question' => 'ডেলিভারি কত দিনে হয়?',
                        'answer' => 'ঢাকার ভিতরে ২৪-৪৮ ঘণ্টা এবং ঢাকার বাইরে ৪৮-৭২ ঘণ্টার মধ্যে ডেলিভারি সম্পন্ন হয়।',
                    ],
                    [
                        'id' => 'f3',
                        'question' => 'পেমেন্টের আগে কি পণ্য দেখা যাবে?',
                        'answer' => 'হ্যাঁ, ডেলিভারির সময় পণ্যটি বুঝে পেমেন্ট করতে পারবেন। কোনো সমস্যা থাকলে ৭ দিনের মধ্যে রিটার্ন করা যাবে।',
                    ],
                ],
            ],
            'AccordionBlock' => [
                'title' => 'বিস্তারিত জানুন',
                'items' => [
                    [
                        'id' => 'ac1',
                        'title' => 'অর্ডার কীভাবে করবেন?',
                        'content' => 'পছন্দের পণ্যটি অর্ডার করতে নাম, মোবাইল নম্বর ও ঠিকানা দিন। অর্ডার কনফার্ম করতে আমাদের প্রতিনিধি কল করবেন।',
                    ],
                ],
            ],
            'CountdownTimerBlock' => [
                'targetDate' => date('Y-m-d\TH:i:s\Z', strtotime('+2 days')),
                'timerMode' => 'fixed',
                'evergreenMinutes' => 120,
                'showDays' => true,
                'headline' => 'Flash Sale Ending Soon!',
                'urgencyText' => 'Special discount pricing expires in:',
                'expiryAction' => 'show_message',
                'expiryMessage' => 'Offer has concluded. Regular prices now apply.',
                'daysLabel' => 'Days',
                'hoursLabel' => 'Hours',
                'minutesLabel' => 'Minutes',
                'secondsLabel' => 'Seconds',
                'accentColor' => $themePrimary ?? '#e11d48',
                'sectionBgColor' => $themePrimary !== null ? $tint : '#fff1f2',
                'boxBgColor' => '#ffffff',
                'boxTextColor' => $themePrimary ?? '#e11d48',
                'labelColor' => $themePrimary !== null ? $primaryDark : '#9f1239',
                'borderColor' => $themePrimary !== null ? $borderTint : '#fecdd3',
            ],
            'StickyBarBlock' => [
                'message' => 'Special Campaign Discount - Order Now & Save ৳200!',
                'buttonText' => 'Order Now',
                'buttonTarget' => '#cod-checkout',
                'placement' => 'bottom',
                'priceText' => '',
                'oldPriceText' => '',
                'discountBadge' => '',
                'secondaryActionType' => 'none',
                'secondaryActionLabel' => '',
                'secondaryActionTarget' => '',
            ],
            'HtmlBlock' => [
                'html' => '<section class="custom-promo">'."\n".
                          '    <span class="custom-promo-badge">বিশেষ অফার</span>'."\n".
                          '    <h3>কাস্টম সেকশন বা ব্যানার</h3>'."\n".
                          '    <p>এখানে কাস্টম HTML ও CSS কোড লিখে সরাসরি ক্যানভাসে প্রিভিউ দেখুন।</p>'."\n".
                          '    <a href="#cod-checkout" class="custom-promo-btn">অর্ডার করুন</a>'."\n".
                          '</section>',
                'css' => '.custom-promo { max-width: 720px; margin: 4px auto; padding: 28px 24px; text-align: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; box-shadow: 0 6px 20px -6px rgba(15, 23, 42, 0.08); font-family: "Hind Siliguri", "Inter", sans-serif; transition: transform 0.2s ease, box-shadow 0.2s ease; }'."\n".
                         '.custom-promo:hover { transform: translateY(-2px); box-shadow: 0 12px 28px -6px rgba(15, 23, 42, 0.12); }'."\n".
                         '.custom-promo-badge { display: inline-block; margin-bottom: 10px; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; color: var(--lc-primary, #16a34a); background: var(--lc-primary-soft, #dcfce7); }'."\n".
                         '.custom-promo h3 { margin: 0 0 8px; font-size: 22px; font-weight: 800; line-height: 1.3; color: #0f172a; }'."\n".
                         '.custom-promo p { margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #475569; }'."\n".
                         '.custom-promo-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 10px 24px; border-radius: 12px; background: var(--lc-primary, #16a34a); color: #ffffff; font-size: 14px; font-weight: 700; text-decoration: none; box-shadow: 0 6px 16px -4px rgba(15, 23, 42, 0.2); }',
            ],
            'ContainerBlock' => [
                'direction' => 'column',
                'wrap' => 'nowrap',
                'justifyContent' => 'flex-start',
                'alignItems' => 'stretch',
                'gap' => '16px',
            ],
            'GridBlock' => [
                'columns' => 3,
                'tabletColumns' => 2,
                'mobileColumns' => 1,
                'columnGap' => '16px',
                'rowGap' => '16px',
                'alignItems' => 'stretch',
                'justifyItems' => 'stretch',
            ],
            'HeadingBlock' => [
                'text' => 'কেন এই পণ্যটি বেছে নেবেন?',
                'tag' => 'h2',
                'align' => 'left',
                'color' => '#0f172a',
                'fontSize' => '24px',
                'fontWeight' => '700',
            ],
            'TextBlock' => [
                'content' => 'প্রিমিয়াম মানের উপকরণে তৈরি এই পণ্যটি আপনার দৈনন্দিন ব্যবহারের জন্য উপযুক্ত। সারাদেশে দ্রুত ডেলিভারি এবং ক্যাশ অন ডেলিভারির সুবিধা রয়েছে।',
                'align' => 'left',
                'color' => '#475569',
                'fontSize' => '16px',
                'lineHeight' => '1.6',
            ],
            'DeliveryReturnPolicyBlock' => [
                'title' => 'ডেলিভারি ও রিটার্ন নীতি', 'policyLayout' => 'full', 'accentColor' => $primary,
                'showDelivery' => true, 'deliveryTitle' => 'ডেলিভারি নীতি', 'deliveryText' => '', 'deliveryLink' => '', 'deliveryLinkLabel' => 'বিস্তারিত দেখুন',
                'showReturn' => true, 'returnTitle' => 'রিটার্ন নীতি', 'returnText' => '', 'returnLink' => '', 'returnLinkLabel' => 'বিস্তারিত দেখুন',
            ],
            'ImageGalleryBlock' => [
                'title' => 'ছবির গ্যালারি', 'description' => '', 'galleryImages' => [],
                'desktopColumns' => '3', 'tabletColumns' => '2', 'mobileColumns' => '1',
                'imageRatio' => 'square', 'imageFit' => 'cover', 'galleryGap' => '16',
            ],
            'FooterBlock' => [
                'brandName' => '', 'brandDescription' => '', 'contactHeading' => 'যোগাযোগ',
                'address' => '', 'phone' => '', 'email' => '', 'copyright' => '',
                'groups' => [], 'desktopColumns' => '3', 'mobileColumns' => '1',
                'backgroundColor' => '#0f172a', 'textColor' => '#f8fafc', 'linkColor' => '#cbd5e1',
            ],
            'BusinessContactBlock' => [
                'title' => 'যোগাযোগ করুন',
                'displayLayout' => 'cards',
                'accentColor' => $primary,
                'businessName' => '', 'showBusinessName' => true,
                'address' => '', 'showAddress' => true,
                'phone' => '', 'showPhone' => true,
                'email' => '', 'showEmail' => true,
                'businessHours' => '', 'showBusinessHours' => true,
                'websiteUrl' => '', 'showWebsite' => true,
                'contactLinks' => [],
            ],
            'SizeGuideBlock' => [
                'title' => 'সাইজ গাইড',
                'instructions' => 'অর্ডারের আগে নিচের টেবিল থেকে আপনার সঠিক মাপ মিলিয়ে নিন।',
                'sizeUnit' => '',
                'imageUrl' => '',
                'altText' => '',
                'guideImagePosition' => 'below',
                'accentColor' => $primary,
                'sizeChart' => [
                    'columns' => [
                        ['id' => 'size', 'label' => 'সাইজ'],
                        ['id' => 'measure-1', 'label' => 'মাপ ১'],
                        ['id' => 'measure-2', 'label' => 'মাপ ২'],
                    ],
                    'rows' => [
                        ['id' => 'size-row-1', 'cells' => ['', '', ''], 'visible' => true],
                    ],
                ],
            ],
            'ProductSpecificationsBlock' => [
                'title' => 'পণ্যের বিস্তারিত',
                'description' => 'পণ্যের গুরুত্বপূর্ণ তথ্য এক নজরে দেখুন।',
                'specLayout' => 'table',
                'accentColor' => $primary,
                'specRows' => [
                    ['id' => 'material', 'label' => 'উপাদান', 'value' => '', 'visible' => true],
                    ['id' => 'size', 'label' => 'সাইজ', 'value' => '', 'visible' => true],
                    ['id' => 'color', 'label' => 'রং', 'value' => '', 'visible' => true],
                    ['id' => 'weight', 'label' => 'ওজন', 'value' => '', 'visible' => true],
                ],
            ],
            'DeliveryPaymentBlock' => [
                'title' => 'ডেলিভারি ও পেমেন্ট',
                'displayLayout' => 'cards',
                'accentColor' => $primary,
                'items' => [
                    ['id' => 'delivery-area', 'title' => 'ডেলিভারি এলাকা', 'description' => '', 'visible' => true],
                    ['id' => 'delivery-time', 'title' => 'ডেলিভারি সময়', 'description' => '', 'visible' => true],
                    ['id' => 'delivery-fee', 'title' => 'ডেলিভারি চার্জ', 'description' => '', 'visible' => true],
                    ['id' => 'payment', 'title' => 'পেমেন্ট পদ্ধতি', 'description' => '', 'visible' => true],
                ],
            ],
            'ImageTextBlock' => [
                'title' => 'পণ্যের বৈশিষ্ট্য লিখুন',
                'description' => 'আপনার পণ্যের উপকারিতা ও গুরুত্বপূর্ণ তথ্য এখানে লিখুন।',
                'imageUrl' => '',
                'altText' => '',
                'imagePosition' => 'left',
                'mobileImagePosition' => 'first',
                'showButton' => true,
                'buttonText' => 'অর্ডার করুন',
                'buttonTarget' => '#cod-checkout',
                'buttonBgColor' => $primary,
                'buttonTextColor' => '#ffffff',
            ],
            'ImageBlock' => [
                'imageUrl' => '',
                'altText' => 'Product Feature Image',
                'caption' => '',
                'aspectRatio' => 'auto',
                'linkUrl' => '',
                'align' => 'center',
            ],
            'ButtonBlock' => [
                'text' => 'অর্ডার করুন — ক্যাশ অন ডেলিভারি',
                'subText' => '',
                'target' => '#cod-checkout',
                'productId' => 0,
                'variant' => 'solid',
                'gradientEndColor' => $primaryDeep,
                'icon' => 'none',
                'iconPosition' => 'left',
                'size' => 'lg',
                'width' => 'auto',
                'align' => 'center',
                'backgroundColor' => $primary,
                'textColor' => '#ffffff',
                'borderRadius' => '12px',
                'pulseAnimation' => false,
            ],
            'IconListBlock' => [
                'title' => 'পণ্যের বিশেষ বৈশিষ্ট্য',
                'listType' => 'ul',
                'showMarkers' => true,
                'showDividers' => true,
                'itemSpacing' => 12,
                'items' => [
                    [
                        'id' => 'il1',
                        'text' => '১০০% অরিজিনাল ও মানসম্মত উপকরণে তৈরি',
                    ],
                    [
                        'id' => 'il2',
                        'text' => 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা',
                    ],
                ],
            ],
            'ImageCarouselBlock' => [
                'title' => '',
                'images' => [
                    [
                        'id' => 'ic1',
                        'imageUrl' => 'https://picsum.photos/seed/landing-carousel-1/1200/900',
                        'altText' => 'Carousel image 1',
                    ],
                    [
                        'id' => 'ic2',
                        'imageUrl' => 'https://picsum.photos/seed/landing-carousel-2/1200/900',
                        'altText' => 'Carousel image 2',
                    ],
                    [
                        'id' => 'ic3',
                        'imageUrl' => 'https://picsum.photos/seed/landing-carousel-3/1200/900',
                        'altText' => 'Carousel image 3',
                    ],
                ],
                'desktopItemsPerView' => 3,
                'mobileItemsPerView' => 1,
                'gap' => '16px',
                'aspectRatio' => '4 / 3',
                'imageFit' => 'cover',
                'showArrows' => true,
                'showDots' => true,
                'autoplay' => false,
                'autoplayInterval' => 4000,
                'loop' => true,
            ],
            'PriceBoxBlock' => [
                'salePrice' => '৳৩,৫০০',
                'regularPrice' => '৳৪,৫০০',
                'discountBadge' => '২২% ছাড়',
                'offerNote' => 'সারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি! কোনো অগ্রিম পেমেন্ট নয়।',
                'layout' => 'inline',
                'align' => 'left',
                'salePriceColor' => '#dc2626',
                'salePriceFontSize' => '36px',
                'regularPriceColor' => '#64748b',
                'badgeBgColor' => $primary,
                'badgeTextColor' => '#ffffff',
                'cardBgColor' => '#f8fafc',
                'cardBorderColor' => '#e2e8f0',
                'borderRadius' => '14px',
            ],
            'FeatureBadgeListBlock' => [
                'layout' => 'vertical',
                'iconType' => 'check',
                'iconColor' => $primary,
                'textColor' => '#1e293b',
                'pillStyle' => 'none',
                'pillBgColor' => $themePrimary !== null ? $tint : '#f0fdf4',
                'fontSize' => '15px',
                'gap' => '10px',
                'items' => [
                    ['id' => 'fb1', 'text' => '২ বছরের সার্ভিস ওয়ারেন্টি'],
                    ['id' => 'fb2', 'text' => 'সারাদেশে ফ্রি ডেলিভারি'],
                ],
            ],
            'ComparisonTableBlock' => [
                'title' => 'কেন আমাদের প্রোডাক্ট অন্যদের চেয়ে সেরা?',
                'subtitle' => 'সাধারণ মানের পণ্যের সাথে আমাদের প্রিমিয়াম কোয়ালিটির পার্থক্য দেখুন',
                'leftHeader' => 'আমাদের প্রোডাক্ট',
                'rightHeader' => 'সাধারণ প্রোডাক্ট',
                'leftAccentColor' => $primary,
                'rightAccentColor' => '#64748b',
                'rows' => [
                    ['id' => 'cmp1', 'feature' => 'উপাদানের মান', 'leftValue' => '১০০% প্রিমিয়াম ও আসল', 'rightValue' => 'নিম্নমানের লোকাল'],
                    ['id' => 'cmp2', 'feature' => 'ওয়ারেন্টি সুবিধা', 'leftValue' => '২ বছরের অফিসিয়াল ওয়ারেন্টি', 'rightValue' => 'কোনো ওয়ারেন্টি নেই'],
                    ['id' => 'cmp3', 'feature' => 'ডেলিভারি ও পেমেন্ট', 'leftValue' => 'ফ্রি ডেলিভারি ও ক্যাশ অন ডেলিভারি', 'rightValue' => 'অগ্রিম চার্জ ও দেরিতে ডেলিভারি'],
                ],
            ],
            'AnnouncementBarBlock' => [
                'badgeText' => 'অফার',
                'message' => 'সারাদেশে ফ্রি ডেলিভারি • ২ বছরের ওয়ারেন্টি • আজকের অর্ডারে বিশেষ ছাড়!',
                'linkText' => 'এখনই অর্ডার করুন',
                'linkUrl' => '#cod-checkout',
                'icon' => 'truck',
                'backgroundColor' => '#0f172a',
                'textColor' => '#ffffff',
                'badgeBgColor' => $primary,
                'badgeTextColor' => '#ffffff',
                'fontSize' => '13px',
                'align' => 'center',
            ],
            'DividerBlock' => [
                'lineStyle' => 'solid',
                'color' => '#e2e8f0',
                'thickness' => 1,
                'widthPercent' => 100,
                'spacingY' => 24,
                'mobileSpacingY' => 16,
                'align' => 'center',
                'label' => '',
                'labelColor' => '#64748b',
            ],
            'StepsTimelineBlock' => [
                'title' => 'সহজ ৪ ধাপে অর্ডার করুন',
                'subtitle' => 'কোনো অগ্রিম পেমেন্ট ছাড়াই ঘরে বসে প্রোডাক্ট বুঝে নিন',
                'layout' => 'horizontal',
                'accentColor' => $primary,
                'cardBgColor' => '#ffffff',
                'cardBorderColor' => '#e2e8f0',
                'titleColor' => '#0f172a',
                'textColor' => '#475569',
                'steps' => [
                    ['id' => 'st1', 'badge' => 'ধাপ ১', 'title' => 'অর্ডার ফর্ম পূরণ করুন', 'description' => 'আপনার নাম, মোবাইল নাম্বার ও ঠিকানা দিয়ে অর্ডার কনফার্ম করুন।'],
                    ['id' => 'st2', 'badge' => 'ধাপ ২', 'title' => 'কল কনফার্মেশন', 'description' => 'আমাদের প্রতিনিধি কল করে আপনার অর্ডারটি নিশ্চিত করবে।'],
                    ['id' => 'st3', 'badge' => 'ধাপ ৩', 'title' => 'দ্রুত হোম ডেলিভারি', 'description' => '২৪-৭২ ঘণ্টার মধ্যে কুরিয়ার আপনার ঠিকানায় পৌঁছে দেবে।'],
                    ['id' => 'st4', 'badge' => 'ধাপ ৪', 'title' => 'দেখে মূল্য পরিশোধ', 'description' => 'প্রোডাক্ট হাতে পেয়ে চেক করে তারপর টাকা পরিশোধ করুন।'],
                ],
            ],
            'GuaranteeBannerBlock' => [
                'layout' => 'card',
                'icon' => 'shield',
                'sealText' => '১০০% গ্যারান্টি',
                'headline' => '১০০% অরিজিনাল প্রোডাক্ট ও ৭ দিনের সহজ রিপ্লেসমেন্ট গ্যারান্টি',
                'description' => 'প্রোডাক্ট হাতে পেয়ে চেক করে মূল্য পরিশোধ করুন। কোনো ত্রুটি থাকলে কোনো প্রশ্ন ছাড়াই সম্পূর্ণ ফ্রি রিপ্লেসমেন্ট।',
                'highlights' => [
                    ['id' => 'gh1', 'text' => '১০০% ক্যাশ অন ডেলিভারি'],
                    ['id' => 'gh2', 'text' => 'কোনো অগ্রিম পেমেন্ট নেই'],
                    ['id' => 'gh3', 'text' => '২ বছরের সার্ভিস ওয়ারেন্টি'],
                ],
                'accentColor' => $primaryDeep,
                'bgColor' => $themePrimary !== null ? $tint : '#ecfdf5',
                'borderColor' => $themePrimary !== null ? $borderTint : '#a7f3d0',
                'titleColor' => $themePrimary !== null ? $primaryDark : '#064e3b',
                'textColor' => $themePrimary !== null ? $primaryDeep : '#065f46',
            ],
            'WhatsAppCallCtaBlock' => [
                'layout' => 'card',
                'headline' => 'অর্ডার করতে বা যেকোনো প্রশ্নে সরাসরি কথা বলুন',
                'subtitle' => 'আমাদের কাস্টমার কেয়ার প্রতিনিধি প্রতিদিন আপনার সেবায় নিয়োজিত',
                'phoneNumber' => '+8801700000000',
                'callButtonLabel' => 'কল করুন: ০১৭০০-০০০০০০',
                'whatsappNumber' => '8801700000000',
                'whatsappMessage' => 'আসসালামু আলাইকুম, আমি এই প্রোডাক্টটি সম্পর্কে জানতে / অর্ডার করতে চাই।',
                'whatsappButtonLabel' => 'WhatsApp-এ মেসেজ দিন',
                'availabilityNote' => 'সকাল ৯টা – রাত ১১টা (সপ্তাহে ৭ দিন)',
                'bgColor' => $themePrimary !== null ? $tint : '#f0fdf4',
                'borderColor' => $themePrimary !== null ? $borderTint : '#bbf7d0',
                'titleColor' => '#0f172a',
                'callButtonBgColor' => '#0f172a',
                'whatsappButtonBgColor' => '#16a34a',
            ],
            'StatsCounterBlock' => [
                'title' => '',
                'layout' => 'cards',
                'columns' => 3,
                'accentColor' => $primary,
                'cardBgColor' => '#ffffff',
                'cardBorderColor' => '#e2e8f0',
                'labelColor' => '#0f172a',
                'sublabelColor' => '#64748b',
                'stats' => [
                    ['id' => 'stat1', 'value' => '১৫,০০০+', 'label' => 'সন্তুষ্ট ক্রেতা', 'sublabel' => 'সারাদেশে সফল ডেলিভারি'],
                    ['id' => 'stat2', 'value' => '৬৪ জেলা', 'label' => 'হোম ডেলিভারি', 'sublabel' => '২৪–৭২ ঘণ্টার মধ্যে'],
                    ['id' => 'stat3', 'value' => '৪.৯/৫★', 'label' => 'ভেরিফায়েড রেটিং', 'sublabel' => '১০০% অরিজিনাল কোয়ালিটি'],
                ],
            ],
            'BeforeAfterBlock' => [
                'title' => 'ব্যবহারের আগে ও পরের পার্থক্য দেখুন',
                'subtitle' => 'স্লাইডারটি ডানে-বামে টেনে বাস্তব পরিবর্তন নিজেই যাচাই করুন',
                'beforeImageUrl' => '',
                'afterImageUrl' => '',
                'beforeLabel' => 'আগে',
                'afterLabel' => 'পরে',
                'initialPosition' => 50,
                'aspectRatio' => '16:9',
                'accentColor' => $primary,
            ],
            'OfferBundleBlock' => [
                'title' => 'আপনার পছন্দের প্যাকেজটি বেছে নিন',
                'subtitle' => 'কম্বো প্যাকেজে থাকছে সর্বোচ্চ ছাড় ও সম্পূর্ণ ফ্রি ডেলিভারি',
                'accentColor' => $primary,
                'cardBgColor' => '#ffffff',
                'borderColor' => '#e2e8f0',
                'bundles' => [
                    [
                        'id' => 'bnd1',
                        'name' => '১ পিস স্ট্যান্ডার্ড',
                        'badge' => 'স্টার্টার',
                        'salePrice' => '৳৩,৫০০',
                        'regularPrice' => '৳৪,৫০০',
                        'savingsText' => '১,০০০৳ সাশ্রয়',
                        'featuresText' => "১টি সম্পূর্ণ প্রোডাক্ট সেট\n২ বছরের সার্ভিস ওয়ারেন্টি\nক্যাশ অন ডেলিভারি",
                        'ctaText' => 'এটি অর্ডার করুন',
                        'ctaTarget' => '#cod-checkout',
                        'highlighted' => false,
                    ],
                    [
                        'id' => 'bnd2',
                        'name' => '২ পিস কম্বো প্যাক',
                        'badge' => 'সবচেয়ে জনপ্রিয়',
                        'salePrice' => '৳৬,৫০০',
                        'regularPrice' => '৳৯,০০০',
                        'savingsText' => '২,৫০০৳ সাশ্রয় + ফ্রি ডেলিভারি',
                        'featuresText' => "২টি সম্পূর্ণ প্রোডাক্ট সেট\nসারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি\n২ বছরের সার্ভিস ওয়ারেন্টি\nপ্রায়োরিটি সাপোর্ট",
                        'ctaText' => 'কম্বো অর্ডার করুন',
                        'ctaTarget' => '#cod-checkout',
                        'highlighted' => true,
                    ],
                    [
                        'id' => 'bnd3',
                        'name' => '৩ পিস ফ্যামিলি প্যাক',
                        'badge' => 'সর্বোচ্চ সাশ্রয়',
                        'salePrice' => '৳৯,৩০০',
                        'regularPrice' => '৳১৩,৫০০',
                        'savingsText' => '৪,২০০৳ সাশ্রয় + ফ্রি ডেলিভারি',
                        'featuresText' => "৩টি সম্পূর্ণ প্রোডাক্ট সেট\nসারাদেশে সম্পূর্ণ ফ্রি ডেলিভারি\n২ বছরের সার্ভিস ওয়ারেন্টি\nএক্সট্রা স্পেয়ার পার্টস ফ্রি",
                        'ctaText' => 'ফ্যামিলি প্যাক নিন',
                        'ctaTarget' => '#cod-checkout',
                        'highlighted' => false,
                    ],
                ],
            ],
            'FloatingChatBlock' => [
                'position' => 'bottom-right',
                'offsetBottom' => '24px',
                'offsetSide' => '20px',
                'buttonLabel' => 'কথা বলুন',
                'greetingTitle' => 'সাহায্য প্রয়োজন?',
                'greetingSubtitle' => 'যেকোনো মাধ্যমে সরাসরি আমাদের সাথে যোগাযোগ করুন',
                'primaryColor' => $primary,
                'pulseAnimation' => true,
                'defaultOpen' => false,
                'showCall' => true,
                'phoneNumber' => '+8801700000000',
                'callLabel' => 'সরাসরি কল করুন',
                'showWhatsApp' => true,
                'whatsappNumber' => '8801700000000',
                'whatsappMessage' => 'আসসালামু আলাইকুম, আমি প্রোডাক্ট সম্পর্কে জানতে চাই।',
                'whatsappLabel' => 'WhatsApp মেসেজ',
                'showMessenger' => true,
                'messengerUsername' => 'yourpage',
                'messengerLabel' => 'Messenger চ্যাট',
                'showTelegram' => false,
                'telegramUsername' => '',
                'telegramLabel' => 'Telegram চ্যাট',
                'showEmail' => false,
                'emailAddress' => '',
                'emailLabel' => 'ইমেইল করুন',
            ],
            default => [],
        };

        // Phase 3 design-variant defaults apply to newly inserted blocks only.
        // Legacy ASTs that never stored `designVariant` keep their exact
        // pre-variant rendering through the guard in BlockRendererService.
        if ($blockType === 'OfferBundleBlock') {
            $defaults['designVariant'] = 'spotlight-cards';
        }

        if ($blockType === 'PriceBoxBlock') {
            $defaults['designVariant'] = 'card';
        }

        if ($blockType === 'ReviewsBlock') {
            $defaults['designVariant'] = 'verified-cards';
        }

        if ($blockType === 'ComparisonTableBlock') {
            $defaults['designVariant'] = 'elevated-columns';
        }

        if ($blockType === 'BenefitsGridBlock') {
            $defaults['designVariant'] = 'bento-soft';
        }

        if ($blockType === 'CountdownTimerBlock') {
            $defaults['designVariant'] = 'clean-pill';
        }

        return $defaults;
    }

    /**
     * Get default styles for a block type.
     *
     * @return array<string, string>
     */
    public static function getDefaultStyles(string $blockType, ?string $themePrimaryColor = null): array
    {
        $themePrimary = self::normalizeHexColor($themePrimaryColor);

        return match ($blockType) {
            'HeroBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '48px',
                'paddingBottom' => '48px',
                'color' => '#0f172a',
            ],
            'BenefitsGridBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '56px',
                'paddingBottom' => '56px',
            ],
            'ReviewsBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '56px',
                'paddingBottom' => '56px',
            ],
            'StickyBarBlock' => array_filter([
                'position' => 'fixed',
                'backgroundColor' => '#0f172a',
                'color' => '#ffffff',
                'zIndex' => '40',
                'buttonBgColor' => $themePrimary,
            ], static fn ($value) => $value !== null),
            'HtmlBlock' => [
                'paddingTop' => '12px',
                'paddingBottom' => '12px',
            ],
            'ContainerBlock' => [
                'paddingTop' => '24px',
                'paddingBottom' => '24px',
                'paddingLeft' => '16px',
                'paddingRight' => '16px',
            ],
            'GridBlock' => [
                'paddingTop' => '16px',
                'paddingBottom' => '16px',
                'paddingLeft' => '16px',
                'paddingRight' => '16px',
            ],
            'ScreenshotReviewCarouselBlock' => [
                'backgroundColor' => '#ffffff', 'paddingTop' => '24px', 'paddingBottom' => '24px',
            ],
            'TestimonialBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '48px',
                'paddingBottom' => '48px',
            ],
            'HeadingBlock' => [
                'marginTop' => '0px',
                'marginBottom' => '12px',
            ],
            'TextBlock' => [
                'marginTop' => '0px',
                'marginBottom' => '16px',
            ],
            'ImageBlock' => [
                'marginTop' => '8px',
                'marginBottom' => '8px',
                'maxWidth' => '100%',
                'borderRadius' => '8px',
            ],
            'ButtonBlock' => [
                'marginTop' => '8px',
                'marginBottom' => '8px',
            ],
            'IconListBlock' => [
                'backgroundColor' => '#ffffff',
                'paddingTop' => '56px',
                'paddingBottom' => '56px',
            ],
            'AccordionBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '56px',
                'paddingBottom' => '56px',
            ],
            'FaqBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '56px',
                'paddingBottom' => '56px',
            ],
            'ImageCarouselBlock' => [
                'backgroundColor' => '#ffffff',
                'paddingTop' => '40px',
                'paddingBottom' => '40px',
            ],
            'CodCheckoutBlock' => [
                'backgroundColor' => '#f8fafc',
                'paddingTop' => '0px',
                'paddingBottom' => '0px',
                'marginTop' => '0px',
                'marginBottom' => '0px',
            ],
            'PriceBoxBlock' => [
                'marginTop' => '8px',
                'marginBottom' => '8px',
            ],
            'FeatureBadgeListBlock' => [
                'marginTop' => '6px',
                'marginBottom' => '6px',
            ],
            'ComparisonTableBlock' => [
                'backgroundColor' => '#ffffff',
                'paddingTop' => '48px',
                'paddingBottom' => '48px',
            ],
            'AnnouncementBarBlock' => [
                'paddingTop' => '10px',
                'paddingBottom' => '10px',
            ],
            'ProductsBlock' => [
                'backgroundColor' => '#ffffff',
                'paddingTop' => '36px',
                'paddingBottom' => '36px',
            ],
            'FloatingChatBlock' => [
                'paddingTop' => '8px',
                'paddingBottom' => '8px',
            ],
            default => [
                'paddingTop' => '32px',
                'paddingBottom' => '32px',
            ],
        };
    }

    /**
     * Get metadata description for all approved blocks.
     *
     * @return array<string, array{type: string, name: string, description: string, category: string, icon: string, defaultProps: array<string, mixed>, defaultStyles: array<string, mixed>}>
     */
    public static function getAllBlockDefinitions(?string $themePrimaryColor = null): array
    {
        $definitions = [
            'HeroBlock' => [
                'name' => 'Hero Banner',
                'description' => 'High-converting headline, badge, call-to-action button, and showcase media.',
                'category' => 'Header',
                'icon' => 'Sparkles',
            ],
            'ProductSelectorBlock' => [
                'name' => 'Product Showcase',
                'description' => 'Showcase a single featured product with images, pricing, variants, and direct checkout order button.',
                'category' => 'Commerce',
                'icon' => 'Package',
            ],
            'ProductsBlock' => [
                'name' => 'Products',
                'description' => 'Display a grid of multiple products filtered by categories, manual IDs/slugs, sale status, limit, and sorting.',
                'category' => 'Commerce',
                'icon' => 'ShoppingBag',
            ],
            'CodCheckoutBlock' => [
                'name' => 'COD Checkout Form',
                'description' => 'Fast 1-step Cash on Delivery checkout form with real-time fee calculations.',
                'category' => 'Commerce',
                'icon' => 'ShoppingBag',
            ],
            'BenefitsGridBlock' => [
                'name' => 'Trust & Benefits Grid',
                'description' => 'Feature badges highlight guarantees like 100% genuine and easy returns.',
                'category' => 'Content',
                'icon' => 'ShieldCheck',
            ],
            'ReviewsBlock' => [
                'name' => 'Customer Reviews',
                'description' => 'Verified buyer testimonials and star ratings for social proof.',
                'category' => 'Social Proof',
                'icon' => 'Star',
            ],
            'ScreenshotReviewCarouselBlock' => [
                'name' => 'Screenshot Review Carousel',
                'description' => 'Fan-style carousel for customer review screenshots with expandable images.',
                'category' => 'Social Proof', 'icon' => 'Images',
            ],
            'TestimonialBlock' => [
                'name' => 'Testimonial Carousel',
                'description' => 'Multiple testimonials with auto-scroll, arrows, dots and verified rating badges.',
                'category' => 'Social Proof',
                'icon' => 'Quote',
            ],
            'VideoBlock' => [
                'name' => 'Video Showcase',
                'description' => 'Embed product demonstrations from YouTube or Vimeo.',
                'category' => 'Media',
                'icon' => 'Video',
            ],
            'FaqBlock' => [
                'name' => 'FAQ Accordion',
                'description' => 'Address common buyer questions about delivery, returns, and payment.',
                'category' => 'Content',
                'icon' => 'HelpCircle',
            ],
            'AccordionBlock' => [
                'name' => 'Accordion',
                'description' => 'Collapsible content sections with editable titles, descriptions, and add/remove controls.',
                'category' => 'Content',
                'icon' => 'ChevronDown',
            ],
            'CountdownTimerBlock' => [
                'name' => 'Urgency Countdown',
                'description' => 'Live countdown timer creating urgency for limited-time flash deals.',
                'category' => 'Marketing',
                'icon' => 'Clock',
            ],
            'StickyBarBlock' => [
                'name' => 'Sticky Bottom Bar',
                'description' => 'Floating mobile-first bar keeping the "Order Now" button always within reach.',
                'category' => 'Marketing',
                'icon' => 'Layers',
            ],
            'HtmlBlock' => [
                'name' => 'Custom HTML / CSS',
                'description' => 'Add custom HTML elements with scoped styling for advanced flexibility.',
                'category' => 'Advanced',
                'icon' => 'Code',
            ],
            'ContainerBlock' => [
                'name' => 'Container',
                'description' => 'Nested flexbox container to organize, group, and layout child elements.',
                'category' => 'Layout',
                'icon' => 'Box',
            ],
            'GridBlock' => [
                'name' => 'Grid',
                'description' => 'Responsive CSS grid container with desktop, tablet and mobile column counts.',
                'category' => 'Layout',
                'icon' => 'LayoutGrid',
            ],
            'HeadingBlock' => [
                'name' => 'Heading',
                'description' => 'Customizable typography heading with H1-H6 tags and alignment.',
                'category' => 'Basic',
                'icon' => 'Type',
            ],
            'TextBlock' => [
                'name' => 'Text Block',
                'description' => 'Paragraph text block for descriptions, bullet features, and specifications.',
                'category' => 'Basic',
                'icon' => 'FileText',
            ],
            'DeliveryReturnPolicyBlock' => [
                'name' => 'Delivery & Return Policy', 'description' => 'Present your actual delivery and return terms and policy links.',
                'category' => 'Commerce', 'icon' => 'FileText',
            ],
            'ImageGalleryBlock' => [
                'name' => 'Image Gallery', 'description' => 'Responsive image grid with editable images, alt text and captions.',
                'category' => 'Media', 'icon' => 'Images',
            ],
            'FooterBlock' => [
                'name' => 'Footer', 'description' => 'Editable brand, contact information and policy or navigation link groups.',
                'category' => 'Commerce', 'icon' => 'LayoutGrid',
            ],
            'BusinessContactBlock' => [
                'name' => 'Contact & Business Information',
                'description' => 'Show your business details and safe contact and social links.',
                'category' => 'Commerce',
                'icon' => 'Phone',
            ],
            'SizeGuideBlock' => [
                'name' => 'Size Guide',
                'description' => 'Editable size chart, measurement instructions and optional image.',
                'category' => 'Commerce',
                'icon' => 'LayoutGrid',
            ],
            'ProductSpecificationsBlock' => [
                'name' => 'Product Specifications',
                'description' => 'Editable name and value rows for product details.',
                'category' => 'Commerce',
                'icon' => 'ListChecks',
            ],
            'DeliveryPaymentBlock' => [
                'name' => 'Delivery & Payment',
                'description' => 'Show your own delivery areas, times, charges and payment information.',
                'category' => 'Commerce',
                'icon' => 'Truck',
            ],
            'ImageTextBlock' => [
                'name' => 'Image + Text',
                'description' => 'Editable image, description and optional call to action.',
                'category' => 'Content',
                'icon' => 'Images',
            ],
            'ImageBlock' => [
                'name' => 'Image',
                'description' => 'Responsive image media element with optional link and aspect ratio control.',
                'category' => 'Basic',
                'icon' => 'Image',
            ],
            'ButtonBlock' => [
                'name' => 'Button',
                'description' => 'Call to action button linking to COD checkout or custom target.',
                'category' => 'Basic',
                'icon' => 'Square',
            ],
            'IconListBlock' => [
                'name' => 'Feature List',
                'description' => 'Editable feature list with optional ordered or unordered markers and bold text.',
                'category' => 'Content',
                'icon' => 'ListChecks',
            ],
            'ImageCarouselBlock' => [
                'name' => 'Image Carousel',
                'description' => 'Responsive image slider with configurable desktop and mobile items per view.',
                'category' => 'Media',
                'icon' => 'Images',
            ],
            'PriceBoxBlock' => [
                'name' => 'Price & Offer Box',
                'description' => 'Customizable sale price, strikethrough regular price, discount pill badge, and offer note.',
                'category' => 'Commerce',
                'icon' => 'Tag',
            ],
            'FeatureBadgeListBlock' => [
                'name' => 'Trust & Feature Highlights',
                'description' => 'Compact checkmark/icon highlights or trust pill strip for heroes and product sections.',
                'category' => 'Content',
                'icon' => 'CheckCircle2',
            ],
            'ComparisonTableBlock' => [
                'name' => 'Comparison Table',
                'description' => 'High-converting Us vs Others comparison table highlighting your product advantages.',
                'category' => 'Marketing',
                'icon' => 'Columns2',
            ],
            'AnnouncementBarBlock' => [
                'name' => 'Announcement Bar',
                'description' => 'Slim top promo ribbon for free delivery, warranty, or flash deal announcements.',
                'category' => 'Marketing',
                'icon' => 'Megaphone',
            ],
            'DividerBlock' => [
                'name' => 'Divider / Spacer',
                'description' => 'Clean section divider line or adjustable vertical spacer between blocks.',
                'category' => 'Layout',
                'icon' => 'Minus',
            ],
            'StepsTimelineBlock' => [
                'name' => 'How It Works / Steps',
                'description' => 'Numbered 3-4 step visual flow for order process or product usage instructions.',
                'category' => 'Content',
                'icon' => 'ListOrdered',
            ],
            'GuaranteeBannerBlock' => [
                'name' => 'Guarantee & Trust Banner',
                'description' => 'Warranty, money-back seal box, or compact horizontal trust badge strip.',
                'category' => 'Marketing',
                'icon' => 'ShieldCheck',
            ],
            'WhatsAppCallCtaBlock' => [
                'name' => 'Call & WhatsApp Order Bar',
                'description' => 'Direct phone call and pre-filled WhatsApp chat order helpline block.',
                'category' => 'Marketing',
                'icon' => 'Phone',
            ],
            'StatsCounterBlock' => [
                'name' => 'Stats & Social Proof',
                'description' => 'Bold metric cards or strip showcasing happy buyers, delivery coverage, and ratings.',
                'category' => 'Marketing',
                'icon' => 'BarChart3',
            ],
            'BeforeAfterBlock' => [
                'name' => 'Before / After Slider',
                'description' => 'Interactive draggable image comparison slider for visual product proof.',
                'category' => 'Media',
                'icon' => 'SplitSquareHorizontal',
            ],
            'OfferBundleBlock' => [
                'name' => 'Offer Bundle / Packages',
                'description' => 'Multi-package combo pricing cards with savings badge, features, and checkout links.',
                'category' => 'Commerce',
                'icon' => 'Package',
            ],
            'FloatingChatBlock' => [
                'name' => 'Floating Chat',
                'description' => 'Chaty-style floating multi-channel contact widget with Call, WhatsApp, Messenger, Telegram, and Email.',
                'category' => 'Marketing',
                'icon' => 'MessageCircle',
            ],
        ];

        foreach ($definitions as $type => &$def) {
            $def['type'] = $type;
            $def['defaultProps'] = self::getDefaultProps($type, $themePrimaryColor);
            $def['defaultStyles'] = self::getDefaultStyles($type, $themePrimaryColor);
        }
        unset($def);

        return $definitions;
    }

    /**
     * Generate a complete, valid initial AST document for a new or unrevised landing page.
     *
     * @param  array<string, mixed>  $settings
     * @param  list<int>  $productIds
     * @return array<string, mixed>
     */
    public static function generateDefaultAst(?int $productId = null, array $settings = [], ?string $themePrimaryColor = null, array $productIds = []): array
    {
        $primary = self::normalizeHexColor($themePrimaryColor) ?? '#16a34a';
        $resolvedIds = $productIds !== []
            ? array_values(array_unique(array_filter(array_map('intval', $productIds), static fn (int $id): bool => $id > 0)))
            : ($productId ? [$productId] : []);
        $primaryProductId = $resolvedIds[0] ?? 0;

        $hasExplicitPrimary = is_string($settings['primaryColor'] ?? null) && trim((string) $settings['primaryColor']) !== '';

        return [
            'version' => 1,
            'settings' => array_merge([
                'primaryColor' => $primary,
                'primaryColorSource' => $hasExplicitPrimary ? 'custom' : 'theme',
                'fontFamily' => '',
                'containerMaxWidth' => '1200px',
            ], $settings),
            'blocks' => [
                [
                    'id' => 'blk_hero_'.bin2hex(random_bytes(4)),
                    'type' => 'HeroBlock',
                    'props' => self::getDefaultProps('HeroBlock', $themePrimaryColor),
                    'styles' => self::getDefaultStyles('HeroBlock', $themePrimaryColor),
                ],
                [
                    'id' => 'blk_product_'.bin2hex(random_bytes(4)),
                    'type' => 'ProductSelectorBlock',
                    'props' => array_merge(self::getDefaultProps('ProductSelectorBlock', $themePrimaryColor), [
                        'productId' => $primaryProductId,
                        'productIds' => $resolvedIds,
                        'selectionMode' => 'single',
                    ]),
                    'styles' => self::getDefaultStyles('ProductSelectorBlock', $themePrimaryColor),
                ],
                [
                    'id' => 'blk_cod_'.bin2hex(random_bytes(4)),
                    'type' => 'CodCheckoutBlock',
                    'props' => array_merge(self::getDefaultProps('CodCheckoutBlock', $themePrimaryColor), [
                        'productId' => $primaryProductId,
                        'productIds' => $resolvedIds,
                        'selectionMode' => count($resolvedIds) > 1 ? 'multiple' : 'single',
                    ]),
                    'styles' => self::getDefaultStyles('CodCheckoutBlock', $themePrimaryColor),
                ],
            ],
        ];
    }
}
