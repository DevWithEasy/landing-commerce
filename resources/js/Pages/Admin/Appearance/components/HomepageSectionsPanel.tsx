import { useState } from 'react';
import { ImagePlus, LayoutList } from 'lucide-react';
import { MediaPickerModal } from '@/Builder/components/MediaPickerModal';
import { Button } from '@/Shared/Button';
import { SafeImage } from '@/Shared/SafeImage';
import type { AddedSectionItem, HomepageSectionItem } from '@/types/storefront';
import { CollapsibleItem, Field, moveItem, MoveButtons, Panel, Select, Toggle } from './HeaderFooterControls';
import type { Translate } from './StorefrontCustomizerControls';
import { sectionLayouts, sectionName, sectionSources } from './homepageSectionLabels';

export interface CategoryOption { id: number; name: string }

/** Mirrors HomepageSections::MAX_ADDED on the server. */
const MAX_ADDED = 12;
const LIMITS = [4, 6, 8, 12];

const newId = () => `sec-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`}`;

export function HomepageSectionsPanel({ sections, categories, onChange, t, bn }: { sections: HomepageSectionItem[]; categories: CategoryOption[]; onChange: (sections: HomepageSectionItem[]) => void; t: Translate; bn: boolean }) {
    const [lastAdded, setLastAdded] = useState<string | null>(null);
    const [pickerFor, setPickerFor] = useState<string | null>(null);
    const addedCount = sections.filter((item) => item.id).length;
    const change = (index: number, patch: Record<string, unknown>) => onChange(sections.map((item, i) => i === index ? { ...item, ...patch } as HomepageSectionItem : item));
    const add = (key: AddedSectionItem['key']) => {
        const id = newId();
        const text = { id, enabled: true, title: '', subtitle: '' };
        const item: AddedSectionItem = key === 'products'
            ? { ...text, key, view_all_label: 'View All', layout: 'carousel', source: 'latest', category_id: null, limit: 8 }
            : { ...text, key, view_all_label: '', layout: 'boxed', image_url: '', link_url: '' };
        setLastAdded(id);
        onChange([...sections, item]);
    };
    const isBanner = (item: HomepageSectionItem) => item.key === 'image_banner';

    return <Panel title={t('Homepage sections', 'হোমপেজ সেকশন')} collapsible>
        <p className="text-xs text-slate-500">{t('Change the order, hide sections, or add your own. Entered storefront text is not translated.', 'সেকশনের ক্রম বদলান, লুকান বা নতুন সেকশন যোগ করুন। আপনার লেখা storefront text অনুবাদ করা হয় না।')}</p>
        {sections.map((item, index) => {
            const layouts = sectionLayouts(item.key, t);
            const name = sectionName(item.key, t);
            return <CollapsibleItem key={item.id ?? item.key} initiallyOpen={index === 0 || item.id === lastAdded} title={`${name}${item.id && item.title ? `: ${item.title}` : ''}${item.enabled ? '' : ` (${t('hidden', 'লুকানো')})`}`}>
                <MoveButtons index={index} length={sections.length} bn={bn} move={(delta) => onChange(moveItem(sections, index, delta))} remove={item.id ? () => onChange(sections.filter((entry) => entry.id !== item.id)) : undefined} />
                <Toggle label={t('Show section', 'সেকশন দেখান')} checked={item.enabled} onChange={(enabled) => change(index, { enabled })} />
                {item.key === 'products' && <div className="grid gap-3 sm:grid-cols-2">
                    <Select label={t('Which products', 'কোন পণ্য দেখাবে')} value={item.source} onChange={(source) => change(index, { source })}>{sectionSources(t).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
                    <Select label={t('Number of products', 'কয়টি পণ্য')} value={String(item.limit)} onChange={(limit) => change(index, { limit: Number(limit) })}>{LIMITS.map((limit) => <option key={limit} value={limit}>{limit}</option>)}</Select>
                    {item.source === 'category' && <Select label={t('Category', 'ক্যাটাগরি')} value={item.category_id ? String(item.category_id) : ''} onChange={(value) => change(index, { category_id: value ? Number(value) : null })}><option value="">{t('Choose a category', 'ক্যাটাগরি বাছুন')}</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select>}
                </div>}
                {item.key === 'products' && item.source !== 'best_selling' && <p className="text-xs text-slate-500">{t('If no product matches, the store does not show this section.', 'কোনো পণ্য না মিললে দোকানে এই সেকশন দেখা যাবে না।')}</p>}
                {item.key === 'products' && item.source === 'best_selling' && <p className="text-xs text-slate-500">{t('Shown once the store has orders. Cancelled and returned orders are not counted.', 'দোকানে অর্ডার এলে দেখা যাবে। বাতিল ও ফেরত আসা অর্ডার গোনা হয় না।')}</p>}
                {layouts.length > 0 && <Select label={t('Section layout', 'সেকশনের লেআউট')} value={item.layout ?? layouts[0][0]} onChange={(layout) => change(index, { layout })}>{layouts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>}
                {item.key === 'image_banner' && <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">{t('Banner image', 'ব্যানারের ছবি')}</p>
                    {item.image_url && <div className="h-20 w-44 overflow-hidden rounded border bg-slate-50"><SafeImage src={item.image_url} alt={t('Banner image', 'ব্যানারের ছবি')} className="h-full w-full object-cover" /></div>}
                    <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setPickerFor(item.id)}>{t('Choose image', 'ছবি বাছুন')}</Button>{item.image_url && <Button variant="secondary" size="sm" onClick={() => change(index, { image_url: '' })}>{t('Remove image', 'ছবি সরান')}</Button>}</div>
                    <Field label={t('Link when clicked', 'ক্লিক করলে যে লিংকে যাবে')} maxLength={2048} value={item.link_url} onChange={(link_url) => change(index, { link_url })} />
                </div>}
                <Field label={t('Section title', 'সেকশনের শিরোনাম')} maxLength={160} value={item.title} onChange={(title) => change(index, { title })} />
                <Field label={t('Section subtitle', 'সেকশনের সাবটাইটেল')} maxLength={300} value={item.subtitle} onChange={(subtitle) => change(index, { subtitle })} />
                <Field label={isBanner(item) ? t('Button label', 'বাটনের লেখা') : t('View all label', 'সব দেখার বাটনের লেখা')} maxLength={120} value={item.view_all_label} onChange={(view_all_label) => change(index, { view_all_label })} />
            </CollapsibleItem>;
        })}
        <div className="rounded-lg border border-dashed border-slate-300 p-3">
            <p className="text-sm font-semibold text-slate-800">{t('Add a section', 'নতুন সেকশন যোগ করুন')}</p>
            <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" disabled={addedCount >= MAX_ADDED} onClick={() => add('products')}><LayoutList size={14} className="mr-1.5" aria-hidden="true" />{t('Products', 'পণ্য')}</Button>
                <Button variant="outline" size="sm" disabled={addedCount >= MAX_ADDED} onClick={() => add('image_banner')}><ImagePlus size={14} className="mr-1.5" aria-hidden="true" />{t('Image banner', 'ছবির ব্যানার')}</Button>
            </div>
            <p className="mt-2 text-xs text-slate-500">{addedCount >= MAX_ADDED ? t('You have added the most sections allowed. Remove one to add another.', 'সর্বোচ্চ সংখ্যক সেকশন যোগ হয়ে গেছে। আরেকটি যোগ করতে একটি সরান।') : t('New sections go to the bottom. Use Move up to place them.', 'নতুন সেকশন সবার নিচে যোগ হয়। “উপরে” চেপে জায়গামতো নিন।')}</p>
        </div>
        <MediaPickerModal open={pickerFor !== null} language={bn ? 'bn' : 'en'} title={t('Choose banner image', 'ব্যানারের ছবি বাছুন')} onClose={() => setPickerFor(null)} onSelect={(media) => { onChange(sections.map((item) => item.key === 'image_banner' && item.id === pickerFor ? { ...item, image_url: media.url } : item)); setPickerFor(null); }} />
    </Panel>;
}
