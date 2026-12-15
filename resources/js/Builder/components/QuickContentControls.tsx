import type { Block, BlockType, FeatureBadgeItem } from '@/types';
import { safeContactPhone } from '../blocks/businessContactLinks';
import { whatsappNumber } from '../blocks/ctaLinks';
import { MediaField } from './MediaPickerModal';
import { ColorControl, SelectControl, TextareaControl, TextControl } from './controls';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

const englishLabels: Record<string, string> = { salePrice: 'Sale price', regularPrice: 'Regular price', discountBadge: 'Discount text', title: 'Title', subtitle: 'Subtitle', leftHeader: 'First column name', rightHeader: 'Second column name', lineStyle: 'Divider style', label: 'Center label', color: 'Line color', message: 'Message', badgeText: 'Badge text', linkText: 'Link text', headline: 'Headline', description: 'Description', sealText: 'Seal text', phoneNumber: 'Phone number', whatsappNumber: 'WhatsApp number', beforeImageUrl: 'Before image', afterImageUrl: 'After image', buttonLabel: 'Button text', greetingTitle: 'Greeting title', greetingSubtitle: 'Greeting message' };
const bengaliLabel = (label: string) => label.split(' · ')[0];

type Field = { key: string; label: string; kind?: 'textarea' | 'image' | 'phone' | 'whatsapp' | 'dividerMode' | 'dividerColor' };
const fields: Partial<Record<BlockType, Field[]>> = {
    PriceBoxBlock: [{ key: 'salePrice', label: 'বিক্রয় মূল্য · Sale price' }, { key: 'regularPrice', label: 'আগের মূল্য · Regular price' }, { key: 'discountBadge', label: 'ছাড়ের লেখা' }],
    ComparisonTableBlock: [{ key: 'title', label: 'শিরোনাম · Title' }, { key: 'subtitle', label: 'বিবরণ · Subtitle', kind: 'textarea' }, { key: 'leftHeader', label: 'প্রথম কলামের নাম' }, { key: 'rightHeader', label: 'দ্বিতীয় কলামের নাম' }],
    DividerBlock: [{ key: 'lineStyle', label: 'ধরন · Divider', kind: 'dividerMode' }, { key: 'label', label: 'মাঝের লেখা · Label' }, { key: 'color', label: 'লাইনের রং · Color', kind: 'dividerColor' }],
    AnnouncementBarBlock: [{ key: 'message', label: 'ঘোষণা · Message' }, { key: 'badgeText', label: 'ব্যাজের লেখা' }, { key: 'linkText', label: 'লিংকের লেখা' }],
    StepsTimelineBlock: [{ key: 'title', label: 'শিরোনাম · Title' }, { key: 'subtitle', label: 'বিবরণ · Subtitle', kind: 'textarea' }],
    GuaranteeBannerBlock: [{ key: 'headline', label: 'শিরোনাম · Headline' }, { key: 'description', label: 'বিবরণ · Description', kind: 'textarea' }, { key: 'sealText', label: 'সিলের লেখা' }],
    WhatsAppCallCtaBlock: [{ key: 'headline', label: 'শিরোনাম · Headline' }, { key: 'phoneNumber', label: 'ফোন নম্বর', kind: 'phone' }, { key: 'whatsappNumber', label: 'WhatsApp নম্বর', kind: 'whatsapp' }],
    StatsCounterBlock: [{ key: 'title', label: 'শিরোনাম · Title' }],
    BeforeAfterBlock: [{ key: 'title', label: 'শিরোনাম · Title' }, { key: 'beforeImageUrl', label: 'আগের ছবি · Before', kind: 'image' }, { key: 'afterImageUrl', label: 'পরের ছবি · After', kind: 'image' }],
    OfferBundleBlock: [{ key: 'title', label: 'শিরোনাম · Title' }, { key: 'subtitle', label: 'বিবরণ · Subtitle', kind: 'textarea' }],
    FloatingChatBlock: [{ key: 'buttonLabel', label: 'বাটনের লেখা' }, { key: 'greetingTitle', label: 'স্বাগত শিরোনাম' }, { key: 'greetingSubtitle', label: 'স্বাগত বার্তা', kind: 'textarea' }],
};

export function hasQuickContent(type: BlockType): boolean { return type === 'FeatureBadgeListBlock' || Boolean(fields[type]?.length); }

/** A shortcut to existing props; the complete inspector remains available below it. */
export function QuickContentControls({ block, onChange }: { block: Block; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const props = block.props as unknown as Record<string, unknown>;
    const badgeItems: FeatureBadgeItem[] = block.type === 'FeatureBadgeListBlock' && Array.isArray(props.items) ? props.items as FeatureBadgeItem[] : [];
    return <div className="space-y-3">
        <p className="text-[11px] leading-relaxed text-slate-600">{bn ? 'মূল লেখা ও ছবি এখানে বদলান। তালিকা, যোগাযোগের মাধ্যম, গন্তব্য এবং বাকি সব সেটিংস নিচের বিস্তারিত অংশে আছে। এই তথ্য সব ডিভাইসে একই থাকবে।' : 'Edit the main text and images here. Lists, contact methods, destinations and all other settings are in the detailed section below. This content is shared across devices.'}</p>
        {block.type === 'FeatureBadgeListBlock' && <div className="space-y-2">
            {badgeItems.map((item, index) => <div key={item.id} className="flex items-end gap-2">
                <div className="min-w-0 flex-1"><TextControl label={bn ? `বৈশিষ্ট্য ${index + 1}` : `Feature ${index + 1}`} value={item.text} onChange={(text) => onChange('items', badgeItems.map((entry, i) => i === index ? { ...entry, text } : entry))} /></div>
                <button type="button" aria-label={bn ? `বৈশিষ্ট্য ${index + 1} সরান` : `Remove feature ${index + 1}`} onClick={() => onChange('items', badgeItems.filter((_, i) => i !== index))} className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-700">{bn ? 'সরান' : 'Remove'}</button>
            </div>)}
            <button type="button" onClick={() => { const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`; onChange('items', [...badgeItems, { id: `fb_${id}`, text: '' }]); }} className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold">{bn ? 'বৈশিষ্ট্য যোগ করুন' : 'Add feature'}</button>
        </div>}
        {(fields[block.type] || []).map((field) => {
            const label = bn ? bengaliLabel(field.label) : (englishLabels[field.key] ?? field.label);
            const value = typeof props[field.key] === 'string' ? props[field.key] as string : '';
            const change = (next: string) => onChange(field.key, next);
            if (block.type === 'DividerBlock' && props.lineStyle === 'none' && field.kind !== 'dividerMode') return null;
            if (field.kind === 'dividerMode') return <SelectControl key={field.key} label={label} value={value || 'solid'} options={[{ label: bn ? 'সরল রেখা' : 'Solid', value: 'solid' }, { label: bn ? 'ড্যাশ' : 'Dashed', value: 'dashed' }, { label: bn ? 'বিন্দু' : 'Dotted', value: 'dotted' }, { label: bn ? 'গ্রেডিয়েন্ট' : 'Gradient', value: 'gradient' }, { label: bn ? 'ফাঁকা জায়গা' : 'Spacer', value: 'none' }]} onChange={change} />;
            if (field.kind === 'dividerColor') return <ColorControl key={field.key} label={label} value={value} fallback="#e2e8f0" onChange={change} />;
            if (field.kind === 'image') return <MediaField key={field.key} label={label} value={value} onChange={change} />;
            if (field.kind === 'textarea') return <TextareaControl key={field.key} label={label} value={value} onChange={change} rows={3} />;
            const invalid = value.trim() && (field.kind === 'phone' ? !safeContactPhone(value) : field.kind === 'whatsapp' ? !whatsappNumber(value) : false);
            return <div key={field.key}>
                <TextControl label={label} value={value} onChange={change} />
                {(field.kind === 'phone' || field.kind === 'whatsapp') && <p role={invalid ? 'alert' : undefined} className={`mt-1 text-[10px] ${invalid ? 'text-amber-800' : 'text-slate-500'}`}>{field.kind === 'whatsapp' ? (bn ? 'দেশের কোডসহ ইংরেজি অঙ্কে ৮–১৫ সংখ্যা; শুরুতে ০ নয়।' : 'Use 8–15 digits including the country code; do not start with 0.') : (bn ? 'ইংরেজি অঙ্কে ৩–২০ সংখ্যার নম্বর দিন।' : 'Use a phone number with 3–20 digits.')} {bn ? 'ভুল বা খালি থাকলে বাটন দেখাবে না।' : 'The button will not appear if the value is invalid or empty.'}</p>}
            </div>;
        })}
    </div>;
}
