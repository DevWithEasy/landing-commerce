import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Image as ImageIcon, ListChecks, Plus, Trash2 } from 'lucide-react';
import type { SizeGuideBlockProps, SizeGuideRow } from '@/types/builder';
import { addSizeColumn, moveSizeColumn, removeSizeColumn, type SizeGuideChart } from '../../blocks/sizeGuideChart';
import { MediaField } from '../MediaPickerModal';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

const newId = (prefix: string) => `${prefix}_${typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;

export function SizeGuideInspector({ props, onChange }: { props: SizeGuideBlockProps; onChange: (key: string, value: unknown) => void }) {
    const chart: SizeGuideChart = { columns: Array.isArray(props.sizeChart?.columns) ? props.sizeChart.columns : [], rows: Array.isArray(props.sizeChart?.rows) ? props.sizeChart.rows : [] };
    const save = (next: SizeGuideChart) => onChange('sizeChart', next);
    const updateRow = (index: number, patch: Partial<SizeGuideRow>) => save({ ...chart, rows: chart.rows.map((row, i) => i === index ? { ...row, ...patch } : row) });
    const updateCell = (rowIndex: number, colIndex: number, value: string) => {
        const row = chart.rows[rowIndex];
        updateRow(rowIndex, { cells: row.cells.map((cell, i) => i === colIndex ? value.slice(0, 120) : cell) });
    };
    const moveRow = (index: number, delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= chart.rows.length) return;
        const next = [...chart.rows];
        [next[index], next[target]] = [next[target], next[index]];
        save({ ...chart, rows: next });
    };
    return (
        <div className="space-y-2">
            <ControlSection title="Section · সেকশন" icon={ListChecks} defaultOpen>
                <TextControl label="Section heading" value={props.title || ''} onChange={(value) => onChange('title', value.slice(0, 120))} />
                <TextareaControl label="Measurement instructions" value={props.instructions || ''} rows={3} onChange={(value) => onChange('instructions', value.slice(0, 2000))} />
                <SelectControl label="Measurement unit" value={props.sizeUnit || ''} options={[{ label: 'Not specified', value: '' }, { label: 'Centimeters (cm)', value: 'cm' }, { label: 'Inches (in)', value: 'in' }]} onChange={(value) => onChange('sizeUnit', value)} hint="শুধু একক দেখায়; মান স্বয়ংক্রিয়ভাবে রূপান্তর করে না।" />
                <ColorControl label="Accent color" value={props.accentColor || ''} fallback="#16a34a" onChange={(value) => onChange('accentColor', value)} />
            </ControlSection>
            <ControlSection title={`Columns · কলাম (${chart.columns.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">প্রথম কলামটি প্রতিটি সারির সাইজ বা নাম হিসেবে দেখাবে। কলাম সরালে তার মানও সরবে।</p>
                {chart.columns.map((column, index) => (
                    <div key={column.id} className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold">Column {index + 1}</span>
                            <div className="flex gap-1">
                                <button type="button" aria-label={`Move column ${index + 1} left`} disabled={index === 0} onClick={() => save(moveSizeColumn(chart, index, -1))} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Move column ${index + 1} right`} disabled={index === chart.columns.length - 1} onClick={() => save(moveSizeColumn(chart, index, 1))} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Remove column ${index + 1}`} disabled={chart.columns.length <= 1} onClick={() => save(removeSizeColumn(chart, index))} className="rounded p-1 text-rose-600 hover:bg-white disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <TextControl label={`Column ${index + 1} heading`} value={column.label || ''} onChange={(value) => save({ ...chart, columns: chart.columns.map((col, i) => i === index ? { ...col, label: value.slice(0, 120) } : col) })} />
                    </div>
                ))}
                <button type="button" onClick={() => save(addSizeColumn(chart, newId('col')))} disabled={chart.columns.length >= 8} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />Add column</button>
                {chart.columns.length >= 8 && <p className="text-[10px] text-slate-500">সর্বোচ্চ ৮টি কলাম রাখা যাবে।</p>}
            </ControlSection>
            <ControlSection title={`Size chart · সাইজ চার্ট (${chart.rows.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">নিজের সঠিক মাপ লিখুন। প্রথম কলাম খালি থাকলে সারিটি প্রকাশিত পেজে দেখাবে না।</p>
                {chart.rows.map((row, rowIndex) => (
                    <div key={row.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-1">
                            <span className="min-w-0 truncate text-xs font-semibold">{row.cells[0] || `Row ${rowIndex + 1}`}</span>
                            <div className="flex shrink-0 gap-1">
                                <button type="button" aria-label={`Move size row ${rowIndex + 1} up`} disabled={rowIndex === 0} onClick={() => moveRow(rowIndex, -1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Move size row ${rowIndex + 1} down`} disabled={rowIndex === chart.rows.length - 1} onClick={() => moveRow(rowIndex, 1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                                <button type="button" aria-label={`Remove size row ${rowIndex + 1}`} onClick={() => save({ ...chart, rows: chart.rows.filter((_, i) => i !== rowIndex) })} className="rounded p-1 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <ToggleControl label={`Show size row ${rowIndex + 1}`} checked={row.visible !== false} onChange={(value) => updateRow(rowIndex, { visible: value })} />
                        {chart.columns.map((column, colIndex) => <TextControl key={column.id} label={`Row ${rowIndex + 1}, column ${colIndex + 1}: ${column.label || 'Value'}`} value={row.cells[colIndex] || ''} onChange={(value) => updateCell(rowIndex, colIndex, value)} />)}
                    </div>
                ))}
                <button type="button" onClick={() => save({ ...chart, rows: [...chart.rows, { id: newId('row'), cells: chart.columns.map(() => ''), visible: true }] })} disabled={chart.rows.length >= 30 || chart.columns.length === 0} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />Add size row</button>
                {chart.rows.length >= 30 && <p className="text-[10px] text-slate-500">সর্বোচ্চ ৩০টি সারি রাখা যাবে।</p>}
            </ControlSection>
            <ControlSection title="Guide image · ছবি" icon={ImageIcon}>
                <MediaField label="Optional size guide image" value={props.imageUrl || ''} onChange={(value) => onChange('imageUrl', value)} />
                <TextControl label="Image description (alt text)" value={props.altText || ''} onChange={(value) => onChange('altText', value.slice(0, 200))} />
                <SelectControl label="Image position" value={props.guideImagePosition || 'below'} options={[{ label: 'Above chart', value: 'above' }, { label: 'Below chart', value: 'below' }]} onChange={(value) => onChange('guideImagePosition', value)} />
            </ControlSection>
        </div>
    );
}
