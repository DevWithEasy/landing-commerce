import { ScreenshotReviewInspector } from './inspector/ScreenshotReviewInspector';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { blockLabel, categoryLabel } from '../blockLabels';
import {
    AlignLeft,
    Check,
    ClipboardCopy,
    ClipboardPaste,
    Palette,
    RotateCcw,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import { PageSettingsInspector } from './PageSettingsInspector';
import { DeliveryPaymentInspector } from './inspector/DeliveryPaymentInspector';
import { ProductSpecificationsInspector } from './inspector/ProductSpecificationsInspector';
import { SizeGuideInspector } from './inspector/SizeGuideInspector';
import { BusinessContactInspector } from './inspector/BusinessContactInspector';
import { FooterInspector } from './inspector/FooterInspector';
import { ImageGalleryInspector } from './inspector/ImageGalleryInspector';
import { DeliveryReturnPolicyInspector } from './inspector/DeliveryReturnPolicyInspector';
import { CodCheckoutDesignSettings } from './CodCheckoutDesignSettings';
import {
    BlockAdvancedForm,
    BlockStylesForm,
    ElementStylesPanel,
} from './inspector/StyleAndAdvancedForms';
import {
    CodCheckoutBlockInspector,
    ProductSelectorBlockInspector,
    ProductsBlockInspector,
} from './inspector/CommerceInspectors';
import {
    AccordionBlockInspector,
    BenefitsGridBlockInspector,
    FaqBlockInspector,
    HeroBlockInspector,
    IconListBlockInspector,
    ImageCarouselBlockInspector,
    VideoBlockInspector,
} from './inspector/ContentAndMediaInspectors';
import {
    ButtonBlockInspector,
    ContainerBlockInspector,
    GridBlockInspector,
    HeadingBlockInspector,
    ImageBlockInspector,
    ImageTextBlockInspector,
    TextBlockInspector,
} from './inspector/LayoutAndBasicInspectors';
import {
    AnnouncementBarBlockInspector,
    BeforeAfterBlockInspector,
    ComparisonTableBlockInspector,
    DividerBlockInspector,
    FeatureBadgeListBlockInspector,
    FloatingChatBlockInspector,
    GuaranteeBannerBlockInspector,
    OfferBundleBlockInspector,
    PriceBoxBlockInspector,
    StatsCounterBlockInspector,
    StepsTimelineBlockInspector,
    WhatsAppCallCtaBlockInspector,
} from './inspector/PremiumCommerceInspectors';
import {
    CountdownTimerBlockInspector,
    HtmlBlockInspector,
    ReviewsBlockInspector,
    StickyBarBlockInspector,
    TestimonialBlockInspector,
} from './inspector/SocialAndMarketingInspectors';
import { ControlAccordion, ControlSection, ResponsiveDeviceBar } from './controls';
import { hasQuickContent, QuickContentControls } from './QuickContentControls';
import { ResponsiveWorkflow } from './ResponsiveWorkflow';
import { findBlockInTree, useBuilderStore } from '../stores/useBuilderStore';
import {
    DEVICE_LABELS,
    resolveBlockStyles,
} from '../styleSystem';
import type {
    AccordionBlockProps,
    AnnouncementBarBlockProps,
    BeforeAfterBlockProps,
    BenefitsGridBlockProps,
    Block,
    BlockDefinition,
    BlockStyles,
    BlockType,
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
    ViewportMode,
    WhatsAppCallCtaBlockProps,
} from '@/types';

function applyStylePatch(
    target: Partial<BlockStyles>,
    updates: Partial<BlockStyles>
): void {
    const writable = target as Record<string, unknown>;

    Object.entries(updates).forEach(([key, value]) => {
        if (value === '' || value === null || value === undefined) {
            delete writable[key];
            return;
        }

        writable[key] = value;
    });
}

// These content forms are flat rather than composed of ControlSection groups.
const FLAT_CONTENT_BLOCKS = new Set<BlockType>([
    'HtmlBlock', 'PriceBoxBlock', 'FeatureBadgeListBlock', 'ComparisonTableBlock',
    'AnnouncementBarBlock', 'DividerBlock', 'StepsTimelineBlock', 'GuaranteeBannerBlock',
    'WhatsAppCallCtaBlock', 'StatsCounterBlock', 'BeforeAfterBlock', 'OfferBundleBlock',
    'FloatingChatBlock',
]);

export interface InspectorProps {
    blockDefinitions: Record<BlockType, BlockDefinition>;
    products: Array<{
        id: number;
        title: string;
        slug: string;
        regular_price: string | number;
        sale_price: string | number | null;
    }>;
    width?: number;
    embedded?: boolean;
}

export function Inspector({
    blockDefinitions,
    products,
    width,
    embedded = false,
}: InspectorProps) {
    const bn = useAdminLanguage() === 'bn';
    const {
        ast,
        viewport,
        setViewport,
        selectedBlockId,
        setSelectedBlockId,
        updateBlockProps,
        setBlockStyles,
        copiedStyles,
        copyBlockStyles,
        pasteBlockStyles,
        resetBlockStyles,
    } = useBuilderStore();

    const [activeTab, setActiveTab] = useState<'content' | 'style' | 'advanced'>('content');
    const [copiedStyleFeedback, setCopiedStyleFeedback] = useState(false);
    const tabId = useId();
    const tabs = ['content', 'style', 'advanced'] as const;
    const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
        const index = tabs.indexOf(activeTab);
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        setActiveTab(tabs[next]);
        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
    };
    const [showPageSettings, setShowPageSettings] = useState(false);

    const selectedBlock = selectedBlockId ? findBlockInTree(ast.blocks, selectedBlockId) : null;

    if (!selectedBlock || showPageSettings) {
        return (
            <PageSettingsInspector
                width={width}
                hasSelectedBlock={!!selectedBlock}
                onBackToBlock={() => setShowPageSettings(false)}
                embedded={embedded}
            />
        );
    }

    const def = blockDefinitions[selectedBlock.type];
    const rawStyles = selectedBlock.styles || {};
    const styles = resolveBlockStyles(rawStyles, viewport);
    const hasDeviceOverrides = viewport !== 'desktop' && Object.keys(rawStyles.responsive?.[viewport] ?? {}).length > 0;
    const hasElementOverrides = viewport !== 'desktop' && Object.values(rawStyles.elements ?? {}).some(
        (element) => Object.keys(element.responsive?.[viewport] ?? {}).length > 0
    );

    const handlePropChange = (key: string, value: unknown) => {
        updateBlockProps(selectedBlock.id, { [key]: value });
    };

    const writeStylePatch = (updates: Partial<BlockStyles>, element?: string) => {
        if (element) {
            const baseElement = rawStyles.elements?.[element] || {};
            const nextElement: Partial<BlockStyles> = { ...baseElement };

            if (viewport === 'desktop') {
                applyStylePatch(nextElement, updates);
            } else {
                const currentOverride = baseElement.responsive?.[viewport] ?? {};
                const nextOverride: Partial<BlockStyles> = { ...currentOverride };
                applyStylePatch(nextOverride, updates);

                const nextResponsive = { ...(baseElement.responsive || {}) };

                if (Object.keys(nextOverride).length > 0) {
                    nextResponsive[viewport] = nextOverride;
                } else {
                    delete nextResponsive[viewport];
                }

                nextElement.responsive = nextResponsive;
            }

            const nextElements = { ...(rawStyles.elements || {}) };

            if (Object.keys(nextElement).length > 0) {
                nextElements[element] = nextElement;
            } else {
                delete nextElements[element];
            }

            setBlockStyles(selectedBlock.id, {
                ...rawStyles,
                elements: nextElements,
            });
            return;
        }

        if (viewport === 'desktop' || 'anchorId' in updates) {
            const nextStyles: BlockStyles = { ...rawStyles };
            if (viewport === 'desktop') {
                applyStylePatch(nextStyles, updates);
                setBlockStyles(selectedBlock.id, nextStyles);
                return;
            }

            const { anchorId: nextAnchor, ...deviceUpdates } = updates;
            applyStylePatch(nextStyles, { anchorId: nextAnchor });
            const remainingKeys = Object.keys(deviceUpdates) as Array<keyof BlockStyles>;
            if (remainingKeys.length === 0) {
                setBlockStyles(selectedBlock.id, nextStyles);
                return;
            }

            const currentOverride = nextStyles.responsive?.[viewport] ?? {};
            const nextOverride: Partial<BlockStyles> = { ...currentOverride };
            applyStylePatch(nextOverride, deviceUpdates);
            const nextResponsive = { ...(nextStyles.responsive || {}) };
            if (Object.keys(nextOverride).length > 0) {
                nextResponsive[viewport] = nextOverride;
            } else {
                delete nextResponsive[viewport];
            }
            setBlockStyles(selectedBlock.id, {
                ...nextStyles,
                responsive: nextResponsive,
            });
            return;
        }

        const currentOverride = rawStyles.responsive?.[viewport] ?? {};
        const nextOverride: Partial<BlockStyles> = { ...currentOverride };
        applyStylePatch(nextOverride, updates);

        const nextResponsive = { ...(rawStyles.responsive || {}) };

        if (Object.keys(nextOverride).length > 0) {
            nextResponsive[viewport] = nextOverride;
        } else {
            delete nextResponsive[viewport];
        }

        setBlockStyles(selectedBlock.id, {
            ...rawStyles,
            responsive: nextResponsive,
        });
    };

    const handleStyleChange = (key: keyof BlockStyles, value: BlockStyles[keyof BlockStyles]) => {
        if (selectedBlock.type === 'CodCheckoutBlock' && viewport === 'desktop') {
            if (key === 'borderColor') {
                updateBlockProps(selectedBlock.id, { cardBorderColor: value });
            } else if (key === 'borderWidth') {
                updateBlockProps(selectedBlock.id, { cardBorderWidth: value });
            } else if (key === 'borderStyle') {
                updateBlockProps(selectedBlock.id, { cardBorderStyle: value });
            } else if (key === 'borderRadius') {
                updateBlockProps(selectedBlock.id, { cardBorderRadius: value });
            } else if (key === 'boxShadow') {
                updateBlockProps(selectedBlock.id, { cardShadow: value });
            }
        }
        writeStylePatch({ [key]: value } as Partial<BlockStyles>);
    };

    const handleBatchStyleChange = (updates: Partial<BlockStyles>) => {
        if (selectedBlock.type === 'CodCheckoutBlock' && viewport === 'desktop') {
            const propSync: Record<string, unknown> = {};
            if ('borderColor' in updates) propSync.cardBorderColor = updates.borderColor;
            if ('borderWidth' in updates) propSync.cardBorderWidth = updates.borderWidth;
            if ('borderStyle' in updates) propSync.cardBorderStyle = updates.borderStyle;
            if ('borderRadius' in updates) propSync.cardBorderRadius = updates.borderRadius;
            if ('boxShadow' in updates) propSync.cardShadow = updates.boxShadow;
            if (Object.keys(propSync).length > 0) {
                updateBlockProps(selectedBlock.id, propSync);
            }
        }
        writeStylePatch(updates);
    };

    const handleElementStyleChange = (
        element: string,
        key: keyof BlockStyles,
        value: BlockStyles[keyof BlockStyles]
    ) => {
        writeStylePatch({ [key]: value } as Partial<BlockStyles>, element);
    };

    const handleElementBatchStyleChange = (element: string, updates: Partial<BlockStyles>) => {
        writeStylePatch(updates, element);
    };

    const resetActiveDevice = () => {
        if (viewport === 'desktop') {
            return;
        }

        const nextResponsive = { ...(rawStyles.responsive || {}) };
        delete nextResponsive[viewport];

        setBlockStyles(selectedBlock.id, {
            ...rawStyles,
            responsive: nextResponsive,
        });
    };

    const resetElementDevice = () => {
        if (viewport === 'desktop') return;
        const elements = { ...(rawStyles.elements || {}) };
        for (const [key, element] of Object.entries(elements)) {
            if (!element.responsive?.[viewport]) continue;
            const responsive = { ...element.responsive };
            delete responsive[viewport];
            const next = { ...element };
            if (Object.keys(responsive).length) next.responsive = responsive;
            else delete next.responsive;
            if (Object.keys(next).length) elements[key] = next;
            else delete elements[key];
        }
        const nextStyles = { ...rawStyles };
        if (Object.keys(elements).length) nextStyles.elements = elements;
        else delete nextStyles.elements;
        setBlockStyles(selectedBlock.id, nextStyles);
    };

    const deviceTools = <details className="rounded-md border border-slate-200 bg-white">
        <summary className="cursor-pointer px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:text-slate-900">{bn ? 'ডিভাইস অপশন' : 'Device options'}</summary>
        <div className="space-y-1.5 border-t border-slate-100 p-2">
            <ResponsiveWorkflow styles={rawStyles} viewport={viewport} onChange={(next) => setBlockStyles(selectedBlock.id, next)} />
            {viewport !== 'desktop' && <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={resetActiveDevice} disabled={!hasDeviceOverrides}
                    aria-label={bn ? `${viewport === 'mobile' ? 'মোবাইল' : 'ট্যাবলেট'} ব্লক রিসেট করুন` : `Reset ${DEVICE_LABELS[viewport]} block`}
                    title={bn ? 'শুধু এই ডিভাইসের ব্লক ওভাররাইড রিসেট করুন' : `Reset only ${DEVICE_LABELS[viewport]} block overrides`}
                    className="rounded border border-slate-300 px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">{bn ? 'ব্লক রিসেট' : 'Reset block'}</button>
                <button type="button" onClick={resetElementDevice} disabled={!hasElementOverrides}
                    aria-label={bn ? `${viewport === 'mobile' ? 'মোবাইল' : 'ট্যাবলেট'} এলিমেন্ট রিসেট করুন` : `Reset ${DEVICE_LABELS[viewport]} elements`}
                    title={bn ? 'শুধু এই ডিভাইসের ভেতরের এলিমেন্ট ওভাররাইড রিসেট করুন' : `Reset only ${DEVICE_LABELS[viewport]} inner element overrides`}
                    className="rounded border border-slate-300 px-1.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">{bn ? 'এলিমেন্ট রিসেট' : 'Reset elements'}</button>
            </div>}
        </div>
    </details>;

    const hasRawStyles = Object.keys(rawStyles).length > 0;
    const styleClipboardBar = (
        <div className="grid grid-cols-3 gap-1.5">
            <button
                type="button"
                onClick={() => {
                    if (copyBlockStyles(selectedBlock.id)) {
                        setCopiedStyleFeedback(true);
                        setTimeout(() => setCopiedStyleFeedback(false), 1200);
                    }
                }}
                aria-label={bn ? 'স্টাইল কপি করুন' : 'Copy Style'}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-slate-700 transition hover:bg-slate-100"
            >
                {copiedStyleFeedback ? <Check className="h-3 w-3 text-emerald-600" /> : <ClipboardCopy className="h-3 w-3" />}
                <span>{copiedStyleFeedback ? (bn ? 'কপি হয়েছে' : 'Copied') : (bn ? 'কপি স্টাইল' : 'Copy Style')}</span>
            </button>
            <button
                type="button"
                disabled={!copiedStyles}
                onClick={() => pasteBlockStyles(selectedBlock.id)}
                aria-label={bn ? 'কপি করা স্টাইল পেস্ট করুন' : 'Paste Style'}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ClipboardPaste className="h-3 w-3" />
                <span>{bn ? 'পেস্ট স্টাইল' : 'Paste Style'}</span>
            </button>
            <button
                type="button"
                disabled={!hasRawStyles}
                onClick={() => resetBlockStyles(selectedBlock.id)}
                aria-label={bn ? 'সব স্টাইল রিসেট করুন' : 'Reset Styles'}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <RotateCcw className="h-3 w-3" />
                <span>{bn ? 'রিসেট' : 'Reset'}</span>
            </button>
        </div>
    );

    const Wrapper = embedded ? 'div' : 'aside';

    return (
        <Wrapper
            style={!embedded && width ? { width: `${width}px` } : undefined}
            className={
                embedded
                    ? 'flex-1 flex flex-col min-h-0 bg-white select-none overflow-hidden'
                    : 'w-80 sm:w-88 shrink-0 bg-white border-l border-gray-200 flex flex-col h-[calc(100vh-4rem)] select-none transition-[width] duration-75'
            }
        >
            {/* Inspector Header (shown only when standalone, not embedded in LeftSidebar) */}
            {!embedded && (
                <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/70">
                    <div>
                        <div className="flex items-center space-x-1.5">
                            <span className="text-xs font-bold text-gray-900 truncate max-w-[180px]">
                                {blockLabel(selectedBlock.type, def?.name || selectedBlock.type, bn)}
                            </span>
                            <span className="text-[10px] font-mono text-gray-400">
                                #{selectedBlock.id.slice(-4)}
                            </span>
                        </div>
                        <span className="text-[11px] text-gray-500 block">
                            {def?.category ? categoryLabel(def.category, bn) : (bn ? 'ব্লকের বৈশিষ্ট্য' : 'Block Properties')}
                        </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                        <button
                            type="button"
                            onClick={() => setShowPageSettings(true)}
                            className="px-2 py-1 rounded-md text-[11px] font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 flex items-center space-x-1 transition-colors"
                            title={bn ? 'পেজ সেটিংস' : 'Page Settings'}
                        >
                            <Palette className="w-3.5 h-3.5" />
                            <span>{bn ? 'পেজ সেটিংস' : 'Page Settings'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedBlockId(null)}
                            className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-200/50"
                            title={bn ? 'ইন্সপেক্টর বন্ধ করুন' : 'Close Inspector'} aria-label={bn ? 'ইন্সপেক্টর বন্ধ করুন' : 'Close Inspector'}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Elementor-Style 3-Tab Header: Content | Style | Advanced */}
            <div role="tablist" aria-label={bn ? 'ব্লক সেটিংস' : 'Block settings'} onKeyDown={navigateTabs} className="grid shrink-0 grid-cols-3 border-b border-slate-200 bg-white">
                <button
                    type="button"
                    role="tab"
                    id={`${tabId}-content`}
                    aria-controls={`${tabId}-panel`}
                    tabIndex={activeTab === 'content' ? 0 : -1}
                    aria-selected={activeTab === 'content'}
                    onClick={() => setActiveTab('content')}
                    className={`py-2.5 text-[11px] font-bold border-b-2 flex flex-col items-center justify-center gap-1 transition ${
                        activeTab === 'content'
                            ? 'border-slate-900 bg-white text-slate-900'
                            : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/60'
                    }`}
                >
                    <AlignLeft className="w-3.5 h-3.5" />
                    <span>{bn ? 'কনটেন্ট' : 'Content'}</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    id={`${tabId}-style`}
                    aria-controls={`${tabId}-panel`}
                    tabIndex={activeTab === 'style' ? 0 : -1}
                    aria-selected={activeTab === 'style'}
                    onClick={() => setActiveTab('style')}
                    className={`py-2.5 text-[11px] font-bold border-b-2 flex flex-col items-center justify-center gap-1 transition ${
                        activeTab === 'style'
                            ? 'border-slate-900 bg-white text-slate-900'
                            : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/60'
                    }`}
                >
                    <Palette className="w-3.5 h-3.5" />
                    <span>{bn ? 'স্টাইল' : 'Style'}</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    id={`${tabId}-advanced`}
                    aria-controls={`${tabId}-panel`}
                    tabIndex={activeTab === 'advanced' ? 0 : -1}
                    aria-selected={activeTab === 'advanced'}
                    onClick={() => setActiveTab('advanced')}
                    className={`py-2.5 text-[11px] font-bold border-b-2 flex flex-col items-center justify-center gap-1 transition ${
                        activeTab === 'advanced'
                            ? 'border-slate-900 bg-white text-slate-900'
                            : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/60'
                    }`}
                >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{bn ? 'অ্যাডভান্সড' : 'Advanced'}</span>
                </button>
            </div>

            {/* Inspector Body */}
            <div className="lc-panel-scroll flex-1 space-y-3 overflow-y-auto bg-white p-3" role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${activeTab}`}>
                {activeTab === 'content' && (
                    <div className="space-y-3">
                        <ResponsiveDeviceBar viewport={viewport} onChange={setViewport} label={bn ? 'প্রিভিউ' : 'Preview'} />
                        <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-[11px] leading-relaxed text-slate-600">
                            {bn ? 'কনটেন্টে লেখা ও ছবি বদলান—সাধারণত সব ডিভাইসে একই থাকে। আলাদা ডিভাইসের রং, আকার ও spacing বদলাতে স্টাইল বা অ্যাডভান্সড ব্যবহার করুন। ডিভাইসের নাম দেখানো কনটেন্ট controls শুধু সেই view-তে প্রযোজ্য।' : 'Edit text and images in Content; they are usually shared across devices. Use Style or Advanced for device-specific colors, sizes and spacing. Content controls labeled with a device apply only to that view.'}
                        </p>
                        <ControlAccordion key={`${selectedBlock.id}-content`}>
                            {hasQuickContent(selectedBlock.type) ? (
                                <>
                                    <ControlSection title={bn ? 'সহজ কনটেন্ট' : 'Basic content'} defaultOpen>
                                        <QuickContentControls block={selectedBlock} onChange={handlePropChange} />
                                    </ControlSection>
                                    <ControlSection title={bn ? 'সব কনটেন্ট ও বিস্তারিত' : 'All controls'}>
                                        <BlockPropsForm block={selectedBlock} products={products} viewport={viewport} onChange={handlePropChange} />
                                    </ControlSection>
                                </>
                            ) : FLAT_CONTENT_BLOCKS.has(selectedBlock.type) ? (
                                <ControlSection title={bn ? 'কনটেন্ট' : 'Content'} defaultOpen>
                                    <BlockPropsForm block={selectedBlock} products={products} viewport={viewport} onChange={handlePropChange} />
                                </ControlSection>
                            ) : (
                                <BlockPropsForm block={selectedBlock} products={products} viewport={viewport} onChange={handlePropChange} />
                            )}
                        </ControlAccordion>
                    </div>
                )}

                {activeTab === 'style' && (
                    <div className="space-y-3">
                        <ResponsiveDeviceBar
                            viewport={viewport}
                            onChange={setViewport}
                            label={bn ? 'যার স্টাইল' : 'Style for'}
                        />
                        {styleClipboardBar}
                        {deviceTools}
                        <ControlAccordion key={`${selectedBlock.id}-style`}>
                            {selectedBlock.type === 'CodCheckoutBlock' && (
                                <CodCheckoutDesignSettings
                                    mode="styles"
                                    props={selectedBlock.props as unknown as CodCheckoutBlockProps}
                                    onChange={handlePropChange}
                                    onBatchChange={(updates) =>
                                        updateBlockProps(selectedBlock.id, updates as Record<string, unknown>)
                                    }
                                />
                            )}
                            <BlockStylesForm
                                key={selectedBlock.id}
                                styles={styles}
                                onChange={handleStyleChange}
                                onBatchChange={handleBatchStyleChange}
                            />
                            <ElementStylesPanel
                                key={`${selectedBlock.id}-${selectedBlock.type}`}
                                blockType={selectedBlock.type}
                                styles={rawStyles}
                                viewport={viewport}
                                onChange={handleElementStyleChange}
                                onBatchChange={handleElementBatchStyleChange}
                            />
                        </ControlAccordion>
                    </div>
                )}

                {activeTab === 'advanced' && (
                    <div className="space-y-3">
                        <ResponsiveDeviceBar
                            viewport={viewport}
                            onChange={setViewport}
                            label={bn ? 'যার লেআউট' : 'Layout for'}
                        />
                        {styleClipboardBar}
                        {deviceTools}
                        <ControlAccordion key={`${selectedBlock.id}-advanced`}>
                            <BlockAdvancedForm
                                key={selectedBlock.id}
                                styles={styles}
                                sourceStyles={rawStyles}
                                viewport={viewport}
                                onChange={handleStyleChange}
                                onBatchChange={handleBatchStyleChange}
                            />
                        </ControlAccordion>
                    </div>
                )}
            </div>
        </Wrapper>
    );
}

interface BlockPropsFormProps {
    block: Block;
    products: Array<{ id: number; title: string }>;
    viewport: ViewportMode;
    onChange: (key: string, value: unknown) => void;
}

function BlockPropsForm({ block, products, viewport, onChange }: BlockPropsFormProps) {
    const bn = useAdminLanguage() === 'bn';
    const props = block.props as Record<string, unknown>;

    switch (block.type) {
        case 'HeroBlock':
            return (
                <HeroBlockInspector
                    block={block}
                    props={props as unknown as HeroBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'ProductSelectorBlock':
            return (
                <ProductSelectorBlockInspector
                    props={props as unknown as ProductSelectorBlockProps}
                    products={products}
                    onChange={onChange}
                />
            );

        case 'ProductsBlock':
            return (
                <ProductsBlockInspector
                    props={props as unknown as ProductsBlockProps}
                    products={products}
                    onChange={onChange}
                />
            );

        case 'CodCheckoutBlock':
            return (
                <CodCheckoutBlockInspector
                    props={props as unknown as CodCheckoutBlockProps}
                    products={products}
                    onChange={onChange}
                />
            );

        case 'BenefitsGridBlock':
            return (
                <BenefitsGridBlockInspector
                    block={block}
                    props={props as unknown as BenefitsGridBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'ReviewsBlock':
            return (
                <ReviewsBlockInspector
                    block={block}
                    props={props as unknown as ReviewsBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'VideoBlock':
            return (
                <VideoBlockInspector
                    block={block}
                    props={props as unknown as VideoBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'FaqBlock':
            return (
                <FaqBlockInspector
                    block={block}
                    props={props as unknown as FaqBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'AccordionBlock':
            return (
                <AccordionBlockInspector
                    block={block}
                    props={props as unknown as AccordionBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'CountdownTimerBlock':
            return (
                <CountdownTimerBlockInspector
                    block={block}
                    props={props as unknown as CountdownTimerBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'StickyBarBlock':
            return (
                <StickyBarBlockInspector
                    block={block}
                    props={props as unknown as StickyBarBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'HtmlBlock':
            return (
                <HtmlBlockInspector
                    block={block}
                    props={props as unknown as HtmlBlockProps}
                    viewport={viewport}
                    products={products}
                    onChange={onChange}
                />
            );

        case 'ContainerBlock':
            return (
                <ContainerBlockInspector
                    block={block}
                    props={props as unknown as ContainerBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'HeadingBlock':
            return (
                <HeadingBlockInspector
                    block={block}
                    props={props as unknown as HeadingBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'TextBlock':
            return (
                <TextBlockInspector
                    block={block}
                    props={props as unknown as TextBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'DeliveryReturnPolicyBlock':
            return <DeliveryReturnPolicyInspector props={props as unknown as DeliveryReturnPolicyBlockProps} onChange={onChange} />;
        case 'ImageGalleryBlock':
            return <ImageGalleryInspector props={props as unknown as ImageGalleryBlockProps} onChange={onChange} />;
        case 'FooterBlock':
            return <FooterInspector props={props as unknown as FooterBlockProps} onChange={onChange} />;
        case 'BusinessContactBlock':
            return <BusinessContactInspector props={props as unknown as BusinessContactBlockProps} onChange={onChange} />;

        case 'SizeGuideBlock':
            return <SizeGuideInspector props={props as unknown as SizeGuideBlockProps} onChange={onChange} />;

        case 'ProductSpecificationsBlock':
            return <ProductSpecificationsInspector props={props as unknown as ProductSpecificationsBlockProps} onChange={onChange} />;

        case 'DeliveryPaymentBlock':
            return <DeliveryPaymentInspector props={props as unknown as DeliveryPaymentBlockProps} onChange={onChange} />;

        case 'ImageTextBlock':
            return <ImageTextBlockInspector block={block} props={props as unknown as ImageTextBlockProps} viewport={viewport} onChange={onChange} />;

        case 'ImageBlock':
            return (
                <ImageBlockInspector
                    block={block}
                    props={props as unknown as ImageBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'ButtonBlock':
            return (
                <ButtonBlockInspector
                    block={block}
                    props={props as unknown as ButtonBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'IconListBlock':
            return (
                <IconListBlockInspector
                    block={block}
                    props={props as unknown as IconListBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'ImageCarouselBlock':
            return (
                <ImageCarouselBlockInspector
                    block={block}
                    props={props as unknown as ImageCarouselBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'GridBlock':
            return (
                <GridBlockInspector
                    block={block}
                    props={props as unknown as GridBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'ScreenshotReviewCarouselBlock':
            return <ScreenshotReviewInspector props={props as unknown as ScreenshotReviewCarouselBlockProps} onChange={onChange} />;

        case 'TestimonialBlock':
            return (
                <TestimonialBlockInspector
                    block={block}
                    props={props as unknown as TestimonialBlockProps}
                    viewport={viewport}
                    onChange={onChange}
                />
            );

        case 'PriceBoxBlock':
            return (
                <PriceBoxBlockInspector
                    props={props as unknown as PriceBoxBlockProps}
                    onChange={onChange}
                />
            );

        case 'FeatureBadgeListBlock':
            return (
                <FeatureBadgeListBlockInspector
                    props={props as unknown as FeatureBadgeListBlockProps}
                    onChange={onChange}
                />
            );

        case 'ComparisonTableBlock':
            return (
                <ComparisonTableBlockInspector
                    props={props as unknown as ComparisonTableBlockProps}
                    onChange={onChange}
                />
            );

        case 'AnnouncementBarBlock':
            return (
                <AnnouncementBarBlockInspector
                    props={props as unknown as AnnouncementBarBlockProps}
                    onChange={onChange}
                />
            );

        case 'DividerBlock':
            return (
                <DividerBlockInspector
                    props={props as unknown as DividerBlockProps}
                    onChange={onChange}
                />
            );

        case 'StepsTimelineBlock':
            return (
                <StepsTimelineBlockInspector
                    props={props as unknown as StepsTimelineBlockProps}
                    onChange={onChange}
                />
            );

        case 'GuaranteeBannerBlock':
            return (
                <GuaranteeBannerBlockInspector
                    props={props as unknown as GuaranteeBannerBlockProps}
                    onChange={onChange}
                />
            );

        case 'WhatsAppCallCtaBlock':
            return (
                <WhatsAppCallCtaBlockInspector
                    props={props as unknown as WhatsAppCallCtaBlockProps}
                    onChange={onChange}
                />
            );

        case 'StatsCounterBlock':
            return (
                <StatsCounterBlockInspector
                    props={props as unknown as StatsCounterBlockProps}
                    onChange={onChange}
                />
            );

        case 'BeforeAfterBlock':
            return (
                <BeforeAfterBlockInspector
                    props={props as unknown as BeforeAfterBlockProps}
                    onChange={onChange}
                />
            );

        case 'OfferBundleBlock':
            return (
                <OfferBundleBlockInspector
                    props={props as unknown as OfferBundleBlockProps}
                    onChange={onChange}
                />
            );

        case 'FloatingChatBlock':
            return (
                <FloatingChatBlockInspector
                    props={props as unknown as FloatingChatBlockProps}
                    onChange={onChange}
                />
            );

        default:
            return <div className="text-xs text-gray-400">{bn ? 'এই Block-এর কোনো properties নেই।' : 'No properties for this block.'}</div>;
    }
}
