import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/Shared/Button';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { ReportNumbers } from '../Report';

export interface AbTest {
    running: boolean;
    page_b: { id: number; title: string; slug: string } | null;
    split: number;
    started_at: string;
    ended_at: string | null;
    a: ReportNumbers;
    b: ReportNumbers;
    winner: 'a' | 'b' | null;
}

interface AbTestPanelProps {
    page: { id: number; title: string; slug: string; status: string };
    test: AbTest | null;
    pages: Array<{ id: number; title: string; slug: string }>;
}

export function AbTestPanel({ page, test, pages }: AbTestPanelProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (en: string, bangla: string) => (bn ? bangla : en);
    const locale = bn ? 'bn-BD' : 'en-US';
    const [pageB, setPageB] = useState('');
    const [split, setSplit] = useState('50');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const options = { preserveScroll: true, onError: (errors: Record<string, string>) => setError(Object.values(errors)[0] ?? ''), onFinish: () => setBusy(false) };
    const start = () => { setBusy(true); setError(''); router.post(`/admin/landing-pages/${page.id}/ab-test`, { page_b_id: pageB, split: Number(split) }, options); };
    const stop = () => { setBusy(true); setError(''); router.delete(`/admin/landing-pages/${page.id}/ab-test`, options); };
    const date = (value: string) => formatAdminDate(value, locale, { dateStyle: 'medium', timeStyle: 'short' });
    const rows: Array<[string, ReportNumbers, 'a' | 'b']> = test ? [
        [`A · ${page.title}`, test.a, 'a'],
        [`B · ${test.page_b?.title ?? t('Deleted page', 'মুছে ফেলা পেজ')}`, test.b, 'b'],
    ] : [];

    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
                <div>
                    <h2 className="text-sm font-semibold text-gray-900">A/B test</h2>
                    <p className="mt-0.5 max-w-2xl text-xs text-gray-500">{t(`Part of the visitors to /p/${page.slug} see another page instead, so you can compare which one brings more orders. The same visitor always sees the same page.`, `/p/${page.slug}-এর কিছু visitor এর বদলে অন্য একটি পেজ দেখবেন, যাতে বোঝা যায় কোনটিতে বেশি অর্ডার আসে। একজন visitor সবসময় একই পেজ দেখেন।`)}</p>
                </div>
                {test?.running && <Button size="sm" variant="outline" className="shrink-0" isLoading={busy} onClick={stop}>{t('Stop test', 'Test বন্ধ করুন')}</Button>}
            </div>
            {error && <p role="alert" className="mx-4 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 sm:mx-5">{error}</p>}
            {test && <>
                <p className="mt-3 px-4 text-xs text-gray-600 sm:px-5">
                    {test.running ? t('Running since', 'শুরু') : t('Ended; ran', 'শেষ হয়েছে;')} {date(test.started_at)}{test.ended_at && ` – ${date(test.ended_at)}`} · B {t('gets', 'পায়')} {test.split.toLocaleString(locale)}%
                </p>
                <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[30rem] text-left text-sm">
                        <caption className="sr-only">{t('A/B test results', 'A/B test-এর ফল')}</caption>
                        <thead className="border-b border-gray-200 text-xs text-gray-500"><tr>
                            <th scope="col" className="px-4 py-2.5 font-semibold sm:px-5">{t('Page', 'পেজ')}</th>
                            {[t('Visitors', 'Visitor'), t('Orders', 'অর্ডার'), 'Conversion', t('Revenue', 'বিক্রি')].map((name) => <th key={name} scope="col" className="px-4 py-2.5 text-right font-semibold">{name}</th>)}
                        </tr></thead>
                        <tbody className="divide-y divide-gray-100 tabular-nums">
                            {rows.map(([name, row, key]) => (
                                <tr key={key}>
                                    <th scope="row" className="max-w-64 truncate px-4 py-2.5 font-medium text-gray-900 sm:px-5">{name}{test.winner === key && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">{t('Better', 'এগিয়ে')}</span>}</th>
                                    <td className="px-4 py-2.5 text-right">{row.visitors.toLocaleString(locale)}</td>
                                    <td className="px-4 py-2.5 text-right">{row.orders.toLocaleString(locale)}</td>
                                    <td className="px-4 py-2.5 text-right">{row.conversion === null ? '—' : `${row.conversion.toLocaleString(locale, { maximumFractionDigits: 2 })}%`}</td>
                                    <td className="px-4 py-2.5 text-right">৳{Number(row.revenue).toLocaleString(locale)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p className="px-4 pb-4 pt-2 text-xs text-gray-600 sm:px-5">{test.winner
                    ? t('The difference is large enough to trust (95%).', 'পার্থক্যটি ভরসা করার মতো বড় (৯৫% নিশ্চিত)।')
                    : t('Not enough to decide yet. Each page needs at least 100 visitors and a clear difference.', 'এখনো সিদ্ধান্ত নেওয়ার মতো তথ্য হয়নি। প্রতিটি পেজে অন্তত ১০০ visitor ও স্পষ্ট পার্থক্য দরকার।')}</p>
            </>}
            {!test?.running && (page.status !== 'published' || pages.length === 0 ? (
                <p className="px-4 pb-4 pt-3 text-sm text-gray-600 sm:px-5">{t('To start a test, publish this page and a second one. Duplicate this page, change what you want to compare, and publish the copy.', 'Test শুরু করতে এই পেজ ও আরেকটি পেজ প্রকাশিত থাকতে হবে। এই পেজের কপি বানিয়ে যা তুলনা করতে চান তা বদলে প্রকাশ করুন।')}</p>
            ) : (
                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-gray-100 p-4 sm:px-5">
                    <label className="min-w-0 flex-1 basis-56 text-xs font-semibold text-gray-700">{t('Second page (B)', 'দ্বিতীয় পেজ (B)')}
                        <select className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" value={pageB} onChange={(event) => setPageB(event.target.value)}><option value="">{t('Choose a page', 'পেজ বেছে নিন')}</option>{pages.map((option) => <option key={option.id} value={option.id}>{option.title} (/p/{option.slug})</option>)}</select>
                    </label>
                    <label className="text-xs font-semibold text-gray-700">{t('Visitors who see B', 'কতজন B দেখবেন')}
                        <select className="mt-1 block rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal" value={split} onChange={(event) => setSplit(event.target.value)}>{[10, 25, 50, 75, 90].map((value) => <option key={value} value={value}>{value.toLocaleString(locale)}%</option>)}</select>
                    </label>
                    <Button disabled={!pageB} isLoading={busy} onClick={start}>{t('Start test', 'Test শুরু করুন')}</Button>
                </div>
            ))}
        </section>
    );
}
