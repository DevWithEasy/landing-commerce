import { Images, Palette, Plus, Trash2, Zap } from 'lucide-react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { MediaField } from '../MediaPickerModal';
import { ColorControl, ControlGrid, ControlSection, NumberUnitControl, SliderControl, TextControl, ToggleControl } from '../controls';
import type { ScreenshotReviewCarouselBlockProps, ScreenshotReviewItem } from '@/types/builder';

export function ScreenshotReviewInspector({ props, onChange }: { props: ScreenshotReviewCarouselBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const items = Array.isArray(props.items) ? props.items : [];
    const update = (index: number, key: keyof ScreenshotReviewItem, value: string) => onChange('items', items.map((item, i) => i === index ? { ...item, [key]: value } : item));
    const reorder = (index: number, direction: number) => {
        const target = index + direction;
        if (target < 0 || target >= items.length) return;
        const next = [...items]; [next[index], next[target]] = [next[target], next[index]]; onChange('items', next);
    };
    const limit = (value: string, max: number) => Array.from(value).slice(0, max).join('');
    return <div className="space-y-2">
        <ControlSection title={bn ? 'শিরোনাম' : 'Heading'} icon={Images} defaultOpen>
            <ToggleControl label={bn ? 'শিরোনাম দেখান' : 'Show title'} checked={props.showTitle !== false} onChange={v => onChange('showTitle', v)} />
            <TextControl label={bn ? 'শিরোনাম' : 'Title'} value={props.title || ''} onChange={v => onChange('title', limit(v, 120))} />
            <ToggleControl label={bn ? 'উপশিরোনাম দেখান' : 'Show subtitle'} checked={props.showSubtitle !== false} onChange={v => onChange('showSubtitle', v)} />
            <TextControl label={bn ? 'বিবরণ' : 'Subtitle'} value={props.subtitle || ''} onChange={v => onChange('subtitle', limit(v, 300))} />
        </ControlSection>
        <ControlSection title={`${bn ? 'রিভিউ' : 'Reviews'} (${items.length}/20)`} icon={Images} action={<button type="button" disabled={items.length >= 20} onClick={() => onChange('items', [...items, { id: `review_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, imageUrl: '', authorName: '', source: '', label: '' }])} className="flex items-center gap-1 text-xs text-primary-700 disabled:opacity-40"><Plus size={14} /> {bn ? 'যোগ করুন' : 'Add'}</button>}>
            <div className="space-y-2">{items.map((item, index) => <details key={item.id || index} open={index === 0 ? true : undefined} className="rounded-lg border border-gray-200 bg-gray-50 p-2">
                <summary className="cursor-pointer text-xs font-bold">{bn ? 'রিভিউ' : 'Review'} {index + 1}{item.authorName ? ` · ${item.authorName}` : ''}</summary>
                <div className="space-y-2 pt-2"><MediaField label={bn ? 'রিভিউ স্ক্রিনশট (PNG/JPG/WebP)' : 'Review screenshot (PNG/JPG/WebP)'} value={item.imageUrl || ''} onChange={v => update(index, 'imageUrl', v)} compact />
                <TextControl label={bn ? 'গ্রাহকের নাম' : 'Customer name'} value={item.authorName || ''} onChange={v => update(index, 'authorName', limit(v, 120))} />
                <TextControl label={bn ? 'উৎস' : 'Source'} value={item.source || ''} onChange={v => update(index, 'source', limit(v, 120))} />
                <TextControl label={bn ? 'লেবেল' : 'Label'} value={item.label || ''} onChange={v => update(index, 'label', limit(v, 60))} />
                <div className="flex gap-3 text-xs text-primary-700">
                    <button type="button" disabled={index === 0} className="disabled:opacity-40" onClick={() => reorder(index, -1)}>{bn ? 'উপরে নিন' : 'Move up'}</button>
                    <button type="button" disabled={index === items.length - 1} className="disabled:opacity-40" onClick={() => reorder(index, 1)}>{bn ? 'নিচে নিন' : 'Move down'}</button>
                </div>
                <button type="button" className="flex items-center gap-1 text-xs text-rose-600" onClick={() => onChange('items', items.filter((_, i) => i !== index))}><Trash2 size={14} /> {bn ? 'মুছুন' : 'Remove'}</button></div>
            </details>)}</div>
        </ControlSection>
        <ControlSection title={bn ? 'ক্যারোজেল সেটিংস' : 'Carousel settings'} icon={Zap}>
            <ToggleControl label={bn ? 'স্বয়ংক্রিয়ভাবে চলবে' : 'Auto scroll'} checked={props.autoplay === true} onChange={v => onChange('autoplay', v)} />
            <SliderControl label={bn ? 'সময় (সেকেন্ড)' : 'Interval (seconds)'} value={String(Math.round((props.autoplayInterval || 5000) / 1000))} unit="s" min={2} max={15} step={1} onChange={v => onChange('autoplayInterval', (Number(v) || 5) * 1000)} />
        </ControlSection>
        <ControlSection title={bn ? 'ডিজাইন ও রঙ' : 'Design'} icon={Palette}><ControlGrid>
            {([['titleColor', bn ? 'শিরোনামের রঙ' : 'Title Color', '#b94026'], ['subtitleColor', bn ? 'বিবরণের রঙ' : 'Subtitle Color', '#6b625d'], ['cardColor', bn ? 'কার্ডের রঙ' : 'Card Color', '#ffffff'], ['textColor', bn ? 'টেক্সট রঙ' : 'Text Color', '#302019'], ['accentColor', bn ? 'অ্যাকসেন্ট রঙ' : 'Accent Color', '#b94026'], ['labelColor', bn ? 'লেবেল ব্যাকগ্রাউন্ড' : 'Label Background', '#f4e8a8']] as const).map(([key, label, fallback]) => <ColorControl key={key} label={label} value={props[key] || ''} fallback={fallback} onChange={v => onChange(key, v)} />)}
            <NumberUnitControl label={bn ? 'শিরোনামের সাইজ' : 'Title Font Size'} value={props.titleSize || '48px'} unit="px" min={12} max={96} onChange={v => onChange('titleSize', v)} />
            <NumberUnitControl label={bn ? 'কার্ড রাউন্ডনেস' : 'Card Border Radius'} value={props.cardRadius || '14px'} unit="px" min={0} max={60} onChange={v => onChange('cardRadius', v)} />
        </ControlGrid></ControlSection>
    </div>;
}
