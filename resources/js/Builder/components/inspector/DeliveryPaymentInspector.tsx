import { ChevronDown, ChevronUp, ListChecks, Plus, Trash2 } from 'lucide-react';
import type { DeliveryPaymentBlockProps, DeliveryPaymentItem } from '@/types/builder';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function DeliveryPaymentInspector({ props, onChange }: { props: DeliveryPaymentBlockProps; onChange: (key: string, value: unknown) => void }) {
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
            <ControlSection title="Section · সেকশন" icon={ListChecks} defaultOpen>
                <TextControl label="Section heading" value={props.title || ''} onChange={(value) => onChange('title', value.slice(0, 120))} />
                <SelectControl label="Layout" value={props.displayLayout || 'cards'} options={[{ label: 'Cards', value: 'cards' }, { label: 'List', value: 'list' }]} onChange={(value) => onChange('displayLayout', value)} />
                <ColorControl label="Accent color" value={props.accentColor || ''} fallback="#16a34a" onChange={(value) => onChange('accentColor', value)} />
            </ControlSection>
            <ControlSection title={`Information · তথ্য (${items.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">নিজের প্রকৃত এলাকা, সময়, চার্জ ও পেমেন্ট তথ্য লিখুন। খালি বিবরণ প্রকাশিত পেজে দেখাবে না।</p>
                {items.map((item, index) => (
                    <div key={item.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-1">
                            <span className="min-w-0 truncate text-xs font-semibold">{item.title || `তথ্য ${index + 1}`}</span>
                            <div className="flex shrink-0 gap-1">
                                <button type="button" aria-label={`Move item ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Move item ${index + 1} down`} disabled={index === items.length - 1} onClick={() => move(index, 1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Remove item ${index + 1}`} onClick={() => onChange('items', items.filter((_, i) => i !== index))} className="rounded p-1 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <ToggleControl label={`Show item ${index + 1}`} checked={item.visible !== false} onChange={(value) => update(index, { visible: value })} />
                        <TextControl label={`Item ${index + 1} heading`} value={item.title || ''} onChange={(value) => update(index, { title: value.slice(0, 120) })} />
                        <TextareaControl label={`Item ${index + 1} information`} value={item.description || ''} rows={3} onChange={(value) => update(index, { description: value.slice(0, 2000) })} />
                    </div>
                ))}
                <button type="button" onClick={add} disabled={items.length >= 12} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />Add information</button>
                {items.length >= 12 && <p className="text-[10px] text-slate-500">সর্বোচ্চ ১২টি তথ্য রাখা যাবে।</p>}
            </ControlSection>
        </div>
    );
}
