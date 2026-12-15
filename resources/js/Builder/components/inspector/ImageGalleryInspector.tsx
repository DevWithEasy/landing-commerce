import { useState } from 'react';
import { ChevronDown, ChevronUp, Images, Plus, Trash2 } from 'lucide-react';
import type { ImageGalleryBlockProps, ImageGalleryItem } from '@/types/builder';
import { safeGalleryImageUrl } from '../../blocks/galleryImageUrl';
import { MediaField, MediaLibraryAddButton } from '../MediaPickerModal';
import { ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

const newId = () => `image_${typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
const options = (values: string[]) => values.map(value => ({ label: value, value }));

export function ImageGalleryInspector({ props, onChange }: { props: ImageGalleryBlockProps; onChange: (key: string, value: unknown) => void }) {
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
        <ControlSection title="Gallery · গ্যালারি" icon={Images} defaultOpen>
            <TextControl label="Section heading" value={props.title || ''} onChange={value => onChange('title', value.slice(0, 120))} />
            <TextareaControl label="Description" value={props.description || ''} rows={3} onChange={value => onChange('description', value.slice(0, 1000))} />
        </ControlSection>
        <ControlSection title={`Images · ছবি (${images.length}/24)`} icon={Images}>
            <p className="text-xs text-slate-600">ছবির অর্থ বোঝায় এমন alt text লিখুন। শুধুই সাজসজ্জার ছবি হলে alt খালি রাখুন। একসঙ্গে সর্বোচ্চ ২৪টি ছবি রাখা যাবে।</p>
            {images.length < 24 && <MediaLibraryAddButton label="Choose images" onSelect={selected => { setOmitted(Math.max(0, selected.length - (24 - images.length))); save([...images, ...selected.slice(0, 24 - images.length).map(item => ({ id: newId(), imageUrl: item.url, altText: (item.alt_text || '').slice(0, 200), caption: '', visible: true }))]); }} />}
            {omitted > 0 && <p role="status" className="text-xs text-amber-700">সর্বোচ্চ ২৪টি ছবির সীমার কারণে {omitted}টি নির্বাচিত ছবি যোগ হয়নি।</p>}
            {images.map((image, index) => <div key={image.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="flex items-center justify-between"><span className="text-xs font-semibold">Image {index + 1}</span><div className="flex">
                    <button type="button" aria-label={`Move image ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                    <button type="button" aria-label={`Move image ${index + 1} down`} disabled={index === images.length - 1} onClick={() => move(index, 1)} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                    <button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => save(images.filter((_, i) => i !== index))} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                </div></div>
                <ToggleControl label={`Show image ${index + 1}`} checked={image.visible !== false} onChange={value => update(index, { visible: value })} />
                <MediaField label={`Image ${index + 1}`} value={image.imageUrl || ''} onChange={value => update(index, { imageUrl: value.slice(0, 2048) })} />
                {!!image.imageUrl?.trim() && !safeGalleryImageUrl(image.imageUrl) && <p role="alert" className="text-xs text-rose-700">নিরাপদ http(s) URL অথবা /path দিন।</p>}
                <TextControl label={`Image ${index + 1} alt text`} value={image.altText || ''} onChange={value => update(index, { altText: value.slice(0, 200) })} />
                <TextControl label={`Image ${index + 1} caption`} value={image.caption || ''} onChange={value => update(index, { caption: value.slice(0, 300) })} />
            </div>)}
            <button type="button" disabled={images.length >= 24} onClick={() => save([...images, { id: newId(), imageUrl: '', altText: '', caption: '', visible: true }])} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />Add image</button>
        </ControlSection>
        <ControlSection title="Layout · লেআউট" icon={Images}>
            <SelectControl label="Desktop columns" value={props.desktopColumns || '3'} options={options(['1', '2', '3', '4', '5', '6'])} onChange={value => onChange('desktopColumns', value)} />
            <SelectControl label="Tablet columns" value={props.tabletColumns || '2'} options={options(['1', '2', '3', '4'])} onChange={value => onChange('tabletColumns', value)} />
            <SelectControl label="Mobile columns" value={props.mobileColumns || '1'} options={options(['1', '2'])} onChange={value => onChange('mobileColumns', value)} />
            <SelectControl label="Image ratio" value={props.imageRatio || 'square'} options={[{label: 'Square 1:1', value: 'square'}, {label: 'Landscape 4:3', value: 'landscape'}, {label: 'Portrait 3:4', value: 'portrait'}, {label: 'Wide 16:9', value: 'wide'}]} onChange={value => onChange('imageRatio', value)} />
            <SelectControl label="Image fit" value={props.imageFit || 'cover'} options={[{label: 'Cover', value: 'cover'}, {label: 'Contain', value: 'contain'}]} onChange={value => onChange('imageFit', value)} />
            <SelectControl label="Gap (px)" value={props.galleryGap || '16'} options={options(['0', '8', '16', '24', '32'])} onChange={value => onChange('galleryGap', value)} />
        </ControlSection>
    </div>;
}
