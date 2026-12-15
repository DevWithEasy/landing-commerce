import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { ChevronDown, ChevronUp, ListChecks, Plus, Trash2 } from 'lucide-react';
import type { ProductSpecificationsBlockProps, ProductSpecificationRow } from '@/types/builder';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function ProductSpecificationsInspector({ props, onChange }: { props: ProductSpecificationsBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const rows = Array.isArray(props.specRows) ? props.specRows : [];
    const update = (index: number, patch: Partial<ProductSpecificationRow>) => onChange('specRows', rows.map((row, i) => i === index ? { ...row, ...patch } : row));
    const move = (index: number, delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= rows.length) return;
        const next = [...rows];
        [next[index], next[target]] = [next[target], next[index]];
        onChange('specRows', next);
    };
    const add = () => {
        if (rows.length >= 30) return;
        const token = typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
        onChange('specRows', [...rows, { id: `spec_${token}`, label: '', value: '', visible: true }]);
    };
    return (
        <div className="space-y-2">
            <ControlSection title={bn ? 'সেকশন' : 'Section'} icon={ListChecks} defaultOpen>
                <TextControl label={bn ? 'সেকশনের শিরোনাম' : 'Section heading'} value={props.title || ''} onChange={(value) => onChange('title', value.slice(0, 120))} />
                <TextareaControl label={bn ? 'বিবরণ (ঐচ্ছিক)' : 'Description (optional)'} value={props.description || ''} rows={3} onChange={(value) => onChange('description', value.slice(0, 2000))} />
                <SelectControl label={bn ? 'লেআউট' : 'Layout'} value={props.specLayout || 'table'} options={[{ label: bn ? 'টেবিল' : 'Table', value: 'table' }, { label: bn ? 'কার্ড' : 'Cards', value: 'cards' }]} onChange={(value) => onChange('specLayout', value)} />
                <ColorControl label={bn ? 'অ্যাকসেন্ট রং' : 'Accent color'} value={props.accentColor || ''} fallback="#16a34a" onChange={(value) => onChange('accentColor', value)} />
            </ControlSection>
            <ControlSection title={`${bn ? 'বিবরণ' : 'Specifications'} (${rows.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">{bn ? 'নিজের পণ্যের প্রকৃত নাম ও মান লিখুন। খালি নাম বা মানের সারি প্রকাশিত পেজে দেখাবে না।' : 'Enter the actual names and values for your product. Rows with an empty name or value are not shown on the published page.'}</p>
                {rows.map((row, index) => (
                    <div key={row.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-1">
                            <span className="min-w-0 truncate text-xs font-semibold">{row.label || `${bn ? 'তথ্য' : 'Specification'} ${index + 1}`}</span>
                            <div className="flex shrink-0 gap-1">
                                <button type="button" aria-label={bn ? `বৈশিষ্ট্য ${index + 1} উপরে নিন` : `Move specification ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `বৈশিষ্ট্য ${index + 1} নিচে নিন` : `Move specification ${index + 1} down`} disabled={index === rows.length - 1} onClick={() => move(index, 1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `বৈশিষ্ট্য ${index + 1} সরান` : `Remove specification ${index + 1}`} onClick={() => onChange('specRows', rows.filter((_, i) => i !== index))} className="rounded p-1 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <ToggleControl label={bn ? `বৈশিষ্ট্য ${index + 1} দেখান` : `Show specification ${index + 1}`} checked={row.visible !== false} onChange={(value) => update(index, { visible: value })} />
                        <TextControl label={bn ? `বৈশিষ্ট্য ${index + 1}-এর নাম` : `Specification ${index + 1} name`} value={row.label || ''} onChange={(value) => update(index, { label: value.slice(0, 120) })} />
                        <TextareaControl label={bn ? `বৈশিষ্ট্য ${index + 1}-এর মান` : `Specification ${index + 1} value`} value={row.value || ''} rows={2} onChange={(value) => update(index, { value: value.slice(0, 1000) })} />
                    </div>
                ))}
                <button type="button" onClick={add} disabled={rows.length >= 30} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />{bn ? 'বৈশিষ্ট্য যোগ করুন' : 'Add specification'}</button>
                {rows.length >= 30 && <p className="text-[10px] text-slate-500">{bn ? 'সর্বোচ্চ ৩০টি সারি রাখা যাবে।' : 'A maximum of 30 rows is allowed.'}</p>}
            </ControlSection>
        </div>
    );
}
