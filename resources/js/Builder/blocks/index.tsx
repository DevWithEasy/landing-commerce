import type {
    AccordionBlockProps,
    AnnouncementBarBlockProps,
    BeforeAfterBlockProps,
    BenefitsGridBlockProps,
    Block,
    BlockProps,
    BlockStyles,
    ButtonBlockProps,
    BusinessContactBlockProps,
    FooterBlockProps,
    ImageGalleryBlockProps,
    DeliveryReturnPolicyBlockProps,
    CodCheckoutBlockProps,
    ComparisonTableBlockProps,
    ContainerBlockProps,
    CountdownTimerBlockProps,
    DividerBlockProps,
    DeliveryPaymentBlockProps,
    FaqBlockProps,
    FeatureBadgeListBlockProps,
    FloatingChatBlockProps,
    GridBlockProps,
    GuaranteeBannerBlockProps,
    HeadingBlockProps,
    HeroBlockProps,
    HtmlBlockProps,
    IconListBlockProps,
    ImageBlockProps,
    ImageTextBlockProps,
    ImageCarouselBlockProps,
    OfferBundleBlockProps,
    PriceBoxBlockProps,
    ProductSelectorBlockProps,
    ProductSpecificationsBlockProps,
    ProductsBlockProps,
    ReviewsBlockProps,
    StatsCounterBlockProps,
    SizeGuideBlockProps,
    StepsTimelineBlockProps,
    StickyBarBlockProps,
    TestimonialBlockProps,
    ScreenshotReviewCarouselBlockProps,
    TextBlockProps,
    VideoBlockProps,
    WhatsAppCallCtaBlockProps,
} from '@/types/builder';

import { AccordionBlock } from './AccordionBlock';
import { AnnouncementBarBlock } from './AnnouncementBarBlock';
import { BeforeAfterBlock } from './BeforeAfterBlock';
import { BenefitsGridBlock } from './BenefitsGridBlock';
import { ButtonBlock } from './ButtonBlock';
import { BusinessContactBlock } from './BusinessContactBlock';
import { FooterBlock } from './FooterBlock';
import { ImageGalleryBlock } from './ImageGalleryBlock';
import { DeliveryReturnPolicyBlock } from './DeliveryReturnPolicyBlock';
import { CodCheckoutBlock } from './CodCheckoutBlock';
import { ComparisonTableBlock } from './ComparisonTableBlock';
import { ContainerBlock } from './ContainerBlock';
import { CountdownTimerBlock } from './CountdownTimerBlock';
import { DividerBlock } from './DividerBlock';
import { DeliveryPaymentBlock } from './DeliveryPaymentBlock';
import { FaqBlock } from './FaqBlock';
import { FeatureBadgeListBlock } from './FeatureBadgeListBlock';
import { FloatingChatBlock } from './FloatingChatBlock';
import { GridBlock } from './GridBlock';
import { GuaranteeBannerBlock } from './GuaranteeBannerBlock';
import { HeadingBlock } from './HeadingBlock';
import { HeroBlock } from './HeroBlock';
import { HtmlBlock } from './HtmlBlock';
import { IconListBlock } from './IconListBlock';
import { ImageBlock } from './ImageBlock';
import { ImageTextBlock } from './ImageTextBlock';
import { ImageCarouselBlock } from './ImageCarouselBlock';
import { OfferBundleBlock } from './OfferBundleBlock';
import { PriceBoxBlock } from './PriceBoxBlock';
import { ProductSelectorBlock } from './ProductSelectorBlock';
import { ProductSpecificationsBlock } from './ProductSpecificationsBlock';
import { ProductsBlock } from './ProductsBlock';
import { ReviewsBlock } from './ReviewsBlock';
import { StatsCounterBlock } from './StatsCounterBlock';
import { SizeGuideBlock } from './SizeGuideBlock';
import { StepsTimelineBlock } from './StepsTimelineBlock';
import { StickyBarBlock } from './StickyBarBlock';
import { TestimonialBlock } from './TestimonialBlock';
import { ScreenshotReviewCarouselBlock } from './ScreenshotReviewCarouselBlock';
import { TextBlock } from './TextBlock';
import { VideoBlock } from './VideoBlock';
import { WhatsAppCallCtaBlock } from './WhatsAppCallCtaBlock';

export interface BlockComponentProps<T = BlockProps> {
    props: T;
    styles?: BlockStyles;
    children?: Block[];
    isEditor?: boolean;
}

/**
 * Registry mapping block types to their React component implementations.
 */
export const BLOCK_COMPONENTS = {
    HeroBlock,
    ProductSelectorBlock,
    ProductSpecificationsBlock,
    ProductsBlock,
    CodCheckoutBlock,
    BusinessContactBlock,
    FooterBlock,
    ImageGalleryBlock,
    DeliveryReturnPolicyBlock,
    BenefitsGridBlock,
    ReviewsBlock,
    VideoBlock,
    FaqBlock,
    AccordionBlock,
    CountdownTimerBlock,
    StickyBarBlock,
    HtmlBlock,
    ContainerBlock,
    GridBlock,
    HeadingBlock,
    TextBlock,
    ImageBlock,
    ImageTextBlock,
    ButtonBlock,
    IconListBlock,
    ImageCarouselBlock,
    TestimonialBlock,
    ScreenshotReviewCarouselBlock,
    PriceBoxBlock,
    FeatureBadgeListBlock,
    ComparisonTableBlock,
    AnnouncementBarBlock,
    DividerBlock,
    DeliveryPaymentBlock,
    StepsTimelineBlock,
    GuaranteeBannerBlock,
    WhatsAppCallCtaBlock,
    StatsCounterBlock,
    SizeGuideBlock,
    BeforeAfterBlock,
    OfferBundleBlock,
    FloatingChatBlock,
} as const;

/**
 * Render a block from its AST node.
 */
export function renderAstBlock(
    block: Block,
    isEditor = false,
    renderChildren?: (children: Block[]) => React.ReactNode,
    onAddChild?: () => void
) {
    switch (block.type) {
        case 'ContainerBlock':
            return (
                <ContainerBlock
                    key={block.id}
                    props={block.props as unknown as ContainerBlockProps}
                    styles={block.styles}
                    children={block.children}
                    renderChildren={
                        renderChildren ||
                        ((ch) => ch.map((c) => renderAstBlock(c, isEditor, renderChildren, onAddChild)))
                    }
                    isEditor={isEditor}
                    onAddChild={onAddChild}
                />
            );
        case 'GridBlock':
            return (
                <GridBlock
                    key={block.id}
                    props={block.props as unknown as GridBlockProps}
                    styles={block.styles}
                    children={block.children}
                    renderChildren={
                        renderChildren ||
                        ((ch) => ch.map((c) => renderAstBlock(c, isEditor, renderChildren, onAddChild)))
                    }
                    isEditor={isEditor}
                    onAddChild={onAddChild}
                />
            );
        case 'HeadingBlock':
            return (
                <HeadingBlock
                    key={block.id}
                    props={block.props as unknown as HeadingBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'TextBlock':
            return (
                <TextBlock
                    key={block.id}
                    props={block.props as unknown as TextBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'DeliveryReturnPolicyBlock':
            return <DeliveryReturnPolicyBlock key={block.id} props={block.props as unknown as DeliveryReturnPolicyBlockProps} isEditor={isEditor} />;
        case 'ImageGalleryBlock':
            return <ImageGalleryBlock key={block.id} props={block.props as unknown as ImageGalleryBlockProps} isEditor={isEditor} />;
        case 'FooterBlock':
            return <FooterBlock key={block.id} props={block.props as unknown as FooterBlockProps} isEditor={isEditor} />;
        case 'BusinessContactBlock':
            return <BusinessContactBlock key={block.id} props={block.props as unknown as BusinessContactBlockProps} isEditor={isEditor} />;
        case 'SizeGuideBlock':
            return <SizeGuideBlock key={block.id} props={block.props as unknown as SizeGuideBlockProps} isEditor={isEditor} />;
        case 'ProductSpecificationsBlock':
            return <ProductSpecificationsBlock key={block.id} props={block.props as unknown as ProductSpecificationsBlockProps} isEditor={isEditor} />;
        case 'DeliveryPaymentBlock':
            return <DeliveryPaymentBlock key={block.id} props={block.props as unknown as DeliveryPaymentBlockProps} isEditor={isEditor} />;
        case 'ImageTextBlock':
            return <ImageTextBlock key={block.id} props={block.props as unknown as ImageTextBlockProps} isEditor={isEditor} />;
        case 'ImageBlock':
            return (
                <ImageBlock
                    key={block.id}
                    props={block.props as unknown as ImageBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ButtonBlock':
            return (
                <ButtonBlock
                    key={block.id}
                    props={block.props as unknown as ButtonBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'HeroBlock':
            return (
                <HeroBlock
                    key={block.id}
                    props={block.props as unknown as HeroBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ProductSelectorBlock':
            return (
                <ProductSelectorBlock
                    key={block.id}
                    props={block.props as unknown as ProductSelectorBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ProductsBlock':
            return (
                <ProductsBlock
                    key={block.id}
                    props={block.props as unknown as ProductsBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'CodCheckoutBlock':
            return (
                <CodCheckoutBlock
                    key={block.id}
                    props={block.props as unknown as CodCheckoutBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'BenefitsGridBlock':
            return (
                <BenefitsGridBlock
                    key={block.id}
                    props={block.props as unknown as BenefitsGridBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ReviewsBlock':
            return (
                <ReviewsBlock
                    key={block.id}
                    props={block.props as unknown as ReviewsBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ScreenshotReviewCarouselBlock':
            return <ScreenshotReviewCarouselBlock props={block.props as unknown as ScreenshotReviewCarouselBlockProps} styles={block.styles} isEditor={isEditor} />;

        case 'TestimonialBlock':
            return (
                <TestimonialBlock
                    key={block.id}
                    props={block.props as unknown as TestimonialBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'VideoBlock':
            return (
                <VideoBlock
                    key={block.id}
                    props={block.props as unknown as VideoBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'FaqBlock':
            return (
                <FaqBlock
                    key={block.id}
                    props={block.props as unknown as FaqBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'AccordionBlock':
            return (
                <AccordionBlock
                    key={block.id}
                    props={block.props as unknown as AccordionBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'CountdownTimerBlock':
            return (
                <CountdownTimerBlock
                    key={block.id}
                    props={block.props as unknown as CountdownTimerBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'StickyBarBlock':
            return (
                <StickyBarBlock
                    key={block.id}
                    props={block.props as unknown as StickyBarBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'HtmlBlock':
            return (
                <HtmlBlock
                    key={block.id}
                    props={block.props as unknown as HtmlBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'IconListBlock':
            return (
                <IconListBlock
                    key={block.id}
                    props={block.props as unknown as IconListBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ImageCarouselBlock':
            return (
                <ImageCarouselBlock
                    key={block.id}
                    props={block.props as unknown as ImageCarouselBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'PriceBoxBlock':
            return (
                <PriceBoxBlock
                    key={block.id}
                    props={block.props as unknown as PriceBoxBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'FeatureBadgeListBlock':
            return (
                <FeatureBadgeListBlock
                    key={block.id}
                    props={block.props as unknown as FeatureBadgeListBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'ComparisonTableBlock':
            return (
                <ComparisonTableBlock
                    key={block.id}
                    props={block.props as unknown as ComparisonTableBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'AnnouncementBarBlock':
            return (
                <AnnouncementBarBlock
                    key={block.id}
                    props={block.props as unknown as AnnouncementBarBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'DividerBlock':
            return (
                <DividerBlock
                    key={block.id}
                    props={block.props as unknown as DividerBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'StepsTimelineBlock':
            return (
                <StepsTimelineBlock
                    key={block.id}
                    props={block.props as unknown as StepsTimelineBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'GuaranteeBannerBlock':
            return (
                <GuaranteeBannerBlock
                    key={block.id}
                    props={block.props as unknown as GuaranteeBannerBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'WhatsAppCallCtaBlock':
            return (
                <WhatsAppCallCtaBlock
                    key={block.id}
                    props={block.props as unknown as WhatsAppCallCtaBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'StatsCounterBlock':
            return (
                <StatsCounterBlock
                    key={block.id}
                    props={block.props as unknown as StatsCounterBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'BeforeAfterBlock':
            return (
                <BeforeAfterBlock
                    key={block.id}
                    props={block.props as unknown as BeforeAfterBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'OfferBundleBlock':
            return (
                <OfferBundleBlock
                    key={block.id}
                    props={block.props as unknown as OfferBundleBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        case 'FloatingChatBlock':
            return (
                <FloatingChatBlock
                    key={block.id}
                    props={block.props as unknown as FloatingChatBlockProps}
                    styles={block.styles}
                    isEditor={isEditor}
                />
            );
        default:
            return null;
    }
}

export {
    AccordionBlock,
    AnnouncementBarBlock,
    BeforeAfterBlock,
    BenefitsGridBlock,
    ButtonBlock,
    CodCheckoutBlock,
    ComparisonTableBlock,
    ContainerBlock,
    CountdownTimerBlock,
    DividerBlock,
    FaqBlock,
    FeatureBadgeListBlock,
    HeadingBlock,
    HeroBlock,
    HtmlBlock,
    IconListBlock,
    ImageBlock,
    ImageCarouselBlock,
    GridBlock,
    GuaranteeBannerBlock,
    OfferBundleBlock,
    PriceBoxBlock,
    ProductSelectorBlock,
    ProductsBlock,
    ReviewsBlock,
    ScreenshotReviewCarouselBlock,
    StatsCounterBlock,
    StepsTimelineBlock,
    StickyBarBlock,
    TestimonialBlock,
    TextBlock,
    VideoBlock,
    WhatsAppCallCtaBlock,
    FloatingChatBlock,
};

