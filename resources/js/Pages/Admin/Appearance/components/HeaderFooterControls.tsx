import type { ReactNode } from 'react';

const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200';
export function Field({ label, value, onChange, type = 'text', maxLength }: { label: string; value: string; onChange: (value: string) => void; type?: string; maxLength?: number }) {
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
export function Panel({ title, children }: { title: string; children: ReactNode }) {
    return <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"><h2 className="font-semibold text-slate-900">{title}</h2>{children}</section>;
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
