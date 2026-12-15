import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useState } from 'react';
import { ChevronDown, ChevronUp, Images, Plus, Trash2 } from 'lucide-react';
import type { ImageGalleryBlockProps, ImageGalleryItem } from '@/types/builder';
import { safeGalleryImageUrl } from '../../blocks/galleryImageUrl';
import { MediaField, MediaLibraryAddButton } from '../MediaPickerModal';
import { ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

const newId = () => `image_${typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
const options = (values: string[]) => values.map(value => ({ label: value, value }));

export function ImageGalleryInspector({ props, onChange }: { props: ImageGalleryBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const images = Array.isArray(props.galleryImages) ? props.galleryImages : [];
    const [omitted, setOmitted] = useState(0);
    const save = (next: ImageGalleryItem[]) => onChange('galleryImages', next);
    const update = (index: number, patch: Partial<ImageGalleryItem>) => save(images.map((image, i) => i === index ? { ...image, ...patch } : image));
    const move = (index: number, delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= images.length) return;
        const next = [...images]; [next[index], next[target]] = [next[target], next[index]]; save(next);
    };
    return <div className="space-y-2">
        <ControlSection title={bn ? 'গ্যালারি' : 'Gallery'} icon={Images} defaultOpen>
            <TextControl label={bn ? 'সেকশনের শিরোনাম' : 'Section heading'} value={props.title || ''} onChange={value => onChange('title', value.slice(0, 120))} />
            <TextareaControl label={bn ? 'বিবরণ' : 'Description'} value={props.description || ''} rows={3} onChange={value => onChange('description', value.slice(0, 1000))} />
        </ControlSection>
        <ControlSection title={bn ? `ছবি (${images.length}/24)` : `Images (${images.length}/24)`} icon={Images}>
            <p className="text-xs text-slate-600">{bn ? 'ছবির অর্থ বোঝায় এমন alt text লিখুন। শুধুই সাজসজ্জার ছবি হলে alt খালি রাখুন। একসঙ্গে সর্বোচ্চ ২৪টি ছবি রাখা যাবে।' : 'Write descriptive alt text. Leave it empty for decorative images. Up to 24 images are allowed.'}</p>
            {images.length < 24 && <MediaLibraryAddButton label={bn ? 'ছবি বেছে নিন' : 'Choose images'} onSelect={selected => { setOmitted(Math.max(0, selected.length - (24 - images.length))); save([...images, ...selected.slice(0, 24 - images.length).map(item => ({ id: newId(), imageUrl: item.url, altText: (item.alt_text || '').slice(0, 200), caption: '', visible: true }))]); }} />}
            {omitted > 0 && <p role="status" className="text-xs text-amber-700">{bn ? `সর্বোচ্চ ২৪টি ছবির সীমার কারণে ${omitted}টি নির্বাচিত ছবি যোগ হয়নি।` : `${omitted} selected images were not added because the limit is 24.`}</p>}
            {images.map((image, index) => <div key={image.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="flex items-center justify-between"><span className="text-xs font-semibold">{bn ? `ছবি ${index + 1}` : `Image ${index + 1}`}</span><div className="flex">
                    <button type="button" aria-label={bn ? `ছবি ${index + 1} ওপরে নিন` : `Move image ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                    <button type="button" aria-label={bn ? `ছবি ${index + 1} নিচে নিন` : `Move image ${index + 1} down`} disabled={index === images.length - 1} onClick={() => move(index, 1)} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                    <button type="button" aria-label={bn ? `ছবি ${index + 1} সরান` : `Remove image ${index + 1}`} onClick={() => save(images.filter((_, i) => i !== index))} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                </div></div>
                <ToggleControl label={bn ? `ছবি ${index + 1} দেখান` : `Show image ${index + 1}`} checked={image.visible !== false} onChange={value => update(index, { visible: value })} />
                <MediaField label={bn ? `ছবি ${index + 1}` : `Image ${index + 1}`} value={image.imageUrl || ''} onChange={value => update(index, { imageUrl: value.slice(0, 2048) })} />
                {!!image.imageUrl?.trim() && !safeGalleryImageUrl(image.imageUrl) && <p role="alert" className="text-xs text-rose-700">{bn ? 'নিরাপদ http(s) URL অথবা /path দিন।' : 'Enter a safe http(s) URL or /path.'}</p>}
                <TextControl label={bn ? `ছবি ${index + 1}-এর alt text` : `Image ${index + 1} alt text`} value={image.altText || ''} onChange={value => update(index, { altText: value.slice(0, 200) })} />
                <TextControl label={bn ? `ছবি ${index + 1}-এর ক্যাপশন` : `Image ${index + 1} caption`} value={image.caption || ''} onChange={value => update(index, { caption: value.slice(0, 300) })} />
            </div>)}
            <button type="button" disabled={images.length >= 24} onClick={() => save([...images, { id: newId(), imageUrl: '', altText: '', caption: '', visible: true }])} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />{bn ? 'ছবি যোগ করুন' : 'Add image'}</button>
        </ControlSection>
        <ControlSection title={bn ? 'লেআউট' : 'Layout'} icon={Images}>
            <SelectControl label={bn ? 'ডেস্কটপ কলাম' : 'Desktop columns'} value={props.desktopColumns || '3'} options={options(['1', '2', '3', '4', '5', '6'])} onChange={value => onChange('desktopColumns', value)} />
            <SelectControl label={bn ? 'ট্যাবলেট কলাম' : 'Tablet columns'} value={props.tabletColumns || '2'} options={options(['1', '2', '3', '4'])} onChange={value => onChange('tabletColumns', value)} />
            <SelectControl label={bn ? 'মোবাইল কলাম' : 'Mobile columns'} value={props.mobileColumns || '1'} options={options(['1', '2'])} onChange={value => onChange('mobileColumns', value)} />
            <SelectControl label={bn ? 'ছবির অনুপাত' : 'Image ratio'} value={props.imageRatio || 'square'} options={[{label: bn ? 'বর্গ 1:1' : 'Square 1:1', value: 'square'}, {label: bn ? 'আড়াআড়ি 4:3' : 'Landscape 4:3', value: 'landscape'}, {label: bn ? 'লম্বা 3:4' : 'Portrait 3:4', value: 'portrait'}, {label: bn ? 'প্রশস্ত 16:9' : 'Wide 16:9', value: 'wide'}]} onChange={value => onChange('imageRatio', value)} />
            <SelectControl label={bn ? 'ছবির ফিট' : 'Image fit'} value={props.imageFit || 'cover'} options={[{label: bn ? 'কভার' : 'Cover', value: 'cover'}, {label: bn ? 'কনটেইন' : 'Contain', value: 'contain'}]} onChange={value => onChange('imageFit', value)} />
            <SelectControl label={bn ? 'ফাঁক (px)' : 'Gap (px)'} value={props.galleryGap || '16'} options={options(['0', '8', '16', '24', '32'])} onChange={value => onChange('galleryGap', value)} />
        </ControlSection>
    </div>;
}
