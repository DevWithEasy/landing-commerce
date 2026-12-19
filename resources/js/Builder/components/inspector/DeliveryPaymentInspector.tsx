import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { ChevronDown, ChevronUp, ListChecks, Plus, Trash2 } from 'lucide-react';
import type { DeliveryPaymentBlockProps, DeliveryPaymentItem } from '@/types/builder';
import { ColorControl, ControlSection, IconPickerControl, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function DeliveryPaymentInspector({ props, onChange }: { props: DeliveryPaymentBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const items = Array.isArray(props.items) ? props.items : [];
    const update = (index: number, patch: Partial<DeliveryPaymentItem>) => onChange('items', items.map((item, i) => i === index ? { ...item, ...patch } : item));
    const move = (index: number, delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= items.length) return;
        const next = [...items];
        [next[index], next[target]] = [next[target], next[index]];
        onChange('items', next);
    };
    const add = () => {
        if (items.length >= 12) return;
        const token = typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
        onChange('items', [...items, { id: `info_${token}`, title: '', description: '', visible: true }]);
    };
    return (
        <div className="space-y-2">
            <ControlSection title={bn ? 'সেকশন' : 'Section'} icon={ListChecks} defaultOpen>
                <TextControl label={bn ? 'সেকশনের শিরোনাম' : 'Section heading'} value={props.title || ''} onChange={(value) => onChange('title', value.slice(0, 120))} />
                <SelectControl label={bn ? 'লেআউট' : 'Layout'} value={props.displayLayout || 'cards'} options={[{ label: bn ? 'কার্ড' : 'Cards', value: 'cards' }, { label: bn ? 'তালিকা' : 'List', value: 'list' }]} onChange={(value) => onChange('displayLayout', value)} />
                <ColorControl label={bn ? 'অ্যাকসেন্ট রং' : 'Accent color'} value={props.accentColor || ''} fallback="#16a34a" onChange={(value) => onChange('accentColor', value)} />
            </ControlSection>
            <ControlSection title={`${bn ? 'তথ্য' : 'Information'} (${items.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">{bn ? 'নিজের প্রকৃত এলাকা, সময়, চার্জ ও পেমেন্ট তথ্য লিখুন। খালি বিবরণ প্রকাশিত পেজে দেখাবে না।' : 'Enter your actual areas, times, charges and payment details. Empty descriptions are not shown on the published page.'}</p>
                {items.map((item, index) => (
                    <div key={item.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-1">
                            <span className="min-w-0 truncate text-xs font-semibold">{item.title || `${bn ? 'তথ্য' : 'Item'} ${index + 1}`}</span>
                            <div className="flex shrink-0 gap-1">
                                <button type="button" aria-label={bn ? `তথ্য ${index + 1} উপরে নিন` : `Move item ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `তথ্য ${index + 1} নিচে নিন` : `Move item ${index + 1} down`} disabled={index === items.length - 1} onClick={() => move(index, 1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `তথ্য ${index + 1} সরান` : `Remove item ${index + 1}`} onClick={() => onChange('items', items.filter((_, i) => i !== index))} className="rounded p-1 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <ToggleControl label={bn ? `তথ্য ${index + 1} দেখান` : `Show item ${index + 1}`} checked={item.visible !== false} onChange={(value) => update(index, { visible: value })} />
                        <TextControl label={bn ? `তথ্য ${index + 1}-এর শিরোনাম` : `Item ${index + 1} heading`} value={item.title || ''} onChange={(value) => update(index, { title: value.slice(0, 120) })} />
                        <IconPickerControl
                            label={bn ? `তথ্য ${index + 1}-এর আইকন` : `Item ${index + 1} icon`}
                            value={item.icon && item.icon !== 'none' ? item.icon : 'none'}
                            options={[
                                { label: bn ? 'আইকন নেই' : 'No icon', value: 'none' },
                                { label: bn ? 'ট্রাক' : 'Truck', value: 'truck' },
                                { label: bn ? 'শিল্ড' : 'Shield check', value: 'shield-check' },
                                { label: bn ? 'কার্ড' : 'Credit card', value: 'credit-card' },
                                { label: bn ? 'প্যাকেজ' : 'Package', value: 'package' },
                                { label: bn ? 'লোকেশন' : 'Map pin', value: 'map-pin' },
                                { label: bn ? 'টাকা' : 'Banknote', value: 'banknote' },
                                { label: bn ? 'সময়' : 'Clock', value: 'clock' },
                                { label: bn ? 'চেক' : 'Check circle', value: 'check-circle' },
                            ]}
                            onChange={(value) => update(index, { icon: value as DeliveryPaymentItem['icon'] })}
                        />
                        <TextareaControl label={bn ? `তথ্য ${index + 1}-এর বিবরণ` : `Item ${index + 1} information`} value={item.description || ''} rows={3} onChange={(value) => update(index, { description: value.slice(0, 2000) })} />
                    </div>
                ))}
                <button type="button" onClick={add} disabled={items.length >= 12} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />{bn ? 'তথ্য যোগ করুন' : 'Add information'}</button>
                {items.length >= 12 && <p className="text-[10px] text-slate-500">{bn ? 'সর্বোচ্চ ১২টি তথ্য রাখা যাবে।' : 'A maximum of 12 items is allowed.'}</p>}
            </ControlSection>
        </div>
    );
}
