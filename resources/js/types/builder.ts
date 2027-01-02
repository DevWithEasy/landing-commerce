/**
 * TypeScript Abstract Syntax Tree (AST) Schema for Page Builder.
 *
 * Defines the strict, allowlisted block models, props, and styling dictionaries.
 * Stores zero raw merchant HTML or arbitrary JavaScript.
 */

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export type BlockType =
    | 'HeroBlock'
    | 'ProductSelectorBlock'
    | 'ProductsBlock'
    | 'CodCheckoutBlock'
    | 'BenefitsGridBlock'
    | 'ReviewsBlock'
    | 'VideoBlock'
    | 'FaqBlock'
    | 'AccordionBlock'
    | 'CountdownTimerBlock'
    | 'StickyBarBlock'
    | 'HtmlBlock'
    | 'ContainerBlock'
    | 'GridBlock'
    | 'HeadingBlock'
    | 'TextBlock'
    | 'ImageBlock'
    | 'ImageTextBlock'
    | 'DeliveryPaymentBlock'
    | 'ProductSpecificationsBlock'
    | 'SizeGuideBlock'
    | 'BusinessContactBlock'
    | 'FooterBlock'
    | 'ImageGalleryBlock'
    | 'DeliveryReturnPolicyBlock'
    | 'ButtonBlock'
    | 'IconListBlock'
    | 'ImageCarouselBlock'
    | 'TestimonialBlock'
    | 'ScreenshotReviewCarouselBlock'
    | 'PriceBoxBlock'
    | 'FeatureBadgeListBlock'
    | 'ComparisonTableBlock'
    | 'AnnouncementBarBlock'
    | 'DividerBlock'
    | 'StepsTimelineBlock'
    | 'GuaranteeBannerBlock'
    | 'WhatsAppCallCtaBlock'
    | 'StatsCounterBlock'
    | 'BeforeAfterBlock'
    | 'OfferBundleBlock'
    | 'FloatingChatBlock';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export type ResponsiveStyleMap = Partial<Record<'tablet' | 'mobile', Partial<BlockStyles>>>;

/**
 * Semantic surface presets for upgraded blocks (see PAGE_BUILDER_UPGRADE_SPEC.md §3.2).
 * `light` = crisp white canvas, `soft` = warm neutral backdrop, `tinted` = accent
 * gradient wash, `dark` = high-contrast luxury slate.
 */
export type BlockSurfaceStyle = 'light' | 'soft' | 'tinted' | 'dark';

/**
 * Per-block `designVariant` unions. Slugs must stay in sync with
 * `App\Modules\PageBuilder\Services\PageAstValidator::DESIGN_VARIANTS`.
 */
export type HeroDesignVariant = 'editorial-split' | 'centered-minimal' | 'immersive-banner' | 'spotlight-dark';
export type OfferBundleDesignVariant = 'spotlight-cards' | 'clean-horizontal' | 'dark-luxury';
export type PriceBoxDesignVariant = 'card' | 'ticket' | 'banner';
export type ButtonDesignVariant = 'pill-glow' | 'soft-glass';
export type ReviewsDesignVariant = 'verified-cards' | 'quote-wall' | 'compact-strip';
export type ComparisonTableDesignVariant = 'elevated-columns' | 'classic-table';
export type BenefitsGridDesignVariant = 'bento-soft' | 'accent-top' | 'glass';
export type CountdownTimerDesignVariant = 'clean-pill' | 'flip-cards' | 'dark-urgency';
export type ProductSelectorDesignVariant = 'split-spotlight' | 'clean-cards' | 'dark-edition';
export type ProductsDesignVariant = 'minimal-card' | 'elevated-shadow' | 'dark-studio' | 'glass-badge';

/**
 * Additive premium styling props shared by upgraded blocks. All optional with
 * safe defaults so previously saved AST revisions without them keep rendering
 * their classic look (100% backward compatibility).
 */
export interface BlockDesignProps {
    /** Optional semantic surface preset for the block section. */
    surfaceStyle?: BlockSurfaceStyle;
    /** Optional kicker pill above the display heading (plain safe string, max 80 chars). */
    eyebrowText?: string;
}

export interface BlockStyles {
    // ---------------------------------------------------------------------
    // Layout, sizing and positioning
    // ---------------------------------------------------------------------
    display?: string;
    width?: string;
    height?: string;
    minWidth?: string;
    minHeight?: string;
    maxWidth?: string;
    maxHeight?: string;
    overflow?: string;
    overflowX?: string;
    overflowY?: string;
    position?: 'relative' | 'static' | 'fixed' | 'sticky';
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
    zIndex?: number;
    boxSizing?: string;
    aspectRatio?: string;
    verticalAlign?: string;

    // Flex / grid
    flexDirection?: string;
    flexWrap?: string;
    flexGrow?: string;
    flexShrink?: string;
    flexBasis?: string;
    justifyContent?: string;
    alignItems?: string;
    alignContent?: string;
    alignSelf?: string;
    justifySelf?: string;
    gap?: string;
    rowGap?: string;
    columnGap?: string;
    gridColumn?: string;
    gridRow?: string;

    // Self alignment of the whole block inside its parent
    selfAlign?: 'left' | 'center' | 'right';

    // ---------------------------------------------------------------------
    // Spacing
    // ---------------------------------------------------------------------
    padding?: string;
    paddingTop?: string;
    paddingBottom?: string;
    paddingLeft?: string;
    paddingRight?: string;
    margin?: string;
    marginTop?: string;
    marginBottom?: string;
    marginLeft?: string;
    marginRight?: string;

    // ---------------------------------------------------------------------
    // Typography
    // ---------------------------------------------------------------------
    color?: string;
    fontFamily?: string;
    fontSize?: string;
    fontWeight?: string;
    fontStyle?: string;
    lineHeight?: string;
    letterSpacing?: string;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    textTransform?: string;
    textDecoration?: string;
    textDecorationColor?: string;
    textUnderlineOffset?: string;
    textShadow?: string;
    whiteSpace?: string;
    wordBreak?: string;
    overflowWrap?: string;
    listStyleType?: string;

    // ---------------------------------------------------------------------
    // Background and effects
    // ---------------------------------------------------------------------
    backgroundColor?: string;
    background?: string;
    backgroundImageUrl?: string;
    backgroundSize?: string;
    backgroundPosition?: string;
    backgroundRepeat?: string;
    backgroundOverlayColor?: string;
    backgroundOverlayOpacity?: string;
    opacity?: string;
    boxShadow?: string;
    transform?: string;
    transformOrigin?: string;
    transition?: string;
    transitionDuration?: string;
    filter?: string;
    backdropFilter?: string;
    cursor?: string;
    objectFit?: string;
    objectPosition?: string;

    // ---------------------------------------------------------------------
    // Interactive Hover State (validated & emitted safely as scoped :hover CSS)
    // ---------------------------------------------------------------------
    hoverBackgroundColor?: string;
    hoverColor?: string;
    hoverBorderColor?: string;
    hoverBoxShadow?: string;
    hoverTransform?: string;

    // ---------------------------------------------------------------------
    // Borders
    // ---------------------------------------------------------------------
    borderRadius?: string;
    borderTopLeftRadius?: string;
    borderTopRightRadius?: string;
    borderBottomRightRadius?: string;
    borderBottomLeftRadius?: string;
    borderColor?: string;
    borderWidth?: string;
    borderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
    borderTopWidth?: string;
    borderRightWidth?: string;
    borderBottomWidth?: string;
    borderLeftWidth?: string;
    borderTopColor?: string;
    borderRightColor?: string;
    borderBottomColor?: string;
    borderLeftColor?: string;

    // ---------------------------------------------------------------------
    // Legacy / block-specific shortcuts
    // ---------------------------------------------------------------------
    buttonBgColor?: string;
    buttonTextColor?: string;
    buttonBorderRadius?: string;
    buttonPulseAnimation?: boolean;

    // ---------------------------------------------------------------------
    // Entrance animation & section anchor ID
    // ---------------------------------------------------------------------
    anchorId?: string;
    entranceAnimation?: 'none' | 'fade-in' | 'fade-up' | 'zoom-soft' | 'slide-left' | 'slide-right';
    animationDuration?: string;
    animationDelay?: string;

    // ---------------------------------------------------------------------
    // Responsive overrides and per-inner-element styles.
    //
    // Desktop always uses the flat properties above. Tablet/mobile only store
    // the values the merchant explicitly changed, so untouched properties keep
    // inheriting from desktop (Elementor-style).
    // ---------------------------------------------------------------------
    responsive?: ResponsiveStyleMap;
    elements?: Record<string, Partial<BlockStyles>>;
}

export interface HeroBlockProps extends BlockDesignProps {
    designVariant?: HeroDesignVariant;
    headline: string;
    subheadline?: string;
    badgeText?: string;
    ctaText: string;
    ctaTarget: string; // URL, tel:, or #anchor
    imageUrl?: string;
    imagePosition?: 'right' | 'left' | 'background';
    showImagePlaceholder?: boolean;
    overlayOpacity?: number;
    secondaryCtaText?: string;
    secondaryCtaTarget?: string;
    secondaryCtaStyle?: 'outline' | 'ghost' | 'soft';
    trustNote?: string;
    // Element-level design properties
    headlineColor?: string;
    headlineFontSize?: string;
    headlineFontWeight?: string;
    headlineLineHeight?: string;
    headlineAlign?: 'left' | 'center' | 'right';
    subheadlineColor?: string;
    subheadlineFontSize?: string;
    subheadlineFontWeight?: string;
    badgeTextColor?: string;
    badgeBgColor?: string;
    badgeBorderRadius?: string;
    buttonSize?: 'sm' | 'md' | 'lg' | 'xl';
    buttonWidth?: 'auto' | 'full';
    buttonBgColor?: string;
    buttonTextColor?: string;
    buttonBorderRadius?: string;
    buttonPulseAnimation?: boolean;
}

export type HtmlContainerWidth = 'contained' | 'boxed' | 'full';

export interface HtmlBlockProps {
    html: string;
    css?: string;
    containerWidth?: HtmlContainerWidth;
}

export interface ProductSelectorBlockProps extends BlockDesignProps {
    designVariant?: ProductSelectorDesignVariant;
    usePageProductFallback?: boolean;
    productId?: number;
    productIds?: number[];
    selectionMode?: 'single' | 'multiple';
    defaultSelection?: 'first' | 'all' | 'specific' | 'none';
    defaultSelectedId?: number;
    showDescription?: boolean;
    showPrice?: boolean;
    showDiscountBadge?: boolean;
    badgeText?: string;
    productBadges?: Record<string | number, string>;
    orderButtonText?: string;
    displayMode?: 'grid' | 'carousel';
}

export interface ProductsBlockProps {
    designVariant?: ProductsDesignVariant;
    title?: string;
    subtitle?: string;
    source?: 'all' | 'categories' | 'manual' | 'on_sale' | 'latest';
    categoryIds?: number[];
    manualQuery?: string;
    productIds?: number[];
    limit?: number;
    orderBy?: 'name' | 'date' | 'price' | 'id';
    order?: 'asc' | 'desc';
    columns?: 2 | 3 | 4;
    tabletColumns?: 2 | 3;
    mobileColumns?: 1 | 2;
    showPrice?: boolean;
    showDiscountBadge?: boolean;
    showDescription?: boolean;
    showCategoryTabs?: boolean;
    allCategoryTabLabel?: string;
    orderButtonText?: string;
    loadMoreText?: string;
    accentColor?: string;
}

export interface BuilderCategorySummary {
    id: number;
    name: string;
    slug: string;
    products_count?: number;
}

export interface CodCheckoutBlockProps {
    usePageProductFallback?: boolean;
    usePredefinedProducts?: boolean;
    productId?: number;
    productIds?: number[];
    selectionMode?: 'single' | 'multiple';
    defaultSelection?: 'first' | 'all' | 'specific' | 'none';
    defaultSelectedId?: number;
    showDiscountBadge?: boolean;
    badgeText?: string;
    productBadges?: Record<string | number, string>;
    variantSelectionType?: 'swatches' | 'dropdown' | 'radio';
    showQuantity?: boolean;
    buttonText?: string;
    nameLabel?: string;
    namePlaceholder?: string;
    phoneLabel?: string;
    phonePlaceholder?: string;
    addressLabel?: string;
    addressPlaceholder?: string;
    shippingLabel?: string;
    highlightColor?: string;

    // ---------------------------------------------------------------------
    // Content visibility & copy
    // ---------------------------------------------------------------------
    showHeader?: boolean;
    showHeaderBadge?: boolean;
    showHeaderTitle?: boolean;
    showHeaderSubtitle?: boolean;
    headerBadgeText?: string;
    headerTitle?: string;
    headerSubtitle?: string;
    headerAlign?: 'left' | 'center' | 'right';
    showProductSelector?: boolean;
    showVariants?: boolean;
    showSummary?: boolean;
    showTrustBadges?: boolean;
    showRequiredMark?: boolean;
    trustText1?: string;
    trustText2?: string;
    productsSectionTitle?: string;
    productsSectionHintSingle?: string;
    productsSectionHintMultiple?: string;
    billingTitle?: string;
    orderSummaryTitle?: string;
    summaryProductLabel?: string;
    summarySubtotalLabel?: string;
    summaryShipmentLabel?: string;
    summaryTotalLabel?: string;
    paymentTitle?: string;
    paymentDescription?: string;
    privacyNoticeText?: string;
    emptyTitle?: string;
    emptyProductMessage?: string;
    emptyActionText?: string;
    productSectionTarget?: string;

    // ---------------------------------------------------------------------
    // Typography & layout
    // ---------------------------------------------------------------------
    checkoutLayout?: 'one-column' | 'two-column';
    /** Which side the order form takes in the two-column layout. */
    formSide?: 'left' | 'right';
    shippingLayout?: 'one-column' | 'two-column';
    fontFamily?: string;
    accentColor?: string;
    containerMaxWidth?: string;
    containerPaddingX?: string;
    fieldGap?: string;

    // Header design
    headerPaddingTop?: string;
    headerPaddingBottom?: string;
    headerBorderColor?: string;
    headerBorderWidth?: string;
    bodyPaddingTop?: string;
    badgeBgColor?: string;
    badgeTextColor?: string;
    badgeBorderRadius?: string;
    badgeFontSize?: string;
    badgeFontWeight?: string;
    badgePaddingX?: string;
    badgePaddingY?: string;
    titleColor?: string;
    titleFontSize?: string;
    titleFontWeight?: string;
    titleLineHeight?: string;
    titleLetterSpacing?: string;
    titleMarginBottom?: string;
    subtitleColor?: string;
    subtitleFontSize?: string;
    subtitleLineHeight?: string;
    subtitleLetterSpacing?: string;

    // Card design
    cardBgColor?: string;
    cardBorderColor?: string;
    cardBorderWidth?: string;
    cardBorderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
    cardBorderRadius?: string;
    cardMinHeight?: string;
    cardPaddingTop?: string;
    cardPaddingBottom?: string;
    cardPaddingLeft?: string;
    cardPaddingRight?: string;
    cardShadow?: string;

    // Labels
    labelColor?: string;
    labelFontSize?: string;
    labelFontWeight?: string;
    labelLineHeight?: string;
    labelLetterSpacing?: string;
    labelTextTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
    labelMarginBottom?: string;
    requiredMarkColor?: string;

    // Inputs
    inputBgColor?: string;
    inputTextColor?: string;
    inputBorderColor?: string;
    inputBorderWidth?: string;
    inputBorderRadius?: string;
    inputPaddingX?: string;
    inputPaddingY?: string;
    inputFontSize?: string;
    inputFontWeight?: string;
    inputMinHeight?: string;
    inputIconColor?: string;
    inputPlaceholderColor?: string;
    inputFocusColor?: string;
    inputFocusRingColor?: string;
    inputFocusRingWidth?: string;

    // Product cards
    productPanelBgColor?: string;
    productPanelBorderColor?: string;
    productPanelBorderRadius?: string;
    productPanelPadding?: string;
    productPanelTitleColor?: string;
    productCardBgColor?: string;
    /** Radio, checkbox and tick colour of selected items. */
    selectedMarkColor?: string;
    productCardSelectedBgColor?: string;
    productCardBorderColor?: string;
    productCardSelectedBorderColor?: string;
    productCardBorderWidth?: string;
    productCardSelectedBorderWidth?: string;
    productCardBorderRadius?: string;
    productCardPadding?: string;
    productCardGap?: string;
    productTitleColor?: string;
    productTitleFontSize?: string;
    productTitleFontWeight?: string;
    productPriceColor?: string;
    productPriceFontSize?: string;
    productOldPriceColor?: string;
    productInfoTextColor?: string;
    productInfoFontSize?: string;
    productImageSize?: string;
    productImageRadius?: string;
    productImageFit?: 'cover' | 'contain';
    productBadgeBgColor?: string;
    productBadgeTextColor?: string;
    productBadgeBorderRadius?: string;
    productBadgeFontSize?: string;
    variantBgColor?: string;
    variantTextColor?: string;
    variantBorderColor?: string;
    variantSelectedBgColor?: string;
    variantSelectedTextColor?: string;
    variantSelectedBorderColor?: string;
    variantBorderRadius?: string;
    variantFontSize?: string;

    // Shipping select
    shippingBgColor?: string;
    shippingTextColor?: string;
    shippingBorderColor?: string;
    shippingBorderWidth?: string;
    shippingOptionBgColor?: string;
    shippingOptionBorderColor?: string;
    shippingBorderRadius?: string;
    shippingPadding?: string;
    shippingFontSize?: string;
    shippingFontWeight?: string;

    // Summary
    summaryBgColor?: string;
    summaryBorderColor?: string;
    summaryBorderWidth?: string;
    summaryBorderRadius?: string;
    summaryPadding?: string;
    summaryRowGap?: string;
    summaryTextColor?: string;
    summaryValueColor?: string;
    summaryTotalColor?: string;
    summaryTotalFontSize?: string;
    summaryFontSize?: string;

    // Submit button
    buttonBgColor?: string;
    buttonTextColor?: string;
    buttonHoverBgColor?: string;
    buttonBorderWidth?: string;
    buttonBorderColor?: string;
    buttonBorderRadius?: string;
    buttonMinHeight?: string;
    buttonPaddingY?: string;
    buttonPaddingX?: string;
    buttonFontSize?: string;
    buttonFontWeight?: string;
    buttonShadow?: string;
    buttonWidth?: 'full' | 'auto';
    buttonTextTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
    buttonLetterSpacing?: string;

    // Trust row
    trustTextColor?: string;
    trustFontSize?: string;
    trustFontWeight?: string;
    trustIconColor?: string;
    trustIconSize?: string;
    trustGap?: string;
    trustPaddingTop?: string;
}

export interface BenefitItem {
    id: string;
    icon?: string;
    title: string;
    description: string;
}

export interface BenefitsGridBlockProps extends BlockDesignProps {
    designVariant?: BenefitsGridDesignVariant;
    title?: string;
    columns?: 2 | 3 | 4;
    layout?: 'centered' | 'icon-left' | 'minimal';
    sectionTitleColor?: string;
    cardBgColor?: string;
    cardBorderColor?: string;
    iconBgColor?: string;
    iconColor?: string;
    titleColor?: string;
    textColor?: string;
    items: BenefitItem[];
}

export interface ReviewItem {
    id: string;
    authorName: string;
    location?: string;
    rating: number; // 1 to 5
    comment: string;
    verifiedPurchase?: boolean;
    avatarUrl?: string;
}

export interface ReviewsBlockProps extends BlockDesignProps {
    designVariant?: ReviewsDesignVariant;
    title?: string;
    layout?: 'grid' | 'carousel' | 'list';
    items: ReviewItem[];
    starColor?: string;
    starEmptyColor?: string;
    starSize?: string;
    starStyle?: 'filled' | 'outline';
    showStars?: boolean;
    showRatingSummary?: boolean;
    ratingSummaryText?: string;
    ratingSummaryColor?: string;
}

export interface ScreenshotReviewItem { id: string; imageUrl?: string | null; authorName?: string | null; source?: string | null; label?: string | null; }
export interface ScreenshotReviewCarouselBlockProps {
    title?: string; subtitle?: string; showTitle?: boolean; showSubtitle?: boolean; items?: ScreenshotReviewItem[];
    titleColor?: string; subtitleColor?: string; cardColor?: string; textColor?: string;
    accentColor?: string; labelColor?: string; cardRadius?: string; titleSize?: string;
    autoplay?: boolean; autoplayInterval?: number;
}

export interface TestimonialItem {
    id: string;
    quote: string;
    authorName: string;
    authorRole?: string;
    location?: string;
    rating?: number;
    avatarUrl?: string;
    verifiedPurchase?: boolean;
}

export interface TestimonialBlockProps extends BlockDesignProps {
    /**
     * Multi-testimonial carousel items. Legacy single-testimonial props below
     * remain supported so previously published AST revisions keep rendering.
     */
    items?: TestimonialItem[];
    quote?: string;
    authorName?: string;
    authorRole?: string;
    location?: string;
    rating?: number;
    avatarUrl?: string;
    verifiedPurchase?: boolean;
    showQuoteIcon?: boolean;
    showRating?: boolean;
    layout?: 'card' | 'minimal';
    accentColor?: string;
    cardBgColor?: string;
    quoteColor?: string;
    authorColor?: string;
    quoteFontSize?: string;
    avatarSize?: string;
    cardRadius?: string;
    cardPadding?: string;
    autoplay?: boolean;
    autoplayInterval?: number;
    showArrows?: boolean;
    showDots?: boolean;
    loop?: boolean;
    starColor?: string;
    starSize?: string;
    starStyle?: 'filled' | 'outline';
}

export interface VideoBlockProps {
    videoUrl: string; // YouTube, Shorts, Vimeo, or direct video URL
    aspectRatio?: '16:9' | '4:3' | '1:1' | '9:16';
    posterUrl?: string;
    useFacade?: boolean;
    playButtonColor?: string;
    caption?: string;
    autoplay?: boolean;
    controls?: boolean;
}

export interface FaqItem {
    id: string;
    question: string;
    answer: string;
}

export interface FaqBlockProps extends BlockDesignProps {
    title?: string;
    layout?: 'centered' | 'split';
    eyebrowText?: string;
    subtitle?: string;
    helpCardTitle?: string;
    helpCardText?: string;
    helpCardButtonText?: string;
    helpCardButtonTarget?: string;
    items: FaqItem[];
}

export interface AccordionItem {
    id: string;
    title: string;
    content: string;
}

export interface AccordionBlockProps extends BlockDesignProps {
    title?: string;
    items: AccordionItem[];
}

export interface CountdownTimerBlockProps extends BlockDesignProps {
    designVariant?: CountdownTimerDesignVariant;
    targetDate: string; // ISO timestamp
    timerMode?: 'fixed' | 'evergreen';
    evergreenMinutes?: number;
    showDays?: boolean;
    headline?: string;
    urgencyText?: string;
    expiryAction?: 'hide' | 'show_message';
    expiryMessage?: string;
    daysLabel?: string;
    hoursLabel?: string;
    minutesLabel?: string;
    secondsLabel?: string;
    accentColor?: string;
    sectionBgColor?: string;
    boxBgColor?: string;
    boxTextColor?: string;
    labelColor?: string;
    borderColor?: string;
}

export interface StickyBarBlockProps extends BlockDesignProps {
    message: string;
    buttonText: string;
    buttonTarget: string; // #anchor or URL
    placement?: 'top' | 'bottom';
    priceText?: string;
    oldPriceText?: string;
    discountBadge?: string;
    secondaryActionType?: 'none' | 'call' | 'whatsapp';
    secondaryActionLabel?: string;
    secondaryActionTarget?: string;
}

export interface ContainerBlockProps {
    direction?: 'column' | 'row';
    wrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
    justifyContent?:
        'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
    alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
    gap?: string;
}

export interface GridBlockProps {
    columns?: number;
    tabletColumns?: number;
    mobileColumns?: number;
    columnTemplate?: string;
    columnGap?: string;
    rowGap?: string;
    alignItems?: 'stretch' | 'start' | 'center' | 'end';
    justifyItems?: 'stretch' | 'start' | 'center' | 'end';
}

export interface HeadingBlockProps extends BlockDesignProps {
    text: string;
    tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    align?: 'left' | 'center' | 'right';
    color?: string;
    fontSize?: string;
    fontWeight?: string;
}

export interface TextBlockProps extends BlockDesignProps {
    content: string;
    align?: 'left' | 'center' | 'right' | 'justify';
    color?: string;
    fontSize?: string;
    lineHeight?: string;
}

export interface ImageBlockProps {
    imageUrl: string;
    altText?: string;
    caption?: string;
    aspectRatio?: string;
    linkUrl?: string;
    align?: 'left' | 'center' | 'right';
}

export interface ButtonBlockProps extends BlockDesignProps {
    designVariant?: ButtonDesignVariant;
    text: string;
    subText?: string;
    target?: string;
    productId?: number;
    variant?: 'solid' | 'outline' | 'gradient';
    gradientEndColor?: string;
    icon?: 'none' | 'arrow' | 'cart' | 'phone' | 'whatsapp' | 'sparkles';
    iconPosition?: 'left' | 'right';
    size?: 'sm' | 'md' | 'lg' | 'xl';
    width?: 'auto' | 'full';
    align?: 'left' | 'center' | 'right';
    backgroundColor?: string;
    textColor?: string;
    borderRadius?: string;
    pulseAnimation?: boolean;
}

export interface IconListItem {
    id: string;
    text: string;
}

export interface IconListBlockProps extends BlockDesignProps {
    title?: string;
    listType?: 'ul' | 'ol';
    showMarkers?: boolean;
    items: IconListItem[];
    showDividers?: boolean;
    itemSpacing?: number;
}

export interface ImageCarouselItem {
    id: string;
    imageUrl: string;
    altText?: string;
}

export interface ImageCarouselBlockProps {
    title?: string;
    images: ImageCarouselItem[];
    desktopItemsPerView?: number;
    tabletItemsPerView?: number;
    mobileItemsPerView?: number;
    gap?: string;
    aspectRatio?: '1 / 1' | '4 / 3' | '16 / 9' | '3 / 4';
    imageFit?: 'cover' | 'contain';
    showArrows?: boolean;
    showDots?: boolean;
    autoplay?: boolean;
    autoplayInterval?: number;
    loop?: boolean;
}

export interface PriceBoxBlockProps extends BlockDesignProps {
    designVariant?: PriceBoxDesignVariant;
    salePrice: string;
    regularPrice?: string;
    discountBadge?: string;
    offerNote?: string;
    layout?: 'inline' | 'card' | 'stacked';
    align?: 'left' | 'center' | 'right';
    salePriceColor?: string;
    salePriceFontSize?: string;
    regularPriceColor?: string;
    badgeBgColor?: string;
    badgeTextColor?: string;
    cardBgColor?: string;
    cardBorderColor?: string;
    borderRadius?: string;
}

export interface FeatureBadgeItem {
    id: string;
    text: string;
}

export interface FeatureBadgeListBlockProps {
    layout?: 'vertical' | 'horizontal' | 'grid-2';
    iconType?: 'check' | 'shield' | 'truck' | 'star' | 'sparkles';
    iconColor?: string;
    textColor?: string;
    pillStyle?: 'none' | 'soft' | 'bordered';
    pillBgColor?: string;
    fontSize?: string;
    gap?: string;
    items: FeatureBadgeItem[];
}

export interface ComparisonTableRow {
    id: string;
    feature: string;
    leftValue: string;
    rightValue: string;
}

export interface ComparisonTableBlockProps extends BlockDesignProps {
    designVariant?: ComparisonTableDesignVariant;
    title?: string;
    subtitle?: string;
    leftHeader?: string;
    rightHeader?: string;
    leftAccentColor?: string;
    rightAccentColor?: string;
    rows: ComparisonTableRow[];
}

export interface AnnouncementBarBlockProps extends BlockDesignProps {
    badgeText?: string;
    message: string;
    linkText?: string;
    linkUrl?: string;
    icon?: 'none' | 'sparkles' | 'truck' | 'flame' | 'tag' | 'gift';
    backgroundColor?: string;
    textColor?: string;
    badgeBgColor?: string;
    badgeTextColor?: string;
    fontSize?: string;
    align?: 'left' | 'center' | 'right';
}

export interface DividerBlockProps {
    lineStyle?: 'solid' | 'dashed' | 'dotted' | 'gradient' | 'none';
    color?: string;
    thickness?: number;
    widthPercent?: number;
    spacingY?: number;
    mobileSpacingY?: number;
    align?: 'left' | 'center' | 'right';
    label?: string;
    labelColor?: string;
}

export interface StepTimelineItem {
    id: string;
    badge?: string;
    title: string;
    description: string;
}

export interface StepsTimelineBlockProps extends BlockDesignProps {
    title?: string;
    subtitle?: string;
    layout?: 'horizontal' | 'vertical' | 'cards';
    accentColor?: string;
    cardBgColor?: string;
    cardBorderColor?: string;
    titleColor?: string;
    textColor?: string;
    steps: StepTimelineItem[];
}

export interface GuaranteeHighlightItem {
    id: string;
    text: string;
}

export interface GuaranteeBannerBlockProps extends BlockDesignProps {
    layout?: 'card' | 'banner' | 'trust-strip';
    icon?: 'shield' | 'award' | 'check' | 'refresh' | 'truck';
    sealText?: string;
    headline: string;
    description?: string;
    highlights?: GuaranteeHighlightItem[];
    accentColor?: string;
    bgColor?: string;
    borderColor?: string;
    titleColor?: string;
    textColor?: string;
}

export interface WhatsAppCallCtaBlockProps extends BlockDesignProps {
    layout?: 'card' | 'compact';
    headline?: string;
    subtitle?: string;
    phoneNumber?: string;
    callButtonLabel?: string;
    whatsappNumber?: string;
    whatsappMessage?: string;
    whatsappButtonLabel?: string;
    availabilityNote?: string;
    bgColor?: string;
    borderColor?: string;
    titleColor?: string;
    callButtonBgColor?: string;
    whatsappButtonBgColor?: string;
}

export type StatCounterIcon = 'none' | 'users' | 'truck' | 'shield-check' | 'star' | 'map-pin' | 'package' | 'heart' | 'award';

export interface StatCounterItem {
    id: string;
    value: string;
    label: string;
    sublabel?: string;
    icon?: StatCounterIcon;
    showAccentBar?: boolean;
}

export interface StatsCounterBlockProps extends BlockDesignProps {
    title?: string;
    layout?: 'cards' | 'strip' | 'minimal';
    columns?: 2 | 3 | 4;
    accentColor?: string;
    cardBgColor?: string;
    cardBorderColor?: string;
    labelColor?: string;
    sublabelColor?: string;
    stats: StatCounterItem[];
}

export interface BeforeAfterBlockProps {
    title?: string;
    subtitle?: string;
    beforeImageUrl: string;
    afterImageUrl: string;
    beforeLabel?: string;
    afterLabel?: string;
    initialPosition?: number;
    aspectRatio?: '16:9' | '4:3' | '1:1';
    accentColor?: string;
}

export interface OfferBundleItem {
    id: string;
    name: string;
    badge?: string;
    salePrice: string;
    regularPrice?: string;
    savingsText?: string;
    featuresText?: string;
    ctaText?: string;
    ctaTarget?: string;
    highlighted?: boolean;
}

export interface OfferBundleBlockProps extends BlockDesignProps {
    designVariant?: OfferBundleDesignVariant;
    title?: string;
    subtitle?: string;
    accentColor?: string;
    cardBgColor?: string;
    borderColor?: string;
    bundles: OfferBundleItem[];
}

export interface FloatingChatBlockProps extends BlockDesignProps {
    position?: 'bottom-right' | 'bottom-left';
    offsetBottom?: string;
    offsetSide?: string;
    buttonLabel?: string;
    greetingTitle?: string;
    greetingSubtitle?: string;
    primaryColor?: string;
    pulseAnimation?: boolean;
    defaultOpen?: boolean;
    showCall?: boolean;
    phoneNumber?: string;
    callLabel?: string;
    showWhatsApp?: boolean;
    whatsappNumber?: string;
    whatsappMessage?: string;
    whatsappLabel?: string;
    showMessenger?: boolean;
    messengerUsername?: string;
    messengerLabel?: string;
    showTelegram?: boolean;
    telegramUsername?: string;
    telegramLabel?: string;
    showEmail?: boolean;
    emailAddress?: string;
    emailLabel?: string;
}

export interface DeliveryReturnPolicyBlockProps extends BlockDesignProps {
    title?: string; policyLayout?: 'compact' | 'full'; accentColor?: string;
    showDelivery?: boolean; deliveryTitle?: string; deliveryText?: string; deliveryLink?: string; deliveryLinkLabel?: string;
    showReturn?: boolean; returnTitle?: string; returnText?: string; returnLink?: string; returnLinkLabel?: string;
}

export interface ImageGalleryItem { id: string; imageUrl: string; altText: string; caption: string; visible: boolean }
export interface ImageGalleryBlockProps extends BlockDesignProps {
    title?: string; description?: string; galleryImages?: ImageGalleryItem[];
    desktopColumns?: '1' | '2' | '3' | '4' | '5' | '6';
    tabletColumns?: '1' | '2' | '3' | '4'; mobileColumns?: '1' | '2';
    imageRatio?: 'square' | 'landscape' | 'portrait' | 'wide'; imageFit?: 'cover' | 'contain'; galleryGap?: string;
}

export interface FooterLink { id: string; label: string; url: string; visible: boolean }
export interface FooterLinkGroup { id: string; title: string; visible: boolean; links: FooterLink[] }
export interface FooterBlockProps extends BlockDesignProps {
    brandName?: string; brandDescription?: string; contactHeading?: string;
    address?: string; phone?: string; email?: string; copyright?: string;
    groups?: FooterLinkGroup[]; desktopColumns?: '2' | '3' | '4'; mobileColumns?: '1' | '2';
    backgroundColor?: string; textColor?: string; linkColor?: string;
}

export interface BusinessContactLink {
    id: string;
    label: string;
    url: string;
    visible: boolean;
}

export interface BusinessContactBlockProps {
    title?: string;
    displayLayout?: 'cards' | 'list';
    accentColor?: string;
    businessName?: string;
    showBusinessName?: boolean;
    address?: string;
    showAddress?: boolean;
    phone?: string;
    showPhone?: boolean;
    email?: string;
    showEmail?: boolean;
    businessHours?: string;
    showBusinessHours?: boolean;
    websiteUrl?: string;
    showWebsite?: boolean;
    contactLinks?: BusinessContactLink[];
}

export interface SizeGuideColumn {
    id: string;
    label: string;
}

export interface SizeGuideRow {
    id: string;
    cells: string[];
    visible: boolean;
}

export interface SizeGuideBlockProps extends BlockDesignProps {
    title?: string;
    instructions?: string;
    sizeUnit?: '' | 'cm' | 'in';
    imageUrl?: string;
    altText?: string;
    guideImagePosition?: 'above' | 'below';
    accentColor?: string;
    sizeChart?: { columns: SizeGuideColumn[]; rows: SizeGuideRow[] };
}

export interface ProductSpecificationRow {
    id: string;
    label: string;
    value: string;
    visible: boolean;
}

export interface ProductSpecificationsBlockProps extends BlockDesignProps {
    title?: string;
    description?: string;
    specLayout?: 'table' | 'cards';
    accentColor?: string;
    specRows?: ProductSpecificationRow[];
}

export type DeliveryPaymentIcon = 'none' | 'truck' | 'shield-check' | 'credit-card' | 'package' | 'map-pin' | 'banknote' | 'clock' | 'check-circle';

export interface DeliveryPaymentItem {
    id: string;
    title: string;
    description: string;
    visible: boolean;
    icon?: DeliveryPaymentIcon;
}

export interface DeliveryPaymentBlockProps extends BlockDesignProps {
    title?: string;
    displayLayout?: 'cards' | 'list';
    accentColor?: string;
    items?: DeliveryPaymentItem[];
}

export interface ImageTextMetric {
    id?: string;
    value: string;
    label: string;
}

export interface ImageTextBlockProps extends BlockDesignProps {
    title?: string;
    description?: string;
    imageUrl?: string;
    altText?: string;
    badgeText?: string;
    metrics?: ImageTextMetric[];
    imagePosition?: 'left' | 'right';
    mobileImagePosition?: 'first' | 'last';
    showButton?: boolean;
    buttonText?: string;
    buttonTarget?: string;
    buttonBgColor?: string;
    buttonTextColor?: string;
}

export type BlockProps =
    | HeroBlockProps
    | ProductSelectorBlockProps
    | CodCheckoutBlockProps
    | BenefitsGridBlockProps
    | ReviewsBlockProps
    | VideoBlockProps
    | FaqBlockProps
    | AccordionBlockProps
    | CountdownTimerBlockProps
    | StickyBarBlockProps
    | HtmlBlockProps
    | ContainerBlockProps
    | GridBlockProps
    | HeadingBlockProps
    | TextBlockProps
    | ImageBlockProps
    | ImageTextBlockProps
    | DeliveryPaymentBlockProps
    | ProductSpecificationsBlockProps
    | SizeGuideBlockProps
    | BusinessContactBlockProps
    | FooterBlockProps
    | ImageGalleryBlockProps
    | DeliveryReturnPolicyBlockProps
    | ButtonBlockProps
    | IconListBlockProps
    | ImageCarouselBlockProps
    | ScreenshotReviewCarouselBlockProps
    | TestimonialBlockProps
    | PriceBoxBlockProps
    | FeatureBadgeListBlockProps
    | ComparisonTableBlockProps
    | AnnouncementBarBlockProps
    | DividerBlockProps
    | StepsTimelineBlockProps
    | GuaranteeBannerBlockProps
    | WhatsAppCallCtaBlockProps
    | StatsCounterBlockProps
    | BeforeAfterBlockProps
    | OfferBundleBlockProps
    | ProductsBlockProps
    | FloatingChatBlockProps
    | Record<string, unknown>;

export interface Block<TProps = BlockProps> {
    id: string;
    type: BlockType;
    props: TProps;
    styles: BlockStyles;
    children?: Block[];
}

export interface PageSettings {
    primaryColor?: string;
    primaryColorSource?: 'theme' | 'custom';
    fontFamily?: string;
    containerMaxWidth?: string;
    backgroundColor?: string;
}

export interface PageAst {
    version: number;
    settings?: PageSettings;
    blocks: Block[];
}

export interface BlockDefinition {
    type: BlockType;
    name: string;
    description: string;
    category: string;
    icon: string;
    defaultProps: Record<string, unknown>;
    defaultStyles: BlockStyles;
}

export interface LandingPageRevisionSummary {
    id: number;
    landing_page_id: number;
    revision_number: number;
    is_autosave?: boolean;
    ast_content?: PageAst;
    created_by: string | null;
    created_at: string;
}

export interface LandingPageFunnelSettings {
    checkout_product_source?: 'block_default' | 'linked' | 'widgets';
    product_selection_mode?: 'block_default' | 'single' | 'multiple';
    shipping_mode: 'global' | 'free' | 'custom_methods';
    free_shipping_label: string;
    shipping_method_ids: number[];
    payment_mode: 'global' | 'cod_only' | 'custom_methods';
    payment_method_codes: string[];
    order_bump: { enabled: boolean; product_id: number | null; variant_id: number | null; badge_text: string; headline: string; description: string; offer_price: string | number | null; highlight_color: string };
    upsell: { enabled: boolean; product_id: number | null; variant_id: number | null; headline: string; description: string; offer_price: string | number | null };
    thank_you: { custom_title: string; custom_message: string; whatsapp_button_text: string; whatsapp_message_prefix: string };
}

export interface LandingPageData {
    id: number;
    product_id: number | null;
    product_ids?: number[] | null;
    title: string;
    slug: string;
    is_default: boolean;
    status: 'draft' | 'published' | 'archived';
    meta_seo?: Record<string, unknown> | null;
    published_revision_id?: number | null;
    publish_at?: string | null;
    unpublish_at?: string | null;
    created_at: string;
    updated_at: string;
    product?: {
        id: number;
        title: string;
        slug: string;
        regular_price: string | number;
        sale_price: string | number | null;
    } | null;
    funnel_settings?: LandingPageFunnelSettings | null;
    orders_count?: number;
    incomplete_orders_count?: number;
    orders_revenue?: number | string | null;
    revisions_count?: number;
    revisions?: LandingPageRevisionSummary[];
}

export interface BuilderAiConfig {
    configured: boolean;
    enabled: boolean;
    model: string | null;
}

/**
 * Active theme palette tokens (`--lc-*`) shared by the Builder Canvas surface
 * and the published landing page shell. Produced by
 * `SettingsService::resolveBuilderThemeTokens()`.
 */
export interface BuilderThemeTokens {
    primaryColor: string;
    primarySoft: string;
    brandColor: string;
    ctaColor: string;
    pageBgColor: string;
    surfaceColor: string;
    inkColor: string;
    mutedColor: string;
    headingFont: string;
    bodyFont: string;
}

export interface BuilderEditorProps {
    landingPage: LandingPageData;
    initialAst: PageAst;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    themeTokens?: BuilderThemeTokens;
    products: Array<{
        id: number;
        title: string;
        slug: string;
        regular_price: string | number;
        sale_price: string | number | null;
    }>;
    categories?: BuilderCategorySummary[];
    ai: BuilderAiConfig;
}
