import { Head, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { Pagination } from '@/Shared/Pagination';
import type { CouponTerms } from '@/Shared/coupon';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { fromLocalInput, toLocalInput } from '@/Shared/localDateTime';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { PaginatedData } from '@/types';

interface Coupon extends CouponTerms {
    id: number;
    usage_limit: number | null;
    per_customer_limit: number | null;
    used_count: number;
    landing_page_id: number | null;
    landing_page?: { id: number; title: string } | null;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
}

interface CouponsProps {
    coupons: PaginatedData<Coupon>;
    landingPages: Array<{ id: number; title: string }>;
}

const EMPTY = {
    code: '', type: 'percent' as Coupon['type'], value: '', max_discount: '', min_subtotal: '', usage_limit: '',
    per_customer_limit: '', landing_page_id: '', starts_at: '', ends_at: '', is_active: true,
};
type Form = typeof EMPTY;
const control = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const text = (value: string | number | null) => (value === null ? '' : String(value));

export default function CouponsIndex({ coupons, landingPages }: CouponsProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (en: string, bangla: string) => (bn ? bangla : en);
    const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
    const [form, setForm] = useState<Form>(EMPTY);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const close = () => { if (!busy) setEditing(null); };
    const dialog = useAdminDialogFocus(editing !== null, close);
    const set = (patch: Partial<Form>) => setForm((old) => ({ ...old, ...patch }));

    const open = (coupon: Coupon | 'new') => {
        setErrors({});
        setForm(coupon === 'new' ? EMPTY : {
            code: coupon.code, type: coupon.type, value: String(Number(coupon.value)), max_discount: text(coupon.max_discount), min_subtotal: text(coupon.min_subtotal),
            usage_limit: text(coupon.usage_limit), per_customer_limit: text(coupon.per_customer_limit), landing_page_id: text(coupon.landing_page_id),
            starts_at: toLocalInput(coupon.starts_at), ends_at: toLocalInput(coupon.ends_at), is_active: coupon.is_active,
        });
        setEditing(coupon);
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        const payload = {
            ...form,
            max_discount: form.type === 'percent' && form.max_discount !== '' ? form.max_discount : null,
            min_subtotal: form.min_subtotal || null, usage_limit: form.usage_limit || null, per_customer_limit: form.per_customer_limit || null,
            landing_page_id: form.landing_page_id || null, starts_at: fromLocalInput(form.starts_at), ends_at: fromLocalInput(form.ends_at),
        };
        const options = { preserveScroll: true, onSuccess: () => setEditing(null), onError: (messages: Record<string, string>) => setErrors(messages), onFinish: () => setBusy(false) };
        if (editing === 'new') router.post('/admin/coupons', payload, options);
        else if (editing) router.put(`/admin/coupons/${editing.id}`, payload, options);
    };
    const remove = (coupon: Coupon) => {
        if (window.confirm(t(`Delete coupon ${coupon.code}? Orders that used it keep their discount.`, `${coupon.code} কুপনটি মুছবেন? আগের অর্ডারের ছাড় ঠিক থাকবে।`))) {
            router.delete(`/admin/coupons/${coupon.id}`, { preserveScroll: true });
        }
    };

    const status = (coupon: Coupon): [string, string] => {
        if (!coupon.is_active) return [t('Off', 'বন্ধ'), 'bg-slate-100 text-slate-700'];
        if (coupon.ends_at && new Date(coupon.ends_at) <= new Date()) return [t('Ended', 'মেয়াদ শেষ'), 'bg-rose-100 text-rose-800'];
        if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) return [t('Used up', 'সীমা শেষ'), 'bg-rose-100 text-rose-800'];
        if (coupon.starts_at && new Date(coupon.starts_at) > new Date()) return [t('Scheduled', 'পরে শুরু হবে'), 'bg-amber-100 text-amber-800'];
        return [t('Active', 'চালু'), 'bg-emerald-100 text-emerald-800'];
    };
    const field = (name: keyof Form, label: string, props: Record<string, string | number | boolean | undefined> = {}, hint?: string) => (
        <div>
            <label htmlFor={`coupon-${name}`} className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
            <input id={`coupon-${name}`} className={control} value={String(form[name])} onChange={(event) => set({ [name]: event.target.value })} aria-invalid={Boolean(errors[name])} {...props} />
            {errors[name] ? <p className="mt-1 text-xs text-rose-700">{errors[name]}</p> : hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
    );

    return (
        <AdminLayout title={t('Coupons', 'কুপন')} subtitle={t('Discount codes for landing pages and the store checkout', 'ল্যান্ডিং পেজ ও স্টোর চেকআউটের ছাড়ের কোড')} actions={<Button onClick={() => open('new')}><Plus className="mr-1.5 h-4 w-4" />{t('New coupon', 'নতুন কুপন')}</Button>}>
            <Head title={t('Coupons', 'কুপন')} />
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {coupons.data.length === 0 ? (
                    <p className="px-5 py-10 text-center text-sm text-slate-500">{t('No coupons yet. The coupon field appears at checkout once you have an active one.', 'এখনো কোনো কুপন নেই। একটি কুপন চালু থাকলে চেকআউটে কুপনের ঘর দেখা যাবে।')}</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[44rem] text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500"><tr>
                                {[t('Code', 'কোড'), t('Discount', 'ছাড়'), t('Used', 'ব্যবহার'), t('Where', 'কোথায়'), t('Ends', 'শেষ'), t('Status', 'অবস্থা')].map((heading) => <th key={heading} scope="col" className="px-4 py-3 font-semibold">{heading}</th>)}
                                <th scope="col" className="px-4 py-3"><span className="sr-only">{t('Actions', 'কাজ')}</span></th>
                            </tr></thead>
                            <tbody className="divide-y divide-slate-100">
                                {coupons.data.map((coupon) => {
                                    const [label, tone] = status(coupon);
                                    return (
                                        <tr key={coupon.id}>
                                            <th scope="row" className="px-4 py-3 font-mono font-bold text-slate-900">{coupon.code}</th>
                                            <td className="px-4 py-3 text-slate-700">{coupon.type === 'percent' ? `${Number(coupon.value)}%` : `৳${Number(coupon.value)}`}{coupon.min_subtotal !== null && <span className="block text-xs text-slate-500">{t('Orders from', 'কমপক্ষে')} ৳{Number(coupon.min_subtotal)}</span>}</td>
                                            <td className="px-4 py-3 tabular-nums text-slate-700">{coupon.used_count}{coupon.usage_limit !== null && ` / ${coupon.usage_limit}`}</td>
                                            <td className="max-w-48 truncate px-4 py-3 text-slate-700">{coupon.landing_page?.title ?? t('Everywhere', 'সব জায়গায়')}</td>
                                            <td className="whitespace-nowrap px-4 py-3 text-slate-700">{coupon.ends_at ? formatAdminDate(coupon.ends_at, bn ? 'bn-BD' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</td>
                                            <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span></td>
                                            <td className="px-4 py-3"><div className="flex justify-end gap-1.5">
                                                <button type="button" onClick={() => open(coupon)} aria-label={`${t('Edit', 'সম্পাদনা')}: ${coupon.code}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                                                <button type="button" onClick={() => remove(coupon)} aria-label={`${t('Delete', 'মুছুন')}: ${coupon.code}`} className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                                            </div></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                {coupons.last_page > 1 && <div className="border-t border-slate-200 px-4 py-2"><Pagination language={bn ? 'bn' : 'en'} links={coupons.links} from={coupons.from} to={coupons.to} total={coupons.total} resultLabel={t('coupons', 'টি কুপন')} /></div>}
            </div>

            {editing !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
                    <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="coupon-title" tabIndex={-1} className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                            <h2 id="coupon-title" className="text-lg font-bold text-slate-900">{editing === 'new' ? t('New coupon', 'নতুন কুপন') : t('Edit coupon', 'কুপন সম্পাদনা')}</h2>
                            <button type="button" onClick={close} aria-label={t('Close', 'বন্ধ করুন')} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
                        </div>
                        <form onSubmit={submit} className="flex min-h-0 flex-col">
                            <div className="space-y-4 overflow-y-auto p-5">
                                {field('code', t('Code', 'কোড'), { required: true, maxLength: 40, placeholder: 'EID10', autoComplete: 'off' }, t('Letters, numbers, - and _. Capital or small letters both work.', 'ইংরেজি অক্ষর, সংখ্যা, - ও _। ছোট বা বড় হাতের দুটোই চলবে।'))}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="coupon-type" className="mb-1 block text-xs font-semibold text-slate-700">{t('Discount type', 'ছাড়ের ধরন')}</label>
                                        <select id="coupon-type" className={control} value={form.type} onChange={(event) => set({ type: event.target.value as Coupon['type'] })}><option value="percent">{t('Percent (%)', 'শতাংশ (%)')}</option><option value="fixed">{t('Fixed amount (৳)', 'নির্দিষ্ট টাকা (৳)')}</option></select>
                                    </div>
                                    {field('value', form.type === 'percent' ? t('Percent off', 'কত শতাংশ') : t('Amount off (৳)', 'কত টাকা'), { required: true, inputMode: 'decimal' })}
                                    {field('min_subtotal', t('Smallest order (৳)', 'সর্বনিম্ন অর্ডার (৳)'), { inputMode: 'decimal' }, t('Empty: any order', 'ফাঁকা রাখলে যেকোনো অর্ডার'))}
                                    {form.type === 'percent' && field('max_discount', t('Largest discount (৳)', 'সর্বোচ্চ ছাড় (৳)'), { inputMode: 'decimal' }, t('Empty: no limit', 'ফাঁকা রাখলে সীমা নেই'))}
                                    {field('usage_limit', t('Total uses', 'মোট কতবার'), { inputMode: 'numeric' }, t('Empty: no limit', 'ফাঁকা রাখলে সীমা নেই'))}
                                    {field('per_customer_limit', t('Uses per phone number', 'প্রতি ফোন নম্বরে কতবার'), { inputMode: 'numeric' }, t('Empty: no limit', 'ফাঁকা রাখলে সীমা নেই'))}
                                    {field('starts_at', t('Starts', 'শুরু'), { type: 'datetime-local' })}
                                    {field('ends_at', t('Ends', 'শেষ'), { type: 'datetime-local' })}
                                </div>
                                <div>
                                    <label htmlFor="coupon-page" className="mb-1 block text-xs font-semibold text-slate-700">{t('Works on', 'কোথায় চলবে')}</label>
                                    <select id="coupon-page" className={control} value={form.landing_page_id} onChange={(event) => set({ landing_page_id: event.target.value })}><option value="">{t('Every landing page and the store checkout', 'সব ল্যান্ডিং পেজ ও স্টোর চেকআউট')}</option>{landingPages.map((page) => <option key={page.id} value={page.id}>{page.title}</option>)}</select>
                                    {errors.landing_page_id && <p className="mt-1 text-xs text-rose-700">{errors.landing_page_id}</p>}
                                </div>
                                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.is_active} onChange={(event) => set({ is_active: event.target.checked })} />{t('Coupon is on', 'কুপন চালু')}</label>
                                <p className="text-xs text-slate-500">{t('The discount applies to products, not to the delivery charge. A cancelled or returned order gives its use back.', 'ছাড় শুধু পণ্যের দামে, ডেলিভারি চার্জে নয়। অর্ডার বাতিল বা ফেরত হলে ওই ব্যবহারটি আবার ফিরে আসে।')}</p>
                            </div>
                            <div className="flex justify-end gap-2 border-t border-slate-200 p-4"><Button variant="outline" disabled={busy} onClick={close}>{t('Cancel', 'বাতিল')}</Button><Button type="submit" variant="accent" isLoading={busy}>{t('Save coupon', 'কুপন সংরক্ষণ')}</Button></div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
