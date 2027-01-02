import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { AbTestPanel, type AbTest } from './components/AbTestPanel';
import { DailyBars } from './components/DailyBars';

export interface ReportNumbers {
    views: number;
    visitors: number;
    orders: number;
    revenue: string;
    conversion: number | null;
}

interface ReportProps {
    landingPage: { id: number; title: string; slug: string; status: string };
    experiment: AbTest | null;
    testPages: Array<{ id: number; title: string; slug: string }>;
    report: {
        days: number;
        counting_since: string | null;
        total: ReportNumbers;
        daily: Array<ReportNumbers & { date: string }>;
        sources: Array<ReportNumbers & { source: string }>;
        campaigns: Array<ReportNumbers & { campaign: string }>;
    };
}

const RANGES = [7, 30, 90];

export default function LandingPageReport({ landingPage, report, experiment, testPages }: ReportProps) {
    const bn = useAdminLanguage() === 'bn';
    const locale = bn ? 'bn-BD' : 'en-US';
    const count = (value: number) => value.toLocaleString(locale);
    const money = (value: string) => `৳${Number(value).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const percent = (value: number | null) => (value === null ? '—' : `${value.toLocaleString(locale, { maximumFractionDigits: 2 })}%`);
    // The server already sends the store's calendar day; UTC keeps the browser from shifting it.
    const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const sourceName = (source: string) => (source === 'direct' ? (bn ? 'সরাসরি / অজানা' : 'Direct / unknown') : source === 'other' ? (bn ? 'অন্যান্য' : 'Other') : source);

    const tiles: Array<[string, string, string]> = [
        [bn ? 'দৈনিক visitor' : 'Daily visitors', count(report.total.visitors), bn ? `${count(report.total.views)} বার দেখা হয়েছে` : `${count(report.total.views)} views`],
        [bn ? 'অর্ডার' : 'Orders', count(report.total.orders), bn ? 'বাতিলসহ সব অর্ডার' : 'All orders, cancelled included'],
        [bn ? 'Conversion rate' : 'Conversion rate', percent(report.total.conversion), bn ? 'প্রতি ১০০ visitor-এ কত অর্ডার' : 'Orders per 100 visitors'],
        [bn ? 'বিক্রি' : 'Revenue', money(report.total.revenue), bn ? 'বাতিল, ফেরত ও স্প্যাম বাদে' : 'Without cancelled, returned and spam'],
    ];

    const table = (caption: string, firstColumn: string, rows: Array<{ key: string; name: string } & ReportNumbers>, showVisits = true) => (
        <table className="w-full min-w-[30rem] text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-gray-200 text-xs text-gray-500">
                <tr>
                    <th scope="col" className="px-4 py-2.5 font-semibold">{firstColumn}</th>
                    {showVisits && <th scope="col" className="px-4 py-2.5 text-right font-semibold">{bn ? 'Visitor' : 'Visitors'}</th>}
                    <th scope="col" className="px-4 py-2.5 text-right font-semibold">{bn ? 'অর্ডার' : 'Orders'}</th>
                    {showVisits && <th scope="col" className="px-4 py-2.5 text-right font-semibold">{bn ? 'Conversion' : 'Conversion'}</th>}
                    <th scope="col" className="px-4 py-2.5 text-right font-semibold">{bn ? 'বিক্রি' : 'Revenue'}</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 tabular-nums">
                {rows.map((row) => (
                    <tr key={row.key}>
                        <th scope="row" className="max-w-56 truncate px-4 py-2.5 font-medium text-gray-900" title={row.name}>{row.name}</th>
                        {showVisits && <td className="px-4 py-2.5 text-right text-gray-700">{count(row.visitors)}</td>}
                        <td className="px-4 py-2.5 text-right text-gray-700">{count(row.orders)}</td>
                        {showVisits && <td className="px-4 py-2.5 text-right text-gray-700">{percent(row.conversion)}</td>}
                        <td className="px-4 py-2.5 text-right text-gray-700">{money(row.revenue)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
    const card = (title: string, note: string, children: ReactNode) => (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="px-4 pt-4 sm:px-5"><h2 className="text-sm font-semibold text-gray-900">{title}</h2><p className="mt-0.5 text-xs text-gray-500">{note}</p></div>
            <div className="mt-2 overflow-x-auto">{children}</div>
        </section>
    );

    return (
        <AdminLayout title={bn ? 'ল্যান্ডিং পেজ রিপোর্ট' : 'Landing page report'}>
            <Head title={`${bn ? 'রিপোর্ট' : 'Report'}: ${landingPage.title}`} />
            <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <Link href="/admin/landing-pages" className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900"><ArrowLeft className="h-3.5 w-3.5" />{bn ? 'সব ল্যান্ডিং পেজ' : 'All landing pages'}</Link>
                        <h1 className="mt-1 truncate text-xl font-bold text-gray-900">{landingPage.title}</h1>
                        <a href={`/p/${landingPage.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-gray-500 hover:text-gray-900">/p/{landingPage.slug}<ExternalLink className="h-3 w-3" /></a>
                    </div>
                    <div className="flex rounded-lg border border-gray-200 bg-white p-1" role="group" aria-label={bn ? 'সময়কাল' : 'Date range'}>
                        {RANGES.map((range) => (
                            <button key={range} type="button" aria-pressed={report.days === range} onClick={() => router.get(`/admin/landing-pages/${landingPage.id}/report`, { days: range }, { preserveScroll: true, preserveState: true })} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${report.days === range ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                                {bn ? `${count(range)} দিন` : `${range} days`}
                            </button>
                        ))}
                    </div>
                </div>

                {report.counting_since === null && (
                    <p className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                        {bn ? 'এখনো কোনো visitor গোনা হয়নি। প্রকাশিত পেজে কেউ এলে এখানে সংখ্যা দেখা যাবে। আপনার নিজের (admin) দেখা গোনা হয় না।' : 'No visitors counted yet. Numbers appear once someone opens the published page. Your own visits as staff are not counted.'}
                    </p>
                )}

                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {tiles.map(([label, value, note]) => (
                        <div key={label} className="rounded-2xl border border-gray-200 bg-white p-4">
                            <dt className="text-xs font-medium text-gray-500">{label}</dt>
                            <dd className="mt-1 break-words text-2xl font-semibold text-gray-900">{value}</dd>
                            <dd className="mt-1 text-xs text-gray-500">{note}</dd>
                        </div>
                    ))}
                </dl>

                <div className="grid gap-4 lg:grid-cols-2">
                    <DailyBars title={bn ? 'প্রতিদিনের visitor' : 'Visitors per day'} unit={bn ? 'জন' : 'visitors'} format={count} bars={report.daily.map((row) => ({ date: row.date, label: day(row.date), value: row.visitors }))} />
                    <DailyBars title={bn ? 'প্রতিদিনের অর্ডার' : 'Orders per day'} unit={bn ? 'টি' : 'orders'} format={count} bars={report.daily.map((row) => ({ date: row.date, label: day(row.date), value: row.orders }))} />
                </div>

                {card(bn ? 'কোথা থেকে এসেছে' : 'Traffic sources', bn ? 'বিজ্ঞাপনের link-এর utm_source, নয়তো Facebook, Google বা TikTok-এর click থেকে ধরা' : 'From utm_source in your ad links, otherwise from the Facebook, Google or TikTok click',
                    report.sources.length > 0
                        ? table(bn ? 'Traffic source অনুযায়ী ফল' : 'Results by traffic source', bn ? 'উৎস' : 'Source', report.sources.map((row) => ({ ...row, key: row.source, name: sourceName(row.source) })))
                        : <p className="px-5 pb-5 text-sm text-gray-500">{bn ? 'এই সময়ে কোনো তথ্য নেই।' : 'Nothing in this period.'}</p>)}

                {report.campaigns.length > 0 && card(bn ? 'Campaign অনুযায়ী অর্ডার' : 'Orders by campaign', bn ? 'বিজ্ঞাপনের link-এর utm_campaign' : 'From utm_campaign in your ad links',
                    table(bn ? 'Campaign অনুযায়ী অর্ডার' : 'Orders by campaign', 'Campaign', report.campaigns.map((row) => ({ ...row, key: row.campaign, name: row.campaign })), false))}

                <AbTestPanel page={landingPage} test={experiment} pages={testPages} />

                <details className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-900 sm:px-5">{bn ? 'প্রতিদিনের হিসাব' : 'Daily numbers'}</summary>
                    <div className="overflow-x-auto border-t border-gray-100">{table(bn ? 'প্রতিদিনের হিসাব' : 'Daily numbers', bn ? 'তারিখ' : 'Date', [...report.daily].reverse().map((row) => ({ ...row, key: row.date, name: day(row.date) })))}</div>
                </details>
                <p className="text-xs text-gray-500">{bn ? 'একজন visitor-কে দিনে একবার গোনা হয়। কারও নাম, IP বা device সংরক্ষণ করা হয় না।' : 'A visitor is counted once a day. No name, IP address or device is stored.'}</p>
            </div>
        </AdminLayout>
    );
}
