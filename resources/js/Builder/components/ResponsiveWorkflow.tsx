import { Copy, Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react';
import { useId, useState } from 'react';
import type { BlockStyles, ViewportMode } from '@/types/builder';
import { DEVICE_LABELS } from '../styleSystem';
import { copyDeviceStyles, countDeviceStyles, resetDeviceStyles } from '../responsiveWorkflow';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

const devices = [
    { id: 'desktop', icon: Monitor },
    { id: 'tablet', icon: Tablet },
    { id: 'mobile', icon: Smartphone },
] as const;

export function ResponsiveWorkflow({ styles, viewport, onChange }: { styles: BlockStyles; viewport: ViewportMode; onChange: (styles: BlockStyles) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const deviceLabel = (device: ViewportMode) => bn ? ({ desktop: 'ডেস্কটপ', tablet: 'ট্যাবলেট', mobile: 'মোবাইল' }[device]) : DEVICE_LABELS[device];
    const [source, setSource] = useState<ViewportMode>('desktop');
    const sourceId = useId();
    const effectiveSource = source === viewport ? devices.find(device => device.id !== viewport)!.id : source;
    const count = countDeviceStyles(styles, viewport);
    const act = (action: 'copy' | 'reset') => {
        const message = viewport === 'desktop'
            ? (bn ? 'ডেস্কটপ মূল স্টাইল। ট্যাবলেট ও মোবাইলে এই পরিবর্তন উত্তরাধিকারসূত্রে যেতে পারে। চালিয়ে যাবেন?' : 'Desktop is the base style. Tablet and Mobile may inherit these changes. Continue?')
            : (bn ? `${deviceLabel(viewport)}-এর ব্লক ও এলিমেন্টের স্টাইল ${action === 'copy' ? 'প্রতিস্থাপন' : 'রিসেট'} করবেন? Undo করা যাবে।` : `${action === 'copy' ? 'Replace' : 'Reset'} ${DEVICE_LABELS[viewport]} block and element styles? This can be undone.`);
        if (!window.confirm(message)) return;
        onChange(action === 'copy' ? copyDeviceStyles(styles, effectiveSource, viewport) : resetDeviceStyles(styles, viewport));
    };
    return <div className="space-y-1.5 text-xs text-slate-700" aria-label={bn ? 'ডিভাইস স্টাইল নিয়ন্ত্রণ' : 'Device style workflow'}>
        <div className="grid grid-cols-3 gap-1" aria-label={bn ? 'ডিভাইস স্টাইল নির্দেশক' : 'Device style indicators'}>
            {devices.map(({ id, icon: Icon }) => {
                const counts = countDeviceStyles(styles, id);
                const total = counts.root + counts.elements;
                const description = bn ? `${deviceLabel(id)}: ${total}টি নির্দিষ্ট স্টাইল (${counts.root} ব্লক, ${counts.elements} এলিমেন্ট)` : `${deviceLabel(id)}: ${total} explicit styles (${counts.root} block, ${counts.elements} elements)`;
                return <span key={id} aria-label={description} title={description} aria-current={id === viewport ? 'true' : undefined}
                    className={`flex min-w-0 items-center justify-center gap-1 rounded px-1 py-1 text-[10px] font-semibold ${id === viewport ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    <Icon aria-hidden="true" className="h-3 w-3 shrink-0" /> <span aria-hidden="true">{total}</span>
                </span>;
            })}
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
            <label htmlFor={sourceId} className="shrink-0 text-[10px] font-medium text-slate-500">{bn ? 'থেকে' : 'From'}</label>
            <select id={sourceId} aria-label={bn ? 'যে ডিভাইস থেকে স্টাইল কপি করবেন' : 'Copy styles from'} value={effectiveSource} onChange={event => setSource(event.target.value as ViewportMode)}
                className="h-7 min-w-0 flex-1 rounded border-slate-300 py-0 pl-2 pr-6 text-[11px]">
                {devices.filter(device => device.id !== viewport).map(device => <option key={device.id} value={device.id}>{deviceLabel(device.id)}</option>)}
            </select>
            <button type="button" onClick={() => act('copy')} aria-label={bn ? `${deviceLabel(viewport)}-এ কপি করুন` : `Copy to ${deviceLabel(viewport)}`}
                title={bn ? `${deviceLabel(effectiveSource)} থেকে ${deviceLabel(viewport)}-এ নির্দিষ্ট স্টাইল কপি করলে বর্তমান ওভাররাইড বদলে যাবে। Undo করা যাবে।` : `Copy explicit styles from ${deviceLabel(effectiveSource)} to ${deviceLabel(viewport)}, replacing existing overrides. Undo is available.`}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[10px] font-semibold hover:bg-slate-50">
                <Copy aria-hidden="true" className="h-3 w-3" /> {bn ? 'কপি' : 'Copy'}
            </button>
            <button type="button" disabled={!count.root && !count.elements} onClick={() => act('reset')} aria-label={bn ? `${deviceLabel(viewport)}-এর সব রিসেট করুন` : `Reset all ${deviceLabel(viewport)}`}
                title={bn ? `${deviceLabel(viewport)}-এর ব্লক ও এলিমেন্টের স্টাইল রিসেট করুন। Undo করা যাবে।` : `Reset ${deviceLabel(viewport)} block and element styles. Undo is available.`}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[10px] font-semibold hover:bg-slate-50 disabled:opacity-40">
                <RotateCcw aria-hidden="true" className="h-3 w-3" /> {bn ? 'রিসেট' : 'Reset'}
            </button>
        </div>
        <p className="sr-only">{bn ? (viewport === 'desktop' ? 'ডেস্কটপ মূল স্টাইল।' : viewport === 'tablet' ? 'ট্যাবলেট ডেস্কটপ থেকে স্টাইল পায়।' : 'মোবাইল ট্যাবলেট, তারপর ডেস্কটপ থেকে স্টাইল পায়।') : (viewport === 'desktop' ? 'Desktop is the base style.' : viewport === 'tablet' ? 'Tablet inherits from Desktop.' : 'Mobile inherits from Tablet, then Desktop.')} {bn ? 'কপি করলে বর্তমান ডিভাইসের নির্দিষ্ট ব্লক ও এলিমেন্টের স্টাইল বদলে যায়; উত্তরাধিকারসূত্রে পাওয়া মান ও কনটেন্ট কপি হয় না। Undo করা যাবে।' : "Copy replaces the current device's explicit block and element styles; inherited values and content are not copied. Undo is available."}</p>
    </div>;
}
