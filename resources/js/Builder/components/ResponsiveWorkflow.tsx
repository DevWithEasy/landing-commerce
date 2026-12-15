import { Copy, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { useId, useState } from 'react';
import type { BlockStyles, ViewportMode } from '@/types/builder';
import { DEVICE_LABELS } from '../styleSystem';
import { copyDeviceStyles, countDeviceStyles, resetDeviceStyles } from '../responsiveWorkflow';

const devices = [
    { id: 'desktop', icon: Monitor },
    { id: 'tablet', icon: Tablet },
    { id: 'mobile', icon: Smartphone },
] as const;

export function ResponsiveWorkflow({ styles, viewport, onChange }: { styles: BlockStyles; viewport: ViewportMode; onChange: (styles: BlockStyles) => void }) {
    const [source, setSource] = useState<ViewportMode>('desktop');
    const sourceId = useId();
    const effectiveSource = source === viewport ? devices.find(device => device.id !== viewport)!.id : source;
    const count = countDeviceStyles(styles, viewport);
    const act = (action: 'copy' | 'reset') => {
        const message = viewport === 'desktop'
            ? 'Desktop is the base style. Tablet and Mobile may inherit these changes. Continue?'
            : `${action === 'copy' ? 'Replace' : 'Reset'} ${DEVICE_LABELS[viewport]} block and element styles? This can be undone.`;
        if (!window.confirm(message)) return;
        onChange(action === 'copy' ? copyDeviceStyles(styles, effectiveSource, viewport) : resetDeviceStyles(styles, viewport));
    };
    return <div className="space-y-1.5 text-xs text-slate-700" aria-label="Device style workflow">
        <div className="grid grid-cols-3 gap-1" aria-label="Device style indicators">
            {devices.map(({ id, icon: Icon }) => {
                const counts = countDeviceStyles(styles, id);
                const total = counts.root + counts.elements;
                const description = `${DEVICE_LABELS[id]}: ${total} explicit styles (${counts.root} block, ${counts.elements} elements)`;
                return <span key={id} aria-label={description} title={description} aria-current={id === viewport ? 'true' : undefined}
                    className={`flex min-w-0 items-center justify-center gap-1 rounded px-1 py-1 text-[10px] font-semibold ${id === viewport ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Icon aria-hidden="true" className="h-3 w-3 shrink-0" /> <span aria-hidden="true">{total}</span>
                </span>;
            })}
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
            <label htmlFor={sourceId} className="shrink-0 text-[10px] font-medium text-slate-500">From</label>
            <select id={sourceId} aria-label="Copy styles from" value={effectiveSource} onChange={event => setSource(event.target.value as ViewportMode)}
                className="h-7 min-w-0 flex-1 rounded border-slate-300 py-0 pl-2 pr-6 text-[11px]">
                {devices.filter(device => device.id !== viewport).map(device => <option key={device.id} value={device.id}>{DEVICE_LABELS[device.id]}</option>)}
            </select>
            <button type="button" onClick={() => act('copy')} aria-label={`Copy to ${DEVICE_LABELS[viewport]}`}
                title={`Copy explicit styles from ${DEVICE_LABELS[effectiveSource]} to ${DEVICE_LABELS[viewport]}, replacing existing overrides. Undo is available.`}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[10px] font-semibold hover:bg-slate-50">
                <Copy aria-hidden="true" className="h-3 w-3" /> Copy
            </button>
            <button type="button" disabled={!count.root && !count.elements} onClick={() => act('reset')} aria-label={`Reset all ${DEVICE_LABELS[viewport]}`}
                title={`Reset ${DEVICE_LABELS[viewport]} block and element styles. Undo is available.`}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[10px] font-semibold hover:bg-slate-50 disabled:opacity-40">
                <RotateCcw aria-hidden="true" className="h-3 w-3" /> Reset
            </button>
        </div>
        <p className="sr-only">{viewport === 'desktop' ? 'Desktop is the base style.' : viewport === 'tablet' ? 'Tablet inherits from Desktop.' : 'Mobile inherits from Tablet, then Desktop.'} Copy replaces the current device's explicit block and element styles; inherited values and content are not copied. Undo is available.</p>
    </div>;
}
