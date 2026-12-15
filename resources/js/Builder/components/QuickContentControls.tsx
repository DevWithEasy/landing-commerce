import type { Block, BlockType, FeatureBadgeItem } from '@/types';
import { safeContactPhone } from '../blocks/businessContactLinks';
import { whatsappNumber } from '../blocks/ctaLinks';
import { MediaField } from './MediaPickerModal';
import { ColorControl, SelectControl, TextareaControl, TextControl } from './controls';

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
    const props = block.props as unknown as Record<string, unknown>;
    const badgeItems: FeatureBadgeItem[] = block.type === 'FeatureBadgeListBlock' && Array.isArray(props.items) ? props.items as FeatureBadgeItem[] : [];
    return <div className="space-y-3">
        <p className="text-[11px] leading-relaxed text-slate-600">মূল লেখা ও ছবি এখানে বদলান। তালিকা, যোগাযোগের মাধ্যম, গন্তব্য এবং বাকি সব সেটিংস নিচের বিস্তারিত অংশে আছে। এই তথ্য সব ডিভাইসে একই থাকবে।</p>
        {block.type === 'FeatureBadgeListBlock' && <div className="space-y-2">
            {badgeItems.map((item, index) => <div key={item.id} className="flex items-end gap-2">
                <div className="min-w-0 flex-1"><TextControl label={`বৈশিষ্ট্য ${index + 1}`} value={item.text} onChange={(text) => onChange('items', badgeItems.map((entry, i) => i === index ? { ...entry, text } : entry))} /></div>
                <button type="button" aria-label={`বৈশিষ্ট্য ${index + 1} সরান`} onClick={() => onChange('items', badgeItems.filter((_, i) => i !== index))} className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-700">সরান</button>
            </div>)}
            <button type="button" onClick={() => { const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`; onChange('items', [...badgeItems, { id: `fb_${id}`, text: '' }]); }} className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold">বৈশিষ্ট্য যোগ করুন</button>
        </div>}
        {(fields[block.type] || []).map((field) => {
            const value = typeof props[field.key] === 'string' ? props[field.key] as string : '';
            const change = (next: string) => onChange(field.key, next);
            if (block.type === 'DividerBlock' && props.lineStyle === 'none' && field.kind !== 'dividerMode') return null;
            if (field.kind === 'dividerMode') return <SelectControl key={field.key} label={field.label} value={value || 'solid'} options={[{ label: 'সরল রেখা · Solid', value: 'solid' }, { label: 'ড্যাশ · Dashed', value: 'dashed' }, { label: 'বিন্দু · Dotted', value: 'dotted' }, { label: 'Gradient', value: 'gradient' }, { label: 'ফাঁকা জায়গা · Spacer', value: 'none' }]} onChange={change} />;
            if (field.kind === 'dividerColor') return <ColorControl key={field.key} label={field.label} value={value} fallback="#e2e8f0" onChange={change} />;
            if (field.kind === 'image') return <MediaField key={field.key} label={field.label} value={value} onChange={change} />;
            if (field.kind === 'textarea') return <TextareaControl key={field.key} label={field.label} value={value} onChange={change} rows={3} />;
            const invalid = value.trim() && (field.kind === 'phone' ? !safeContactPhone(value) : field.kind === 'whatsapp' ? !whatsappNumber(value) : false);
            return <div key={field.key}>
                <TextControl label={field.label} value={value} onChange={change} />
                {(field.kind === 'phone' || field.kind === 'whatsapp') && <p role={invalid ? 'alert' : undefined} className={`mt-1 text-[10px] ${invalid ? 'text-amber-800' : 'text-slate-500'}`}>{field.kind === 'whatsapp' ? 'দেশের কোডসহ ইংরেজি অঙ্কে ৮–১৫ সংখ্যা; শুরুতে ০ নয়।' : 'ইংরেজি অঙ্কে ৩–২০ সংখ্যার নম্বর দিন।'} ভুল বা খালি থাকলে বাটন দেখাবে না।</p>}
            </div>;
        })}
    </div>;
}
