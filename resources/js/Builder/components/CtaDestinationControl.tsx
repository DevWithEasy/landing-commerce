import { useEffect, useId, useState } from 'react';
import { safeContactPhone } from '../blocks/businessContactLinks';
import { safeCtaTarget, whatsappTarget } from '../blocks/ctaLinks';

type Mode = 'checkout' | 'call' | 'whatsapp' | 'custom';
const modes: Mode[] = ['checkout', 'call', 'whatsapp', 'custom'];
function infer(value: string): { mode: Mode; draft: string } {
    if (!value || value === '#cod-checkout') return { mode: 'checkout', draft: '' };
    if (/^tel:/i.test(value)) return { mode: 'call', draft: value.slice(4) };
    const match = value.match(/^https:\/\/wa\.me\/([1-9][0-9]{7,14})$/i);
    if (match) return { mode: 'whatsapp', draft: match[1] };
    return { mode: 'custom', draft: value };
}

/** Explicit apply keeps an existing target intact while an incomplete new destination is drafted. */
export function CtaDestinationControl({ value, onChange, label = 'বাটনের গন্তব্য', allowedModes = modes, emptyMeansCheckout = true, allowClear = false }: {
    value: string; onChange: (value: string) => void; label?: string; allowedModes?: Mode[]; emptyMeansCheckout?: boolean; allowClear?: boolean;
}) {
    const id = useId();
    const initial = infer(value);
    const [mode, setMode] = useState<Mode>(allowedModes.includes(initial.mode) ? initial.mode : 'custom');
    const [draft, setDraft] = useState(allowedModes.includes(initial.mode) ? initial.draft : value);
    useEffect(() => {
        const next = infer(value);
        setMode(allowedModes.includes(next.mode) ? next.mode : 'custom');
        setDraft(allowedModes.includes(next.mode) ? next.draft : value);
    // Only a saved target change resets a draft; allowed mode arrays may be recreated on render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);
    const normalized = mode === 'checkout' ? '#cod-checkout'
        : mode === 'call' ? (safeContactPhone(draft) ? `tel:${safeContactPhone(draft)}` : '')
        : mode === 'whatsapp' ? whatsappTarget(draft)
        : safeCtaTarget(draft);
    const savedTarget = value || (emptyMeansCheckout ? '#cod-checkout' : '');
    const currentValid = safeCtaTarget(savedTarget);
    const error = mode === 'call' ? 'ইংরেজি অঙ্কে ৩–২০ সংখ্যার বৈধ ফোন নম্বর দিন।'
        : mode === 'whatsapp' ? 'দেশের কোডসহ ইংরেজি অঙ্কে ৮–১৫ সংখ্যার WhatsApp নম্বর দিন; শুরুতে ০ নয়।'
        : 'নিরাপদ https:// লিংক, /পথ, #অ্যাঙ্কর, tel: বা mailto: দিন।';
    return <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800">
        <label htmlFor={`${id}-mode`} className="block font-semibold">{label}</label>
        <select id={`${id}-mode`} className="w-full rounded border-slate-300 text-xs" value={mode} onChange={event => { setMode(event.target.value as Mode); setDraft(''); }}>
            {allowedModes.includes('checkout') && <option value="checkout">অর্ডার ফর্ম (Checkout)</option>}
            {allowedModes.includes('call') && <option value="call">ফোন কল</option>}
            {allowedModes.includes('whatsapp') && <option value="whatsapp">WhatsApp চ্যাট</option>}
            {allowedModes.includes('custom') && <option value="custom">অন্য নিরাপদ লিংক</option>}
        </select>
        {mode !== 'checkout' && <>
            <label htmlFor={`${id}-draft`} className="block font-medium">{mode === 'call' ? 'ফোন নম্বর' : mode === 'whatsapp' ? 'WhatsApp নম্বর (দেশের কোডসহ)' : 'লিংক / পথ'}</label>
            <input id={`${id}-draft`} type={mode === 'custom' ? 'text' : 'tel'} value={draft} onChange={event => setDraft(event.target.value)} placeholder={mode === 'call' ? '+8801700000000' : mode === 'whatsapp' ? '8801700000000' : 'https://example.com বা #section'} aria-invalid={!!draft && !normalized} aria-describedby={`${id}-hint`} className="w-full rounded border-slate-300 text-xs" />
        </>}
        <p id={`${id}-hint`} className={mode !== 'checkout' && !normalized ? 'text-amber-800' : 'text-slate-600'}>{mode !== 'checkout' && !normalized ? error : 'নতুন গন্তব্য দিতে Apply চাপুন; তার আগে বর্তমান গন্তব্য অপরিবর্তিত থাকবে।'}</p>
        <button type="button" disabled={!normalized || normalized === savedTarget} onClick={() => onChange(normalized)} className="rounded bg-slate-800 px-3 py-1.5 font-semibold text-white disabled:opacity-40">Apply destination</button>
        {allowClear && <button type="button" disabled={!value} onClick={() => onChange('')} className="ml-2 rounded border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40">গন্তব্য সরান</button>}
        <p className="break-all text-slate-600">বর্তমান: {savedTarget || 'সেট করা নেই'}{savedTarget && !currentValid ? ' (অবৈধ; কাজ করবে না)' : ''}</p>
    </div>;
}
