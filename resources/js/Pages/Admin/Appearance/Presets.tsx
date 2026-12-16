import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';

interface Localized<T> { en: T; bn: T }
interface Preset {
    id: string;
    name: Localized<string>;
    tagline: Localized<string>;
    best_for: Localized<string[]>;
    swatch_colors: string[];
}
interface Props { presets: Preset[]; activePreset: string | null; canUndo: boolean; currentStoreName: string; currentLogoUrl: string }
type Pending = { kind: 'apply'; preset: Preset } | { kind: 'undo' } | null;

/** A functional compact selector while the full visual gallery is developed in Phase 3. */
export default function Presets({ presets, activePreset, canUndo, currentStoreName }: Props) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const t = (en: string, bangla: string) => bn ? bangla : en;
    const [pending, setPending] = useState<Pending>(null);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const dialog = useAdminDialogFocus(pending !== null, () => { if (!busy) setPending(null); });
    const submit = () => {
        if (!pending || busy) return;
        const path = pending.kind === 'apply' ? '/admin/appearance/presets/apply' : '/admin/appearance/presets/undo';
        const data = pending.kind === 'apply' ? { preset_id: pending.preset.id } : {};
        setBusy(true);
        setErrors({});
        router.post(path, data, { preserveScroll: true, onSuccess: () => setPending(null), onError: setErrors, onFinish: () => setBusy(false) });
    };
    return <AdminLayout title={t('Theme Presets', 'থিম প্রিসেট')} subtitle={t('Choose a coordinated storefront style.', 'আপনার স্টোরের জন্য সমন্বিত ডিজাইন বেছে নিন।')}>
        <Head title={t('Theme Presets', 'থিম প্রিসেট')} />
        <div className="max-w-5xl space-y-4 pb-10">
            <div className="rounded-xl border border-primary-200 bg-primary-50 p-4 text-sm text-primary-900">
                <p>{t('Apply an industry theme to colors, layouts and homepage order. Your products, logo, menus and written content stay intact.', 'থিম প্রয়োগে Color, Layout ও হোমপেজের ক্রম বদলাবে। আপনার পণ্য, Logo, Menu ও লেখাগুলো অক্ষত থাকবে।')}</p>
                <p className="mt-2 text-xs">{t('Store', 'স্টোর')}: {currentStoreName}</p>
            </div>
            {canUndo && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><span>{t('The previous theme can be restored once.', 'আগের থিম একবার ফিরিয়ে আনা যাবে।')}</span><Button variant="outline" disabled={busy} onClick={() => setPending({ kind: 'undo' })}>{t('Undo Last Preset', 'আগের থিমে ফিরে যান')}</Button></div>}
            {Object.keys(errors).length > 0 && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}</div>}
            <div className="grid gap-3 md:grid-cols-2">
                {presets.map(preset => <article key={preset.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2"><div><h2 className="font-semibold text-slate-900">{preset.name[language]}</h2><p className="mt-1 text-sm text-slate-600">{preset.tagline[language]}</p></div>{activePreset === preset.id && <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">{t('Active', 'সক্রিয়')}</span>}</div>
                    <div className="flex gap-2" aria-label={t('Theme colors', 'থিমের Color')}>{preset.swatch_colors.map((color, i) => <span key={`${color}-${i}`} title={color} className="h-6 w-6 rounded-full border border-slate-200" style={{ backgroundColor: color }} />)}</div>
                    <p className="text-xs text-slate-600">{t('Best for', 'উপযোগী')}: {preset.best_for[language].join(', ')}</p>
                    <div className="mt-auto"><Button variant="accent" size="sm" disabled={busy} onClick={() => setPending({ kind: 'apply', preset })}>{t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button></div>
                </article>)}
            </div>
            <Link href="/admin/appearance/theme" className="inline-block text-sm font-semibold text-primary-700 underline">{t('Back to Appearance & Theme', 'Appearance ও Theme-এ ফিরে যান')}</Link>
        </div>
        {pending && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="preset-confirm-title" tabIndex={-1} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 id="preset-confirm-title" className="font-semibold text-slate-900">{pending.kind === 'apply' ? t('Apply this theme?', 'এই থিম প্রয়োগ করবেন?') : t('Restore the previous theme?', 'আগের থিম ফিরিয়ে আনবেন?')}</h2>
            <p className="mt-2 text-sm text-slate-600">{pending.kind === 'apply' ? t(`Apply ${pending.preset.name.en}? Your current theme will be saved for one undo.`, `${pending.preset.name.bn} প্রয়োগ করবেন? বর্তমান থিম একবার ফেরানোর জন্য সংরক্ষিত হবে।`) : t('Your current visual settings will be replaced with the previous snapshot.', 'বর্তমান ভিজ্যুয়াল সেটিংস আগের সংরক্ষিত সেটিংসে ফিরে যাবে।')}</p>
            <div className="mt-5 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setPending(null)}>{t('Cancel', 'বাতিল')}</Button><Button variant={pending.kind === 'undo' ? 'danger' : 'accent'} isLoading={busy} onClick={submit}>{pending.kind === 'apply' ? t('Apply Theme', 'থিম প্রয়োগ করুন') : t('Restore', 'ফিরিয়ে আনুন')}</Button></div>
        </div></div>}
    </AdminLayout>;
}
