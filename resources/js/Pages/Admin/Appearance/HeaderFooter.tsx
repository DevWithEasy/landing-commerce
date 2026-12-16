import { Head } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

/** The editing interface is introduced in the next phase; never imply settings were saved. */
export default function HeaderFooterPage() {
    const bn = useAdminLanguage() === 'bn';
    const title = bn ? 'হেডার ও ফুটার' : 'Header & Footer';

    return (
        <AdminLayout title={title}>
            <Head title={title} />
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
                {bn
                    ? 'Header ও Footer customizer-এর সম্পাদনা ও preview পরবর্তী ধাপে যুক্ত হবে। আপনার বর্তমান storefront অপরিবর্তিত আছে।'
                    : 'The header and footer editor and preview will be available in the next phase. Your current storefront remains unchanged.'}
            </div>
        </AdminLayout>
    );
}
