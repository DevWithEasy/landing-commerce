import { Head, router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { CheckoutField } from '@/types';

interface Page { id: number; title: string; checkout_fields_mode: 'global' | 'custom'; checkout_fields: CheckoutField[] | null }
interface Props { globalFields: CheckoutField[]; landingPages: Page[]; initialPageId: number | null }
const clone = (fields: CheckoutField[]): CheckoutField[] => fields.map((field) => ({ ...field, options: field.options ? [...field.options] : undefined }));
const newId = () => `field_${globalThis.crypto?.randomUUID?.().replaceAll('-', '') ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`}`;
const input = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:ring-primary-500';

export default function CheckoutFieldSettings({ globalFields, landingPages, initialPageId }: Props) {
    const bn = useAdminLanguage() === 'bn';
    const typeLabels: Record<string, string> = { text: 'টেক্সট', textarea: 'বড় টেক্সট', select: 'ড্রপডাউন', checkbox: 'চেকবক্স' };
    const initialPage = landingPages.find((page) => page.id === initialPageId);
    const [scope, setScope] = useState(initialPage ? String(initialPage.id) : 'global');
    const [mode, setMode] = useState<'global' | 'custom'>(initialPage?.checkout_fields_mode === 'custom' ? 'custom' : 'global');
    const [fields, setFields] = useState(() => clone(initialPage?.checkout_fields_mode === 'custom' && initialPage.checkout_fields ? initialPage.checkout_fields : globalFields));
    const [customInitialized, setCustomInitialized] = useState(initialPage?.checkout_fields_mode === 'custom');
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);
    const selected = landingPages.find((page) => String(page.id) === scope);
    const editable = scope === 'global' || mode === 'custom';
    const visibleFields = editable ? fields : globalFields;

    const switchScope = (next: string) => {
        if (dirty && !window.confirm(bn ? 'সংরক্ষণ না করা ফিল্ডের পরিবর্তন বাতিল করবেন?' : 'Discard unsaved field changes?')) return;
        const page = landingPages.find((item) => String(item.id) === next);
        setScope(next);
        setMode(page?.checkout_fields_mode === 'custom' ? 'custom' : 'global');
        setCustomInitialized(page?.checkout_fields_mode === 'custom');
        setFields(clone(page?.checkout_fields_mode === 'custom' && page.checkout_fields ? page.checkout_fields : globalFields));
        setErrors([]); setDirty(false);
    };
    const change = (index: number, patch: Partial<CheckoutField>) => {
        setFields((all) => all.map((field, i) => i === index ? { ...field, ...patch } : field));
        setDirty(true);
    };
    const move = (index: number, by: number) => {
        const next = [...fields]; const target = index + by;
        if (target < 0 || target >= next.length) return;
        [next[index], next[target]] = [next[target], next[index]];
        setFields(next); setDirty(true);
    };
    const save = () => {
        setSaving(true); setErrors([]);
        router.post('/admin/checkout-fields', {
            scope: scope === 'global' ? 'global' : 'page',
            landing_page_id: scope === 'global' ? null : Number(scope),
            mode: scope === 'global' ? null : mode,
            fields: editable ? fields.map(({ id, type, label, required, placeholder, options }) => ({ id, type, label, required, placeholder: placeholder ?? null, options: (options ?? []).map((option) => option.trim()).filter(Boolean) })) : null,
        }, {
            preserveScroll: true,
            onError: (issues) => setErrors(Object.values(issues).map(String)),
            onSuccess: () => setDirty(false),
            onFinish: () => setSaving(false),
        });
    };
    return (
        <AdminLayout title={bn ? 'চেকআউট ফিল্ড' : 'Checkout Fields'} subtitle={bn ? 'চেকআউটে গ্রাহকের দেওয়া তথ্য পরিচালনা করুন।' : 'Manage the information customers provide at checkout.'}>
            <Head title={bn ? 'চেকআউট ফিল্ড' : 'Checkout Fields'} />
            <div className="mx-auto max-w-4xl space-y-5 pb-12">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                    <div><label className="mb-1 block text-sm font-semibold" htmlFor="checkout-scope">{bn ? 'প্রযোজ্য ক্ষেত্র' : 'Apply to'}</label>
                        <select id="checkout-scope" value={scope} onChange={(event) => switchScope(event.target.value)} className={input}>
                            <option value="global">{bn ? 'গ্লোবাল চেকআউট সেটিংস' : 'Global checkout settings'}</option>
                            {landingPages.map((page) => <option key={page.id} value={String(page.id)}>{page.title}</option>)}
                        </select>
                    </div>
                    {selected && <div className="space-y-2"><span className="block text-sm font-semibold">{bn ? 'ফিল্ডের উৎস' : 'Field source'}</span>
                        <div className="flex flex-wrap gap-3">
                            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={mode === 'global'} onChange={() => { setMode('global'); setDirty(true); }} /> {bn ? 'গ্লোবাল ফিল্ড ব্যবহার করুন' : 'Use global fields'}</label>
                            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={mode === 'custom'} onChange={() => { if (!customInitialized) setFields(clone(selected.checkout_fields ?? globalFields)); setCustomInitialized(true); setMode('custom'); setDirty(true); }} /> {bn ? 'এই পেজের কাস্টম ফিল্ড' : 'Custom fields for this page'}</label>
                        </div>
                        <p className="text-xs text-slate-500">{bn ? 'কাস্টম ফিল্ড প্রথমে গ্লোবাল ফিল্ডের কপি দিয়ে শুরু হয় এবং পরে গ্লোবাল সেটিংস পরিবর্তন হলেও বদলায় না। মোড পরিবর্তনে আগের কাস্টম সংস্করণ সংরক্ষিত থাকে। সংরক্ষণ করলে পরিবর্তন সঙ্গে সঙ্গে কার্যকর হয়।' : 'Custom starts with a copy of global fields and does not change when global settings change. An earlier custom version is retained when switching modes. Saving applies immediately.'}</p>
                        {mode === 'custom' && <button type="button" onClick={() => { if (window.confirm(bn ? 'এই পেজের কাস্টম ফিল্ডের বদলে বর্তমান গ্লোবাল ফিল্ড কপি করবেন?' : 'Replace this page’s custom fields with the current global fields?')) { setFields(clone(globalFields)); setDirty(true); } }} className="text-xs font-semibold text-primary-700 underline">{bn ? 'বর্তমান গ্লোবাল ফিল্ড কপি করুন' : 'Copy current global fields'}</button>}
                    </div>}
                    <p className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{editable ? (bn ? 'নিচে ফিল্ড যোগ, সম্পাদনা ও ক্রম পরিবর্তন করুন। নাম, ফোন ও ঠিকানা সবসময় আবশ্যক থাকবে।' : 'Add, edit and reorder fields below. Name, phone and address always remain required.') : (bn ? 'এই পেজে গ্লোবাল ফিল্ড ব্যবহৃত হচ্ছে। আলাদা কপি করতে কাস্টম নির্বাচন করুন।' : 'This page uses global fields. Select Custom to make an independent copy.')}</p>
                </div>
                {errors.length > 0 && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errors.map((error, index) => <p key={index}>{error}</p>)}</div>}
                <div className="space-y-3">{visibleFields.map((field, index) => <section key={field.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-4 flex items-center justify-between gap-2"><div><span className="text-sm font-bold text-slate-900">{field.label || (bn ? 'নতুন ফিল্ড' : 'New field')}</span> <span className="text-xs text-slate-400">{field.type === 'builtin' ? (bn ? 'আবশ্যক ফিল্ড' : 'Required field') : (bn ? (typeLabels[field.type] || field.type) : field.type)}</span></div>
                        {editable && <div className="flex gap-1"><button type="button" aria-label={bn ? `${field.label || 'নতুন ফিল্ড'} উপরে নিন` : `Move ${field.label} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded border p-1.5 disabled:opacity-30"><ArrowUp size={16} /></button><button type="button" aria-label={bn ? `${field.label || 'নতুন ফিল্ড'} নিচে নিন` : `Move ${field.label} down`} disabled={index === fields.length - 1} onClick={() => move(index, 1)} className="rounded border p-1.5 disabled:opacity-30"><ArrowDown size={16} /></button>{field.type !== 'builtin' && <button type="button" aria-label={bn ? `${field.label || 'নতুন ফিল্ড'} মুছুন` : `Delete ${field.label}`} onClick={() => { setFields(fields.filter((_, i) => i !== index)); setDirty(true); }} className="rounded border p-1.5 text-rose-600"><Trash2 size={16} /></button>}</div>}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-600">{bn ? 'লেবেল' : 'Label'}<input className={`${input} mt-1`} value={field.label} maxLength={120} disabled={!editable} onChange={(event) => change(index, { label: event.target.value })} /></label>
                        {field.type !== 'builtin' && <label className="text-xs font-semibold text-slate-600">{bn ? 'ধরন' : 'Type'}<select className={`${input} mt-1`} disabled={!editable} value={field.type} onChange={(event) => change(index, { type: event.target.value as CheckoutField['type'], options: event.target.value === 'select' ? [''] : undefined })}><option value="text">{bn ? 'টেক্সট' : 'Text'}</option><option value="textarea">{bn ? 'বড় টেক্সট' : 'Long text'}</option><option value="select">{bn ? 'ড্রপডাউন' : 'Dropdown'}</option><option value="checkbox">{bn ? 'চেকবক্স' : 'Checkbox'}</option></select></label>}
                        {field.type !== 'checkbox' && <label className="text-xs font-semibold text-slate-600">{bn ? 'প্লেসহোল্ডার' : 'Placeholder'}<input className={`${input} mt-1`} value={field.placeholder ?? ''} maxLength={200} disabled={!editable} onChange={(event) => change(index, { placeholder: event.target.value })} /></label>}
                        {field.type === 'select' && <label className="text-xs font-semibold text-slate-600 sm:col-span-2">{bn ? 'বিকল্প (প্রতি লাইনে একটি)' : 'Options (one per line)'}<textarea className={`${input} mt-1`} rows={3} disabled={!editable} value={(field.options ?? []).join('\n')} onChange={(event) => change(index, { options: event.target.value.split('\n') })} /></label>}
                        {field.type !== 'builtin' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!editable} checked={field.required} onChange={(event) => change(index, { required: event.target.checked })} /> {bn ? 'আবশ্যক' : 'Required'}</label>}
                    </div>
                </section>)}</div>
                <div className="flex flex-wrap gap-3">{editable && <button type="button" disabled={fields.length >= 23} onClick={() => { const id = newId(); setFields([...fields, { id, type: 'text', label: '', required: false }]); setDirty(true); }} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40"><Plus size={16} /> {bn ? 'ফিল্ড যোগ করুন' : 'Add field'}</button>}
                    <button type="button" disabled={saving || !dirty} onClick={save} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"><Save size={16} /> {saving ? (bn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (bn ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save changes')}</button>
                </div>
            </div>
        </AdminLayout>
    );
}
