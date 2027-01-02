import { useEffect, useId, useState } from 'react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useBuilderStore } from '../stores/useBuilderStore';
import { collectPageAnchors } from '../styleSystem';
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
export function CtaDestinationControl({ value, onChange, label, allowedModes = modes, emptyMeansCheckout = true, allowClear = false }: {
    value: string; onChange: (value: string) => void; label?: string; allowedModes?: Mode[]; emptyMeansCheckout?: boolean; allowClear?: boolean;
}) {
    const bn = useAdminLanguage() === 'bn';
    const labelText = label ? (bn ? label : ({ 'যোগাযোগের গন্তব্য': 'Contact destination', 'দ্বিতীয় বাটনের গন্তব্য': 'Secondary button destination' } as Record<string, string>)[label] ?? label) : (bn ? 'বাটনের গন্তব্য' : 'Button destination');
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
    const pageBlocks = useBuilderStore((state) => state.ast.blocks);
    const pageAnchors = collectPageAnchors(pageBlocks);
    const savedTarget = value || (emptyMeansCheckout ? '#cod-checkout' : '');
    const currentValid = safeCtaTarget(savedTarget);
    const error = mode === 'call' ? (bn ? 'ইংরেজি অঙ্কে ৩–২০ সংখ্যার বৈধ ফোন নম্বর দিন।' : 'Enter a valid phone number with 3–20 digits.')
        : mode === 'whatsapp' ? (bn ? 'দেশের কোডসহ ইংরেজি অঙ্কে ৮–১৫ সংখ্যার WhatsApp নম্বর দিন; শুরুতে ০ নয়।' : 'Enter an 8–15 digit WhatsApp number with country code; do not start with 0.')
        : (bn ? 'নিরাপদ https:// লিংক, /পথ, #অ্যাঙ্কর, tel: বা mailto: দিন।' : 'Enter a safe https:// link, /path, #anchor, tel: or mailto:.');
    return <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800">
        <label htmlFor={`${id}-mode`} className="block font-semibold">{labelText}</label>
        <select id={`${id}-mode`} className="w-full rounded border-slate-300 text-xs" value={mode} onChange={event => { setMode(event.target.value as Mode); setDraft(''); }}>
            {allowedModes.includes('checkout') && <option value="checkout">{bn ? 'অর্ডার ফর্ম (Checkout)' : 'Order form (Checkout)'}</option>}
            {allowedModes.includes('call') && <option value="call">{bn ? 'ফোন কল' : 'Phone call'}</option>}
            {allowedModes.includes('whatsapp') && <option value="whatsapp">{bn ? 'WhatsApp চ্যাট' : 'WhatsApp chat'}</option>}
            {allowedModes.includes('custom') && <option value="custom">{bn ? 'অন্য নিরাপদ লিংক' : 'Other safe link'}</option>}
        </select>
        {mode !== 'checkout' && <>
            <label htmlFor={`${id}-draft`} className="block font-medium">{mode === 'call' ? (bn ? 'ফোন নম্বর' : 'Phone number') : mode === 'whatsapp' ? (bn ? 'WhatsApp নম্বর (দেশের কোডসহ)' : 'WhatsApp number (with country code)') : (bn ? 'লিংক / পথ' : 'Link / path')}</label>
            <input id={`${id}-draft`} type={mode === 'custom' ? 'text' : 'tel'} value={draft} onChange={event => setDraft(event.target.value)} placeholder={mode === 'call' ? '+8801700000000' : mode === 'whatsapp' ? '8801700000000' : (bn ? 'https://example.com বা #section' : 'https://example.com or #section')} aria-invalid={!!draft && !normalized} aria-describedby={`${id}-hint`} className="w-full rounded border-slate-300 text-xs" />
            {mode === 'custom' && pageAnchors.length > 0 && (
                <div className="space-y-1 pt-0.5">
                    <span className="block text-[10px] font-medium text-slate-600">
                        {bn ? 'পেজের কাস্টম সেকশন অ্যাঙ্কর (১-ক্লিক):' : 'Page section anchors (1-click):'}
                    </span>
                    <div className="flex flex-wrap gap-1">
                        {pageAnchors.map((anchor) => {
                            const href = `#${anchor.id}`;
                            const active = savedTarget === href;
                            return (
                                <button
                                    key={`${anchor.blockId}-${anchor.id}`}
                                    type="button"
                                    onClick={() => {
                                        setDraft(href);
                                        onChange(href);
                                    }}
                                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                                        active
                                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                            : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                                    }`}
                                >
                                    {href}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </>}
        <p id={`${id}-hint`} className={mode !== 'checkout' && !normalized ? 'text-amber-800' : 'text-slate-600'}>{mode !== 'checkout' && !normalized ? error : (bn ? 'নতুন গন্তব্য দিতে প্রয়োগ চাপুন; তার আগে বর্তমান গন্তব্য অপরিবর্তিত থাকবে।' : 'Press Apply to set the new destination; the current destination remains unchanged until then.')}</p>
        <button type="button" disabled={!normalized || normalized === savedTarget} onClick={() => onChange(normalized)} className="rounded bg-slate-800 px-3 py-1.5 font-semibold text-white disabled:opacity-40">{bn ? 'গন্তব্য প্রয়োগ করুন' : 'Apply destination'}</button>
        {allowClear && <button type="button" disabled={!value} onClick={() => onChange('')} className="ml-2 rounded border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40">{bn ? 'গন্তব্য সরান' : 'Clear destination'}</button>}
        <p className="break-all text-slate-600">{bn ? 'বর্তমান' : 'Current'}: {savedTarget || (bn ? 'সেট করা নেই' : 'Not set')}{savedTarget && !currentValid ? (bn ? ' (অবৈধ; কাজ করবে না)' : ' (invalid; will not work)') : ''}</p>
    </div>;
}
