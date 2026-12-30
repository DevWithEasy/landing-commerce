import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { Button } from '@/Shared/Button';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { Preset, PresetSamples, PreviewPage, Translate } from './presetTypes';

interface PresetLivePreviewProps {
    preset: Preset;
    pages: PresetSamples['pages'];
    active: boolean;
    language: 'en' | 'bn';
    t: Translate;
    onStep: (direction: -1 | 1) => void;
    onApply: () => void;
    onClose: () => void;
}

const DEVICES = { desktop: null, tablet: 820, mobile: 390 } as const;
type Device = keyof typeof DEVICES;

/** The merchant's real storefront, rendered in a preset that has not been applied. */
export function PresetLivePreview({ preset, pages, active, language, t, onStep, onApply, onClose }: PresetLivePreviewProps) {
    const [device, setDevice] = useState<Device>('desktop');
    const [page, setPage] = useState<PreviewPage>('home');
    const [loadedSrc, setLoadedSrc] = useState('');
    const frame = useRef<HTMLIFrameElement>(null);
    const dialog = useAdminDialogFocus(true, onClose);
    const src = `${pages[page] ?? '/'}?theme_preview=${encodeURIComponent(preset.id)}`;
    // The frame's load event fires before React has drawn the page, so wait for real content.
    useEffect(() => {
        const startedAt = Date.now();
        const timer = window.setInterval(() => {
            const page = frame.current?.contentDocument;
            const drawn = page?.URL.includes('theme_preview=') && page.querySelector('#app')?.childElementCount;
            if (!drawn && Date.now() - startedAt < 15000) return;
            window.clearInterval(timer);
            setLoadedSrc(src);
        }, 150);
        return () => window.clearInterval(timer);
    }, [src]);
    const deviceButtons: Array<[Device, typeof Monitor, string]> = [
        ['desktop', Monitor, t('Desktop', 'ডেস্কটপ')], ['tablet', Tablet, t('Tablet', 'ট্যাবলেট')], ['mobile', Smartphone, t('Mobile', 'মোবাইল')],
    ];
    const pageButtons: Array<[PreviewPage, string]> = [
        ['home', t('Home', 'হোম')], ['shop', t('Shop', 'শপ')], ['product', t('Product', 'পণ্য')], ['checkout', t('Checkout', 'চেকআউট')],
    ];

    return <div className="fixed inset-0 z-50 bg-slate-900/70 sm:p-4">
        <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="live-preview-title" tabIndex={-1} className="flex h-full flex-col overflow-hidden bg-slate-100 shadow-2xl sm:rounded-2xl">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <button type="button" onClick={() => onStep(-1)} aria-label={t('Previous theme', 'আগের থিম')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><ChevronLeft size={18} /></button>
                    <button type="button" onClick={() => onStep(1)} aria-label={t('Next theme', 'পরের থিম')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><ChevronRight size={18} /></button>
                    <div className="min-w-0"><h2 id="live-preview-title" className="truncate text-sm font-bold text-slate-900">{preset.name[language]}</h2><p className="truncate text-xs text-slate-500">{t('Your real store. Nothing changes until you apply.', 'আপনার আসল দোকান। প্রয়োগ না করা পর্যন্ত কিছু বদলাবে না।')}</p></div>
                </div>
                <div className="order-last flex w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 sm:order-none sm:w-auto" role="group" aria-label={t('Page to preview', 'কোন পেজ দেখবেন')}>
                    {pageButtons.map(([key, label]) => <button key={key} type="button" disabled={pages[key] === null} aria-pressed={page === key} onClick={() => setPage(key)} className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${page === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{label}</button>)}
                </div>
                <div className="hidden gap-1 rounded-xl bg-slate-100 p-1 md:flex" role="group" aria-label={t('Screen size', 'স্ক্রিনের মাপ')}>
                    {deviceButtons.map(([key, Icon, label]) => <button key={key} type="button" aria-label={label} title={label} aria-pressed={device === key} onClick={() => setDevice(key)} className={`rounded-lg p-1.5 transition-colors ${device === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}><Icon size={16} /></button>)}
                </div>
                <Button variant="accent" size="sm" disabled={active} onClick={onApply}>{active ? t('Active', 'সক্রিয়') : t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button>
                <button type="button" onClick={onClose} aria-label={t('Close', 'বন্ধ করুন')} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><X size={18} /></button>
            </div>
            <div className="relative flex min-h-0 flex-1 justify-center overflow-auto sm:p-3">
                {loadedSrc !== src && <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-slate-100/80 text-sm font-medium text-slate-600"><Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />{t('Opening your store…', 'আপনার দোকান খুলছে…')}</div>}
                <iframe key={src} ref={frame} src={src} title={t(`${preset.name.en} preview`, `${preset.name.bn} প্রিভিউ`)} className="h-full w-full shrink-0 border border-slate-200 bg-white shadow-sm sm:rounded-xl" style={{ maxWidth: DEVICES[device] ?? undefined }} />
            </div>
        </div>
    </div>;
}
