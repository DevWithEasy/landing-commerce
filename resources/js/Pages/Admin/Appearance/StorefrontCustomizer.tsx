import { Head } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

/** The editing controls are introduced in the next implementation phase. */
export default function StorefrontCustomizer() {
    const bn = useAdminLanguage() === 'bn';
    const title = bn ? 'স্টোরফ্রন্ট কাস্টমাইজার' : 'Storefront Customizer';
    return <AdminLayout title={title}>
        <Head title={title} />
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700" role="status">
            {bn ? 'পণ্য কার্ড, হোমপেজ এবং পণ্য ও চেকআউটের কন্ট্রোল পরবর্তী ধাপে যোগ হবে। বর্তমান স্টোরফ্রন্ট অপরিবর্তিত আছে।' : 'Controls for product cards, the homepage, and product and checkout pages will be added in the next phase. Your current storefront is unchanged.'}
        </div>
    </AdminLayout>;
}
