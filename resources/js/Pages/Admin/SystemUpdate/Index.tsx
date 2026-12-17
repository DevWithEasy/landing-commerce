import { Head, router, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Database,
    Download,
    HardDriveDownload,
    Link2,
    RefreshCw,
    ShieldCheck,
    UploadCloud,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { SharedProps } from '@/types';

interface PreflightCheck {
    name: string;
    category: string;
    status: 'PASS' | 'WARN' | 'FAIL';
    message: string;
}

interface BackupItem {
    filename: string;
    size_bytes: number;
    created_at: string;
    includes_media: boolean | null;
}

interface SystemUpdatePageProps {
    version: string;
    schemaRevision: number;
    migrationCount: number;
    pendingMigrations: string[];
    storageLinked: boolean;
    preflight: {
        passed: boolean;
        has_failures: boolean;
        has_warnings: boolean;
        checks: PreflightCheck[];
    };
    backups: BackupItem[];
}

function formatBytes(bytes: number): string {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / 1024 ** i;
    return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function SystemUpdateIndex({
    version,
    schemaRevision,
    migrationCount,
    pendingMigrations,
    storageLinked,
    preflight,
    backups,
}: SystemUpdatePageProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (enText: string, bnText: string) => (bn ? bnText : enText);
    const page = usePage<SharedProps>();
    const errors = (page.props.errors ?? {}) as Record<string, string>;

    const [selectedPackage, setSelectedPackage] = useState<File | null>(null);
    const [busyAction, setBusyAction] = useState<'migrate' | 'backup_full' | 'backup_db' | 'upload' | 'symlink' | null>(null);

    const handleRunMigrations = () => {
        setBusyAction('migrate');
        router.post('/admin/system-update/migrate', {}, {
            preserveScroll: true,
            onFinish: () => setBusyAction(null),
        });
    };

    const handleCreateBackup = (includeMedia: boolean) => {
        setBusyAction(includeMedia ? 'backup_full' : 'backup_db');
        router.post('/admin/system-update/backup', { include_media: includeMedia }, {
            preserveScroll: true,
            onFinish: () => setBusyAction(null),
        });
    };

    const handleEnsureSymlink = () => {
        setBusyAction('symlink');
        router.post('/admin/system-update/storage-link', {}, {
            preserveScroll: true,
            onFinish: () => setBusyAction(null),
        });
    };

    const handleUploadSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!selectedPackage) return;

        const formData = new FormData();
        formData.append('package', selectedPackage);
        setBusyAction('upload');

        router.post('/admin/system-update/upload', formData, {
            preserveScroll: true,
            onSuccess: () => setSelectedPackage(null),
            onFinish: () => setBusyAction(null),
        });
    };

    return (
        <AdminLayout
            title={t('System & Updates', 'সিস্টেম ও আপডেট')}
            subtitle={t(
                'Zero-SSH backups, database migrations, and safe cPanel package updates.',
                'টার্মিনাল ছাড়াই নিরাপদ ব্যাকআপ, ডাটাবেজ মাইগ্রেশন ও সফটওয়্যার আপডেট।'
            )}
        >
            <Head title={t('System & Updates', 'সিস্টেম ও আপডেট')} />

            <div className="mx-auto max-w-6xl space-y-6 pb-10">
                {/* Summary Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                                {t('Installed Version', 'বর্তমান ভার্সন')}
                            </span>
                            <ShieldCheck className="h-4 w-4 text-emerald-700" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-stone-900">v{version}</p>
                        <p className="mt-1 text-xs text-stone-500">
                            {t(`Schema Rev ${schemaRevision} · ${migrationCount} migrations`, `স্কিমা রিভিশন ${schemaRevision} · ${migrationCount} মাইগ্রেশন`)}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                                {t('Database Sync', 'ডাটাবেজ অবস্থা')}
                            </span>
                            <Database className="h-4 w-4 text-[#F96D16]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-stone-900">
                            {pendingMigrations.length === 0
                                ? t('Up to Date', 'আপডেটেড')
                                : t(`${pendingMigrations.length} Pending`, `${pendingMigrations.length}টি বাকি`)}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                            {pendingMigrations.length === 0
                                ? t('All tables & columns match code.', 'সব টেবিল ও কলাম ঠিক আছে।')
                                : t('Run safe backup + migration below.', 'নিচে ব্যাকআপসহ মাইগ্রেশন চালান।')}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                                {t('Public Storage Link', 'পাবলিক স্টোরেজ লিংক')}
                            </span>
                            <Link2 className="h-4 w-4 text-[#0B3B2E]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-stone-900">
                            {storageLinked ? t('Connected', 'সংযুক্ত') : t('Missing', 'সংযুক্ত নয়')}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="text-xs text-stone-500">public/storage</span>
                            {!storageLinked && (
                                <button
                                    type="button"
                                    onClick={handleEnsureSymlink}
                                    disabled={busyAction !== null}
                                    className="text-xs font-semibold text-[#F96D16] hover:underline"
                                >
                                    {t('Repair Link', 'লিংক ঠিক করুন')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Database Migration & Cache Card */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                                    <RefreshCw className="h-4 w-4 text-[#0B3B2E]" />
                                    {t('Database Update & Cache Sync', 'ডাটাবেজ মাইগ্রেশন ও ক্যাশ সিঙ্ক')}
                                </h2>
                                <p className="mt-1 text-xs leading-5 text-stone-500">
                                    {t(
                                        'Takes an automatic pure-PHP SQL backup first, runs pending migrations safely without deleting data, and clears stale caches.',
                                        'প্রথমে অটোমেটিক SQL ব্যাকআপ নেয়, পুরোনো ডাটা অক্ষত রেখে নতুন কলাম/টেবিল যোগ করে এবং ক্যাশ পরিষ্কার করে।'
                                    )}
                                </p>
                            </div>
                        </div>

                        {pendingMigrations.length > 0 ? (
                            <ul className="mt-4 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-mono text-amber-950">
                                {pendingMigrations.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        ) : (
                            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                <span>{t('No pending migrations. Schema is synchronized.', 'কোনো পেন্ডিং মাইগ্রেশন নেই। সবকিছু আপডেটেড।')}</span>
                            </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            <Button
                                type="button"
                                variant="primary"
                                isLoading={busyAction === 'migrate'}
                                disabled={busyAction !== null && busyAction !== 'migrate'}
                                onClick={handleRunMigrations}
                            >
                                <Database className="mr-2 h-4 w-4" />
                                {pendingMigrations.length > 0
                                    ? t('Backup & Run Pending Migrations', 'ব্যাকআপ ও মাইগ্রেশন চালান')
                                    : t('Sync Schema & Clear Caches', 'ক্যাশ ক্লিয়ার ও সিঙ্ক করুন')}
                            </Button>
                        </div>
                    </section>

                    {/* WordPress-Style In-App ZIP Updater */}
                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
                        <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                            <UploadCloud className="h-4 w-4 text-[#F96D16]" />
                            {t('Upload Update Package (.zip)', 'আপডেট প্যাকেজ আপলোড (.zip)')}
                        </h2>
                        <p className="mt-1 text-xs leading-5 text-stone-500">
                            {t(
                                'Upload a verified landing-commerce-update-vX.Y.Z.zip package. Automatically creates a full backup, preserves .env, storage/ and uploads, then migrates.',
                                'অফিশিয়াল update .zip ফাইল আপলোড করুন। আপডেটের আগে অটো ব্যাকআপ নেবে এবং আপনার .env, ছবি ও অর্ডার ডাটা অক্ষত রাখবে।'
                            )}
                        </p>

                        <form onSubmit={handleUploadSubmit} className="mt-4 space-y-3">
                            <label className="block rounded-xl border border-dashed border-stone-300 bg-[#FAF7F2] p-4 text-center cursor-pointer hover:border-[#F96D16] transition">
                                <span className="block text-xs font-semibold text-stone-800">
                                    {selectedPackage
                                        ? `${selectedPackage.name} (${formatBytes(selectedPackage.size)})`
                                        : t('Choose update .zip archive', 'আপডেট .zip ফাইল বেছে নিন')}
                                </span>
                                <span className="mt-1 block text-[11px] text-stone-500">
                                    {t('Requires manifest.json · Max 150 MB', 'সর্বোচ্চ ১৫০ MB · manifest.json যাচাইকৃত')}
                                </span>
                                <input
                                    type="file"
                                    accept=".zip,application/zip"
                                    className="sr-only"
                                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                        setSelectedPackage(e.target.files?.[0] ?? null);
                                    }}
                                />
                            </label>

                            {errors.package && (
                                <p role="alert" className="text-xs text-rose-600">{errors.package}</p>
                            )}

                            <Button
                                type="submit"
                                variant="accent"
                                isLoading={busyAction === 'upload'}
                                disabled={!selectedPackage || (busyAction !== null && busyAction !== 'upload')}
                            >
                                <UploadCloud className="mr-2 h-4 w-4" />
                                {t('Backup, Install Update & Migrate', 'ব্যাকআপসহ আপডেট ইন্সটল করুন')}
                            </Button>
                        </form>
                    </section>
                </div>

                {/* Pure-PHP Backups Manager */}
                <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                        <div>
                            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                                <HardDriveDownload className="h-4 w-4 text-[#0B3B2E]" />
                                {t('Pure-PHP Database & Media Backups', 'পিওর-পিএইচপি ডাটাবেজ ও মিডিয়া ব্যাকআপ')}
                            </h2>
                            <p className="mt-0.5 text-xs text-stone-500">
                                {t('Works on restricted cPanel shared hosting without exec() or mysqldump.', 'cPanel-এ কোনো কমান্ড লাইন ছাড়াই সম্পূর্ণ ব্যাকআপ নেয়।')}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                isLoading={busyAction === 'backup_db'}
                                disabled={busyAction !== null && busyAction !== 'backup_db'}
                                onClick={() => handleCreateBackup(false)}
                            >
                                {t('Create DB Backup', 'শুধু ডাটাবেজ ব্যাকআপ')}
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                isLoading={busyAction === 'backup_full'}
                                disabled={busyAction !== null && busyAction !== 'backup_full'}
                                onClick={() => handleCreateBackup(true)}
                            >
                                {t('Create Full Backup (DB + Media)', 'ফুল ব্যাকআপ (ডাটাবেজ + ছবি)')}
                            </Button>
                        </div>
                    </div>

                    {backups.length === 0 ? (
                        <p className="py-8 text-center text-sm text-stone-500">
                            {t('No backups stored yet. Create a backup before major updates.', 'এখনো কোনো ব্যাকআপ নেই। বড় আপডেটের আগে একটি ব্যাকআপ নিন।')}
                        </p>
                    ) : (
                        <div className="mt-4 overflow-x-auto">
                            <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                                <thead className="bg-stone-50 text-stone-500">
                                    <tr>
                                        <th className="px-4 py-2.5 font-semibold">{t('Archive', 'ফাইল নাম')}</th>
                                        <th className="px-4 py-2.5 font-semibold">{t('Contents', 'ধরন')}</th>
                                        <th className="px-4 py-2.5 font-semibold">{t('Size', 'সাইজ')}</th>
                                        <th className="px-4 py-2.5 font-semibold">{t('Created At', 'সময়')}</th>
                                        <th className="px-4 py-2.5 text-right font-semibold">{t('Download', 'ডাউনলোড')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100">
                                    {backups.map((item) => (
                                        <tr key={item.filename} className="hover:bg-stone-50">
                                            <td className="px-4 py-2.5 font-mono font-medium text-stone-800">{item.filename}</td>
                                            <td className="px-4 py-2.5 text-stone-600">
                                                {item.includes_media === true
                                                    ? t('DB + Media', 'ডাটাবেজ + ছবি')
                                                    : item.includes_media === false
                                                    ? t('Database Only', 'শুধু ডাটাবেজ')
                                                    : t('Archive', 'আর্কাইভ')}
                                            </td>
                                            <td className="px-4 py-2.5 text-stone-600">{formatBytes(item.size_bytes)}</td>
                                            <td className="px-4 py-2.5 text-stone-500">{item.created_at}</td>
                                            <td className="px-4 py-2.5 text-right">
                                                <a
                                                    href={`/admin/system-update/backups/${encodeURIComponent(item.filename)}`}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-semibold text-[#0B3B2E] hover:bg-stone-100"
                                                >
                                                    <Download className="h-3.5 w-3.5" />
                                                    {t('Download', 'ডাউনলোড')}
                                                </a>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Preflight Hosting Health */}
                <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
                    <h2 className="text-base font-bold text-stone-900">
                        {t('Server & cPanel Preflight Diagnostics', 'সার্ভার ও cPanel হেলথ চেক')}
                    </h2>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {preflight.checks.map((check) => (
                            <div
                                key={`${check.category}-${check.name}`}
                                className="flex items-start justify-between gap-3 rounded-xl border border-stone-100 bg-stone-50/60 px-3.5 py-2.5 text-xs"
                            >
                                <div className="min-w-0">
                                    <p className="font-semibold text-stone-800">{check.name}</p>
                                    <p className="mt-0.5 text-stone-500 break-words">{check.message}</p>
                                </div>
                                <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        check.status === 'PASS'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : check.status === 'WARN'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-rose-100 text-rose-800'
                                    }`}
                                >
                                    {check.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </AdminLayout>
    );
}
