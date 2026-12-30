import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import { fromLocalInput, toLocalInput } from '@/Shared/localDateTime';
import type { FormDataConvertible } from '@inertiajs/core';
import { Head, router } from '@inertiajs/react';
import {
    BarChart3,
    CheckCircle2,
    Copy,
    ExternalLink,
    Eye,
    FileText,
    Files,
    Layers,
    Palette,
    Pencil,
    Plus,
    Search,
    Settings,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { lazy, Suspense, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { Pagination } from '@/Shared/Pagination';
import { safeGalleryImageUrl } from '@/Builder/blocks/galleryImageUrl';
import {
    LANDING_PAGE_TEMPLATE_LABELS,
    LANDING_PAGE_TEMPLATES,
} from '@/Builder/templates/landingPageTemplates';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type {
    BlockDefinition,
    BlockType,
    LandingPageData,
    LandingPageFunnelSettings,
    PaginatedData,
} from '@/types';
import FunnelSettingsModal from './components/FunnelSettingsModal';
import type { FunnelVariant, FunnelShipping, FunnelPayment } from './components/FunnelSettingsModal';
import { LinkedProductsPicker } from './components/LinkedProductsPicker';

const TemplateLivePreviewModal = lazy(() => import('@/Builder/components/TemplateLivePreviewModal'));

interface ProductOption {
    id: number;
    title: string;
    slug: string;
    regular_price: string | number;
    sale_price: string | number | null;
    primary_image?: { url?: string | null } | null;
    primaryImage?: { url?: string | null } | null;
    images?: Array<{ url?: string | null }>;
    variants?: FunnelVariant[];
}

interface LandingPagesIndexProps {
    landingPages: PaginatedData<LandingPageData>;
    filters: {
        search: string;
        status: string;
    };
    products: ProductOption[];
    blockDefinitions?: Record<BlockType, BlockDefinition>;
    shippingMethods: FunnelShipping[];
    paymentMethods: FunnelPayment[];
    funnelDefaults: LandingPageFunnelSettings;
}

export default function LandingPagesIndex({
    landingPages,
    filters,
    products,
    blockDefinitions,
    shippingMethods,
    paymentMethods,
    funnelDefaults,
}: LandingPagesIndexProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const localizedDigits = (value: string | number) => bn ? String(value).replace(/[0-9]/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]) : String(value);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');

    const [funnelPage, setFunnelPage] = useState<LandingPageData | null>(null);

    // Create Modal State
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [createTitle, setCreateTitle] = useState('');
    const [createSlug, setCreateSlug] = useState('');
    const [createProductIds, setCreateProductIds] = useState<number[]>([]);
    const [createTemplateId, setCreateTemplateId] = useState<string>('');
    const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
    const [createStatus, setCreateStatus] = useState<'draft' | 'published'>('draft');
    const [createIsDefault, setCreateIsDefault] = useState(false);
    const [createPrimaryColor, setCreatePrimaryColor] = useState('#16a34a');
    const [createFontFamily, setCreateFontFamily] = useState('Inter');
    const [createSeoTitle, setCreateSeoTitle] = useState('');
    const [createSeoDesc, setCreateSeoDesc] = useState('');
    const [createOpenBuilder, setCreateOpenBuilder] = useState(true);
    const [showAdvancedSeo, setShowAdvancedSeo] = useState(false);

    // Edit Modal State
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editingPage, setEditingPage] = useState<LandingPageData | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editSlug, setEditSlug] = useState('');
    const [editProductId, setEditProductId] = useState<string>('');
    const [editStatus, setEditStatus] = useState<'draft' | 'published'>('draft');
    const [editIsDefault, setEditIsDefault] = useState(false);
    const [editPublishAt, setEditPublishAt] = useState('');
    const [editUnpublishAt, setEditUnpublishAt] = useState('');
    const [editSeoTitle, setEditSeoTitle] = useState('');
    const [editSeoDesc, setEditSeoDesc] = useState('');

    // Delete Modal State
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingPage, setDeletingPage] = useState<LandingPageData | null>(null);

    // Submission & Feedback
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
    const createDialog = useAdminDialogFocus(isCreateOpen, () => { if (!isSubmitting && !previewTemplateId) setIsCreateOpen(false); });
    const editDialog = useAdminDialogFocus(isEditOpen, () => { if (!isSubmitting) { setIsEditOpen(false); setEditingPage(null); } });
    const deleteDialog = useAdminDialogFocus(isDeleteOpen, () => { if (!isSubmitting) { setIsDeleteOpen(false); setDeletingPage(null); } });

    // Helper: auto-generate slug from title
    const handleTitleChange = (val: string) => {
        setCreateTitle(val);
        const generatedSlug = val
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');
        setCreateSlug(generatedSlug);
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/landing-pages',
            {
                search: search || undefined,
                status: statusFilter || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleStatusFilterChange = (newStatus: string) => {
        setStatusFilter(newStatus);
        router.get(
            '/admin/landing-pages',
            {
                search: search || undefined,
                status: newStatus || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleCopyUrl = (slug: string) => {
        const fullUrl = `${window.location.origin}/p/${slug}`;
        navigator.clipboard.writeText(fullUrl);
        setCopiedSlug(slug);
        setTimeout(() => setCopiedSlug(null), 2000);
    };

    const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
    const duplicatePage = (page: LandingPageData) => {
        setDuplicatingId(page.id);
        router.post(`/admin/landing-pages/${page.id}/duplicate`, {}, { preserveScroll: true, onFinish: () => setDuplicatingId(null) });
    };

    const scheduleNote = (page: LandingPageData): string | null => {
        if (page.status !== 'published') return null;
        const time = (value: string) => formatAdminDate(value, bn ? 'bn-BD' : 'en-US', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
        if (page.unpublish_at && new Date(page.unpublish_at) <= new Date()) return bn ? 'সময় শেষ' : 'Ended';
        if (page.publish_at && new Date(page.publish_at) > new Date()) return `${bn ? 'চালু হবে' : 'Goes live'} ${time(page.publish_at)}`;
        return page.unpublish_at ? `${bn ? 'বন্ধ হবে' : 'Ends'} ${time(page.unpublish_at)}` : null;
    };

    const openCreate = () => {
        setCreateTitle('');
        setCreateSlug('');
        setCreateProductIds(products[0]?.id ? [products[0].id] : []);
        setCreateTemplateId('');
        setPreviewTemplateId(null);
        setCreateStatus('draft');
        setCreateIsDefault(false);
        setCreatePrimaryColor('#16a34a');
        setCreateFontFamily('Inter');
        setCreateSeoTitle('');
        setCreateSeoDesc('');
        setCreateOpenBuilder(true);
        setShowAdvancedSeo(false);
        setFormErrors({});
        setIsCreateOpen(true);
    };

    const openEdit = (page: LandingPageData) => {
        setEditingPage(page);
        setEditTitle(page.title);
        setEditSlug(page.slug);
        setEditProductId(page.product_id ? String(page.product_id) : '');
        setEditStatus(page.status === 'published' ? 'published' : 'draft');
        setEditIsDefault(page.is_default);
        setEditPublishAt(toLocalInput(page.publish_at));
        setEditUnpublishAt(toLocalInput(page.unpublish_at));
        const meta = (page.meta_seo as Record<string, string>) || {};
        setEditSeoTitle(meta.title || '');
        setEditSeoDesc(meta.description || '');
        setFormErrors({});
        setIsEditOpen(true);
    };

    const openDelete = (page: LandingPageData) => {
        setDeletingPage(page);
        setIsDeleteOpen(true);
    };

    const buildBlocksForTemplateId = (templateId: string) => {
        const selectedTemplate = LANDING_PAGE_TEMPLATES.find((template) => template.id === templateId);
        if (!selectedTemplate) {
            return undefined;
        }
        const selectedProduct = createProductIds[0]
            ? products.find((product) => product.id === createProductIds[0])
            : undefined;
        const imageUrl = safeGalleryImageUrl(
            selectedProduct?.primary_image?.url ||
                selectedProduct?.primaryImage?.url ||
                selectedProduct?.images?.[0]?.url ||
                ''
        );

        return selectedTemplate.buildBlocks(
            (blockDefinitions || {}) as Record<BlockType, BlockDefinition>,
            {
                productId: selectedTemplate.usesSelectedProduct && selectedProduct ? selectedProduct.id : 0,
                productIds: selectedTemplate.usesSelectedProduct ? createProductIds : [],
                productTitle: selectedTemplate.usesSelectedProduct && selectedProduct ? selectedProduct.title : '',
                imageUrl: selectedTemplate.usesSelectedProduct ? imageUrl : '',
            }
        );
    };

    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setFormErrors({});

        const templateBlocks = createTemplateId ? buildBlocksForTemplateId(createTemplateId) : undefined;

        router.post(
            '/admin/landing-pages',
            {
                title: createTitle,
                slug: createSlug,
                product_id: createProductIds[0] ?? null,
                product_ids: createProductIds,
                status: createStatus,
                is_default: createIsDefault,
                meta_seo: {
                    title: createSeoTitle || createTitle,
                    description: createSeoDesc || '',
                },
                settings: {
                    primaryColor: createPrimaryColor,
                    fontFamily: createFontFamily,
                },
                open_builder: createOpenBuilder,
                ...(templateBlocks ? { template_blocks: JSON.parse(JSON.stringify(templateBlocks)) as FormDataConvertible } : {}),
            },
            {
                onSuccess: () => {
                    setIsCreateOpen(false);
                },
                onError: (errs) => {
                    setFormErrors(errs as Record<string, string>);
                },
                onFinish: () => setIsSubmitting(false),
            }
        );
    };

    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingPage) return;

        setIsSubmitting(true);
        setFormErrors({});

        router.put(
            `/admin/landing-pages/${editingPage.id}`,
            {
                title: editTitle,
                slug: editSlug,
                product_id: editProductId ? parseInt(editProductId, 10) : null,
                status: editStatus,
                is_default: editIsDefault,
                publish_at: fromLocalInput(editPublishAt),
                unpublish_at: fromLocalInput(editUnpublishAt),
                meta_seo: {
                    title: editSeoTitle,
                    description: editSeoDesc,
                },
            },
            {
                onSuccess: () => {
                    setIsEditOpen(false);
                    setEditingPage(null);
                },
                onError: (errs) => {
                    setFormErrors(errs as Record<string, string>);
                },
                onFinish: () => setIsSubmitting(false),
            }
        );
    };

    const handleTogglePublish = (page: LandingPageData) => {
        if (page.status !== 'published') {
            router.visit(`/admin/landing-pages/${page.id}/builder`);
            return;
        }
        if (!window.confirm(bn ? 'এই পেজটি প্রকাশনা বন্ধ করলে এটি আর প্রকাশ্যে দেখা যাবে না। চালিয়ে যাবেন?' : 'Unpublishing this page will make it unavailable to the public. Continue?')) return;
        router.post(`/admin/landing-pages/${page.id}/unpublish`, {}, { preserveScroll: true });
    };

    const handleDeleteSubmit = () => {
        if (!deletingPage) return;

        setIsSubmitting(true);
        router.delete(`/admin/landing-pages/${deletingPage.id}`, {
            onSuccess: () => {
                setIsDeleteOpen(false);
                setDeletingPage(null);
            },
            onFinish: () => setIsSubmitting(false),
        });
    };

    return (
        <AdminLayout
            title={bn ? 'ল্যান্ডিং পেজ' : 'Landing Pages'}
            subtitle={bn ? 'পণ্যের ল্যান্ডিং পেজ ডিজাইন, প্রকাশ ও পরিচালনা করুন।' : 'Design, publish, and manage high-converting single-product landing pages.'}
            actions={
                <Button variant="accent" onClick={openCreate} className="inline-flex items-center space-x-2">
                    <Plus className="w-4 h-4" />
                    <span>{bn ? "ল্যান্ডিং পেজ তৈরি করুন" : "Create Landing Page"}</span>
                </Button>
            }
        >
            <Head title={bn ? 'ল্যান্ডিং পেজ ব্যবস্থাপনা - অ্যাডমিন' : 'Landing Pages Management - Admin'} />

            {/* Filter and Search Bar */}
            <div className="bg-white rounded-xl shadow-xs border border-gray-200 p-3.5 sm:p-4 mb-5">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
                    {/* Status Tabs */}
                    <div className="flex items-center space-x-1 bg-gray-100 p-1 rounded-lg self-start max-w-full overflow-x-auto">
                        {[
                            { key: '', label: bn ? 'সব পেজ' : 'All Pages' },
                            { key: 'published', label: bn ? 'প্রকাশিত' : 'Published' },
                            { key: 'draft', label: bn ? 'খসড়া' : 'Drafts' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleStatusFilterChange(tab.key)}
                                aria-pressed={statusFilter === tab.key}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition whitespace-nowrap ${
                                    statusFilter === tab.key
                                        ? 'bg-white text-gray-900 shadow-xs'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search Form */}
                    <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 lg:max-w-sm xl:max-w-md w-full">
                        <div className="relative flex-1 min-w-0">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                aria-label={bn ? 'ল্যান্ডিং পেজ খুঁজুন' : 'Search landing pages'}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={bn ? 'শিরোনাম বা স্লাগ দিয়ে খুঁজুন...' : 'Search by title or slug...'}
                                className="w-full pl-9 pr-4 py-1.5 text-sm rounded-lg border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-primary-500"
                            />
                        </div>
                        <Button type="submit" variant="secondary" className="px-3 py-1.5 text-xs shrink-0">
                            {bn ? "খুঁজুন" : "Search"}
                        </Button>
                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.get(
                                        '/admin/landing-pages',
                                        { status: statusFilter || undefined },
                                        { preserveState: true }
                                    );
                                }}
                                className="text-gray-400 hover:text-gray-600 p-1 text-xs shrink-0"
                                title={bn ? 'অনুসন্ধান মুছুন' : 'Clear search'}
                            >
                                {bn ? "মুছুন" : "Clear"}
                            </button>
                        )}
                    </form>
                </div>
            </div>

            {/* Landing Pages Responsive List / Table */}
            <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
                {/* Desktop Column Headers (pixel-locked tracks: only col 1 is 1fr so headers align 100% with rows) */}
                <div className="hidden xl:grid xl:grid-cols-[minmax(0,1fr)_105px_125px_325px] xl:items-center xl:gap-4 px-5 py-3 bg-gray-50 border-b border-gray-200 text-[11px] uppercase tracking-wider font-semibold text-gray-500">
                    <div>{bn ? 'ল্যান্ডিং পেজ' : 'Landing Page'}</div>
                    <div>{bn ? 'অবস্থা' : 'Status'}</div>
                    <div>{bn ? 'আপডেট ও সংস্করণ' : 'Updated'}</div>
                    <div className="text-right">{bn ? 'কার্যক্রম' : 'Actions'}</div>
                </div>

                {landingPages.data.length === 0 ? (
                    <div className="px-6 py-12 text-center text-gray-500">
                        <div className="max-w-sm mx-auto flex flex-col items-center">
                            <div className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center mb-3">
                                <Layers className="w-6 h-6" />
                            </div>
                            <h3 className="text-base font-bold text-gray-900 mb-1">
                                {bn ? 'কোনো ল্যান্ডিং পেজ পাওয়া যায়নি' : 'No landing pages found'}
                            </h3>
                            <p className="text-xs text-gray-500 mb-4">
                                {search || statusFilter
                                    ? (bn ? 'আপনার অনুসন্ধানে কোনো ল্যান্ডিং পেজ পাওয়া যায়নি।' : 'No landing pages match your search criteria.')
                                    : (bn ? 'শুরু করতে আপনার প্রথম ল্যান্ডিং পেজ তৈরি করুন।' : 'Create your first high-converting landing page to boost sales.')}
                            </p>
                            <Button variant="accent" onClick={openCreate} className="text-xs">
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                {bn ? 'ল্যান্ডিং পেজ তৈরি করুন' : 'Create Landing Page'}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200">
                        {landingPages.data.map((page) => {
                            const hasCustomFunnel = Boolean(
                                page.funnel_settings?.shipping_mode !== 'global' ||
                                    page.funnel_settings?.payment_mode !== 'global' ||
                                    page.funnel_settings?.order_bump?.enabled ||
                                    page.funnel_settings?.thank_you?.custom_title ||
                                    page.funnel_settings?.thank_you?.custom_message
                            );
                            const revisionsCount = page.revisions_count ?? page.revisions?.length ?? 1;

                            return (
                                <div
                                    key={page.id}
                                    className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_105px_125px_325px] gap-3.5 xl:gap-4 xl:items-center px-4 py-4 sm:px-5 hover:bg-gray-50/70 transition"
                                >
                                    {/* Column 1: Landing Page Title, Slug & Metrics */}
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 shrink-0 mt-0.5 border border-emerald-100">
                                            <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <a
                                                    href={`/admin/landing-pages/${page.id}/builder`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-bold text-[15px] text-gray-900 hover:text-primary-600 transition truncate"
                                                >
                                                    {page.title}
                                                </a>
                                                {page.is_default && (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wide shrink-0">
                                                        {bn ? 'ডিফল্ট' : 'Default'}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-500 min-w-0">
                                                <span className="font-mono text-gray-600 truncate">/p/{page.slug}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopyUrl(page.slug)}
                                                    className="text-gray-400 hover:text-gray-600 transition shrink-0 p-0.5 rounded"
                                                    title={bn ? 'পাবলিক URL কপি করুন' : 'Copy public URL'}
                                                    aria-label={`${bn ? 'পাবলিক URL কপি করুন' : 'Copy public URL'}: ${page.title}`}
                                                >
                                                    {copiedSlug === page.slug ? (
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5" />
                                                    )}
                                                </button>
                                            </div>

                                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium tabular-nums">
                                                <span className="rounded-full bg-slate-100/90 border border-slate-200/70 px-2.5 py-0.5 text-slate-700 whitespace-nowrap">
                                                    {bn ? 'অর্ডার' : 'Orders'}: {localizedDigits(page.orders_count ?? 0)}
                                                </span>
                                                <a
                                                    href="/admin/incomplete-orders"
                                                    title={bn ? 'সব অসম্পূর্ণ অর্ডার দেখুন' : 'View all incomplete orders'}
                                                    className="rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-0.5 text-amber-800 hover:bg-amber-100 underline whitespace-nowrap transition"
                                                >
                                                    {bn ? 'অসম্পূর্ণ' : 'Incomplete'}: {localizedDigits(page.incomplete_orders_count ?? 0)}
                                                </a>
                                                <span
                                                    title={bn ? 'Cancelled, returned ও spam অর্ডার বাদে' : 'Excludes cancelled, returned and spam orders'}
                                                    className="rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-emerald-800 whitespace-nowrap"
                                                >
                                                    {bn ? 'আয়' : 'Revenue'}: ৳{localizedDigits(Number(page.orders_revenue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Columns 2 & 3: Status & Updated (paired cleanly on mobile/tablet, exact 120px & 155px columns on xl+) */}
                                    <div className="flex items-center justify-between gap-4 rounded-lg bg-gray-50/70 px-3 py-2 xl:contents xl:rounded-none xl:bg-transparent xl:p-0">
                                        {/* Column 2: Status */}
                                        <div className="flex flex-col items-start">
                                            <span className="xl:hidden block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                                                {bn ? 'অবস্থা' : 'Status'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleTogglePublish(page)}
                                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                                                    page.status === 'published'
                                                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                        : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                                }`}
                                                title={page.status === 'published' ? (bn ? 'প্রকাশনা বন্ধ করুন' : 'Click to unpublish') : (bn ? 'প্রকাশের জন্য বিল্ডার খুলুন' : 'Click to publish')}
                                                aria-label={`${page.status === 'published' ? (bn ? 'প্রকাশনা বন্ধ করুন' : 'Unpublish') : (bn ? 'প্রকাশের জন্য বিল্ডার খুলুন' : 'Open builder to publish')}: ${page.title}`}
                                            >
                                                {page.status === 'published' ? (
                                                    <>
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
                                                        {bn ? 'প্রকাশিত' : 'Published'}
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mr-1.5" />
                                                        {bn ? 'খসড়া' : 'Draft'}
                                                    </>
                                                )}
                                            </button>
                                            {scheduleNote(page) && <span className="mt-1 text-[11px] font-medium text-gray-600">{scheduleNote(page)}</span>}
                                        </div>

                                        {/* Column 3: Updated & Revisions */}
                                        <div className="text-right xl:text-left text-xs">
                                            <span className="xl:hidden block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">
                                                {bn ? 'আপডেট ও সংস্করণ' : 'Updated'}
                                            </span>
                                            <div className="font-medium text-gray-700 whitespace-nowrap">
                                                {formatAdminDate(page.updated_at, bn ? 'bn-BD' : 'en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                }, true)}
                                            </div>
                                            <div className="inline-flex items-center gap-1 text-gray-500 mt-0.5 whitespace-nowrap">
                                                <Layers className="w-3 h-3 text-gray-400 shrink-0" />
                                                <span>
                                                    {bn
                                                        ? `${localizedDigits(revisionsCount)}টি সংস্করণ`
                                                        : `${revisionsCount} revision${revisionsCount > 1 ? 's' : ''}`}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Column 4: Actions */}
                                    <div className="pt-2.5 border-t border-gray-100 xl:pt-0 xl:border-0 flex items-center justify-between xl:justify-end gap-2">
                                        {/* Open Visual Builder */}
                                        <a
                                            href={`/admin/landing-pages/${page.id}/builder`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 sm:flex-initial inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 shadow-xs transition whitespace-nowrap"
                                            title={bn ? 'ভিজ্যুয়াল বিল্ডারে ডিজাইন করুন' : 'Design in Visual Builder'}
                                        >
                                            <Palette className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                                            <span>{bn ? 'বিল্ডার' : 'Builder'}</span>
                                        </a>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {/* Preview / Live link */}
                                            <a
                                                href={`/p/${page.slug}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={`p-1.5 rounded-lg border transition ${
                                                    page.status === 'published'
                                                        ? 'border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-primary-600'
                                                        : 'border-dashed border-gray-200 text-gray-400 hover:bg-gray-50 hover:text-gray-600'
                                                }`}
                                                aria-label={`${bn ? 'ল্যান্ডিং পেজ দেখুন' : 'View landing page'}: ${page.title}`}
                                                title={
                                                    page.status === 'published'
                                                        ? (bn ? 'প্রকাশিত ল্যান্ডিং পেজ দেখুন' : 'View live landing page')
                                                        : (bn ? 'প্রিভিউ (পেজটি খসড়া; দর্শক 404 দেখবেন)' : 'Preview (Page is currently draft - 404 for visitors)')
                                                }
                                            >
                                                <ExternalLink className="w-4 h-4" />
                                            </a>

                                            <a
                                                href={`/admin/landing-pages/${page.id}/report`}
                                                className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 transition"
                                                title={bn ? 'রিপোর্ট দেখুন' : 'View report'}
                                                aria-label={`${bn ? 'রিপোর্ট দেখুন' : 'View report'}: ${page.title}`}
                                            >
                                                <BarChart3 className="w-4 h-4" />
                                            </a>

                                            {/* Funnel / Checkout Settings (Gear Icon) */}
                                            <button
                                                type="button"
                                                onClick={() => setFunnelPage(page)}
                                                className={`p-1.5 rounded-lg border transition ${
                                                    hasCustomFunnel
                                                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                                        : 'border-gray-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700'
                                                }`}
                                                title={bn ? 'ফানেল / চেকআউট সেটিংস' : 'Funnel / Checkout Settings'}
                                                aria-label={`${bn ? 'ফানেল সেটিংস' : 'Funnel / Checkout'}: ${page.title}`}
                                            >
                                                <Settings className="w-4 h-4" />
                                                <span className="sr-only">{bn ? 'ফানেল সেটিংস' : 'Funnel / Checkout'}</span>
                                            </button>

                                            {/* Settings / Edit Info */}
                                            <button
                                                type="button"
                                                onClick={() => openEdit(page)}
                                                className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 transition"
                                                title={bn ? 'পেজ সেটিংস সম্পাদনা' : 'Edit page settings'}
                                                aria-label={`${bn ? 'পেজ সেটিংস সম্পাদনা' : 'Edit page settings'}: ${page.title}`}
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>

                                            {/* Duplicate as a new draft */}
                                            <button
                                                type="button"
                                                disabled={duplicatingId !== null}
                                                onClick={() => duplicatePage(page)}
                                                className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
                                                title={bn ? 'পেজের কপি তৈরি করুন' : 'Duplicate page'}
                                                aria-label={`${bn ? 'পেজের কপি তৈরি করুন' : 'Duplicate page'}: ${page.title}`}
                                            >
                                                <Files className="w-4 h-4" />
                                            </button>

                                            {/* Delete */}
                                            <button
                                                type="button"
                                                onClick={() => openDelete(page)}
                                                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                                                title={bn ? 'ল্যান্ডিং পেজ মুছুন' : 'Delete landing page'}
                                                aria-label={`${bn ? 'ল্যান্ডিং পেজ মুছুন' : 'Delete landing page'}: ${page.title}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                <div className="px-4 sm:px-5 py-3.5 bg-gray-50/50 border-t border-gray-200">
                    <Pagination
                        links={landingPages.links}
                        from={landingPages.from}
                        to={landingPages.to}
                        total={landingPages.total}
                        language={language}
                        resultLabel={bn ? 'টি পেজ' : 'pages'}
                    />
                </div>
            </div>

            {/* Create Landing Page Modal */}
            {isCreateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
                    <div ref={createDialog} role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="landing-create-title" className="bg-white rounded-2xl max-w-2xl max-h-[90vh] w-full shadow-xl relative flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-200">
                            <div className="flex items-center space-x-2">
                                <Sparkles className="w-5 h-5 text-primary-600" />
                                <h3 id="landing-create-title" className="text-lg font-bold text-gray-900">{bn ? "নতুন ল্যান্ডিং পেজ তৈরি করুন" : "Create New Landing Page"}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="text-gray-400 hover:text-gray-600 p-1 rounded-md"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
                            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 space-y-4">
                            <div>
                                <label htmlFor="landing-create-title-input" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "পেজের শিরোনাম *" : "Page Title *"}
                                </label>
                                <input id="landing-create-title-input"
                                    type="text"
                                    required
                                    value={createTitle}
                                    onChange={(e) => handleTitleChange(e.target.value)}
                                    placeholder={bn ? "যেমন: প্রিমিয়াম স্মার্টওয়াচ অফার" : "e.g. Premium Smartwatch Offer"}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-primary-500"
                                />
                                {formErrors.title && (
                                    <p className="text-xs text-rose-600 mt-1">{formErrors.title}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="landing-create-slug" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "URL স্লাগ *" : "URL Slug *"}
                                </label>
                                <div className="flex items-center rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-primary-500">
                                    <span className="px-3 py-2 bg-gray-100 text-xs font-mono text-gray-500 border-r border-gray-300">
                                        /p/
                                    </span>
                                    <input id="landing-create-slug"
                                        type="text"
                                        required
                                        value={createSlug}
                                        onChange={(e) =>
                                            setCreateSlug(
                                                e.target.value.toLowerCase().replace(/[^\w-]/g, '')
                                            )
                                        }
                                        placeholder="smartwatch-deal"
                                        className="flex-1 px-3 py-2 text-sm font-mono focus:outline-hidden"
                                    />
                                </div>
                                <p className="text-[11px] text-gray-500 mt-1">
                                    {bn ? 'পাবলিক URL:' : 'Public URL:'} <span className="font-mono text-gray-700">/p/{createSlug || 'your-slug'}</span>
                                </p>
                                <p className="text-[11px] text-gray-500 mt-1">{bn ? 'স্লাগে ইংরেজি অক্ষর ও সংখ্যা ব্যবহার করুন; মাঝে একক হাইফেন দেওয়া যায়। বাংলা শিরোনামের জন্য নিজে স্লাগ লিখুন।' : 'Use English letters and numbers, separated by single hyphens if needed. Enter a slug manually for Bengali titles.'}</p>
                                {formErrors.slug && (
                                    <p className="text-xs text-rose-600 mt-1">{formErrors.slug}</p>
                                )}
                            </div>

                            <LinkedProductsPicker
                                products={products}
                                selectedIds={createProductIds}
                                onChange={setCreateProductIds}
                                accent="primary"
                                hint={bn ? "এক বা একাধিক পণ্য নির্বাচন করুন। চেকআউট ও প্রোডাক্ট উইজেটে পণ্যগুলো আগে থেকে যুক্ত হবে।" : "Select one or more products to prepopulate checkout and product widgets on the canvas."}
                            />

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                                        {bn ? 'শুরুর ডিজাইন / টেমপ্লেট (ঐচ্ছিক)' : 'Starting Design / Template (Optional)'}
                                    </span>
                                    <span className="text-[11px] text-gray-400">
                                        {bn ? 'পরে বিল্ডার থেকেও বদলাতে পারবেন' : 'Change anytime inside Builder'}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label={bn ? 'শুরুর ডিজাইন' : 'Starting design'}>
                                    <button
                                        type="button"
                                        role="radio"
                                        aria-checked={createTemplateId === ''}
                                        onClick={() => setCreateTemplateId('')}
                                        className={`rounded-xl border p-2.5 text-left transition ${
                                            createTemplateId === ''
                                                ? 'border-primary-600 bg-primary-50/70 ring-1 ring-primary-500'
                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-gray-900">
                                                {bn ? 'খালি / বিল্ডারে বাছাই করুন' : 'Blank / Choose in Builder'}
                                            </span>
                                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                                {bn ? 'ডিফল্ট' : 'Default'}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-gray-500 line-clamp-2">
                                            {bn ? 'বিল্ডারে গিয়ে AI, টেমপ্লেট বা খালি পেজ বেছে নিন।' : 'Pick AI design, template, or blank canvas in Builder.'}
                                        </p>
                                    </button>

                                    {LANDING_PAGE_TEMPLATES.map((template) => {
                                        const labelInfo = LANDING_PAGE_TEMPLATE_LABELS[template.id];
                                        const selected = createTemplateId === template.id;
                                        const templateTitle = bn ? labelInfo?.bnName ?? template.name : template.name;
                                        return (
                                            <div
                                                key={template.id}
                                                className={`rounded-xl border transition flex flex-col justify-between ${
                                                    selected
                                                        ? 'border-primary-600 bg-primary-50/70 ring-1 ring-primary-500'
                                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    role="radio"
                                                    aria-checked={selected}
                                                    onClick={() => setCreateTemplateId(template.id)}
                                                    className="w-full p-2.5 text-left cursor-pointer"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-xs font-bold text-gray-900 truncate">
                                                            {templateTitle}
                                                        </span>
                                                        <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                            {bn ? template.badge : labelInfo?.enBadge ?? template.badge}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-[11px] text-gray-500 line-clamp-2">
                                                        {bn ? template.description : labelInfo?.enDescription ?? template.description}
                                                    </p>
                                                </button>
                                                <div className="flex items-center justify-between border-t border-gray-100 px-2.5 py-1.5">
                                                    <span className="text-[10px] text-gray-400">
                                                        {template.sections.length} {bn ? 'টি সেকশন' : 'sections'}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewTemplateId(template.id)}
                                                        aria-label={`${bn ? 'টেমপ্লেট প্রিভিউ' : 'Preview template'}: ${templateTitle}`}
                                                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                                                    >
                                                        <Eye className="h-3 w-3" />
                                                        <span>{bn ? 'প্রিভিউ দেখুন' : 'Preview'}</span>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                {formErrors.template_blocks && (
                                    <p className="text-xs text-rose-600 mt-1">{formErrors.template_blocks}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="landing-create-color" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        {bn ? "থিমের প্রধান রঙ" : "Primary Theme Color"}
                                    </label>
                                    <div className="flex items-center space-x-2">
                                        <input id="landing-create-color"
                                            type="color"
                                            value={createPrimaryColor}
                                            onChange={(e) => setCreatePrimaryColor(e.target.value)}
                                            className="w-9 h-9 p-0.5 rounded border border-gray-300 cursor-pointer"
                                        />
                                        <input
                                            type="text"
                                            aria-label={bn ? 'থিমের প্রধান রঙের কোড' : 'Primary theme color code'}
                                            value={createPrimaryColor}
                                            onChange={(e) => setCreatePrimaryColor(e.target.value)}
                                            className="w-full px-2 py-1.5 text-xs font-mono rounded border border-gray-300"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="landing-create-font" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                        {bn ? "ফন্ট ফ্যামিলি" : "Font Family"}
                                    </label>
                                    <select id="landing-create-font"
                                        value={createFontFamily}
                                        onChange={(e) => setCreateFontFamily(e.target.value)}
                                        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-hidden bg-white"
                                    >
                                        <option value="Inter">Inter</option>
                                        <option value="Roboto">Roboto</option>
                                        <option value="Outfit">Outfit</option>
                                        <option value="Poppins">Poppins</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div>
                                    <span className="text-xs font-bold text-gray-800 block">{bn ? "প্রকাশনার অবস্থা" : "Publication Status"}</span>
                                    <span className="text-[11px] text-gray-500">
                                        {bn ? "খসড়া পেজ দর্শকদের কাছে দৃশ্যমান নয় (404 দেখায়)।" : "Draft pages are invisible to public visitors (returns 404)."}
                                    </span>
                                </div>
                                <select
                                    aria-label={bn ? 'প্রকাশনার অবস্থা' : 'Publication Status'}
                                    value={createStatus}
                                    onChange={(e) => setCreateStatus(e.target.value as 'draft' | 'published')}
                                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white"
                                >
                                    <option value="draft">{bn ? "খসড়া" : "Draft"}</option>
                                    <option value="published">{bn ? "প্রকাশিত" : "Published"}</option>
                                </select>
                            </div>

                            {/* Advanced SEO Toggle */}
                            <div className="border border-gray-200 rounded-lg p-3">
                                <button
                                    type="button"
                                    onClick={() => setShowAdvancedSeo(!showAdvancedSeo)}
                                    aria-expanded={showAdvancedSeo}
                                    aria-controls={showAdvancedSeo ? 'create-seo-options' : undefined}
                                    className="w-full flex items-center justify-between text-xs font-bold text-gray-700"
                                >
                                    <span>{bn ? "SEO ও মেটা সেটিংস" : "SEO & Meta Configuration"}</span>
                                    <span className="text-primary-600">
                                        {showAdvancedSeo ? (bn ? 'বন্ধ করুন' : 'Collapse') : (bn ? 'খুলুন' : 'Expand')}
                                    </span>
                                </button>
                                {showAdvancedSeo && (
                                    <div id="create-seo-options" className="space-y-3 mt-3 pt-3 border-t border-gray-100">
                                        <div>
                                            <label htmlFor="landing-create-seo-title" className="block text-[11px] font-bold text-gray-600 mb-1">
                                                {bn ? "মেটা শিরোনাম" : "Meta Title"}
                                            </label>
                                            <input id="landing-create-seo-title"
                                                type="text"
                                                value={createSeoTitle}
                                                onChange={(e) => setCreateSeoTitle(e.target.value)}
                                                placeholder={bn ? "ব্রাউজার ট্যাবের নিজস্ব শিরোনাম" : "Custom browser tab title"}
                                                className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 focus:outline-hidden"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="landing-create-seo-desc" className="block text-[11px] font-bold text-gray-600 mb-1">
                                                {bn ? "মেটা বিবরণ" : "Meta Description"}
                                            </label>
                                            <textarea id="landing-create-seo-desc"
                                                rows={2}
                                                value={createSeoDesc}
                                                onChange={(e) => setCreateSeoDesc(e.target.value)}
                                                placeholder={bn ? "Google অনুসন্ধান ও সোশ্যাল প্রিভিউয়ের সংক্ষিপ্ত বিবরণ" : "Short summary for Google search results and social previews"}
                                                className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 focus:outline-hidden"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={createOpenBuilder}
                                    onChange={(e) => setCreateOpenBuilder(e.target.checked)}
                                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="font-medium">
                                    {bn ? "সংরক্ষণের পরই ভিজ্যুয়াল পেজ বিল্ডার খুলুন" : "Open Visual Page Builder immediately after saving"}
                                </span>
                            </label>

                            </div>

                            <div className="shrink-0 flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200 bg-gray-50/70">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setIsCreateOpen(false)}
                                    disabled={isSubmitting}
                                >
                                    {bn ? "বাতিল" : "Cancel"}
                                </Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? (bn ? 'তৈরি হচ্ছে...' : 'Creating...') : (bn ? 'পেজ তৈরি করুন' : 'Create Page')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Landing Page Info Modal */}
            {isEditOpen && editingPage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
                    <div ref={editDialog} role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="landing-edit-title" className="bg-white rounded-2xl max-w-lg max-h-[90vh] w-full shadow-xl relative flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-200">
                            <div className="flex items-center space-x-2">
                                <Pencil className="w-5 h-5 text-gray-700" />
                                <h3 id="landing-edit-title" className="text-lg font-bold text-gray-900">{bn ? "ল্যান্ডিং পেজের তথ্য সম্পাদনা" : "Edit Landing Page Details"}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsEditOpen(false);
                                    setEditingPage(null);
                                }}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="text-gray-400 hover:text-gray-600 p-1 rounded-md"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
                            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 space-y-4">
                            <div>
                                <label htmlFor="landing-edit-title-input" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "পেজের শিরোনাম *" : "Page Title *"}
                                </label>
                                <input id="landing-edit-title-input"
                                    type="text"
                                    required
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-primary-500"
                                />
                                {formErrors.title && (
                                    <p className="text-xs text-rose-600 mt-1">{formErrors.title}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="landing-edit-slug" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "URL স্লাগ *" : "URL Slug *"}
                                </label>
                                <div className="flex items-center rounded-lg border border-gray-300 overflow-hidden focus-within:ring-2 focus-within:ring-primary-500">
                                    <span className="px-3 py-2 bg-gray-100 text-xs font-mono text-gray-500 border-r border-gray-300">
                                        /p/
                                    </span>
                                    <input id="landing-edit-slug"
                                        type="text"
                                        required
                                        value={editSlug}
                                        onChange={(e) =>
                                            setEditSlug(e.target.value.toLowerCase().replace(/[^\w-]/g, ''))
                                        }
                                        className="flex-1 px-3 py-2 text-sm font-mono focus:outline-hidden"
                                    />
                                </div>
                                <p className="text-[11px] text-gray-500 mt-1">
                                    {bn ? 'পাবলিক URL:' : 'Public URL:'} <span className="font-mono text-gray-700">/p/{editSlug || 'your-slug'}</span>
                                </p>
                                <p className="text-[11px] text-gray-500 mt-1">{bn ? 'স্লাগে ইংরেজি অক্ষর ও সংখ্যা ব্যবহার করুন; মাঝে একক হাইফেন দেওয়া যায়।' : 'Use English letters and numbers, separated by single hyphens if needed.'}</p>
                                {formErrors.slug && (
                                    <p className="text-xs text-rose-600 mt-1">{formErrors.slug}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="landing-edit-product" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "সংযুক্ত পণ্য" : "Linked Product"}
                                </label>
                                <select id="landing-edit-product"
                                    value={editProductId}
                                    onChange={(e) => setEditProductId(e.target.value)}
                                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-primary-500 bg-white"
                                >
                                    <option value="">{bn ? "-- কোনো পণ্য সংযুক্ত নয় (স্বতন্ত্র) --" : "-- No product linked (Standalone) --"}</option>
                                    {products.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.title} (৳{p.sale_price ?? p.regular_price})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div>
                                    <span className="text-xs font-bold text-gray-800 block">{bn ? "প্রকাশনার অবস্থা" : "Publication Status"}</span>
                                    <span className="text-[11px] text-gray-500">
                                        {editStatus === 'published'
                                            ? (bn ? 'দর্শক দেখতে পারবেন: /p/' : 'Visible to public visitors at /p/') + editSlug
                                            : (bn ? 'দর্শকদের কাছে দৃশ্যমান নয় (404 দেখায়)' : 'Hidden from public visitors (returns 404)')}
                                    </span>
                                </div>
                                <select
                                    aria-label={bn ? 'প্রকাশনার অবস্থা' : 'Publication Status'}
                                    value={editStatus}
                                    onChange={(e) => setEditStatus(e.target.value as 'draft' | 'published')}
                                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white"
                                >
                                    <option value="draft">{bn ? "খসড়া" : "Draft"}</option>
                                    <option value="published">{bn ? "প্রকাশিত" : "Published"}</option>
                                </select>
                            </div>

                            <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={editIsDefault}
                                    onChange={(e) => setEditIsDefault(e.target.checked)}
                                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="font-medium">{bn ? "স্টোরের ডিফল্ট হোমপেজ হিসেবে সেট করুন" : "Set as store default homepage"}</span>
                            </label>

                            <fieldset className="space-y-2 pt-2 border-t border-gray-100">
                                <legend className="text-xs font-bold text-gray-700">{bn ? 'সময়সূচি (ঐচ্ছিক)' : 'Schedule (optional)'}</legend>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="landing-edit-publish-at" className="block text-[11px] font-bold text-gray-600 mb-1">{bn ? 'কখন চালু হবে' : 'Goes live at'}</label>
                                        <input id="landing-edit-publish-at" type="datetime-local" value={editPublishAt} onChange={(e) => setEditPublishAt(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded border border-gray-300" />
                                    </div>
                                    <div>
                                        <label htmlFor="landing-edit-unpublish-at" className="block text-[11px] font-bold text-gray-600 mb-1">{bn ? 'কখন বন্ধ হবে' : 'Ends at'}</label>
                                        <input id="landing-edit-unpublish-at" type="datetime-local" value={editUnpublishAt} onChange={(e) => setEditUnpublishAt(e.target.value)} className="w-full px-3 py-1.5 text-xs rounded border border-gray-300" />
                                    </div>
                                </div>
                                {(formErrors.publish_at || formErrors.unpublish_at) && <p role="alert" className="text-xs text-rose-600">{formErrors.publish_at || formErrors.unpublish_at}</p>}
                                <p className="text-[11px] text-gray-500">{editStatus === 'published'
                                    ? (bn ? 'এই সময়ের বাইরে ক্রেতারা পেজটি দেখতে পাবেন না।' : 'Outside these times customers cannot open the page.')
                                    : (bn ? 'সময়সূচি কাজ করতে অবস্থা “প্রকাশিত” রাখুন।' : 'Set the status to “Published” for the schedule to work.')}</p>
                            </fieldset>

                            <div className="space-y-3 pt-2 border-t border-gray-100">
                                <span className="text-xs font-bold text-gray-700 block">{bn ? "SEO মেটাডেটা" : "SEO Metadata"}</span>
                                <div>
                                    <label htmlFor="landing-edit-seo-title" className="block text-[11px] font-bold text-gray-600 mb-1">
                                        {bn ? "মেটা শিরোনাম" : "Meta Title"}
                                    </label>
                                    <input id="landing-edit-seo-title"
                                        type="text"
                                        value={editSeoTitle}
                                        onChange={(e) => setEditSeoTitle(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 focus:outline-hidden"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="landing-edit-seo-desc" className="block text-[11px] font-bold text-gray-600 mb-1">
                                        {bn ? "মেটা বিবরণ" : "Meta Description"}
                                    </label>
                                    <textarea id="landing-edit-seo-desc"
                                        rows={2}
                                        value={editSeoDesc}
                                        onChange={(e) => setEditSeoDesc(e.target.value)}
                                        className="w-full px-3 py-1.5 text-xs rounded border border-gray-300 focus:outline-hidden"
                                    />
                                </div>
                            </div>

                            </div>

                            <div className="shrink-0 flex items-center justify-end space-x-3 px-6 py-4 border-t border-gray-200 bg-gray-50/70">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        setIsEditOpen(false);
                                        setEditingPage(null);
                                    }}
                                    disabled={isSubmitting}
                                >
                                    {bn ? "বাতিল" : "Cancel"}
                                </Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? (bn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (bn ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {funnelPage && <FunnelSettingsModal key={funnelPage.id} page={funnelPage} defaults={funnelDefaults} products={products} shippingMethods={shippingMethods} paymentMethods={paymentMethods} onClose={() => setFunnelPage(null)} />}

            {previewTemplateId && (() => {
                const tpl = LANDING_PAGE_TEMPLATES.find((item) => item.id === previewTemplateId);
                if (!tpl) return null;
                const labelInfo = LANDING_PAGE_TEMPLATE_LABELS[tpl.id];
                const blocks = buildBlocksForTemplateId(tpl.id) ?? [];
                return (
                    <Suspense fallback={null}>
                        <TemplateLivePreviewModal
                            isOpen
                            onClose={() => setPreviewTemplateId(null)}
                            title={bn ? (labelInfo?.bnName ?? tpl.name) : tpl.name}
                            badge={bn ? tpl.badge : (labelInfo?.enBadge ?? tpl.badge)}
                            subtitle={bn ? tpl.description : (labelInfo?.enDescription ?? tpl.description)}
                            blocks={blocks}
                            primaryColor={createPrimaryColor}
                            fontFamily={createFontFamily}
                            products={products}
                            actions={[
                                {
                                    label: bn ? 'এই ডিজাইন বেছে নিন' : 'Select This Design',
                                    variant: 'primary',
                                    icon: 'select',
                                    onClick: () => {
                                        setCreateTemplateId(tpl.id);
                                        setPreviewTemplateId(null);
                                    },
                                },
                            ]}
                        />
                    </Suspense>
                );
            })()}

            {/* Delete Confirmation Modal */}
            {isDeleteOpen && deletingPage && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
                    <div ref={deleteDialog} role="dialog" aria-modal="true" tabIndex={-1} aria-labelledby="landing-delete-title" className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
                        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                            <Trash2 className="w-6 h-6" />
                        </div>

                        <h3 id="landing-delete-title" className="text-lg font-bold text-gray-900 mb-2">
                            {bn ? "ল্যান্ডিং পেজ মুছবেন?" : "Delete Landing Page?"}
                        </h3>
                        <p className="text-sm text-gray-600 mb-4">
                            {bn ? 'আপনি কি মুছে ফেলতে চান' : 'Are you sure you want to delete'}{' '}
                            <span className="font-bold text-gray-900">"{deletingPage.title}"</span> (
                            <span className="font-mono text-xs">/p/{deletingPage.slug}</span>)?
                        </p>

                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 mb-6 space-y-1">
                            <p className="font-semibold">{bn ? "গুরুত্বপূর্ণ:" : "Important:"}</p>
                            <p>{bn ? "• এই পেজের সব সংস্করণের ইতিহাস স্থায়ীভাবে মুছে যাবে।" : "• All revision history for this page will be permanently removed."}</p>
                            <p>{bn ? "• অন্য ল্যান্ডিং পেজ ও স্টোরের অর্ডার অপরিবর্তিত থাকবে।" : "• Other landing pages and store orders are completely unaffected."}</p>
                        </div>

                        <div className="flex items-center justify-end space-x-3">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    setIsDeleteOpen(false);
                                    setDeletingPage(null);
                                }}
                                disabled={isSubmitting}
                            >
                                {bn ? "বাতিল" : "Cancel"}
                            </Button>
                            <Button
                                type="button"
                                variant="danger"
                                onClick={handleDeleteSubmit}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (bn ? 'মুছে ফেলা হচ্ছে...' : 'Deleting...') : (bn ? 'পেজ মুছুন' : 'Delete Page')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
