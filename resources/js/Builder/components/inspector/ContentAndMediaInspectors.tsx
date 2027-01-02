import { useInspectorLabels } from './inspectorLabels';
import {
    AlignLeft,
    ChevronDown,
    HelpCircle,
    Image as ImageIcon,
    Images,
    ListChecks,
    Palette,
    Plus,
    ShieldCheck,
    Sparkles,
    Trash2,
    Type,
    Video,
    Zap,
} from 'lucide-react';
import { BENEFIT_ICON_OPTIONS } from '../../blocks/BenefitsGridBlock';
import { DEVICE_LABELS } from '../../styleSystem';
import { MediaField, MediaLibraryAddButton } from '../MediaPickerModal';
import { CtaDestinationControl } from '../CtaDestinationControl';
import {
    AlignmentControl,
    ColorControl,
    ControlGrid,
    ControlSection,
    IconPickerControl,
    SelectControl,
    SliderControl,
    TextControl,
    TextareaControl,
    ToggleControl,
} from '../controls';
import type { BlockInspectorProps } from './LayoutAndBasicInspectors';
import type {
    AccordionBlockProps,
    AccordionItem,
    BenefitItem,
    BenefitsGridBlockProps,
    FaqBlockProps,
    FaqItem,
    HeroBlockProps,
    IconListBlockProps,
    IconListItem,
    ImageCarouselBlockProps,
    ImageCarouselItem,
    VideoBlockProps,
} from '@/types';

const HERO_BUTTON_SWATCHES = ['#16a34a', '#059669', '#2563eb', '#dc2626', '#0f172a'];

export function HeroBlockInspector({ props: p, onChange }: BlockInspectorProps<HeroBlockProps>) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-2">
            <ControlSection title={t("Design")} icon={Sparkles}>
                <SelectControl
                    label={t("Design Variant")}
                    value={(p.designVariant as string) || ''}
                    options={[
                        { label: t("Default (Classic)"), value: '' },
                        { label: t("Editorial Split"), value: 'editorial-split' },
                        { label: t("Spotlight Dark"), value: 'spotlight-dark' },
                        { label: t("Centered Minimal"), value: 'centered-minimal' },
                        { label: t("Immersive Banner"), value: 'immersive-banner' },
                    ]}
                    onChange={(value) => onChange('designVariant', value as HeroBlockProps['designVariant'])}
                />
                <TextControl
                    label={t("Eyebrow Text")}
                    value={p.eyebrowText || ''}
                    placeholder={t("e.g. আজকের বিশেষ অফার")}
                    onChange={(value) => onChange('eyebrowText', value)}
                />
            </ControlSection>

            <ControlSection title={t("Headline")} icon={Type} defaultOpen>
                <TextareaControl
                    label={t("Text Content")}
                    value={p.headline || ''}
                    rows={2}
                    placeholder={t("Main hero headline...")}
                    onChange={(value) => onChange('headline', value)}
                />

                <ControlGrid>
                    <ColorControl
                        label="Text Color"
                        value={p.headlineColor || ''}
                        fallback="#0f172a"
                        onChange={(value) => onChange('headlineColor', value)}
                    />
                    <SelectControl
                        label="Font Size"
                        value={p.headlineFontSize || ''}
                        options={[
                            { label: t("Default (Responsive)"), value: '' },
                            { label: t("Small (24px)"), value: '24px' },
                            { label: t("Medium (32px)"), value: '32px' },
                            { label: t("Large (40px)"), value: '40px' },
                            { label: t("Extra Large (48px)"), value: '48px' },
                            { label: t("Huge (56px)"), value: '56px' },
                            { label: t("Display (64px)"), value: '64px' },
                        ]}
                        onChange={(value) => onChange('headlineFontSize', value)}
                    />
                </ControlGrid>

                <SelectControl
                    label="Font Weight"
                    value={p.headlineFontWeight || ''}
                    options={[
                        { label: t("Default (Extrabold 800)"), value: '' },
                        { label: 'Semibold (600)', value: '600' },
                        { label: 'Bold (700)', value: '700' },
                        { label: 'Extra Bold (800)', value: '800' },
                        { label: 'Black (900)', value: '900' },
                    ]}
                    onChange={(value) => onChange('headlineFontWeight', value)}
                />

                {p.imagePosition !== 'background' && !['centered-minimal', 'immersive-banner'].includes(p.designVariant || '') && (
                    <AlignmentControl
                        label={t("Headline Alignment")}
                        value={p.headlineAlign || 'left'}
                        onChange={(value) => onChange('headlineAlign', value)}
                    />
                )}
            </ControlSection>

            <ControlSection title={t("Subheadline")} icon={AlignLeft}>
                <TextareaControl
                    label={t("Text Content")}
                    value={p.subheadline || ''}
                    rows={2}
                    placeholder={t("Supporting hero description...")}
                    onChange={(value) => onChange('subheadline', value)}
                />

                <ControlGrid>
                    <ColorControl
                        label="Text Color"
                        value={p.subheadlineColor || ''}
                        fallback="#475569"
                        onChange={(value) => onChange('subheadlineColor', value)}
                    />
                    <SelectControl
                        label="Font Size"
                        value={p.subheadlineFontSize || ''}
                        options={[
                            { label: t("Default (16-18px)"), value: '' },
                            { label: '14px', value: '14px' },
                            { label: '16px', value: '16px' },
                            { label: '18px', value: '18px' },
                            { label: '20px', value: '20px' },
                            { label: '22px', value: '22px' },
                        ]}
                        onChange={(value) => onChange('subheadlineFontSize', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title={t("Badge Tag")} icon={Sparkles}>
                <TextControl
                    label={t("Badge Text")}
                    value={p.badgeText || ''}
                    placeholder={t("e.g. Limited Stock Offer")}
                    onChange={(value) => onChange('badgeText', value)}
                />

                <ControlGrid>
                    <ColorControl
                        label="Text Color"
                        value={p.badgeTextColor || ''}
                        fallback="#1e40af"
                        onChange={(value) => onChange('badgeTextColor', value)}
                    />
                    <ColorControl
                        label="Background"
                        value={p.badgeBgColor || ''}
                        fallback="#dbeafe"
                        onChange={(value) => onChange('badgeBgColor', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title={t("CTA Button")} icon={Zap} defaultOpen>
                <ControlGrid>
                    <TextControl
                        label={t("Button Text")}
                        value={p.ctaText || ''}
                        placeholder={t("Order Now")}
                        onChange={(value) => onChange('ctaText', value)}
                    />
                    <SelectControl
                        label="Button Size"
                        value={p.buttonSize || 'lg'}
                        options={[
                            { label: t("Small"), value: 'sm' },
                            { label: t("Medium"), value: 'md' },
                            { label: t("Large"), value: 'lg' },
                            { label: t("Extra Large"), value: 'xl' },
                        ]}
                        onChange={(value) => onChange('buttonSize', value)}
                    />
                    <SelectControl
                        label="Button Width"
                        value={p.buttonWidth || 'auto'}
                        options={[
                            { label: t("Auto (Fit)"), value: 'auto' },
                            { label: 'Full Width', value: 'full' },
                        ]}
                        onChange={(value) => onChange('buttonWidth', value)}
                    />
                    <ColorControl
                        label="Background"
                        value={p.buttonBgColor || ''}
                        fallback="#16a34a"
                        presets={HERO_BUTTON_SWATCHES}
                        onChange={(value) => onChange('buttonBgColor', value)}
                    />
                    <ColorControl
                        label="Text Color"
                        value={p.buttonTextColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('buttonTextColor', value)}
                    />
                </ControlGrid>

                <CtaDestinationControl value={p.ctaTarget || ''} onChange={(value) => onChange('ctaTarget', value)} />

                <SelectControl
                    label="Corner Radius"
                    value={p.buttonBorderRadius || '12px'}
                    options={[
                        { label: t("Square (0px)"), value: '0px' },
                        { label: t("Small (6px)"), value: '6px' },
                        { label: t("Rounded (12px)"), value: '12px' },
                        { label: t("Large (16px)"), value: '16px' },
                        { label: t("Pill (9999px)"), value: '9999px' },
                    ]}
                    onChange={(value) => onChange('buttonBorderRadius', value)}
                />

                <ToggleControl
                    label={t("Pulse Animation")}
                    checked={Boolean(p.buttonPulseAnimation)}
                    onChange={(checked) => onChange('buttonPulseAnimation', checked)}
                />

                <div className="pt-2 border-t border-slate-100 space-y-2">
                    <ControlGrid>
                        <TextControl
                            label={t("Secondary Button")}
                            value={p.secondaryCtaText || ''}
                            placeholder={t("Watch video")}
                            onChange={(value) => onChange('secondaryCtaText', value)}
                        />
                    </ControlGrid>
                    {p.secondaryCtaText && <CtaDestinationControl label={t('Secondary button destination')} value={p.secondaryCtaTarget || '#'} emptyMeansCheckout={false} onChange={(value) => onChange('secondaryCtaTarget', value)} />}
                    {p.secondaryCtaText && (
                        <SelectControl
                            label={t("Secondary Style")}
                            value={p.secondaryCtaStyle || 'outline'}
                            options={[
                                { label: t("Outline"), value: 'outline' },
                                { label: t("Soft Fill"), value: 'soft' },
                                { label: t("Ghost (Minimal)"), value: 'ghost' },
                            ]}
                            onChange={(value) => onChange('secondaryCtaStyle', value)}
                        />
                    )}
                </div>

                <TextControl
                    label={t("Trust Micro-Note (Under CTA)")}
                    value={p.trustNote || ''}
                    placeholder={t("Free delivery • Pay on delivery")}
                    onChange={(value) => onChange('trustNote', value)}
                />
            </ControlSection>

            <ControlSection title={t("Showcase Image")} icon={ImageIcon} defaultOpen>
                <MediaField
                    label={t("Image")}
                    value={p.imageUrl || ''}
                    onChange={(value) => onChange('imageUrl', value)}
                    placeholder="https://..."
                    hint={t("Choose an uploaded image or paste a URL.")}
                />

                <SelectControl
                    label={t("Image Position")}
                    value={p.imagePosition || 'right'}
                    options={[
                        { label: t("Right Side"), value: 'right' },
                        { label: t("Left Side"), value: 'left' },
                        { label: t("Background Overlay"), value: 'background' },
                    ]}
                    onChange={(value) => onChange('imagePosition', value)}
                />

                {p.imagePosition === 'background' ? (
                    <SliderControl
                        label={t("Overlay Darkness")}
                        value={String(p.overlayOpacity ?? 75)}
                        min={20}
                        max={95}
                        step={5}
                        unit="%"
                        onChange={(value) =>
                            onChange('overlayOpacity', Number.parseInt(value, 10) || 75)
                        }
                    />
                ) : (
                    !p.imageUrl && (
                        <ToggleControl
                            label={t("Show Split Image Placeholder")}
                            checked={Boolean(p.showImagePlaceholder)}
                            onChange={(checked) => onChange('showImagePlaceholder', checked)}
                        />
                    )
                )}
            </ControlSection>
        </div>
    );
}

export function BenefitsGridBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<BenefitsGridBlockProps>) {
    const { bn, t } = useInspectorLabels();
    const items = p.items || [];

    const handleUpdateItem = (index: number, key: keyof BenefitItem, val: string) => {
        const next = [...items];
        next[index] = { ...next[index], [key]: val };
        onChange('items', next);
    };

    const handleAddItem = () => {
        onChange('items', [
            ...items,
            {
                id: String(Date.now()),
                title: 'New Benefit',
                description: 'Benefit detail explanation.',
            },
        ]);
    };

    const handleRemoveItem = (index: number) => {
        onChange(
            'items',
            items.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("Design")} icon={ShieldCheck} defaultOpen>
                <SelectControl
                    label={t("Variant")}
                    value={p.designVariant === 'bento-soft' || p.designVariant === 'accent-top' || p.designVariant === 'glass' ? p.designVariant : ''}
                    options={[
                        { label: t("Original"), value: '' },
                        { label: t("Bento Soft"), value: 'bento-soft' },
                        { label: t("Accent Top"), value: 'accent-top' },
                        { label: t("Glass"), value: 'glass' },
                    ]}
                    onChange={(value) =>
                        onChange('designVariant', value === 'bento-soft' || value === 'accent-top' || value === 'glass' ? value : undefined)
                    }
                />
            </ControlSection>
            <ControlSection title={t("Grid Settings")} icon={ShieldCheck} defaultOpen>
                <TextControl
                    label={t("Section Title")}
                    value={p.title || ''}
                    placeholder={t("Why Choose Us?")}
                    onChange={(value) => onChange('title', value)}
                />
                <ControlGrid>
                    <SelectControl
                        label={t("Columns")}
                        value={String(p.columns || 3)}
                        options={[
                            { label: '2 Columns', value: '2' },
                            { label: '3 Columns', value: '3' },
                            { label: '4 Columns', value: '4' },
                        ]}
                        onChange={(value) => onChange('columns', Number(value))}
                    />
                    <SelectControl
                        label={t("Card Layout")}
                        value={p.layout || 'centered'}
                        options={[
                            { label: t("Centered Card"), value: 'centered' },
                            { label: t("Icon Left (Horizontal)"), value: 'icon-left' },
                            { label: t("Minimal (Borderless)"), value: 'minimal' },
                        ]}
                        onChange={(value) => onChange('layout', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title={t("Theme & Card Colors")} icon={Palette}>
                <div className="flex flex-wrap gap-1.5 mb-2">
                    {[
                        {
                            name: 'Light',
                            sectionTitleColor: '#0f172a',
                            cardBgColor: '#ffffff',
                            cardBorderColor: '#f1f5f9',
                            iconBgColor: '#eff6ff',
                            iconColor: '#2563eb',
                            titleColor: '#0f172a',
                            textColor: '#475569',
                        },
                        {
                            name: 'Emerald',
                            sectionTitleColor: '#064e3b',
                            cardBgColor: '#ffffff',
                            cardBorderColor: '#d1fae5',
                            iconBgColor: '#ecfdf5',
                            iconColor: '#059669',
                            titleColor: '#0f172a',
                            textColor: '#475569',
                        },
                        {
                            name: 'Dark',
                            sectionTitleColor: '#f8fafc',
                            cardBgColor: '#1e293b',
                            cardBorderColor: '#334155',
                            iconBgColor: '#0f172a',
                            iconColor: '#38bdf8',
                            titleColor: '#f8fafc',
                            textColor: '#cbd5e1',
                        },
                    ].map((preset) => (
                        <button
                            key={preset.name}
                            type="button"
                            onClick={() => {
                                onChange('sectionTitleColor', preset.sectionTitleColor);
                                onChange('cardBgColor', preset.cardBgColor);
                                onChange('cardBorderColor', preset.cardBorderColor);
                                onChange('iconBgColor', preset.iconBgColor);
                                onChange('iconColor', preset.iconColor);
                                onChange('titleColor', preset.titleColor);
                                onChange('textColor', preset.textColor);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
                        >
                            <span
                                className="h-2.5 w-2.5 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.iconColor }}
                            />
                            <span>{preset.name}</span>
                        </button>
                    ))}
                </div>
                <ControlGrid>
                    <ColorControl
                        label={t("Section Title")}
                        value={p.sectionTitleColor || ''}
                        fallback="#0f172a"
                        onChange={(value) => onChange('sectionTitleColor', value)}
                    />
                    <ColorControl
                        label={t("Card Bg")}
                        value={p.cardBgColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('cardBgColor', value)}
                    />
                    <ColorControl
                        label={t("Card Border")}
                        value={p.cardBorderColor || ''}
                        fallback="#f1f5f9"
                        onChange={(value) => onChange('cardBorderColor', value)}
                    />
                    <ColorControl
                        label={t("Icon Bg")}
                        value={p.iconBgColor || ''}
                        fallback="#eff6ff"
                        onChange={(value) => onChange('iconBgColor', value)}
                    />
                    <ColorControl
                        label={t("Icon Color")}
                        value={p.iconColor || ''}
                        fallback="#2563eb"
                        onChange={(value) => onChange('iconColor', value)}
                    />
                    <ColorControl
                        label={t("Card Title")}
                        value={p.titleColor || ''}
                        fallback="#0f172a"
                        onChange={(value) => onChange('titleColor', value)}
                    />
                    <ColorControl
                        label={t("Card Text")}
                        value={p.textColor || ''}
                        fallback="#475569"
                        onChange={(value) => onChange('textColor', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection
                title={bn ? `সুবিধার কার্ড (${items.length})` : `Benefit Cards (${items.length})`}
                icon={Sparkles}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddItem}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((item, idx) => (
                        <div
                            key={item.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {t('Card')} #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveItem(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove card")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <IconPickerControl
                                label={t("Icon")}
                                value={item.icon || 'Sparkles'}
                                options={BENEFIT_ICON_OPTIONS.map((name) => ({
                                    label: name,
                                    value: name,
                                }))}
                                onChange={(value) => handleUpdateItem(idx, 'icon', value)}
                                compact
                            />
                            <TextControl
                                value={item.title}
                                placeholder={t("Title")}
                                onChange={(value) => handleUpdateItem(idx, 'title', value)}
                            />
                            <TextareaControl
                                rows={2}
                                value={item.description}
                                placeholder={t("Description")}
                                onChange={(value) => handleUpdateItem(idx, 'description', value)}
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}

export function IconListBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<IconListBlockProps>) {
    const { bn, t } = useInspectorLabels();
    const items = p.items || [];

    const handleUpdateItem = (index: number, key: keyof IconListItem, val: string) => {
        const next = [...items];
        next[index] = { ...next[index], [key]: val };
        onChange('items', next);
    };

    const handleAddItem = () => {
        onChange('items', [
            ...items,
            {
                id: String(Date.now()),
                text: 'New list item',
            },
        ]);
    };

    const handleRemoveItem = (index: number) => {
        onChange(
            'items',
            items.filter((_, itemIndex) => itemIndex !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("List Settings")} icon={ListChecks} defaultOpen>
                <TextareaControl
                    label={t("Section Title")}
                    rows={2}
                    value={p.title || ''}
                    placeholder={t("Title")}
                    onChange={(value) => onChange('title', value)}
                />

                <SelectControl
                    label={t("List Style")}
                    value={p.listType || 'ul'}
                    options={[
                        { label: t("Bullet list (ul)"), value: 'ul' },
                        { label: t("Numbered list (ol)"), value: 'ol' },
                    ]}
                    onChange={(value) => onChange('listType', value)}
                />

                <ToggleControl
                    label={t("Show list markers")}
                    checked={p.showMarkers !== false}
                    onChange={(checked) => onChange('showMarkers', checked)}
                />

                <ToggleControl
                    label={t("Show card borders")}
                    checked={p.showDividers !== false}
                    onChange={(checked) => onChange('showDividers', checked)}
                />

                <SliderControl
                    label={t("Item Spacing")}
                    value={String(p.itemSpacing ?? 12)}
                    unit="px"
                    min={0}
                    max={48}
                    step={2}
                    onChange={(value) => onChange('itemSpacing', Number.parseInt(value, 10) || 0)}
                />
            </ControlSection>

            <ControlSection
                title={bn ? `তালিকার আইটেম (${items.length})` : `List Items (${items.length})`}
                icon={ListChecks}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddItem}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((item, idx) => (
                        <div
                            key={item.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {t('Item')} #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveItem(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove item")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <TextareaControl
                                rows={2}
                                value={item.text}
                                placeholder={t("List item text")}
                                onChange={(value) => handleUpdateItem(idx, 'text', value)}
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}

export function AccordionBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<AccordionBlockProps>) {
    const { bn, t } = useInspectorLabels();
    const items = p.items || [];

    const handleUpdateAccordionItem = (
        index: number,
        key: keyof AccordionItem,
        val: string
    ) => {
        const next = [...items];
        next[index] = { ...next[index], [key]: val };
        onChange('items', next);
    };

    const handleAddAccordionItem = () => {
        onChange('items', [
            ...items,
            {
                id: String(Date.now()),
                title: `Accordion Item ${items.length + 1}`,
                content: 'Accordion content goes here.',
            },
        ]);
    };

    const handleRemoveAccordionItem = (index: number) => {
        onChange(
            'items',
            items.filter((_, itemIndex) => itemIndex !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("Accordion Heading")} icon={ChevronDown} defaultOpen>
                <TextControl
                    label={t("Section Title")}
                    value={p.title || ''}
                    placeholder={t("Title")}
                    onChange={(value) => onChange('title', value)}
                />
            </ControlSection>

            <ControlSection
                title={bn ? `Accordion আইটেম (${items.length})` : `Accordion Items (${items.length})`}
                icon={ChevronDown}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddAccordionItem}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((item, idx) => (
                        <div
                            key={item.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {t('Item')} #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveAccordionItem(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove item")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <TextControl
                                value={item.title}
                                placeholder={t("Accordion item title")}
                                onChange={(value) => handleUpdateAccordionItem(idx, 'title', value)}
                            />
                            <TextareaControl
                                rows={2}
                                value={item.content}
                                placeholder={t("Accordion item content")}
                                onChange={(value) =>
                                    handleUpdateAccordionItem(idx, 'content', value)
                                }
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}

export function FaqBlockInspector({ props: p, onChange }: BlockInspectorProps<FaqBlockProps>) {
    const { bn, t } = useInspectorLabels();
    const items = p.items || [];

    const handleUpdateFaq = (index: number, key: keyof FaqItem, val: string) => {
        const next = [...items];
        next[index] = { ...next[index], [key]: val };
        onChange('items', next);
    };

    const handleAddFaq = () => {
        onChange('items', [
            ...items,
            {
                id: String(Date.now()),
                question: 'Common Question?',
                answer: 'Helpful answer detail.',
            },
        ]);
    };

    const handleRemoveFaq = (index: number) => {
        onChange(
            'items',
            items.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("Design & Layout")} icon={HelpCircle} defaultOpen>
                <SelectControl
                    label={t("Layout")}
                    value={p.layout === 'split' ? 'split' : p.layout === 'centered' ? 'centered' : ''}
                    options={[
                        { label: t("Original"), value: '' },
                        { label: t("Centered"), value: 'centered' },
                        { label: t("Split (Sticky Sidebar)"), value: 'split' },
                    ]}
                    onChange={(value) =>
                        onChange('layout', value === 'split' || value === 'centered' ? value : undefined)
                    }
                />
                {p.layout === 'split' && (
                    <>
                        <TextControl
                            label={t("Eyebrow Text")}
                            value={p.eyebrowText || ''}
                            placeholder={t("FAQ / SUPPORT")}
                            onChange={(value) => onChange('eyebrowText', value)}
                        />
                        <TextControl
                            label={t("Subtitle")}
                            value={p.subtitle || ''}
                            onChange={(value) => onChange('subtitle', value)}
                        />
                        <TextControl
                            label={t("Help Card Title")}
                            value={p.helpCardTitle || ''}
                            placeholder={t("Need more help?")}
                            onChange={(value) => onChange('helpCardTitle', value)}
                        />
                        <TextControl
                            label={t("Help Card Text")}
                            value={p.helpCardText || ''}
                            onChange={(value) => onChange('helpCardText', value)}
                        />
                        <TextControl
                            label={t("Help Card Button Text")}
                            value={p.helpCardButtonText || ''}
                            onChange={(value) => onChange('helpCardButtonText', value)}
                        />
                        <TextControl
                            label={t("Help Card Button Target")}
                            value={p.helpCardButtonTarget || ''}
                            placeholder={t("https://wa.me/… or #anchor")}
                            onChange={(value) => onChange('helpCardButtonTarget', value)}
                        />
                    </>
                )}
            </ControlSection>
            <ControlSection title={t("FAQ Heading")} icon={HelpCircle} defaultOpen>
                <TextControl
                    label={t("Section Title")}
                    value={p.title || ''}
                    placeholder={t("Frequently Asked Questions")}
                    onChange={(value) => onChange('title', value)}
                />
            </ControlSection>

            <ControlSection
                title={bn ? `FAQ আইটেম (${items.length})` : `FAQ Items (${items.length})`}
                icon={HelpCircle}
                defaultOpen
                action={
                    <button
                        type="button"
                        onClick={handleAddFaq}
                        className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                    </button>
                }
            >
                <div className="space-y-2">
                    {items.map((item, idx) => (
                        <div
                            key={item.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {bn ? 'প্রশ্ন' : 'Q'}#{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveFaq(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove question")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <TextControl
                                value={item.question}
                                placeholder={t("Question")}
                                onChange={(value) => handleUpdateFaq(idx, 'question', value)}
                            />
                            <TextareaControl
                                rows={2}
                                value={item.answer}
                                placeholder={t("Answer")}
                                onChange={(value) => handleUpdateFaq(idx, 'answer', value)}
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}

export function VideoBlockInspector({ props: p, onChange }: BlockInspectorProps<VideoBlockProps>) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-2">
            <ControlSection title={t("Video Source & Framing")} icon={Video} defaultOpen>
                <TextControl
                    type="url"
                    label={t("YouTube or Vimeo URL")}
                    value={p.videoUrl || ''}
                    placeholder="https://www.youtube.com/watch?v=..."
                    hint={t("Supports standard YouTube, youtu.be, Shorts, and Vimeo links.")}
                    onChange={(value) => onChange('videoUrl', value)}
                />

                <SelectControl
                    label="Aspect Ratio"
                    value={p.aspectRatio || '16:9'}
                    options={[
                        { label: '16:9 Widescreen', value: '16:9' },
                        { label: '9:16 Vertical (Shorts / Reels)', value: '9:16' },
                        { label: '4:3 Standard', value: '4:3' },
                        { label: '1:1 Square', value: '1:1' },
                    ]}
                    onChange={(value) => onChange('aspectRatio', value)}
                />

                <MediaField
                    label={t("Custom Poster Thumbnail (Optional)")}
                    value={p.posterUrl || ''}
                    onChange={(value) => onChange('posterUrl', value)}
                    placeholder="https://..."
                    hint={t("Shows a fast-loading thumbnail until clicked (improves mobile speed).")}
                />

                <ToggleControl
                    label={t("Click-to-Play Facade (Fast Mobile Load)")}
                    checked={Boolean(p.useFacade) || Boolean(p.posterUrl)}
                    onChange={(checked) => onChange('useFacade', checked)}
                />

                <ControlGrid>
                    <ColorControl
                        label={t("Play Button Color")}
                        value={p.playButtonColor || ''}
                        fallback="#dc2626"
                        onChange={(value) => onChange('playButtonColor', value)}
                    />
                    <TextControl
                        label={t("Caption (Optional)")}
                        value={p.caption || ''}
                        placeholder={t("Watch how it works...")}
                        onChange={(value) => onChange('caption', value)}
                    />
                </ControlGrid>
            </ControlSection>
        </div>
    );
}

export function ImageCarouselBlockInspector({
    props: p,
    viewport,
    onChange,
}: BlockInspectorProps<ImageCarouselBlockProps>) {
    const { bn, t } = useInspectorLabels();
    const images = p.images || [];
    const activeItemsKey =
        viewport === 'mobile'
            ? 'mobileItemsPerView'
            : viewport === 'tablet'
              ? 'tabletItemsPerView'
              : 'desktopItemsPerView';

    const activeItemsValue =
        viewport === 'mobile'
            ? (p.mobileItemsPerView ?? 1)
            : viewport === 'tablet'
              ? (p.tabletItemsPerView ?? p.desktopItemsPerView ?? 3)
              : (p.desktopItemsPerView ?? 3);

    const handleUpdateImage = (
        index: number,
        key: keyof ImageCarouselItem,
        val: string
    ) => {
        const next = [...images];
        next[index] = { ...next[index], [key]: val };
        onChange('images', next);
    };

    const handleAddImage = () => {
        onChange('images', [
            ...images,
            {
                id: String(Date.now()),
                imageUrl: '',
                altText: `Slide ${images.length + 1}`,
            },
        ]);
    };

    const handleRemoveImage = (index: number) => {
        onChange(
            'images',
            images.filter((_, imageIndex) => imageIndex !== index)
        );
    };

    return (
        <div className="space-y-2">
            <ControlSection title={t("Carousel Layout")} icon={Images} defaultOpen>
                <TextControl
                    label={t("Section Title (Optional)")}
                    value={p.title || ''}
                    placeholder={t("Product Gallery")}
                    onChange={(value) => onChange('title', value)}
                />

                <SliderControl
                    label={bn ? `প্রতি ভিউতে আইটেম (${DEVICE_LABELS[viewport]})` : `Items Per View (${DEVICE_LABELS[viewport]})`}
                    value={String(activeItemsValue)}
                    unit={null}
                    min={1}
                    max={6}
                    step={1}
                    hint={t("Switches per active device breakpoint.")}
                    onChange={(value) =>
                        onChange(activeItemsKey, Number.parseInt(value, 10) || 1)
                    }
                />

                <ControlGrid>
                    <TextControl
                        label={t("Gap Between Images")}
                        value={p.gap || ''}
                        placeholder="16px"
                        onChange={(value) => onChange('gap', value)}
                    />
                    <SelectControl
                        label="Aspect Ratio"
                        value={p.aspectRatio || '4 / 3'}
                        options={[
                            { label: t("Square (1:1)"), value: '1 / 1' },
                            { label: t("Landscape (4:3)"), value: '4 / 3' },
                            { label: t("Widescreen (16:9)"), value: '16 / 9' },
                            { label: t("Portrait (3:4)"), value: '3 / 4' },
                        ]}
                        onChange={(value) => onChange('aspectRatio', value)}
                    />
                </ControlGrid>

                <SelectControl
                    label={t("Image Fit")}
                    value={p.imageFit || 'cover'}
                    options={[
                        { label: 'Cover', value: 'cover' },
                        { label: 'Contain', value: 'contain' },
                    ]}
                    onChange={(value) => onChange('imageFit', value)}
                />
            </ControlSection>

            <ControlSection title={t("Navigation & Autoplay")} icon={Zap}>
                <ControlGrid>
                    <ToggleControl
                        label={t("Show Arrows")}
                        checked={p.showArrows ?? true}
                        onChange={(checked) => onChange('showArrows', checked)}
                    />
                    <ToggleControl
                        label={t("Show Dots")}
                        checked={p.showDots ?? true}
                        onChange={(checked) => onChange('showDots', checked)}
                    />
                    <ToggleControl
                        label={t("Autoplay")}
                        checked={p.autoplay ?? false}
                        onChange={(checked) => onChange('autoplay', checked)}
                    />
                    <ToggleControl
                        label={t("Infinite Loop")}
                        checked={p.loop ?? true}
                        onChange={(checked) => onChange('loop', checked)}
                    />
                </ControlGrid>

                <SliderControl
                    label={t("Autoplay Interval (sec)")}
                    value={String(Math.round((p.autoplayInterval ?? 4000) / 1000))}
                    unit="s"
                    min={2}
                    max={15}
                    step={1}
                    onChange={(value) => {
                        const secs = Number.parseInt(value, 10) || 4;
                        onChange(
                            'autoplayInterval',
                            Math.min(15000, Math.max(2000, secs * 1000))
                        );
                    }}
                />
            </ControlSection>

            <ControlSection
                title={bn ? `স্লাইড (${images.length})` : `Slides (${images.length})`}
                icon={ImageIcon}
                defaultOpen
                action={
                    <div className="flex items-center gap-1">
                        <MediaLibraryAddButton
                            onSelect={(selectedImages) => {
                                onChange('images', [
                                    ...images,
                                    ...selectedImages.map((item, index) => ({
                                        id: `${Date.now()}_${index}`,
                                        imageUrl: item.url,
                                        altText: item.alt_text || item.name,
                                    })),
                                ]);
                            }}
                        />
                        <button
                            type="button"
                            onClick={handleAddImage}
                            className="inline-flex items-center gap-0.5 rounded bg-primary-50 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                        >
                            <Plus className="h-3 w-3" />
                            <span>{bn ? 'যোগ করুন' : 'Add'}</span>
                        </button>
                    </div>
                }
            >
                <div className="space-y-2">
                    {images.map((image, idx) => (
                        <div
                            key={image.id || idx}
                            className="space-y-1.5 rounded-lg border border-gray-200 bg-gray-50/60 p-2"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-gray-400">
                                    {bn ? 'স্লাইড' : 'Slide'} #{idx + 1}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveImage(idx)}
                                    className="text-gray-400 transition hover:text-rose-600"
                                    title={t("Remove slide")}
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            </div>
                            <MediaField
                                label={t("Image")}
                                value={image.imageUrl}
                                onChange={(value) => handleUpdateImage(idx, 'imageUrl', value)}
                                compact
                                hint={t("Pick from the media library.")}
                            />
                            <TextControl
                                value={image.altText || ''}
                                placeholder={t("Alt text (SEO / accessibility)")}
                                onChange={(value) => handleUpdateImage(idx, 'altText', value)}
                            />
                        </div>
                    ))}
                </div>
            </ControlSection>
        </div>
    );
}
