import { useInspectorLabels } from './inspectorLabels';
import { Plus, Trash2 } from 'lucide-react';
import { MediaField } from '../MediaPickerModal';
import { IconPickerControl } from '../controls';
import { CtaDestinationControl } from '../CtaDestinationControl';
import { safeContactPhone } from '../../blocks/businessContactLinks';
import { whatsappNumber } from '../../blocks/ctaLinks';
import type {
    AnnouncementBarBlockProps,
    BeforeAfterBlockProps,
    ComparisonTableBlockProps,
    ComparisonTableRow,
    DividerBlockProps,
    FeatureBadgeItem,
    FeatureBadgeListBlockProps,
    FloatingChatBlockProps,
    GuaranteeBannerBlockProps,
    GuaranteeHighlightItem,
    OfferBundleBlockProps,
    OfferBundleItem,
    PriceBoxBlockProps,
    StatCounterItem,
    StatsCounterBlockProps,
    StepTimelineItem,
    StepsTimelineBlockProps,
    WhatsAppCallCtaBlockProps,
} from '@/types';

const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-primary-500 focus:ring-primary-500';
const labelClass = 'mb-1 block text-[11px] font-semibold text-slate-700';

function ContactNumberHint({ value, whatsapp = false }: { value?: string; whatsapp?: boolean }) {
    const { bn } = useInspectorLabels();
    if (!value?.trim()) return <p className="text-[10px] text-slate-500">{bn ? 'নম্বর খালি থাকলে বাটন দেখানো হবে না।' : 'The button will not appear when the number is empty.'}</p>;
    if (whatsapp ? !whatsappNumber(value) : !safeContactPhone(value)) return <p role="alert" className="text-[10px] text-amber-800">{whatsapp ? (bn ? 'দেশের কোডসহ ইংরেজি অঙ্কে ৮–১৫ সংখ্যার WhatsApp নম্বর দিন; শুরুতে ০ নয়।' : 'Enter 8–15 digits including the country code for WhatsApp; do not start with 0.') : (bn ? 'ইংরেজি অঙ্কে ৩–২০ সংখ্যার বৈধ ফোন নম্বর দিন।' : 'Enter a valid phone number with 3–20 digits.')} {bn ? 'সঠিক না হলে বাটন দেখানো হবে না।' : 'The button will not appear if the number is invalid.'}</p>;
    return null;
}

export function PriceBoxBlockInspector({
    props,
    onChange,
}: {
    props: PriceBoxBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Sale Price")}</label>
                    <input
                        type="text"
                        value={props.salePrice || ''}
                        onChange={(e) => onChange('salePrice', e.target.value)}
                        placeholder="৳৩,৫০০"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Regular Price")}</label>
                    <input
                        type="text"
                        value={props.regularPrice || ''}
                        onChange={(e) => onChange('regularPrice', e.target.value)}
                        placeholder="৳৪,৫০০"
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Discount Badge")}</label>
                    <input
                        type="text"
                        value={props.discountBadge || ''}
                        onChange={(e) => onChange('discountBadge', e.target.value)}
                        placeholder="২২% ছাড়"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>Layout</label>
                    <select
                        value={props.layout || 'inline'}
                        onChange={(e) => onChange('layout', e.target.value)}
                        className={inputClass}
                    >
                        <option value="inline">{t("Inline Row")}</option>
                        <option value="card">{t("Highlight Card")}</option>
                        <option value="stacked">{t("Stacked")}</option>
                    </select>
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Design Variant")}</label>
                <select
                    value={(props.designVariant as string) || ''}
                    onChange={(e) => onChange('designVariant', e.target.value)}
                    className={inputClass}
                >
                    <option value="">{t("Default (Classic)")}</option>
                    <option value="card">{t("Card")}</option>
                    <option value="ticket">{t("Ticket")}</option>
                    <option value="banner">{t("Banner")}</option>
                </select>
            </div>

            <div>
                <label className={labelClass}>{t("Offer / Delivery Note")}</label>
                <textarea
                    rows={2}
                    value={props.offerNote || ''}
                    onChange={(e) => onChange('offerNote', e.target.value)}
                    placeholder={t("Free delivery nationwide!")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Alignment</label>
                    <select
                        value={props.align || 'left'}
                        onChange={(e) => onChange('align', e.target.value)}
                        className={inputClass}
                    >
                        <option value="left">{t("Left")}</option>
                        <option value="center">{t("Center")}</option>
                        <option value="right">{t("Right")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>{t("Sale Price Size")}</label>
                    <input
                        type="text"
                        value={props.salePriceFontSize || '36px'}
                        onChange={(e) => onChange('salePriceFontSize', e.target.value)}
                        placeholder="36px"
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                <div>
                    <label className={labelClass}>{t("Sale Price Color")}</label>
                    <input
                        type="color"
                        value={props.salePriceColor || '#dc2626'}
                        onChange={(e) => onChange('salePriceColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Regular Price Color")}</label>
                    <input
                        type="color"
                        value={props.regularPriceColor || '#64748b'}
                        onChange={(e) => onChange('regularPriceColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Badge Background")}</label>
                    <input
                        type="color"
                        value={props.badgeBgColor || '#16a34a'}
                        onChange={(e) => onChange('badgeBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Badge Text Color")}</label>
                    <input
                        type="color"
                        value={props.badgeTextColor || '#ffffff'}
                        onChange={(e) => onChange('badgeTextColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
            </div>
        </div>
    );
}

export function FeatureBadgeListBlockInspector({
    props,
    onChange,
}: {
    props: FeatureBadgeListBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const items: FeatureBadgeItem[] = Array.isArray(props.items) ? props.items : [];

    const updateItem = (idx: number, text: string) => {
        const next = items.map((item, i) => (i === idx ? { ...item, text } : item));
        onChange('items', next);
    };

    const addItem = () => {
        onChange('items', [
            ...items,
            { id: `fb_${Date.now()}`, text: 'নতুন বৈশিষ্ট্য যোগ করুন' },
        ]);
    };

    const removeItem = (idx: number) => {
        onChange(
            'items',
            items.filter((_, i) => i !== idx)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Layout</label>
                    <select
                        value={props.layout || 'vertical'}
                        onChange={(e) => onChange('layout', e.target.value)}
                        className={inputClass}
                    >
                        <option value="vertical">{t("Vertical List")}</option>
                        <option value="horizontal">{t("Horizontal Strip")}</option>
                        <option value="grid-2">{t("2-Column Grid")}</option>
                    </select>
                </div>
                <div>
                    <IconPickerControl
                        label={t("Icon")}
                        value={props.iconType || 'check'}
                        options={[
                            { label: t("Checkmark"), value: 'check' },
                            { label: t("Shield"), value: 'shield' },
                            { label: t("Delivery Truck"), value: 'truck' },
                            { label: t("Star"), value: 'star' },
                            { label: t("Sparkles"), value: 'sparkles' },
                        ]}
                        onChange={(value) => onChange('iconType', value)}
                        compact
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Pill Style")}</label>
                    <select
                        value={props.pillStyle || 'none'}
                        onChange={(e) => onChange('pillStyle', e.target.value)}
                        className={inputClass}
                    >
                        <option value="none">{t("Clean Inline")}</option>
                        <option value="soft">{t("Soft Pill")}</option>
                        <option value="bordered">{t("Bordered Badge")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>Font Size</label>
                    <input
                        type="text"
                        value={props.fontSize || '15px'}
                        onChange={(e) => onChange('fontSize', e.target.value)}
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
                <div>
                    <label className={labelClass}>{t("Icon")}</label>
                    <input
                        type="color"
                        value={props.iconColor || '#16a34a'}
                        onChange={(e) => onChange('iconColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Text")}</label>
                    <input
                        type="color"
                        value={props.textColor || '#1e293b'}
                        onChange={(e) => onChange('textColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>Pill Bg</label>
                    <input
                        type="color"
                        value={props.pillBgColor || '#f0fdf4'}
                        onChange={(e) => onChange('pillBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Highlights')} ({items.length})
                    </span>
                    <button
                        type="button"
                        onClick={addItem}
                        className="inline-flex items-center gap-1 rounded-md bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" /> {t('Add')}
                    </button>
                </div>
                {items.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-1.5">
                        <input
                            type="text"
                            value={item.text}
                            onChange={(e) => updateItem(idx, e.target.value)}
                            className={inputClass}
                        />
                        <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="rounded p-1.5 text-rose-500 hover:bg-rose-50"
                            aria-label={t("Remove highlight")}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function ComparisonTableBlockInspector({
    props,
    onChange,
}: {
    props: ComparisonTableBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const rows: ComparisonTableRow[] = Array.isArray(props.rows) ? props.rows : [];

    const updateRow = (idx: number, field: keyof ComparisonTableRow, value: string) => {
        const next = rows.map((row, i) => (i === idx ? { ...row, [field]: value } : row));
        onChange('rows', next);
    };

    const addRow = () => {
        onChange('rows', [
            ...rows,
            {
                id: `cmp_${Date.now()}`,
                feature: 'নতুন বৈশিষ্ট্য',
                leftValue: 'উন্নত মান',
                rightValue: 'সাধারণ মান',
            },
        ]);
    };

    const removeRow = (idx: number) => {
        onChange(
            'rows',
            rows.filter((_, i) => i !== idx)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>{t("Design Variant")}</label>
                <select
                    value={(props.designVariant as string) || ''}
                    onChange={(e) => onChange('designVariant', e.target.value)}
                    className={inputClass}
                >
                    <option value="">{t("Default (Classic)")}</option>
                    <option value="elevated-columns">{t("Elevated Columns")}</option>
                    <option value="classic-table">{t("Classic Table")}</option>
                </select>
            </div>

            <div>
                <label className={labelClass}>{t("Section Title")}</label>
                <input
                    type="text"
                    value={props.title || ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    className={inputClass}
                />
            </div>
            <div>
                <label className={labelClass}>{t("Subtitle")}</label>
                <input
                    type="text"
                    value={props.subtitle || ''}
                    onChange={(e) => onChange('subtitle', e.target.value)}
                    className={inputClass}
                />
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Our Column Title")}</label>
                    <input
                        type="text"
                        value={props.leftHeader || ''}
                        onChange={(e) => onChange('leftHeader', e.target.value)}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Others Column Title")}</label>
                    <input
                        type="text"
                        value={props.rightHeader || ''}
                        onChange={(e) => onChange('rightHeader', e.target.value)}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Our Accent")}</label>
                    <input
                        type="color"
                        value={props.leftAccentColor || '#16a34a'}
                        onChange={(e) => onChange('leftAccentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Others Accent")}</label>
                    <input
                        type="color"
                        value={props.rightAccentColor || '#64748b'}
                        onChange={(e) => onChange('rightAccentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300 p-0.5"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Comparison Rows')} ({rows.length})
                    </span>
                    <button
                        type="button"
                        onClick={addRow}
                        className="inline-flex items-center gap-1 rounded-md bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" /> {t('Add Row')}
                    </button>
                </div>
                {rows.map((row, idx) => (
                    <div
                        key={row.id}
                        className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2"
                    >
                        <div className="flex items-center gap-1.5">
                            <input
                                type="text"
                                value={row.feature}
                                onChange={(e) => updateRow(idx, 'feature', e.target.value)}
                                placeholder={t("Feature")}
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={() => removeRow(idx)}
                                className="rounded p-1 text-rose-500 hover:bg-rose-100"
                                aria-label={t("Remove row")}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={row.leftValue}
                                onChange={(e) => updateRow(idx, 'leftValue', e.target.value)}
                                placeholder={t("Our value")}
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={row.rightValue}
                                onChange={(e) => updateRow(idx, 'rightValue', e.target.value)}
                                placeholder={t("Others value")}
                                className={inputClass}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function AnnouncementBarBlockInspector({
    props,
    onChange,
}: {
    props: AnnouncementBarBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Badge Text")}</label>
                    <input
                        type="text"
                        value={props.badgeText || ''}
                        onChange={(e) => onChange('badgeText', e.target.value)}
                        placeholder={t("Offer")}
                        className={inputClass}
                    />
                </div>
                <div>
                    <IconPickerControl
                        label={t("Icon")}
                        value={props.icon || 'truck'}
                        options={[
                            { label: t("None"), value: 'none' },
                            { label: t("Truck (Delivery)"), value: 'truck' },
                            { label: t("Sparkles"), value: 'sparkles' },
                            { label: t("Flame (Urgent)"), value: 'flame' },
                            { label: t("Discount Tag"), value: 'tag' },
                            { label: t("Gift"), value: 'gift' },
                        ]}
                        onChange={(value) => onChange('icon', value)}
                        compact
                    />
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Announcement Message")}</label>
                <textarea
                    rows={2}
                    value={props.message || ''}
                    onChange={(e) => onChange('message', e.target.value)}
                    placeholder={t("Free delivery nationwide • 2 year warranty")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Link Text (Optional)")}</label>
                    <input
                        type="text"
                        value={props.linkText || ''}
                        onChange={(e) => onChange('linkText', e.target.value)}
                        placeholder="এখনই অর্ডার করুন"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Link URL")}</label>
                    <input
                        type="text"
                        value={props.linkUrl || ''}
                        onChange={(e) => onChange('linkUrl', e.target.value)}
                        placeholder="#cod-checkout"
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Alignment</label>
                    <select
                        value={props.align || 'center'}
                        onChange={(e) => onChange('align', e.target.value)}
                        className={inputClass}
                    >
                        <option value="left">{t("Left")}</option>
                        <option value="center">{t("Center")}</option>
                        <option value="right">{t("Right")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>Font Size</label>
                    <select
                        value={props.fontSize || '13px'}
                        onChange={(e) => onChange('fontSize', e.target.value)}
                        className={inputClass}
                    >
                        <option value="12px">{t("12px (Compact)")}</option>
                        <option value="13px">{t("13px (Default)")}</option>
                        <option value="14px">{t("14px (Medium)")}</option>
                        <option value="15px">{t("15px (Large)")}</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                <div>
                    <label className={labelClass}>Background</label>
                    <input
                        type="color"
                        value={props.backgroundColor || '#0f172a'}
                        onChange={(e) => onChange('backgroundColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Text Color</label>
                    <input
                        type="color"
                        value={props.textColor || '#ffffff'}
                        onChange={(e) => onChange('textColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Badge Bg</label>
                    <input
                        type="color"
                        value={props.badgeBgColor || '#16a34a'}
                        onChange={(e) => onChange('badgeBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Badge Text")}</label>
                    <input
                        type="color"
                        value={props.badgeTextColor || '#ffffff'}
                        onChange={(e) => onChange('badgeTextColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>
        </div>
    );
}

export function DividerBlockInspector({
    props,
    onChange,
}: {
    props: DividerBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const isSpacer = props.lineStyle === 'none';

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Style / Mode")}</label>
                    <select
                        value={props.lineStyle || 'solid'}
                        onChange={(e) => onChange('lineStyle', e.target.value)}
                        className={inputClass}
                    >
                        <option value="solid">{t("Solid Line")}</option>
                        <option value="dashed">{t("Dashed Line")}</option>
                        <option value="dotted">{t("Dotted Line")}</option>
                        <option value="gradient">{t("Fade Gradient")}</option>
                        <option value="none">{t("Blank Spacer")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>Alignment</label>
                    <select
                        value={props.align || 'center'}
                        onChange={(e) => onChange('align', e.target.value)}
                        className={inputClass}
                    >
                        <option value="left">{t("Left")}</option>
                        <option value="center">{t("Center")}</option>
                        <option value="right">{t("Right")}</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Vertical Padding (Desktop)")}</label>
                    <input
                        type="number"
                        min={4}
                        max={120}
                        value={props.spacingY ?? 24}
                        onChange={(e) =>
                            onChange('spacingY', Number.parseInt(e.target.value, 10) || 24)
                        }
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Vertical Padding (Mobile)")}</label>
                    <input
                        type="number"
                        min={4}
                        max={80}
                        value={props.mobileSpacingY ?? 16}
                        onChange={(e) =>
                            onChange('mobileSpacingY', Number.parseInt(e.target.value, 10) || 16)
                        }
                        className={inputClass}
                    />
                </div>
            </div>

            {!isSpacer && (
                <>
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className={labelClass}>{t("Line Color")}</label>
                            <input
                                type="color"
                                value={props.color || '#e2e8f0'}
                                onChange={(e) => onChange('color', e.target.value)}
                                className="h-8 w-full cursor-pointer rounded border border-slate-300"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Thickness (px)</label>
                            <input
                                type="number"
                                min={1}
                                max={8}
                                value={props.thickness ?? 1}
                                onChange={(e) =>
                                    onChange('thickness', Number.parseInt(e.target.value, 10) || 1)
                                }
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Width (%)</label>
                            <input
                                type="number"
                                min={10}
                                max={100}
                                value={props.widthPercent ?? 100}
                                onChange={(e) =>
                                    onChange(
                                        'widthPercent',
                                        Number.parseInt(e.target.value, 10) || 100
                                    )
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>{t("Center Label (Optional)")}</label>
                            <input
                                type="text"
                                value={props.label || ''}
                                onChange={(e) => onChange('label', e.target.value)}
                                placeholder={t("e.g. Packages")}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>{t("Label Color")}</label>
                            <input
                                type="color"
                                value={props.labelColor || '#64748b'}
                                onChange={(e) => onChange('labelColor', e.target.value)}
                                className="h-8 w-full cursor-pointer rounded border border-slate-300"
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export function StepsTimelineBlockInspector({
    props,
    onChange,
}: {
    props: StepsTimelineBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const steps: StepTimelineItem[] = Array.isArray(props.steps) ? props.steps : [];

    const updateStep = (index: number, field: keyof StepTimelineItem, value: string) => {
        const next = steps.map((step, i) => (i === index ? { ...step, [field]: value } : step));
        onChange('steps', next);
    };

    const addStep = () => {
        const num = steps.length + 1;
        onChange('steps', [
            ...steps,
            {
                id: `st_${Date.now()}`,
                badge: `ধাপ ${num}`,
                title: `Step ${num}`,
                description: 'Describe this step clearly.',
            },
        ]);
    };

    const removeStep = (index: number) => {
        onChange(
            'steps',
            steps.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>{t("Section Title")}</label>
                <input
                    type="text"
                    value={props.title || ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    placeholder={t("Order in four easy steps")}
                    className={inputClass}
                />
            </div>

            <div>
                <label className={labelClass}>{t("Subtitle (Optional)")}</label>
                <input
                    type="text"
                    value={props.subtitle || ''}
                    onChange={(e) => onChange('subtitle', e.target.value)}
                    placeholder={t("No advance payment...")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Layout Style")}</label>
                    <select
                        value={props.layout || 'horizontal'}
                        onChange={(e) => onChange('layout', e.target.value)}
                        className={inputClass}
                    >
                        <option value="horizontal">{t("Horizontal Flow")}</option>
                        <option value="vertical">{t("Vertical Timeline")}</option>
                        <option value="cards">{t("Elevated Cards")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>Accent Color</label>
                    <input
                        type="color"
                        value={props.accentColor || '#16a34a'}
                        onChange={(e) => onChange('accentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Card Bg")}</label>
                    <input
                        type="color"
                        value={props.cardBgColor || '#ffffff'}
                        onChange={(e) => onChange('cardBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Card Border")}</label>
                    <input
                        type="color"
                        value={props.cardBorderColor || '#e2e8f0'}
                        onChange={(e) => onChange('cardBorderColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Title Color")}</label>
                    <input
                        type="color"
                        value={props.titleColor || '#0f172a'}
                        onChange={(e) => onChange('titleColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Text Color</label>
                    <input
                        type="color"
                        value={props.textColor || '#475569'}
                        onChange={(e) => onChange('textColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Steps')} ({steps.length})
                    </span>
                    <button
                        type="button"
                        onClick={addStep}
                        className="inline-flex items-center gap-1 rounded bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        {t("Add Step")}

                    </button>
                </div>

                {steps.map((step, idx) => (
                    <div
                        key={step.id || idx}
                        className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-500">
                                {t('Step')} #{idx + 1}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeStep(idx)}
                                className="text-slate-400 hover:text-rose-600"
                                aria-label={t("Remove step")}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={step.badge || ''}
                                onChange={(e) => updateStep(idx, 'badge', e.target.value)}
                                placeholder={t("Badge (e.g. Step 1)")}
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={step.title}
                                onChange={(e) => updateStep(idx, 'title', e.target.value)}
                                placeholder={t("Step title")}
                                className={inputClass}
                            />
                        </div>
                        <textarea
                            rows={2}
                            value={step.description}
                            onChange={(e) => updateStep(idx, 'description', e.target.value)}
                            placeholder={t("Step description")}
                            className={inputClass}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function GuaranteeBannerBlockInspector({
    props,
    onChange,
}: {
    props: GuaranteeBannerBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const highlights: GuaranteeHighlightItem[] = Array.isArray(props.highlights)
        ? props.highlights
        : [];

    const updateHighlight = (index: number, text: string) => {
        const next = highlights.map((item, i) => (i === index ? { ...item, text } : item));
        onChange('highlights', next);
    };

    const addHighlight = () => {
        onChange('highlights', [
            ...highlights,
            { id: `gh_${Date.now()}`, text: 'নতুন গ্যারান্টি পয়েন্ট' },
        ]);
    };

    const removeHighlight = (index: number) => {
        onChange(
            'highlights',
            highlights.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Layout</label>
                    <select
                        value={props.layout || 'card'}
                        onChange={(e) => onChange('layout', e.target.value)}
                        className={inputClass}
                    >
                        <option value="card">{t("Guarantee Seal Card")}</option>
                        <option value="banner">{t("Accent Left Banner")}</option>
                        <option value="trust-strip">{t("Compact Trust Strip")}</option>
                    </select>
                </div>
                <div>
                    <IconPickerControl
                        label="Seal Icon"
                        value={props.icon || 'shield'}
                        options={[
                            { label: t("Shield Check"), value: 'shield' },
                            { label: t("Warranty Award"), value: 'award' },
                            { label: t("Verified Check"), value: 'check' },
                            { label: t("Easy Return"), value: 'refresh' },
                            { label: t("Fast Delivery"), value: 'truck' },
                        ]}
                        onChange={(value) => onChange('icon', value)}
                        compact
                    />
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Seal Label")}</label>
                <input
                    type="text"
                    value={props.sealText || ''}
                    onChange={(e) => onChange('sealText', e.target.value)}
                    placeholder={t("100% guarantee")}
                    className={inputClass}
                />
            </div>

            {props.layout !== 'trust-strip' && (
                <>
                    <div>
                        <label className={labelClass}>{t("Headline")}</label>
                        <input
                            type="text"
                            value={props.headline || ''}
                            onChange={(e) => onChange('headline', e.target.value)}
                            placeholder={t("100% genuine product guarantee")}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>{t("Description")}</label>
                        <textarea
                            rows={2}
                            value={props.description || ''}
                            onChange={(e) => onChange('description', e.target.value)}
                            placeholder={t("Check the product before paying...")}
                            className={inputClass}
                        />
                    </div>
                </>
            )}

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Accent Color</label>
                    <input
                        type="color"
                        value={props.accentColor || '#059669'}
                        onChange={(e) => onChange('accentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Background</label>
                    <input
                        type="color"
                        value={props.bgColor || '#ecfdf5'}
                        onChange={(e) => onChange('bgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Border Color</label>
                    <input
                        type="color"
                        value={props.borderColor || '#a7f3d0'}
                        onChange={(e) => onChange('borderColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Title Color")}</label>
                    <input
                        type="color"
                        value={props.titleColor || '#064e3b'}
                        onChange={(e) => onChange('titleColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Trust Highlights')} ({highlights.length})
                    </span>
                    <button
                        type="button"
                        onClick={addHighlight}
                        className="inline-flex items-center gap-1 rounded bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        {t("Add")}

                    </button>
                </div>

                {highlights.map((item, idx) => (
                    <div key={item.id || idx} className="flex items-center gap-1.5">
                        <input
                            type="text"
                            value={item.text}
                            onChange={(e) => updateHighlight(idx, e.target.value)}
                            className={inputClass}
                        />
                        <button
                            type="button"
                            onClick={() => removeHighlight(idx)}
                            className="text-slate-400 hover:text-rose-600"
                            aria-label={t("Remove highlight")}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function WhatsAppCallCtaBlockInspector({
    props,
    onChange,
}: {
    props: WhatsAppCallCtaBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>Layout</label>
                <select
                    value={props.layout || 'card'}
                    onChange={(e) => onChange('layout', e.target.value)}
                    className={inputClass}
                >
                    <option value="card">{t("Centered Helpline Card")}</option>
                    <option value="compact">{t("Compact Horizontal Bar")}</option>
                </select>
            </div>

            <div>
                <label className={labelClass}>{t("Headline")}</label>
                <input
                    type="text"
                    value={props.headline || ''}
                    onChange={(e) => onChange('headline', e.target.value)}
                    placeholder={t("Talk to us to order")}
                    className={inputClass}
                />
            </div>

            {props.layout !== 'compact' && (
                <div>
                    <label className={labelClass}>{t("Subtitle")}</label>
                    <textarea
                        rows={2}
                        value={props.subtitle || ''}
                        onChange={(e) => onChange('subtitle', e.target.value)}
                        placeholder={t("Our team is here to help every day")}
                        className={inputClass}
                    />
                </div>
            )}

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                <div>
                    <label className={labelClass}>{t("Phone Number")}</label>
                    <input
                        type="text"
                        value={props.phoneNumber || ''}
                        onChange={(e) => onChange('phoneNumber', e.target.value)}
                        placeholder="+8801700000000"
                        className={inputClass}
                    />
                    <ContactNumberHint value={props.phoneNumber} />
                </div>
                <div>
                    <label className={labelClass}>{t("Call Button Label")}</label>
                    <input
                        type="text"
                        value={props.callButtonLabel || ''}
                        onChange={(e) => onChange('callButtonLabel', e.target.value)}
                        placeholder={t("Call now")}
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                <div>
                    <label className={labelClass}>{t("WhatsApp Number (with 880)")}</label>
                    <input
                        type="text"
                        value={props.whatsappNumber || ''}
                        onChange={(e) => onChange('whatsappNumber', e.target.value)}
                        placeholder="8801700000000"
                        className={inputClass}
                    />
                    <ContactNumberHint value={props.whatsappNumber} whatsapp />
                </div>
                <div>
                    <label className={labelClass}>{t("WhatsApp Label")}</label>
                    <input
                        type="text"
                        value={props.whatsappButtonLabel || ''}
                        onChange={(e) => onChange('whatsappButtonLabel', e.target.value)}
                        placeholder={t("Send a WhatsApp message")}
                        className={inputClass}
                    />
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Pre-filled WhatsApp Message")}</label>
                <textarea
                    rows={2}
                    value={props.whatsappMessage || ''}
                    onChange={(e) => onChange('whatsappMessage', e.target.value)}
                    placeholder={t("Hello, I would like to order this product.")}
                    className={inputClass}
                />
            </div>

            <div>
                <label className={labelClass}>{t("Availability Note")}</label>
                <input
                    type="text"
                    value={props.availabilityNote || ''}
                    onChange={(e) => onChange('availabilityNote', e.target.value)}
                    placeholder={t("9 AM to 11 PM, seven days a week")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                <div>
                    <label className={labelClass}>{t("Card Bg")}</label>
                    <input
                        type="color"
                        value={props.bgColor || '#f0fdf4'}
                        onChange={(e) => onChange('bgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Border Color</label>
                    <input
                        type="color"
                        value={props.borderColor || '#bbf7d0'}
                        onChange={(e) => onChange('borderColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Call Btn Color")}</label>
                    <input
                        type="color"
                        value={props.callButtonBgColor || '#0f172a'}
                        onChange={(e) => onChange('callButtonBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("WhatsApp Btn Color")}</label>
                    <input
                        type="color"
                        value={props.whatsappButtonBgColor || '#16a34a'}
                        onChange={(e) => onChange('whatsappButtonBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>
        </div>
    );
}

export function StatsCounterBlockInspector({
    props,
    onChange,
}: {
    props: StatsCounterBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const stats: StatCounterItem[] = Array.isArray(props.stats) ? props.stats : [];

    const updateStat = (index: number, field: keyof StatCounterItem, value: unknown) => {
        const next = stats.map((s, i) => (i === index ? { ...s, [field]: value } : s));
        onChange('stats', next);
    };

    const addStat = () => {
        onChange('stats', [
            ...stats,
            { id: `stat_${Date.now()}`, value: '১০০%', label: 'নতুন মেট্রিক', sublabel: '' },
        ]);
    };

    const removeStat = (index: number) => {
        onChange(
            'stats',
            stats.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>{t("Section Title (Optional)")}</label>
                <input
                    type="text"
                    value={props.title || ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    placeholder={t("Our achievements")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Layout</label>
                    <select
                        value={props.layout || 'cards'}
                        onChange={(e) => onChange('layout', e.target.value)}
                        className={inputClass}
                    >
                        <option value="cards">{t("Individual Cards")}</option>
                        <option value="strip">{t("Connected Strip")}</option>
                        <option value="minimal">{t("Minimal (Borderless)")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>{t("Columns")}</label>
                    <select
                        value={String(props.columns || 3)}
                        onChange={(e) => onChange('columns', Number(e.target.value))}
                        className={inputClass}
                    >
                        <option value="2">{t("2 Columns")}</option>
                        <option value="3">{t("3 Columns")}</option>
                        <option value="4">{t("4 Columns")}</option>
                    </select>
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Surface Style")}</label>
                <select
                    value={(props.surfaceStyle as string) || ''}
                    onChange={(e) => onChange('surfaceStyle', e.target.value)}
                    className={inputClass}
                >
                    <option value="">{t("Default (Classic)")}</option>
                    <option value="light">{t("Light")}</option>
                    <option value="soft">{t("Soft")}</option>
                    <option value="tinted">{t("Tinted")}</option>
                    <option value="dark">{t("Dark")}</option>
                </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Number Color")}</label>
                    <input
                        type="color"
                        value={props.accentColor || '#16a34a'}
                        onChange={(e) => onChange('accentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Card Bg")}</label>
                    <input
                        type="color"
                        value={props.cardBgColor || '#ffffff'}
                        onChange={(e) => onChange('cardBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Metrics')} ({stats.length})
                    </span>
                    <button
                        type="button"
                        onClick={addStat}
                        className="inline-flex items-center gap-1 rounded bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        {t("Add")}

                    </button>
                </div>

                {stats.map((stat, idx) => (
                    <div
                        key={stat.id || idx}
                        className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-500">
                                {t('Stat')} #{idx + 1}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeStat(idx)}
                                className="text-slate-400 hover:text-rose-600"
                                aria-label={t("Remove stat")}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={stat.value}
                                onChange={(e) => updateStat(idx, 'value', e.target.value)}
                                placeholder="১৫,০০০+"
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={stat.label}
                                onChange={(e) => updateStat(idx, 'label', e.target.value)}
                                placeholder={t("Happy customers")}
                                className={inputClass}
                            />
                        </div>
                        <input
                            type="text"
                            value={stat.sublabel || ''}
                            onChange={(e) => updateStat(idx, 'sublabel', e.target.value)}
                            placeholder={t("Optional sub-caption")}
                            className={inputClass}
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 items-center">
                            <IconPickerControl
                                label={t("Metric Icon")}
                                value={stat.icon || 'none'}
                                options={[
                                    { label: t("No Icon"), value: 'none' },
                                    { label: t("Users"), value: 'users' },
                                    { label: t("Truck"), value: 'truck' },
                                    { label: t("Shield Check"), value: 'shield-check' },
                                    { label: t("Star"), value: 'star' },
                                    { label: t("Map Pin"), value: 'map-pin' },
                                    { label: t("Package"), value: 'package' },
                                    { label: t("Heart"), value: 'heart' },
                                    { label: t("Award"), value: 'award' },
                                ]}
                                onChange={(value) => updateStat(idx, 'icon', value)}
                                compact
                            />
                            <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={stat.showAccentBar === true}
                                    onChange={(e) => updateStat(idx, 'showAccentBar', e.target.checked)}
                                />
                                {t("Top Accent Bar")}
                            </label>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function BeforeAfterBlockInspector({
    props,
    onChange,
}: {
    props: BeforeAfterBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>{t("Section Title")}</label>
                <input
                    type="text"
                    value={props.title || ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    placeholder={t("See the difference before and after")}
                    className={inputClass}
                />
            </div>

            <div>
                <label className={labelClass}>{t("Subtitle (Optional)")}</label>
                <input
                    type="text"
                    value={props.subtitle || ''}
                    onChange={(e) => onChange('subtitle', e.target.value)}
                    placeholder={t("Drag the slider to compare")}
                    className={inputClass}
                />
            </div>

            <MediaField
                label={t("Before Image")}
                value={props.beforeImageUrl || ''}
                onChange={(value) => onChange('beforeImageUrl', value)}
                placeholder="https://..."
            />

            <MediaField
                label={t("After Image")}
                value={props.afterImageUrl || ''}
                onChange={(value) => onChange('afterImageUrl', value)}
                placeholder="https://..."
            />

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Before Label")}</label>
                    <input
                        type="text"
                        value={props.beforeLabel || ''}
                        onChange={(e) => onChange('beforeLabel', e.target.value)}
                        placeholder={t("Before")}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("After Label")}</label>
                    <input
                        type="text"
                        value={props.afterLabel || ''}
                        onChange={(e) => onChange('afterLabel', e.target.value)}
                        placeholder={t("After")}
                        className={inputClass}
                    />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
                <div>
                    <label className={labelClass}>Aspect Ratio</label>
                    <select
                        value={props.aspectRatio || '16:9'}
                        onChange={(e) => onChange('aspectRatio', e.target.value)}
                        className={inputClass}
                    >
                        <option value="16:9">16:9</option>
                        <option value="4:3">4:3</option>
                        <option value="1:1">1:1</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>{t("Start (%)")}</label>
                    <input
                        type="number"
                        min={10}
                        max={90}
                        value={props.initialPosition ?? 50}
                        onChange={(e) =>
                            onChange('initialPosition', Number.parseInt(e.target.value, 10) || 50)
                        }
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Handle Color")}</label>
                    <input
                        type="color"
                        value={props.accentColor || '#16a34a'}
                        onChange={(e) => onChange('accentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>
        </div>
    );
}

export function OfferBundleBlockInspector({
    props,
    onChange,
}: {
    props: OfferBundleBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    const bundles: OfferBundleItem[] = Array.isArray(props.bundles) ? props.bundles : [];

    const updateBundle = (
        index: number,
        field: keyof OfferBundleItem,
        value: string | boolean
    ) => {
        const next = bundles.map((b, i) => (i === index ? { ...b, [field]: value } : b));
        onChange('bundles', next);
    };

    const addBundle = () => {
        onChange('bundles', [
            ...bundles,
            {
                id: `bnd_${Date.now()}`,
                name: 'নতুন প্যাকেজ',
                badge: '',
                salePrice: '৳৩,৫০০',
                regularPrice: '৳৪,৫০০',
                savingsText: '১,০০০৳ সাশ্রয়',
                featuresText: 'সম্পূর্ণ প্রোডাক্ট সেট\nফ্রি ডেলিভারি',
                ctaText: 'এখনই অর্ডার করুন',
                ctaTarget: '#cod-checkout',
                highlighted: false,
            },
        ]);
    };

    const removeBundle = (index: number) => {
        onChange(
            'bundles',
            bundles.filter((_, i) => i !== index)
        );
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div>
                <label className={labelClass}>{t("Design Variant")}</label>
                <select
                    value={(props.designVariant as string) || ''}
                    onChange={(e) => onChange('designVariant', e.target.value)}
                    className={inputClass}
                >
                    <option value="">{t("Default (Classic)")}</option>
                    <option value="spotlight-cards">{t("Spotlight Cards")}</option>
                    <option value="clean-horizontal">{t("Clean Horizontal")}</option>
                    <option value="dark-luxury">{t("Dark Luxury")}</option>
                </select>
            </div>

            <div>
                <label className={labelClass}>{t("Section Title")}</label>
                <input
                    type="text"
                    value={props.title || ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    placeholder={t("Choose your preferred package")}
                    className={inputClass}
                />
            </div>

            <div>
                <label className={labelClass}>{t("Subtitle")}</label>
                <input
                    type="text"
                    value={props.subtitle || ''}
                    onChange={(e) => onChange('subtitle', e.target.value)}
                    placeholder={t("Save more with our combo packages")}
                    className={inputClass}
                />
            </div>

            <div className="grid grid-cols-3 gap-2">
                <div>
                    <label className={labelClass}>Accent</label>
                    <input
                        type="color"
                        value={props.accentColor || '#16a34a'}
                        onChange={(e) => onChange('accentColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Card Bg")}</label>
                    <input
                        type="color"
                        value={props.cardBgColor || '#ffffff'}
                        onChange={(e) => onChange('cardBgColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
                <div>
                    <label className={labelClass}>Border</label>
                    <input
                        type="color"
                        value={props.borderColor || '#e2e8f0'}
                        onChange={(e) => onChange('borderColor', e.target.value)}
                        className="h-8 w-full cursor-pointer rounded border border-slate-300"
                    />
                </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                        {t('Packages')} ({bundles.length})
                    </span>
                    <button
                        type="button"
                        onClick={addBundle}
                        className="inline-flex items-center gap-1 rounded bg-primary-50 px-2 py-1 text-[10px] font-bold text-primary-700 hover:bg-primary-100"
                    >
                        <Plus className="h-3 w-3" />
                        {t("Add Pack")}

                    </button>
                </div>

                {bundles.map((bundle, idx) => (
                    <div
                        key={bundle.id || idx}
                        className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-600">
                                {t('Package')} #{idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                                <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(bundle.highlighted)}
                                        onChange={(e) =>
                                            updateBundle(idx, 'highlighted', e.target.checked)
                                        }
                                        className="rounded border-slate-300 text-emerald-600"
                                    />
                                    {t("Best Value")}

                                </label>
                                <button
                                    type="button"
                                    onClick={() => removeBundle(idx)}
                                    className="text-slate-400 hover:text-rose-600"
                                    aria-label={t("Remove package")}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={bundle.name}
                                onChange={(e) => updateBundle(idx, 'name', e.target.value)}
                                placeholder={t("Package name")}
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={bundle.badge || ''}
                                onChange={(e) => updateBundle(idx, 'badge', e.target.value)}
                                placeholder={t("Badge (e.g. Popular)")}
                                className={inputClass}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={bundle.salePrice}
                                onChange={(e) => updateBundle(idx, 'salePrice', e.target.value)}
                                placeholder="৳৬,৫০০"
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={bundle.regularPrice || ''}
                                onChange={(e) => updateBundle(idx, 'regularPrice', e.target.value)}
                                placeholder="৳৯,০০০"
                                className={inputClass}
                            />
                        </div>

                        <input
                            type="text"
                            value={bundle.savingsText || ''}
                            onChange={(e) => updateBundle(idx, 'savingsText', e.target.value)}
                            placeholder="২,৫০০৳ সাশ্রয়"
                            className={inputClass}
                        />

                        <textarea
                            rows={3}
                            value={bundle.featuresText || ''}
                            onChange={(e) => updateBundle(idx, 'featuresText', e.target.value)}
                            placeholder={t("One feature per line...")}
                            className={inputClass}
                        />

                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={bundle.ctaText || ''}
                                onChange={(e) => updateBundle(idx, 'ctaText', e.target.value)}
                                placeholder="এখনই অর্ডার করুন"
                                className={inputClass}
                            />
                        </div>
                        <CtaDestinationControl value={bundle.ctaTarget || ''} onChange={(value) => updateBundle(idx, 'ctaTarget', value)} />
                    </div>
                ))}
            </div>
        </div>
    );
}


export function FloatingChatBlockInspector({
    props,
    onChange,
}: {
    props: FloatingChatBlockProps;
    onChange: (key: string, value: unknown) => void;
}) {
    const { t } = useInspectorLabels();
    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>Position</label>
                    <select
                        value={props.position || 'bottom-right'}
                        onChange={(e) => onChange('position', e.target.value)}
                        className={inputClass}
                    >
                        <option value="bottom-right">{t("Bottom Right")}</option>
                        <option value="bottom-left">{t("Bottom Left")}</option>
                    </select>
                </div>
                <div>
                    <label className={labelClass}>{t("Trigger Color")}</label>
                    <div className="flex items-center gap-1.5">
                        <input
                            type="color"
                            value={props.primaryColor || '#f96d16'}
                            onChange={(e) => onChange('primaryColor', e.target.value)}
                            className="h-7 w-7 cursor-pointer rounded border border-slate-200 p-0.5"
                        />
                        <input
                            type="text"
                            value={props.primaryColor || ''}
                            onChange={(e) => onChange('primaryColor', e.target.value)}
                            placeholder="#f96d16"
                            className={inputClass}
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className={labelClass}>{t("Button Pill Text")}</label>
                    <input
                        type="text"
                        value={props.buttonLabel ?? ''}
                        onChange={(e) => onChange('buttonLabel', e.target.value)}
                        placeholder={t("Chat with us")}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>{t("Greeting Title")}</label>
                    <input
                        type="text"
                        value={props.greetingTitle ?? ''}
                        onChange={(e) => onChange('greetingTitle', e.target.value)}
                        placeholder={t("Need help?")}
                        className={inputClass}
                    />
                </div>
            </div>

            <div>
                <label className={labelClass}>{t("Greeting Subtitle")}</label>
                <input
                    type="text"
                    value={props.greetingSubtitle ?? ''}
                    onChange={(e) => onChange('greetingSubtitle', e.target.value)}
                    placeholder={t("Contact us using any channel")}
                    className={inputClass}
                />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={props.pulseAnimation !== false}
                        onChange={(e) => onChange('pulseAnimation', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                    <span>{t("Pulse Ring")}</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={Boolean(props.defaultOpen)}
                        onChange={(e) => onChange('defaultOpen', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                    <span>{t("Open by Default")}</span>
                </label>
            </div>

            {/* Channel 1: Phone Call */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer">
                    <span>{t("Phone Call")}</span>
                    <input
                        type="checkbox"
                        checked={props.showCall !== false}
                        onChange={(e) => onChange('showCall', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                </label>
                {props.showCall !== false && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <input
                            type="text"
                            value={props.phoneNumber || ''}
                            onChange={(e) => onChange('phoneNumber', e.target.value)}
                            placeholder="+8801700000000"
                            aria-label={t('Phone Number')}
                            className={inputClass}
                        />
                        <input
                            type="text"
                            value={props.callLabel || ''}
                            onChange={(e) => onChange('callLabel', e.target.value)}
                            placeholder={t("Call directly")}
                            className={inputClass}
                        />
                        <div className="col-span-2"><ContactNumberHint value={props.phoneNumber} /></div>
                    </div>
                )}
            </div>

            {/* Channel 2: WhatsApp */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-emerald-700 cursor-pointer">
                    <span>WhatsApp</span>
                    <input
                        type="checkbox"
                        checked={props.showWhatsApp !== false}
                        onChange={(e) => onChange('showWhatsApp', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                </label>
                {props.showWhatsApp !== false && (
                    <div className="space-y-1.5 pt-1">
                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="text"
                                value={props.whatsappNumber || ''}
                                onChange={(e) => onChange('whatsappNumber', e.target.value)}
                                placeholder="8801700000000"
                                aria-label={t('WhatsApp Number')}
                                className={inputClass}
                            />
                            <input
                                type="text"
                                value={props.whatsappLabel || ''}
                                onChange={(e) => onChange('whatsappLabel', e.target.value)}
                                placeholder={t("WhatsApp message")}
                                className={inputClass}
                            />
                        </div>
                        <ContactNumberHint value={props.whatsappNumber} whatsapp />
                        <input
                            type="text"
                            value={props.whatsappMessage || ''}
                            onChange={(e) => onChange('whatsappMessage', e.target.value)}
                            placeholder={t("Pre-filled WhatsApp message...")}
                            className={inputClass}
                        />
                    </div>
                )}
            </div>

            {/* Channel 3: Facebook Messenger */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-blue-600 cursor-pointer">
                    <span>Facebook Messenger</span>
                    <input
                        type="checkbox"
                        checked={props.showMessenger !== false}
                        onChange={(e) => onChange('showMessenger', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                </label>
                {props.showMessenger !== false && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <input
                            type="text"
                            value={props.messengerUsername || ''}
                            onChange={(e) => onChange('messengerUsername', e.target.value)}
                            placeholder={t("page username or m.me/...")}
                            className={inputClass}
                        />
                        <input
                            type="text"
                            value={props.messengerLabel || ''}
                            onChange={(e) => onChange('messengerLabel', e.target.value)}
                            placeholder={t("Messenger chat")}
                            className={inputClass}
                        />
                    </div>
                )}
            </div>

            {/* Channel 4: Telegram */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-sky-600 cursor-pointer">
                    <span>Telegram</span>
                    <input
                        type="checkbox"
                        checked={Boolean(props.showTelegram)}
                        onChange={(e) => onChange('showTelegram', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                </label>
                {props.showTelegram && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <input
                            type="text"
                            value={props.telegramUsername || ''}
                            onChange={(e) => onChange('telegramUsername', e.target.value)}
                            placeholder={t("username (no @)")}
                            className={inputClass}
                        />
                        <input
                            type="text"
                            value={props.telegramLabel || ''}
                            onChange={(e) => onChange('telegramLabel', e.target.value)}
                            placeholder={t("Telegram chat")}
                            className={inputClass}
                        />
                    </div>
                )}
            </div>

            {/* Channel 5: Email */}
            <div className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                    <span>Email</span>
                    <input
                        type="checkbox"
                        checked={Boolean(props.showEmail)}
                        onChange={(e) => onChange('showEmail', e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-primary-600"
                    />
                </label>
                {props.showEmail && (
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <input
                            type="email"
                            value={props.emailAddress || ''}
                            onChange={(e) => onChange('emailAddress', e.target.value)}
                            placeholder="support@store.com"
                            className={inputClass}
                        />
                        <input
                            type="text"
                            value={props.emailLabel || ''}
                            onChange={(e) => onChange('emailLabel', e.target.value)}
                            placeholder={t("Email us")}
                            className={inputClass}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
