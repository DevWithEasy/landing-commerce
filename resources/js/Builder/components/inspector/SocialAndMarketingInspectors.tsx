import { useInspectorLabels } from './inspectorLabels';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import {
    Clock,
    Code,
    Eye,
    Palette,
    Plus,
    Quote,
    Star,
    Trash2,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { HtmlVisualEditor } from './HtmlVisualEditor';
import { findBlockInTree, useBuilderStore } from '../../stores/useBuilderStore';
import { createTestimonialItem, resolveTestimonialItems } from '../../blocks/testimonialItems';
import { CodeEditor } from '../CodeEditor';
import { MediaField } from '../MediaPickerModal';
import { CtaDestinationControl } from '../CtaDestinationControl';
import {
    ColorControl,
    ControlGrid,
    ControlSection,
    NumberUnitControl,
    SelectControl,
    SettingsNotice,
    SliderControl,
    TextControl,
    TextareaControl,
    ToggleControl,
} from '../controls';
import type { BlockInspectorProps } from './LayoutAndBasicInspectors';
import type {
    CountdownTimerBlockProps,
    HtmlBlockProps,
    ReviewItem,
    ReviewsBlockProps,
    StickyBarBlockProps,
    TestimonialBlockProps,
    TestimonialItem,
} from '@/types';

export function ReviewsBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<ReviewsBlockProps>) {
    const { t } = useInspectorLabels();
    const items = p.items || [];

    const handleUpdateReview = (index: number, key: keyof ReviewItem, val: unknown) => {
        const next = [...items];
        next[index] = { ...next[index], [key]: val };
        onChange('items', next);
    };

    const handleAddReview = () => {
        onChange('items', [
            ...items,
            {
                id: String(Date.now()),
                authorName: 'Customer Name',
                location: 'Dhaka',
                rating: 5,
                comment: 'Very pleased with my purchase!',
                verifiedPurchase: true,
            },
        ]);
    };

    const handleRemoveReview = (index: number) => {
        onChange(
            'items',
            items.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("Design")} icon={Palette}>
                <SelectControl
                    label={t("Design Variant")}
                    value={(p.designVariant as string) || ''}
                    options={[
                        { label: t("Default (Classic)"), value: '' },
                        { label: t("Verified Cards"), value: 'verified-cards' },
                        { label: t("Quote Wall"), value: 'quote-wall' },
                        { label: t("Compact Strip"), value: 'compact-strip' },
                    ]}
                    onChange={(value) => onChange('designVariant', value as ReviewsBlockProps['designVariant'])}
                />
            </ControlSection>

            <ControlSection title={t("Reviews Header")} icon={Star} defaultOpen>
                <TextControl
                    label={t("Section Title")}
                    value={p.title || ''}
                    placeholder={t("Verified Customer Reviews")}
                    onChange={(value) => onChange('title', value)}
                />
            </ControlSection>

            <ControlSection title="Star Rating Design" icon={Palette} defaultOpen>
                <ControlGrid>
                    <ColorControl
                        label={t("Star Color")}
                        value={p.starColor || ''}
                        fallback="#f59e0b"
                        onChange={(value) => onChange('starColor', value)}
                    />
                    <ColorControl
                        label={t("Empty Star")}
                        value={p.starEmptyColor || ''}
                        fallback="#d1d5db"
                        onChange={(value) => onChange('starEmptyColor', value)}
                    />
                    <NumberUnitControl
                        label={t("Star Size")}
                        value={p.starSize ?? '16px'}
                        unit="px"
                        min={8}
                        max={48}
                        onChange={(value) => onChange('starSize', value)}
                    />
                    <SelectControl
                        label={t("Star Style")}
                        value={p.starStyle ?? 'filled'}
                        options={[
                            { label: t("Filled"), value: 'filled' },
                            { label: t("Outline"), value: 'outline' },
                        ]}
                        onChange={(value) => onChange('starStyle', value)}
                    />
                </ControlGrid>
                <ToggleControl
                    label={t("Show Star Icons")}
                    checked={p.showStars !== false}
                    onChange={(checked) => onChange('showStars', checked)}
                />
                <ToggleControl
                    label={t("Show Rating Summary")}
                    checked={p.showRatingSummary !== false}
                    onChange={(checked) => onChange('showRatingSummary', checked)}
                />
                <TextControl
                    label={t("Summary Text")}
                    value={p.ratingSummaryText || ''}
                    placeholder="4.9/5 from verified buyers"
                    onChange={(value) => onChange('ratingSummaryText', value)}
                />
                <ColorControl
                    label={t("Summary Color")}
                    value={p.ratingSummaryColor || ''}
                    fallback="#334155"
                    onChange={(value) => onChange('ratingSummaryColor', value)}
                />
            </ControlSection>

            <ControlSection
                title={`${t('Reviews')} (${items.length})`}
                icon={Star}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddReview}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{t('Add')}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((rev, idx) => (
                        <div
                            key={rev.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {t('Review')} #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveReview(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove review")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <ControlGrid>
                                <TextControl
                                    value={rev.authorName}
                                    placeholder={t("Name")}
                                    onChange={(value) =>
                                        handleUpdateReview(idx, 'authorName', value)
                                    }
                                />
                                <TextControl
                                    value={rev.location || ''}
                                    placeholder={t("City/District")}
                                    onChange={(value) =>
                                        handleUpdateReview(idx, 'location', value)
                                    }
                                />
                            </ControlGrid>
                            <TextareaControl
                                rows={2}
                                value={rev.comment}
                                placeholder={t("Review comment")}
                                onChange={(value) => handleUpdateReview(idx, 'comment', value)}
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}

export function TestimonialBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<TestimonialBlockProps>) {
    const { t } = useInspectorLabels();
    const items = resolveTestimonialItems(p);

    const writeItems = (nextItems: TestimonialItem[]) => {
        onChange('items', nextItems);
    };

    const handleUpdateItem = (index: number, key: keyof TestimonialItem, value: unknown) => {
        const next = items.map((item, itemIndex) =>
            itemIndex === index ? { ...item, [key]: value } : item
        );
        writeItems(next);
    };

    const handleAddItem = () => {
        writeItems([...items, createTestimonialItem()]);
    };

    const handleRemoveItem = (index: number) => {
        if (items.length <= 1) {
            return;
        }
        writeItems(items.filter((_, itemIndex) => itemIndex !== index));
    };

    return (
        <div className="space-y-2">
            <ControlSection
                title={`${t('Testimonials')} (${items.length})`}
                icon={Quote}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddItem}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{t('Add')}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((item, index) => (
                        <div
                            key={item.id || index}
                            className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/60 p-2.5"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {t('Testimonial')} #{index + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveItem(index)}
                                    disabled={items.length <= 1}
                                    className="text-gray-400 transition hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                                    title={
                                        items.length <= 1
                                            ? t('At least one testimonial is required')
                                            : t('Remove testimonial')
                                    }
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>

                            <TextareaControl
                                label={t("Quote")}
                                value={item.quote || ''}
                                placeholder={t("Share what the customer said...")}
                                rows={3}
                                onChange={(value) => handleUpdateItem(index, 'quote', value)}
                            />

                            <ControlGrid>
                                <TextControl
                                    label={t("Author Name")}
                                    value={item.authorName || ''}
                                    onChange={(value) =>
                                        handleUpdateItem(index, 'authorName', value)
                                    }
                                />
                                <TextControl
                                    label={t("Role / Label")}
                                    value={item.authorRole || ''}
                                    placeholder={t("Verified Customer")}
                                    onChange={(value) =>
                                        handleUpdateItem(index, 'authorRole', value)
                                    }
                                />
                                <TextControl
                                    label={t("Location")}
                                    value={item.location || ''}
                                    placeholder="Dhaka"
                                    onChange={(value) =>
                                        handleUpdateItem(index, 'location', value)
                                    }
                                />
                                <SelectControl
                                    label={t("Rating")}
                                    value={String(item.rating ?? 5)}
                                    options={[5, 4, 3, 2, 1].map((value) => ({
                                        label: `${value} ${t(value === 1 ? 'Star' : 'Stars')}`,
                                        value: String(value),
                                    }))}
                                    onChange={(value) =>
                                        handleUpdateItem(index, 'rating', Number(value))
                                    }
                                />
                            </ControlGrid>

                            <MediaField
                                label={t("Avatar")}
                                value={item.avatarUrl || ''}
                                onChange={(value) => handleUpdateItem(index, 'avatarUrl', value)}
                                placeholder="https://example.com/avatar.jpg"
                                compact
                            />

                            <ToggleControl
                                label={t("Verified Purchase")}
                                checked={item.verifiedPurchase !== false}
                                onChange={(checked) =>
                                    handleUpdateItem(index, 'verifiedPurchase', checked)
                                }
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>

            <ControlSection title={t("Carousel Behavior")} icon={Zap} defaultOpen>
                <ControlGrid>
                    <ToggleControl
                        label={t("Auto Scroll")}
                        checked={p.autoplay !== false}
                        onChange={(checked) => onChange('autoplay', checked)}
                    />
                    <ToggleControl
                        label={t("Loop")}
                        checked={p.loop !== false}
                        onChange={(checked) => onChange('loop', checked)}
                    />
                    <ToggleControl
                        label={t("Arrows")}
                        checked={p.showArrows !== false}
                        onChange={(checked) => onChange('showArrows', checked)}
                    />
                    <ToggleControl
                        label={t("Dots")}
                        checked={p.showDots !== false}
                        onChange={(checked) => onChange('showDots', checked)}
                    />
                </ControlGrid>
                <SliderControl
                    label={t("Auto Scroll Interval (sec)")}
                    value={String(Math.round((p.autoplayInterval ?? 5000) / 1000))}
                    unit="s"
                    min={2}
                    max={15}
                    step={1}
                    onChange={(value) => {
                        const secs = Number.parseInt(value, 10) || 5;
                        onChange(
                            'autoplayInterval',
                            Math.min(15000, Math.max(2000, secs * 1000))
                        );
                    }}
                />
            </ControlSection>

            <ControlSection title={t("Testimonial Design")} icon={Palette}>
                <ControlGrid>
                    <SelectControl
                        label="Layout"
                        value={p.layout ?? 'card'}
                        options={[
                            { label: t('Card'), value: 'card' },
                            { label: t("Minimal"), value: 'minimal' },
                        ]}
                        onChange={(value) => onChange('layout', value)}
                    />
                    <SelectControl
                        label={t("Star Style")}
                        value={p.starStyle ?? 'filled'}
                        options={[
                            { label: t("Filled"), value: 'filled' },
                            { label: t("Outline"), value: 'outline' },
                        ]}
                        onChange={(value) => onChange('starStyle', value)}
                    />
                    <ColorControl
                        label="Accent Color"
                        value={p.accentColor || ''}
                        fallback="#059669"
                        onChange={(value) => onChange('accentColor', value)}
                    />
                    <ColorControl
                        label={t("Star Color")}
                        value={p.starColor || ''}
                        fallback="#059669"
                        onChange={(value) => onChange('starColor', value)}
                    />
                    <ColorControl
                        label="Card Background"
                        value={p.cardBgColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('cardBgColor', value)}
                    />
                    <ColorControl
                        label={t("Quote Color")}
                        value={p.quoteColor || ''}
                        fallback="#1e293b"
                        onChange={(value) => onChange('quoteColor', value)}
                    />
                    <ColorControl
                        label={t("Author Color")}
                        value={p.authorColor || ''}
                        fallback="#0f172a"
                        onChange={(value) => onChange('authorColor', value)}
                    />
                    <NumberUnitControl
                        label={t("Star Size")}
                        value={p.starSize ?? '16px'}
                        unit="px"
                        min={8}
                        max={48}
                        onChange={(value) => onChange('starSize', value)}
                    />
                    <NumberUnitControl
                        label={t("Quote Font Size")}
                        value={p.quoteFontSize ?? '20px'}
                        unit="px"
                        min={10}
                        max={60}
                        onChange={(value) => onChange('quoteFontSize', value)}
                    />
                    <NumberUnitControl
                        label={t("Avatar Size")}
                        value={p.avatarSize ?? '52px'}
                        unit="px"
                        min={24}
                        max={160}
                        onChange={(value) => onChange('avatarSize', value)}
                    />
                    <NumberUnitControl
                        label={t("Card Radius")}
                        value={p.cardRadius ?? '20px'}
                        unit="px"
                        min={0}
                        max={80}
                        onChange={(value) => onChange('cardRadius', value)}
                    />
                    <NumberUnitControl
                        label={t("Card Padding")}
                        value={p.cardPadding ?? '32px'}
                        unit="px"
                        min={0}
                        max={120}
                        onChange={(value) => onChange('cardPadding', value)}
                    />
                </ControlGrid>
                <ControlGrid>
                    <ToggleControl
                        label={t("Show Quote Icon")}
                        checked={p.showQuoteIcon !== false}
                        onChange={(checked) => onChange('showQuoteIcon', checked)}
                    />
                    <ToggleControl
                        label={t("Show Rating")}
                        checked={p.showRating !== false}
                        onChange={(checked) => onChange('showRating', checked)}
                    />
                </ControlGrid>
            </ControlSection>
        </div>
    );
}

const COUNTDOWN_THEME_PRESETS = [
    {
        name: 'Rose',
        accentColor: '#e11d48',
        sectionBgColor: '#fff1f2',
        boxBgColor: '#ffffff',
        boxTextColor: '#e11d48',
        labelColor: '#9f1239',
        borderColor: '#fecdd3',
    },
    {
        name: 'Emerald',
        accentColor: '#059669',
        sectionBgColor: '#ecfdf5',
        boxBgColor: '#ffffff',
        boxTextColor: '#059669',
        labelColor: '#065f46',
        borderColor: '#a7f3d0',
    },
    {
        name: 'Blue',
        accentColor: '#2563eb',
        sectionBgColor: '#eff6ff',
        boxBgColor: '#ffffff',
        boxTextColor: '#2563eb',
        labelColor: '#1e40af',
        borderColor: '#bfdbfe',
    },
    {
        name: 'Amber',
        accentColor: '#d97706',
        sectionBgColor: '#fffbeb',
        boxBgColor: '#ffffff',
        boxTextColor: '#d97706',
        labelColor: '#92400e',
        borderColor: '#fde68a',
    },
    {
        name: 'Dark',
        accentColor: '#38bdf8',
        sectionBgColor: '#0f172a',
        boxBgColor: '#1e293b',
        boxTextColor: '#38bdf8',
        labelColor: '#cbd5e1',
        borderColor: '#334155',
    },
] as const;

export function CountdownTimerBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<CountdownTimerBlockProps>) {
    const { t } = useInspectorLabels();
    const timerMode = p.timerMode === 'evergreen' ? 'evergreen' : 'fixed';

    return (
        <div className="space-y-2">
            <ControlSection title={t("Design")} icon={Clock} defaultOpen>
                <SelectControl
                    label={t("Variant")}
                    value={p.designVariant === 'clean-pill' || p.designVariant === 'flip-cards' || p.designVariant === 'dark-urgency' ? p.designVariant : ''}
                    options={[
                        { label: t("Original"), value: '' },
                        { label: t("Clean Pill"), value: 'clean-pill' },
                        { label: t("Flip Cards"), value: 'flip-cards' },
                        { label: t("Dark Urgency"), value: 'dark-urgency' },
                    ]}
                    onChange={(value) =>
                        onChange('designVariant', value === 'clean-pill' || value === 'flip-cards' || value === 'dark-urgency' ? value : undefined)
                    }
                />
            </ControlSection>
            <ControlSection title={t("Timer & Urgency")} icon={Clock} defaultOpen>
                <SelectControl
                    label={t("Timer Mode")}
                    value={timerMode}
                    options={[
                        { label: t("Fixed Target Date"), value: 'fixed' },
                        { label: t("Evergreen (Per Visitor)"), value: 'evergreen' },
                    ]}
                    onChange={(value) => onChange('timerMode', value)}
                />

                {timerMode === 'evergreen' ? (
                    <SliderControl
                        label={t("Duration (Minutes)")}
                        value={String(p.evergreenMinutes ?? 120)}
                        min={5}
                        max={1440}
                        step={5}
                        unit="m"
                        hint={t("Starts fresh for each visitor and remembers in their browser.")}
                        onChange={(value) =>
                            onChange('evergreenMinutes', Number.parseInt(value, 10) || 120)
                        }
                    />
                ) : (
                    <div>
                        <span className="mb-0.5 block text-[10px] font-semibold text-gray-600">
                            {t('Target End Date & Time')}
                        </span>
                        <input
                            type="datetime-local"
                            value={p.targetDate ? p.targetDate.slice(0, 16) : ''}
                            onChange={(e) => {
                                if (!e.target.value) {
                                    onChange('targetDate', '');
                                    return;
                                }
                                onChange('targetDate', new Date(e.target.value).toISOString());
                            }}
                            className="h-7 w-full rounded-md border border-gray-300 bg-white px-2 text-[11px] text-gray-800 outline-none transition focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                    </div>
                )}

                <ToggleControl
                    label={t("Show Days Column")}
                    checked={p.showDays !== false}
                    onChange={(checked) => onChange('showDays', checked)}
                />

                <TextControl
                    label={t("Headline")}
                    value={p.headline || ''}
                    placeholder={t("Limited Time Offer Ends In:")}
                    onChange={(value) => onChange('headline', value)}
                />

                <TextControl
                    label={t("Urgency Note")}
                    value={p.urgencyText || ''}
                    placeholder={t("Hurry! Only a few items left at this price.")}
                    onChange={(value) => onChange('urgencyText', value)}
                />

                <SelectControl
                    label={t("When Expired")}
                    value={p.expiryAction || 'show_message'}
                    options={[
                        { label: t("Show Expiry Message"), value: 'show_message' },
                        { label: t("Hide Timer Section"), value: 'hide' },
                    ]}
                    onChange={(value) => onChange('expiryAction', value)}
                />

                {p.expiryAction !== 'hide' && (
                    <TextControl
                        label={t("Expiration Message")}
                        value={p.expiryMessage || ''}
                        placeholder={t("Offer has expired.")}
                        onChange={(value) => onChange('expiryMessage', value)}
                    />
                )}
            </ControlSection>

            <ControlSection title={t("Unit Labels (EN / বাংলা)")} icon={Clock}>
                <div className="flex gap-1.5 mb-2">
                    <button
                        type="button"
                        onClick={() => {
                            onChange('daysLabel', 'দিন');
                            onChange('hoursLabel', 'ঘণ্টা');
                            onChange('minutesLabel', 'মিনিট');
                            onChange('secondsLabel', 'সেকেন্ড');
                        }}
                        className="flex-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                        বাংলা (দিন/ঘণ্টা)
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onChange('daysLabel', 'Days');
                            onChange('hoursLabel', 'Hours');
                            onChange('minutesLabel', 'Minutes');
                            onChange('secondsLabel', 'Seconds');
                        }}
                        className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                        {t("English (Days/Hrs)")}</button>
                </div>

                <ControlGrid>
                    <TextControl
                        label={t("Days")}
                        value={p.daysLabel || ''}
                        placeholder="Days"
                        onChange={(value) => onChange('daysLabel', value)}
                    />
                    <TextControl
                        label={t("Hours")}
                        value={p.hoursLabel || ''}
                        placeholder="Hours"
                        onChange={(value) => onChange('hoursLabel', value)}
                    />
                    <TextControl
                        label={t("Minutes")}
                        value={p.minutesLabel || ''}
                        placeholder="Minutes"
                        onChange={(value) => onChange('minutesLabel', value)}
                    />
                    <TextControl
                        label={t("Seconds")}
                        value={p.secondsLabel || ''}
                        placeholder="Seconds"
                        onChange={(value) => onChange('secondsLabel', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title={t('Theme & Colors')} icon={Palette}>
                <div className="flex flex-wrap gap-1.5 mb-2">
                    {COUNTDOWN_THEME_PRESETS.map((preset) => (
                        <button
                            key={preset.name}
                            type="button"
                            onClick={() => {
                                onChange('accentColor', preset.accentColor);
                                onChange('sectionBgColor', preset.sectionBgColor);
                                onChange('boxBgColor', preset.boxBgColor);
                                onChange('boxTextColor', preset.boxTextColor);
                                onChange('labelColor', preset.labelColor);
                                onChange('borderColor', preset.borderColor);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
                        >
                            <span
                                className="h-2.5 w-2.5 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.accentColor }}
                            />
                            <span>{preset.name}</span>
                        </button>
                    ))}
                </div>

                <ControlGrid>
                    <ColorControl
                        label="Accent Color"
                        value={p.accentColor || ''}
                        fallback="#e11d48"
                        onChange={(value) => onChange('accentColor', value)}
                    />
                    <ColorControl
                        label={t("Section Bg")}
                        value={p.sectionBgColor || ''}
                        fallback="#fff1f2"
                        onChange={(value) => onChange('sectionBgColor', value)}
                    />
                    <ColorControl
                        label={t("Box Bg")}
                        value={p.boxBgColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('boxBgColor', value)}
                    />
                    <ColorControl
                        label={t("Digit Color")}
                        value={p.boxTextColor || ''}
                        fallback="#e11d48"
                        onChange={(value) => onChange('boxTextColor', value)}
                    />
                    <ColorControl
                        label={t("Label Color")}
                        value={p.labelColor || ''}
                        fallback="#9f1239"
                        onChange={(value) => onChange('labelColor', value)}
                    />
                    <ColorControl
                        label="Border Color"
                        value={p.borderColor || ''}
                        fallback="#fecdd3"
                        onChange={(value) => onChange('borderColor', value)}
                    />
                </ControlGrid>
            </ControlSection>
        </div>
    );
}

export function StickyBarBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<StickyBarBlockProps>) {
    const bn = useAdminLanguage() === 'bn';
    return (
        <div className="space-y-2">
            <ControlSection title={bn ? 'স্টিকি বারের কনটেন্ট' : 'Sticky Bar Content'} icon={Zap} defaultOpen>
                <TextControl
                    label={bn ? 'বার্তার লেখা' : 'Message Text'}
                    value={p.message || ''}
                    placeholder="Special Offer — Order Now & Save 20%!"
                    onChange={(value) => onChange('message', value)}
                />

                <TextControl
                    label={bn ? 'বাটনের লেখা' : 'Button Text'}
                    value={p.buttonText || ''}
                    placeholder="Order Now"
                    onChange={(value) => onChange('buttonText', value)}
                />

                <CtaDestinationControl value={p.buttonTarget || ''} onChange={(value) => onChange('buttonTarget', value)} />

                <SelectControl
                    label={bn ? 'স্ক্রিনে অবস্থান' : 'Screen Placement'}
                    value={p.placement || 'bottom'}
                    options={[
                        { label: bn ? 'স্ক্রিনের নিচে' : 'Bottom of Screen', value: 'bottom' },
                        { label: bn ? 'স্ক্রিনের ওপরে' : 'Top of Screen', value: 'top' },
                    ]}
                    onChange={(value) => onChange('placement', value)}
                />
            </ControlSection>

            <ControlSection title={bn ? 'অফারের মূল্য অংশ (ঐচ্ছিক)' : 'Offer Price Strip (Optional)'} icon={Zap}>
                <ControlGrid>
                    <TextControl
                        label={bn ? 'বিক্রয় মূল্য' : 'Sale Price'}
                        value={p.priceText || ''}
                        placeholder="৳৩,৫০০"
                        onChange={(value) => onChange('priceText', value)}
                    />
                    <TextControl
                        label={bn ? 'আগের মূল্য' : 'Old Price'}
                        value={p.oldPriceText || ''}
                        placeholder="৳৪,৫০০"
                        onChange={(value) => onChange('oldPriceText', value)}
                    />
                </ControlGrid>
                <TextControl
                    label={bn ? 'ছাড়ের ব্যাজ' : 'Discount Badge'}
                    value={p.discountBadge || ''}
                    placeholder="২২% ছাড়"
                    onChange={(value) => onChange('discountBadge', value)}
                />
            </ControlSection>

            <ControlSection title={bn ? 'দ্রুত যোগাযোগের বাটন' : 'Quick Contact Button'} icon={Zap}>
                <SelectControl
                    label={bn ? 'দ্বিতীয় অ্যাকশন' : 'Secondary Action'}
                    value={p.secondaryActionType || 'none'}
                    options={[
                        { label: bn ? 'নেই' : 'None', value: 'none' },
                        { label: bn ? 'সরাসরি ফোন কল' : 'Direct Phone Call', value: 'call' },
                        { label: bn ? 'হোয়াটসঅ্যাপ চ্যাট' : 'WhatsApp Chat', value: 'whatsapp' },
                    ]}
                    onChange={(value) => onChange('secondaryActionType', value)}
                />

                {p.secondaryActionType && p.secondaryActionType !== 'none' && (
                    <div className="space-y-2">
                        <TextControl label={bn ? 'লেবেল (ডেস্কটপ)' : 'Label (Desktop)'} value={p.secondaryActionLabel || ''} placeholder={p.secondaryActionType === 'whatsapp' ? 'WhatsApp' : (bn ? 'কল করুন' : 'Call now')} onChange={(value) => onChange('secondaryActionLabel', value)} />
                        <CtaDestinationControl key={p.secondaryActionType} label={bn ? 'যোগাযোগের গন্তব্য' : 'Contact destination'} value={p.secondaryActionTarget || ''} emptyMeansCheckout={false} allowClear allowedModes={[p.secondaryActionType, 'custom']} onChange={(value) => onChange('secondaryActionTarget', value)} />
                        <p className="text-[11px] text-slate-600">{bn ? 'ধরন বদলালে আগের লিংক মুছে যায় না; প্রয়োজন হলে নতুন গন্তব্য Apply করুন।' : 'Changing the type does not remove the previous link; apply a new destination if needed.'}</p>
                    </div>
                )}
            </ControlSection>
        </div>
    );
}

export function HtmlBlockInspector({
    block,
    props: p,
    products = [],
    onChange,
}: BlockInspectorProps<HtmlBlockProps>) {
    const bn = useAdminLanguage() === 'bn';
    const [mode, setMode] = useState<'visual' | 'code'>('visual');
    const containerWidth = p.containerWidth === 'boxed' || p.containerWidth === 'full' ? p.containerWidth : 'contained';

    return (
        <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-700">
                        {bn ? 'কনটেইনার ও প্রস্থ (Container Width)' : 'Container & Width'}
                    </span>
                    <span className="text-[9px] font-medium text-slate-400">1280px</span>
                </div>
                <div
                    role="group"
                    aria-label={bn ? 'HTML ব্লক কনটেইনার প্রস্থ' : 'HTML container width'}
                    className="grid grid-cols-3 gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5"
                >
                    {(
                        [
                            { value: 'contained', label: bn ? 'সেন্টার' : 'Centered' },
                            { value: 'boxed', label: bn ? 'বক্সড' : 'Boxed' },
                            { value: 'full', label: bn ? 'ফুল ১০০%' : 'Full 100%' },
                        ] as const
                    ).map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            aria-pressed={containerWidth === opt.value}
                            onClick={() => onChange('containerWidth', opt.value)}
                            className={`rounded px-2 py-1 text-[10.5px] font-bold transition ${
                                containerWidth === opt.value
                                    ? 'bg-white text-primary-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
                <p className="mt-1 text-[9.5px] leading-snug text-slate-500">
                    {containerWidth === 'contained'
                        ? bn
                            ? 'ব্যাকগ্রাউন্ড ফুল-উইডথ থাকবে, কিন্তু ভেতরের লেখা ও কার্ড মাঝখানে (১২৮০px) সেন্টার হয়ে থাকবে।'
                            : 'Full-width background with inner content aligned to the centered 1280px container.'
                        : containerWidth === 'boxed'
                          ? bn
                              ? 'সম্পূর্ণ ডিজাইন (ব্যাকগ্রাউন্ডসহ) মাঝখানে ১২৮০px কনটেইনারের ভেতরে থাকবে।'
                              : 'Constrains the entire HTML block cleanly inside the centered 1280px container.'
                          : bn
                              ? 'ডিজাইনটি একদম দুই ধার (১০০% edge-to-edge) জুড়ে দেখাবে।'
                              : 'Spans 100% edge-to-edge across the full viewport width.'}
                </p>
            </div>

            <div
                role="group"
                aria-label={bn ? 'HTML ব্লক এডিটিং মোড' : 'HTML block editor mode'}
                className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
                <button
                    type="button"
                    aria-pressed={mode === 'visual'}
                    onClick={() => setMode('visual')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition ${
                        mode === 'visual'
                            ? 'bg-white text-primary-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{bn ? 'ভিজ্যুয়াল এডিটর' : 'Visual Editor'}</span>
                </button>
                <button
                    type="button"
                    aria-pressed={mode === 'code'}
                    onClick={() => setMode('code')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition ${
                        mode === 'code'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                    <Code className="h-3.5 w-3.5" />
                    <span>{bn ? 'কোড (HTML/CSS)' : 'HTML & CSS Code'}</span>
                </button>
            </div>

            {mode === 'visual' ? (
                <HtmlVisualEditor
                    key={block.id}
                    html={p.html || ''}
                    css={p.css || ''}
                    products={products}
                    onChangeHtml={(value) => onChange('html', value)}
                    onChangeCss={(value) => onChange('css', value)}
                    onChangeBoth={(patch) => {
                        const store = useBuilderStore.getState();
                        if (findBlockInTree(store.ast.blocks, block.id)) {
                            store.updateBlockProps(block.id, patch);
                            return;
                        }
                        if (patch.html !== undefined) onChange('html', patch.html);
                        if (patch.css !== undefined) onChange('css', patch.css);
                    }}
                />
            ) : (
                <>
                    <SettingsNotice>
                        {bn ? 'সঠিক HTML ও scoped CSS class লিখুন। লেখার সঙ্গে সঙ্গে canvas-এ প্রিভিউ দেখা যাবে।' : 'Write valid HTML markup and scoped CSS classes. The canvas previews changes live as you type.'}
                    </SettingsNotice>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <span className="flex items-center gap-1 text-[10.5px] font-bold text-gray-800">
                                <Code className="h-3.5 w-3.5 text-emerald-600" />
                                <span>{bn ? 'নিজস্ব HTML কোড' : 'Custom HTML Code'}</span>
                            </span>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[9.5px] text-gray-500">
                                &lt;html&gt;
                            </span>
                        </div>
                        <CodeEditor
                            key={`${block.id}-html`}
                            language="html"
                            value={p.html || ''}
                            onChange={(value) => onChange('html', value)}
                            ariaLabel={bn ? 'নিজস্ব HTML কোড' : 'Custom HTML code'}
                            placeholder={
                                "<div class='my-card'>\n  <h2>Special Title</h2>\n  <p>Your description...</p>\n</div>"
                            }
                        />
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <span className="text-[10.5px] font-bold text-gray-800">
                                {bn ? 'নিজস্ব Scoped CSS' : 'Custom Scoped CSS'}
                            </span>
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[9.5px] text-emerald-700">
                                &#123;css&#125;
                            </span>
                        </div>
                        <CodeEditor
                            key={`${block.id}-css`}
                            language="css"
                            value={p.css || ''}
                            onChange={(value) => onChange('css', value)}
                            ariaLabel={bn ? 'নিজস্ব scoped CSS' : 'Custom scoped CSS'}
                            placeholder={
                                '.my-card {\n  background: #ffffff;\n  border-radius: 12px;\n  padding: 20px;\n}'
                            }
                        />
                    </div>

                    <SettingsNotice tone="warning">
                        {bn ? 'নিরাপত্তার জন্য AST validator <script> ট্যাগ এবং inline event handler (onclick, onerror) ব্লক করে।' : 'For security, <script> tags and inline event handlers (onclick, onerror) are blocked by the AST validator.'}
                    </SettingsNotice>
                </>
            )}
        </div>
    );
}
