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
            ? 'Desktop হলো মূল style; পরিবর্তনে উত্তরাধিকারসূত্রে Tablet ও Mobile-ও বদলাতে পারে। চালিয়ে যাবেন?'
            : `${DEVICE_LABELS[viewport]}-এর block ও inner element-এর নিজস্ব style ${action === 'copy' ? 'প্রতিস্থাপন' : 'মুছে inheritance ফিরিয়ে'} করা হবে। চালিয়ে যাবেন?`;
        if (!window.confirm(message)) return;
        onChange(action === 'copy' ? copyDeviceStyles(styles, effectiveSource, viewport) : resetDeviceStyles(styles, viewport));
    };
    return <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 text-xs text-indigo-950" aria-label="Device style workflow">
        <div className="flex flex-wrap gap-1" aria-label="Device style indicators">
            {devices.map(device => { const counts = countDeviceStyles(styles, device); return <span key={device} className={`rounded px-1.5 py-0.5 ${device === viewport ? 'bg-indigo-700 text-white' : 'bg-white text-indigo-800'}`} aria-current={device === viewport ? 'true' : undefined}>{DEVICE_LABELS[device]}: {counts.root + counts.elements} নিজস্ব</span>; })}
        </div>
        <p>{viewport === 'desktop' ? 'Desktop মূল style।' : viewport === 'tablet' ? 'Tablet-এর অনির্দিষ্ট মান Desktop থেকে আসে।' : 'Mobile-এর অনির্দিষ্ট মান Tablet, তারপর Desktop থেকে আসে।'} Block: {count.root}, inner: {count.elements}।</p>
        <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="copy-device-source">কপি করুন</label>
            <select id="copy-device-source" value={effectiveSource} onChange={event => setSource(event.target.value as ViewportMode)} className="rounded border-slate-300 py-1 text-xs">{devices.filter(device => device !== viewport).map(device => <option key={device} value={device}>{DEVICE_LABELS[device]}</option>)}</select>
            <button type="button" onClick={() => act('copy')} className="rounded border border-indigo-300 bg-white px-2 py-1 font-semibold">Copy to {DEVICE_LABELS[viewport]}</button>
            <button type="button" disabled={!count.root && !count.elements} onClick={() => act('reset')} className="rounded border border-indigo-300 bg-white px-2 py-1 font-semibold disabled:opacity-40">Reset all {DEVICE_LABELS[viewport]}</button>
        </div>
        <p className="text-[10px] text-indigo-800">শুধু উৎসের নিজস্ব block ও inner styles কপি হয়; inherited মান বা content settings নয়। গন্তব্যের নিজস্ব styles প্রতিস্থাপিত হবে। Undo করা যাবে।</p>
    </div>;
}
