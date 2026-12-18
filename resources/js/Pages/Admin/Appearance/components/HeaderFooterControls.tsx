import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200';
export function Field({ label, value, onChange, type = 'text', maxLength }: { label: string; value: string; onChange: (value: string) => void; type?: string; maxLength?: number }) {
    if (type === 'color') {
        const swatchHex = /^#[0-9a-f]{3}$/i.test(value)
            ? `#${[...value.slice(1)].map(part => part + part).join('')}`
            : /^#[0-9a-f]{6}$/i.test(value)
                ? value
                : '#000000';
        return (
            <label className="block text-sm font-medium text-slate-700">
                {label}
                <span className="mt-1 flex items-center gap-2">
                    <input
                        type="color"
                        value={swatchHex}
                        onChange={e => onChange(e.target.value)}
                        className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                    />
                    <input
                        type="text"
                        value={value}
                        onChange={e => onChange(e.target.value)}
                        maxLength={maxLength ?? 7}
                        aria-label={`${label} hex`}
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono uppercase text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                </span>
            </label>
        );
    }
    return <label className="block text-sm font-medium text-slate-700">{label}<input type={type} value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} className={inputClass} /></label>;
}
export function Area({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (value: string) => void; maxLength?: number }) {
    return <label className="block text-sm font-medium text-slate-700">{label}<textarea value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} rows={3} className={inputClass} /></label>;
}
export function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
    return <label className="block text-sm font-medium text-slate-700">{label}<select value={value} onChange={e => onChange(e.target.value)} className={inputClass}>{children}</select></label>;
}
export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
    return <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500" />{label}</label>;
}
export function Panel({ title, children, collapsible = false, initiallyOpen = false }: { title: string; children: ReactNode; collapsible?: boolean; initiallyOpen?: boolean }) {
    if (collapsible) return <details open={initiallyOpen} className="group rounded-xl border border-slate-200 bg-white"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">{title}<ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" /></summary><div className="space-y-4 border-t border-slate-100 p-4">{children}</div></details>;
    return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h2 className="font-semibold text-slate-900">{title}</h2>{children}</section>;
}
export function CollapsibleItem({ title, initiallyOpen, children }: { title: string; initiallyOpen: boolean; children: ReactNode }) {
    const [open, setOpen] = useState(initiallyOpen);
    return <div className="rounded-lg border border-slate-200"><button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-600"><span className="min-w-0 break-words">{title}</span><ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} /></button><div hidden={!open} className="space-y-3 border-t border-slate-100 p-3">{children}</div></div>;
}
export function MoveButtons({ index, length, move, remove, bn }: { index: number; length: number; move: (delta: number) => void; remove?: () => void; bn: boolean }) {
    return <div className="flex flex-wrap gap-2"><button type="button" disabled={index === 0} onClick={() => move(-1)} className="rounded border px-2 py-1 text-xs disabled:opacity-40">{bn ? 'উপরে' : 'Move up'}</button><button type="button" disabled={index === length - 1} onClick={() => move(1)} className="rounded border px-2 py-1 text-xs disabled:opacity-40">{bn ? 'নিচে' : 'Move down'}</button>{remove && <button type="button" onClick={remove} className="rounded border border-red-200 px-2 py-1 text-xs text-red-700">{bn ? 'সরান' : 'Remove'}</button>}</div>;
}
export function moveItem<T>(items: T[], index: number, delta: number): T[] {
    const next = [...items], other = index + delta;
    if (other < 0 || other >= next.length) return next;
    [next[index], next[other]] = [next[other], next[index]];
    return next;
}
/* eslint-disable no-control-regex -- reject ASCII control characters in merchant URLs. */
/** Mirror server safety checks for early feedback. The server remains authoritative. */
export function isSafeLink(url: string): boolean {
    if (!url) return true;
    if (url.length > 2048 || /[\x00-\x20\x7f\\]/.test(url)) return false;
    let decoded = url;
    for (let i = 0; i < 3; i++) {
        try { const next = decodeURIComponent(decoded); if (/[\x00-\x1f\x7f\\]/.test(next)) return false; if (next === decoded) break; decoded = next; } catch { return false; }
    }
    if (url.startsWith('/')) return decoded.startsWith('/') && !decoded.startsWith('//');
    if (url.startsWith('#')) return decoded.startsWith('#');
    if (/^https?:\/\//i.test(url)) {
        try { const parsed = new URL(url); return !!parsed.hostname && !parsed.username && !parsed.password && ['http:', 'https:'].includes(parsed.protocol); } catch { return false; }
    }
    return /^(?:tel|mailto):[^?#]+(?:\?[^#]*)?$/i.test(url);
}
