import { useState } from 'react';
import type { BlockStyles, ViewportMode } from '@/types/builder';
import { DEVICE_LABELS } from '../styleSystem';
import { copyDeviceStyles, countDeviceStyles, resetDeviceStyles } from '../responsiveWorkflow';

const devices: ViewportMode[] = ['desktop', 'tablet', 'mobile'];

export function ResponsiveWorkflow({ styles, viewport, onChange }: { styles: BlockStyles; viewport: ViewportMode; onChange: (styles: BlockStyles) => void }) {
    const [source, setSource] = useState<ViewportMode>('desktop');
    const effectiveSource = source === viewport ? devices.find(device => device !== viewport)! : source;
    const count = countDeviceStyles(styles, viewport);
    const act = (action: 'copy' | 'reset') => {
        const message = viewport === 'desktop'
            ? 'Desktop is the base style. Tablet and Mobile may inherit these changes. Continue?'
            : `${action === 'copy' ? 'Replace' : 'Reset'} ${DEVICE_LABELS[viewport]} block and element styles? This can be undone.`;
        if (!window.confirm(message)) return;
        onChange(action === 'copy' ? copyDeviceStyles(styles, effectiveSource, viewport) : resetDeviceStyles(styles, viewport));
    };
    return <div className="space-y-2 text-xs text-slate-700" aria-label="Device style workflow">
        <div className="flex flex-wrap gap-1" aria-label="Device style indicators">
            {devices.map(device => { const counts = countDeviceStyles(styles, device); return <span key={device} className={`rounded px-1.5 py-0.5 ${device === viewport ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`} aria-current={device === viewport ? 'true' : undefined}>{DEVICE_LABELS[device]}: {counts.root + counts.elements} overrides</span>; })}
        </div>
        <p className="text-[10px] text-slate-500">{viewport === 'desktop' ? 'Base styles' : viewport === 'tablet' ? 'Inherits from Desktop' : 'Inherits from Tablet, then Desktop'} · Block: {count.root}, elements: {count.elements}</p>
        <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="copy-device-source">Copy from</label>
            <select id="copy-device-source" value={effectiveSource} onChange={event => setSource(event.target.value as ViewportMode)} className="rounded border-slate-300 py-1 text-xs">{devices.filter(device => device !== viewport).map(device => <option key={device} value={device}>{DEVICE_LABELS[device]}</option>)}</select>
            <button type="button" onClick={() => act('copy')} className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold">Copy to {DEVICE_LABELS[viewport]}</button>
            <button type="button" disabled={!count.root && !count.elements} onClick={() => act('reset')} className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold disabled:opacity-40">Reset all {DEVICE_LABELS[viewport]}</button>
        </div>
        <p className="text-[10px] text-slate-500">Copies only explicit styles, replacing this device’s overrides. Undo is available.</p>
    </div>;
}
