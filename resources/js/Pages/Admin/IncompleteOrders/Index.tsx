import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    MessageCircle,
    Phone,
    Search,
    ShoppingBag,
    Trash2,
    X,
    XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import type { PaginatedData, SharedProps } from '@/types';

export interface IncompleteOrderItemSnapshot {
    product_id: number;
    variant_id: number | null;
    product_title: string;
    variant_name: string | null;
    sku: string | null;
    quantity: number;
    unit_price: number;
    line_total: number;
    combo_summary: string | null;
}

export interface IncompleteOrderRecord {
    id: number;
    draft_token: string;
    status: 'new' | 'contacted' | 'converted' | 'discarded';
    source: 'landing_page' | 'storefront_checkout';
    landing_page_id: number | null;
    landing_page?: { id: number; title: string; slug: string } | null;
    customer_name: string | null;
    customer_phone: string | null;
    delivery_address: string | null;
    district: string | null;
    upazila: string | null;
    shipping_method_id: number | null;
    shipping_method?: { id: number; name: string; rate: string | number } | null;
    items_snapshot: IncompleteOrderItemSnapshot[] | null;
    custom_fields: Record<string, string> | null;
    estimated_subtotal: string | number;
    estimated_shipping_fee: string | number;
    estimated_total: string | number;
    admin_notes: string | null;
    converted_order_id: number | null;
    converted_order?: { id: number; order_number: string; status: string } | null;
    last_activity_at: string | null;
    created_at: string;
}

interface ShippingOption {
    id: number;
    name: string;
    rate: string | number;
    delivery_time: string | null;
}

interface ProductOption {
    id: number;
    title: string;
    regular_price: string | number;
    sale_price: string | number | null;
    variants: Array<{
        id: number;
        product_id: number;
        name: string;
        sku: string;
        regular_price: string | number;
        sale_price: string | number | null;
        stock_quantity: number;
    }>;
}

export interface IncompleteOrdersPageProps extends SharedProps {
    incompleteOrders: PaginatedData<IncompleteOrderRecord>;
    filters: {
        search: string;
        status: string;
        source: string;
    };
    statusCounts: {
        all: number;
        new: number;
        contacted: number;
        converted: number;
        discarded: number;
    };
    shippingMethods: ShippingOption[];
    products: ProductOption[];
}

function formatMoney(amount: string | number): string {
    const num = Number(amount || 0);
    return `৳${Number.isFinite(num) ? num.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '0'}`;
}

function sanitizeTelHref(phone: string | null): string | null {
    if (!phone) return null;
    const digits = phone.replace(/[^\d+]/g, '');
    return digits.length >= 10 ? `tel:${digits}` : null;
}

function buildWhatsAppHref(record: IncompleteOrderRecord): string | null {
    if (!record.customer_phone) return null;
    const digits = record.customer_phone.replace(/\D+/g, '');
    if (digits.length < 10) return null;
    const intl = digits.startsWith('880') ? digits : digits.startsWith('0') ? `88${digits}` : `880${digits}`;
    const firstProduct = record.items_snapshot?.[0]?.product_title ?? '';
    const greeting = record.customer_name ? `আসসালামু আলাইকুম ${record.customer_name}, ` : 'আসসালামু আলাইকুম, ';
    const productPart = firstProduct ? `আপনি "${firstProduct}" অর্ডার করতে চেয়েছিলেন। ` : 'আপনার অসম্পূর্ণ অর্ডারটি নিয়ে যোগাযোগ করছি। ';
    const text = `${greeting}${productPart}অর্ডারটি কি কনফার্ম করে দেব?`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export default function IncompleteOrdersIndex({
    incompleteOrders,
    filters,
    statusCounts,
    shippingMethods,
    products,
}: IncompleteOrdersPageProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';

    const [search, setSearch] = useState<string>(filters.search || '');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [activeRecord, setActiveRecord] = useState<IncompleteOrderRecord | null>(null);
    const [editStatus, setEditStatus] = useState<IncompleteOrderRecord['status']>('new');
    const [editNotes, setEditNotes] = useState<string>('');
    const [savingDetails, setSavingDetails] = useState<boolean>(false);

    // Convert to Order modal state
    const [convertTarget, setConvertTarget] = useState<IncompleteOrderRecord | null>(null);
    const [convertName, setConvertName] = useState<string>('');
    const [convertPhone, setConvertPhone] = useState<string>('');
    const [convertAddress, setConvertAddress] = useState<string>('');
    const [convertShippingId, setConvertShippingId] = useState<string>('');
    const [convertNotes, setConvertNotes] = useState<string>('');
    const [convertFallbackVariantId, setConvertFallbackVariantId] = useState<string>('');
    const [convertFallbackQty, setConvertFallbackQty] = useState<number>(1);
    const [converting, setConverting] = useState<boolean>(false);
    const [convertError, setConvertError] = useState<string | null>(null);

    // Delete confirmation state
    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [deleting, setDeleting] = useState<boolean>(false);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (deleteTargetIds !== null) {
                setDeleteTargetIds(null);
            } else if (convertTarget !== null) {
                setConvertTarget(null);
            } else if (activeRecord !== null) {
                setActiveRecord(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [deleteTargetIds, convertTarget, activeRecord]);

    const statusLabel = (status: string): string => {
        if (bn) {
            if (status === 'new') return 'নতুন (কল বাকি)';
            if (status === 'contacted') return 'যোগাযোগ করা হয়েছে';
            if (status === 'converted') return 'অর্ডারে রূপান্তরিত';
            if (status === 'discarded') return 'বাতিল';
            return 'সবগুলো';
        }
        if (status === 'new') return 'New';
        if (status === 'contacted') return 'Contacted';
        if (status === 'converted') return 'Converted';
        if (status === 'discarded') return 'Discarded';
        return 'All';
    };

    const statusBadgeClass = (status: string): string => {
        if (status === 'new') return 'bg-amber-50 text-amber-800 border-amber-200';
        if (status === 'contacted') return 'bg-sky-50 text-sky-800 border-sky-200';
        if (status === 'converted') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
        return 'bg-slate-100 text-slate-600 border-slate-200';
    };

    const applyFilters = (patch: Partial<{ search: string; status: string; source: string }>) => {
        router.get(
            '/admin/incomplete-orders',
            {
                search: patch.search ?? search,
                status: patch.status ?? filters.status,
                source: patch.source ?? filters.source,
            },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const openDetails = (record: IncompleteOrderRecord) => {
        setActiveRecord(record);
        setEditStatus(record.status);
        setEditNotes(record.admin_notes || '');
    };

    const openConvertModal = (record: IncompleteOrderRecord) => {
        setConvertTarget(record);
        setConvertName(record.customer_name || '');
        setConvertPhone(record.customer_phone || '');
        setConvertAddress(record.delivery_address || '');
        setConvertShippingId(
            record.shipping_method_id
                ? String(record.shipping_method_id)
                : shippingMethods[0]
                  ? String(shippingMethods[0].id)
                  : ''
        );
        setConvertNotes(record.admin_notes || '');
        const firstVariant = products.flatMap((p) => p.variants)[0];
        setConvertFallbackVariantId(firstVariant ? String(firstVariant.id) : '');
        setConvertFallbackQty(1);
        setConvertError(null);
    };

    const handleSaveDetails = () => {
        if (!activeRecord) return;
        setSavingDetails(true);
        router.patch(
            `/admin/incomplete-orders/${activeRecord.id}`,
            {
                status: editStatus,
                admin_notes: editNotes || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setActiveRecord((prev) =>
                        prev ? { ...prev, status: editStatus, admin_notes: editNotes || null } : null
                    );
                },
                onFinish: () => setSavingDetails(false),
            }
        );
    };

    const handleConvertSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!convertTarget) return;
        setConvertError(null);

        const hasCapturedItems =
            Array.isArray(convertTarget.items_snapshot) &&
            convertTarget.items_snapshot.some((it) => Boolean(it.variant_id || it.product_id));

        const payload: Record<string, unknown> = {
            customer_name: convertName.trim(),
            customer_phone: convertPhone.trim(),
            delivery_address: convertAddress.trim(),
            shipping_method_id: convertShippingId ? Number(convertShippingId) : null,
            notes: convertNotes.trim() || null,
        };

        if (!hasCapturedItems) {
            if (!convertFallbackVariantId) {
                setConvertError(
                    bn
                        ? 'অর্ডারে রূপান্তরের জন্য একটি পণ্য ভ্যারিয়েন্ট নির্বাচন করুন।'
                        : 'Please select a product variant to convert this lead.'
                );
                return;
            }
            payload.items = [
                {
                    variant_id: Number(convertFallbackVariantId),
                    quantity: Math.max(1, convertFallbackQty),
                },
            ];
        }

        setConverting(true);
        router.post(`/admin/incomplete-orders/${convertTarget.id}/convert`, payload as never, {
            preserveScroll: true,
            onSuccess: () => {
                setConvertTarget(null);
                setActiveRecord(null);
            },
            onError: (errs) => {
                const firstMsg = Object.values(errs)[0];
                setConvertError(
                    typeof firstMsg === 'string'
                        ? firstMsg
                        : bn
                          ? 'অর্ডার তৈরি করা যায়নি। তথ্যগুলো আবার যাচাই করুন।'
                          : 'Failed to create order. Please check the fields.'
                );
            },
            onFinish: () => setConverting(false),
        });
    };

    const handleConfirmDelete = () => {
        if (!deleteTargetIds || deleteTargetIds.length === 0) return;
        setDeleting(true);

        if (deleteTargetIds.length === 1) {
            const targetId = deleteTargetIds[0];
            router.delete(`/admin/incomplete-orders/${targetId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedIds((prev) => prev.filter((id) => id !== targetId));
                    if (activeRecord?.id === targetId) setActiveRecord(null);
                    setDeleteTargetIds(null);
                },
                onFinish: () => setDeleting(false),
            });
            return;
        }

        router.post(
            '/admin/incomplete-orders/bulk-delete',
            { ids: deleteTargetIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedIds([]);
                    setDeleteTargetIds(null);
                },
                onFinish: () => setDeleting(false),
            }
        );
    };

    const allOnPageSelected =
        incompleteOrders.data.length > 0 &&
        incompleteOrders.data.every((item) => selectedIds.includes(item.id));

    const toggleSelectAll = () => {
        if (allOnPageSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(incompleteOrders.data.map((item) => item.id));
        }
    };

    const toggleSelectOne = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    return (
        <AdminLayout
            title={bn ? 'অসম্পূর্ণ অর্ডার' : 'Incomplete Orders'}
            subtitle={
                bn
                    ? 'চেকআউট ফর্ম পূরণ করে সাবমিট না করা গ্রাহকদের তালিকা — কল বা WhatsApp-এ ফলো-আপ করে অর্ডারে রূপান্তর করুন।'
                    : 'Abandoned checkout leads captured automatically — follow up via Call/WhatsApp and convert to confirmed orders.'
            }
        >
            <Head title={bn ? 'অসম্পূর্ণ অর্ডার' : 'Incomplete Orders'} />

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl border border-amber-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-amber-700 text-xs font-semibold">
                        <span>{bn ? 'নতুন (কল বাকি)' : 'New Leads'}</span>
                        <Clock className="w-4 h-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-slate-900">{statusCounts.new}</div>
                </div>
                <div className="bg-white rounded-xl border border-sky-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-sky-700 text-xs font-semibold">
                        <span>{bn ? 'যোগাযোগ করা হয়েছে' : 'Contacted'}</span>
                        <Phone className="w-4 h-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-slate-900">{statusCounts.contacted}</div>
                </div>
                <div className="bg-white rounded-xl border border-emerald-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold">
                        <span>{bn ? 'অর্ডারে রূপান্তরিত' : 'Converted'}</span>
                        <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-slate-900">{statusCounts.converted}</div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>{bn ? 'বাতিল' : 'Discarded'}</span>
                        <XCircle className="w-4 h-4" />
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-slate-900">{statusCounts.discarded}</div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'new', 'contacted', 'converted', 'discarded'] as const).map((tab) => {
                        const active = (filters.status || 'all') === tab;
                        const count = statusCounts[tab];
                        return (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => applyFilters({ status: tab })}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                    active
                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <span>{statusLabel(tab)}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ search });
                        }}
                        className="flex-1 max-w-md flex gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={
                                    bn ? 'নাম, মোবাইল নম্বর বা পণ্য খুঁজুন...' : 'Search by name, phone, or product...'
                                }
                                aria-label={bn ? 'অসম্পূর্ণ অর্ডার খুঁজুন' : 'Search incomplete orders'}
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                        >
                            {bn ? 'খুঁজুন' : 'Search'}
                        </button>
                    </form>

                    <div className="flex items-center gap-2">
                        <select
                            value={filters.source || 'all'}
                            onChange={(e) => applyFilters({ source: e.target.value })}
                            aria-label={bn ? 'উৎস ফিল্টার' : 'Filter by source'}
                            className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700"
                        >
                            <option value="all">{bn ? 'সব উৎস' : 'All Sources'}</option>
                            <option value="landing_page">{bn ? 'ল্যান্ডিং পেজ' : 'Landing Page'}</option>
                            <option value="storefront_checkout">{bn ? 'স্টোরফ্রন্ট চেকআউট' : 'Storefront Checkout'}</option>
                        </select>

                        {selectedIds.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setDeleteTargetIds(selectedIds)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>
                                    {bn ? `${selectedIds.length}টি মুছুন` : `Delete (${selectedIds.length})`}
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold">
                            <tr>
                                <th className="px-4 py-3 text-left w-10">
                                    <input
                                        type="checkbox"
                                        checked={allOnPageSelected}
                                        onChange={toggleSelectAll}
                                        aria-label={bn ? 'সব নির্বাচন করুন' : 'Select all'}
                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                </th>
                                <th className="px-4 py-3 text-left">{bn ? 'গ্রাহক' : 'Customer'}</th>
                                <th className="px-4 py-3 text-left">{bn ? 'পণ্য ও আনুমানিক মূল্য' : 'Items & Est. Total'}</th>
                                <th className="px-4 py-3 text-left">{bn ? 'উৎস' : 'Source'}</th>
                                <th className="px-4 py-3 text-left">{bn ? 'অবস্থা' : 'Status'}</th>
                                <th className="px-4 py-3 text-left">{bn ? 'সর্বশেষ সময়' : 'Last Activity'}</th>
                                <th className="px-4 py-3 text-right">{bn ? 'কার্যক্রম' : 'Actions'}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {incompleteOrders.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                                        {bn
                                            ? 'কোনো অসম্পূর্ণ অর্ডার পাওয়া যায়নি।'
                                            : 'No incomplete orders found.'}
                                    </td>
                                </tr>
                            ) : (
                                incompleteOrders.data.map((record) => {
                                    const telHref = sanitizeTelHref(record.customer_phone);
                                    const waHref = buildWhatsAppHref(record);
                                    const items = record.items_snapshot || [];
                                    return (
                                        <tr key={record.id} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(record.id)}
                                                    onChange={() => toggleSelectOne(record.id)}
                                                    aria-label={
                                                        bn
                                                            ? `অসম্পূর্ণ অর্ডার #${record.id} নির্বাচন`
                                                            : `Select incomplete order #${record.id}`
                                                    }
                                                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900">
                                                    {record.customer_name || (bn ? 'নাম দেওয়া হয়নি' : 'Unnamed Lead')}
                                                </div>
                                                <div className="text-xs font-mono text-slate-700 mt-0.5">
                                                    {record.customer_phone || '—'}
                                                </div>
                                                {record.delivery_address && (
                                                    <div className="text-xs text-slate-500 truncate max-w-[220px] mt-0.5">
                                                        {record.delivery_address}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {items.length > 0 ? (
                                                    <div className="space-y-0.5">
                                                        <div className="font-medium text-slate-800 truncate max-w-[240px]">
                                                            {items[0].product_title}
                                                            {items.length > 1
                                                                ? bn
                                                                    ? ` (+${items.length - 1}টি)`
                                                                    : ` (+${items.length - 1} more)`
                                                                : ''}
                                                        </div>
                                                        {items[0].variant_name && (
                                                            <div className="text-xs text-slate-500">
                                                                {items[0].variant_name} × {items[0].quantity}
                                                            </div>
                                                        )}
                                                        <div className="text-xs font-bold text-emerald-700">
                                                            {formatMoney(record.estimated_total)}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">
                                                        {bn ? 'পণ্য নির্বাচিত হয়নি' : 'No item selected'}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                                                    {record.source === 'landing_page'
                                                        ? record.landing_page?.title ||
                                                          (bn ? 'ল্যান্ডিং পেজ' : 'Landing Page')
                                                        : bn
                                                          ? 'স্টোরফ্রন্ট চেকআউট'
                                                          : 'Storefront Checkout'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClass(
                                                        record.status
                                                    )}`}
                                                >
                                                    {statusLabel(record.status)}
                                                </span>
                                                {record.converted_order && (
                                                    <div className="mt-1">
                                                        <Link
                                                            href={`/admin/orders?search=${encodeURIComponent(
                                                                record.converted_order.order_number
                                                            )}`}
                                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                                                        >
                                                            <span>#{record.converted_order.order_number}</span>
                                                            <ExternalLink className="w-3 h-3" />
                                                        </Link>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                                                {formatAdminDate(record.last_activity_at || record.created_at, bn ? 'bn-BD' : 'en-US')}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {telHref && (
                                                        <a
                                                            href={telHref}
                                                            title={bn ? 'কল করুন' : 'Call customer'}
                                                            aria-label={bn ? 'কল করুন' : 'Call customer'}
                                                            className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                                                        >
                                                            <Phone className="w-3.5 h-3.5" />
                                                        </a>
                                                    )}
                                                    {waHref && (
                                                        <a
                                                            href={waHref}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title={bn ? 'WhatsApp মেসেজ' : 'WhatsApp message'}
                                                            aria-label={bn ? 'WhatsApp মেসেজ' : 'WhatsApp message'}
                                                            className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                                                        >
                                                            <MessageCircle className="w-3.5 h-3.5" />
                                                        </a>
                                                    )}
                                                    {record.status !== 'converted' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openConvertModal(record)}
                                                            title={bn ? 'অর্ডারে রূপান্তর করুন' : 'Convert to Order'}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                                                        >
                                                            <ShoppingBag className="w-3.5 h-3.5" />
                                                            <span className="hidden xl:inline">
                                                                {bn ? 'অর্ডার বানান' : 'Convert'}
                                                            </span>
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetails(record)}
                                                        title={bn ? 'বিস্তারিত দেখুন' : 'View details'}
                                                        aria-label={bn ? 'বিস্তারিত দেখুন' : 'View details'}
                                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTargetIds([record.id])}
                                                        title={bn ? 'মুছে ফেলুন' : 'Delete'}
                                                        aria-label={bn ? 'মুছে ফেলুন' : 'Delete'}
                                                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {incompleteOrders.last_page > 1 && (
                    <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                        <span>
                            {bn
                                ? `পৃষ্ঠা ${incompleteOrders.current_page} / ${incompleteOrders.last_page} (মোট ${incompleteOrders.total})`
                                : `Page ${incompleteOrders.current_page} of ${incompleteOrders.last_page} (${incompleteOrders.total} total)`}
                        </span>
                        <div className="flex gap-1">
                            {incompleteOrders.links.map((link, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={!link.url}
                                    onClick={() => link.url && router.visit(link.url, { preserveScroll: true })}
                                    className={`px-2.5 py-1 rounded border text-xs font-medium ${
                                        link.active
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : link.url
                                              ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 cursor-pointer'
                                              : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Detail Drawer */}
            {activeRecord && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={bn ? 'অসম্পূর্ণ অর্ডারের বিস্তারিত' : 'Incomplete order details'}
                    className="fixed inset-0 z-50 flex justify-end bg-slate-900/50"
                    onClick={() => setActiveRecord(null)}
                >
                    <div
                        className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    {bn ? `অসম্পূর্ণ অর্ডার #${activeRecord.id}` : `Incomplete Order #${activeRecord.id}`}
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {formatAdminDate(
                                        activeRecord.last_activity_at || activeRecord.created_at,
                                        bn ? 'bn-BD' : 'en-US'
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveRecord(null)}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
                            <div>
                                <span className="text-slate-500 text-xs block">{bn ? 'গ্রাহকের নাম' : 'Customer Name'}</span>
                                <span className="font-semibold text-slate-900">{activeRecord.customer_name || '—'}</span>
                            </div>
                            <div>
                                <span className="text-slate-500 text-xs block">{bn ? 'মোবাইল নম্বর' : 'Phone'}</span>
                                <span className="font-mono font-semibold text-slate-900">
                                    {activeRecord.customer_phone || '—'}
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-500 text-xs block">{bn ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}</span>
                                <span className="text-slate-800">{activeRecord.delivery_address || '—'}</span>
                            </div>
                            {activeRecord.shipping_method && (
                                <div>
                                    <span className="text-slate-500 text-xs block">{bn ? 'শিপিং পদ্ধতি' : 'Shipping Method'}</span>
                                    <span className="text-slate-800">
                                        {activeRecord.shipping_method.name} ({formatMoney(activeRecord.shipping_method.rate)})
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Items Snapshot */}
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                                {bn ? 'নির্বাচিত পণ্যসমূহ' : 'Selected Items'}
                            </h3>
                            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                                {(activeRecord.items_snapshot || []).length === 0 ? (
                                    <p className="p-3 text-xs text-slate-500">
                                        {bn ? 'কোনো পণ্য নির্বাচিত ছিল না।' : 'No items were selected.'}
                                    </p>
                                ) : (
                                    (activeRecord.items_snapshot || []).map((item, i) => (
                                        <div key={i} className="p-3 flex items-start justify-between gap-3 text-sm">
                                            <div>
                                                <div className="font-semibold text-slate-900">{item.product_title}</div>
                                                {item.variant_name && (
                                                    <div className="text-xs text-slate-500">{item.variant_name}</div>
                                                )}
                                                {item.combo_summary && (
                                                    <div className="text-xs text-amber-700 mt-0.5">{item.combo_summary}</div>
                                                )}
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="text-xs text-slate-500">
                                                    {formatMoney(item.unit_price)} × {item.quantity}
                                                </div>
                                                <div className="font-bold text-slate-900">{formatMoney(item.line_total)}</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                                <div className="p-3 bg-slate-50 flex justify-between text-sm font-bold text-slate-900">
                                    <span>{bn ? 'আনুমানিক মোট' : 'Estimated Total'}</span>
                                    <span>{formatMoney(activeRecord.estimated_total)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Custom Fields */}
                        {activeRecord.custom_fields && Object.keys(activeRecord.custom_fields).length > 0 && (
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                                    {bn ? 'অতিরিক্ত তথ্য' : 'Custom Fields'}
                                </h3>
                                <div className="rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs">
                                    {Object.entries(activeRecord.custom_fields).map(([key, val]) => (
                                        <div key={key} className="flex justify-between gap-2">
                                            <span className="text-slate-500">{key}:</span>
                                            <span className="font-medium text-slate-800">{val}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Status & Notes Update */}
                        <div className="space-y-3 border-t border-slate-200 pt-4">
                            <div>
                                <label
                                    htmlFor="incomplete-status-select"
                                    className="block text-xs font-semibold text-slate-700 mb-1"
                                >
                                    {bn ? 'অবস্থা আপডেট করুন' : 'Status'}
                                </label>
                                <select
                                    id="incomplete-status-select"
                                    value={editStatus}
                                    disabled={activeRecord.status === 'converted'}
                                    onChange={(e) =>
                                        setEditStatus(e.target.value as IncompleteOrderRecord['status'])
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                >
                                    <option value="new">{statusLabel('new')}</option>
                                    <option value="contacted">{statusLabel('contacted')}</option>
                                    <option value="converted">{statusLabel('converted')}</option>
                                    <option value="discarded">{statusLabel('discarded')}</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="incomplete-admin-notes"
                                    className="block text-xs font-semibold text-slate-700 mb-1"
                                >
                                    {bn ? 'অ্যাডমিন নোট (কল ফলো-আপ)' : 'Admin Notes (Follow-up)'}
                                </label>
                                <textarea
                                    id="incomplete-admin-notes"
                                    rows={3}
                                    value={editNotes}
                                    onChange={(e) => setEditNotes(e.target.value)}
                                    placeholder={
                                        bn ? 'কাস্টমারের সাথে কথা বলার নোট লিখুন...' : 'Add call follow-up notes...'
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <button
                                    type="button"
                                    disabled={savingDetails}
                                    onClick={handleSaveDetails}
                                    className="flex-1 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                                >
                                    {savingDetails
                                        ? bn
                                            ? 'সংরক্ষণ হচ্ছে...'
                                            : 'Saving...'
                                        : bn
                                          ? 'পরিবর্তন সংরক্ষণ করুন'
                                          : 'Save Changes'}
                                </button>
                                {activeRecord.status !== 'converted' && (
                                    <button
                                        type="button"
                                        onClick={() => openConvertModal(activeRecord)}
                                        className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer"
                                    >
                                        {bn ? 'অর্ডারে রূপান্তর করুন' : 'Convert to Order'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Convert to Order Modal */}
            {convertTarget && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={bn ? 'অর্ডারে রূপান্তর করুন' : 'Convert to Order'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
                    onClick={() => setConvertTarget(null)}
                >
                    <div
                        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                            <h2 className="text-base font-bold text-slate-900">
                                {bn ? 'আসল অর্ডারে রূপান্তর করুন' : 'Convert Lead to Real Order'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setConvertTarget(null)}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleConvertSubmit} className="p-6 space-y-4">
                            {convertError && (
                                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                                    {convertError}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label
                                        htmlFor="convert-customer-name"
                                        className="block text-xs font-semibold text-slate-700 mb-1"
                                    >
                                        {bn ? 'গ্রাহকের নাম *' : 'Customer Name *'}
                                    </label>
                                    <input
                                        id="convert-customer-name"
                                        type="text"
                                        required
                                        value={convertName}
                                        onChange={(e) => setConvertName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="convert-customer-phone"
                                        className="block text-xs font-semibold text-slate-700 mb-1"
                                    >
                                        {bn ? 'মোবাইল নম্বর *' : 'Mobile Phone *'}
                                    </label>
                                    <input
                                        id="convert-customer-phone"
                                        type="tel"
                                        required
                                        value={convertPhone}
                                        onChange={(e) => setConvertPhone(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                                    />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="convert-delivery-address"
                                    className="block text-xs font-semibold text-slate-700 mb-1"
                                >
                                    {bn ? 'সম্পূর্ণ ডেলিভারি ঠিকানা *' : 'Full Delivery Address *'}
                                </label>
                                <textarea
                                    id="convert-delivery-address"
                                    rows={2}
                                    required
                                    value={convertAddress}
                                    onChange={(e) => setConvertAddress(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="convert-shipping-method"
                                    className="block text-xs font-semibold text-slate-700 mb-1"
                                >
                                    {bn ? 'শিপিং পদ্ধতি' : 'Shipping Method'}
                                </label>
                                <select
                                    id="convert-shipping-method"
                                    value={convertShippingId}
                                    onChange={(e) => setConvertShippingId(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    {shippingMethods.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name} — {formatMoney(m.rate)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {!(
                                Array.isArray(convertTarget.items_snapshot) &&
                                convertTarget.items_snapshot.some((it) => Boolean(it.variant_id || it.product_id))
                            ) && (
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="col-span-2">
                                        <label
                                            htmlFor="convert-variant"
                                            className="block text-xs font-semibold text-slate-700 mb-1"
                                        >
                                            {bn ? 'পণ্য নির্বাচন করুন *' : 'Select Product Variant *'}
                                        </label>
                                        <select
                                            id="convert-variant"
                                            value={convertFallbackVariantId}
                                            onChange={(e) => setConvertFallbackVariantId(e.target.value)}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        >
                                            {products.map((p) =>
                                                p.variants.map((v) => (
                                                    <option key={v.id} value={v.id}>
                                                        {p.title} — {v.name} ({formatMoney(v.sale_price ?? v.regular_price)})
                                                    </option>
                                                ))
                                            )}
                                        </select>
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="convert-qty"
                                            className="block text-xs font-semibold text-slate-700 mb-1"
                                        >
                                            {bn ? 'পরিমাণ' : 'Qty'}
                                        </label>
                                        <input
                                            id="convert-qty"
                                            type="number"
                                            min={1}
                                            max={100}
                                            value={convertFallbackQty}
                                            onChange={(e) => setConvertFallbackQty(Math.max(1, Number(e.target.value) || 1))}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="convert-notes"
                                    className="block text-xs font-semibold text-slate-700 mb-1"
                                >
                                    {bn ? 'অর্ডার নোট (ঐচ্ছিক)' : 'Order Note (Optional)'}
                                </label>
                                <input
                                    id="convert-notes"
                                    type="text"
                                    value={convertNotes}
                                    onChange={(e) => setConvertNotes(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setConvertTarget(null)}
                                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    {bn ? 'বাতিল' : 'Cancel'}
                                </button>
                                <button
                                    type="submit"
                                    disabled={converting}
                                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                                >
                                    {converting
                                        ? bn
                                            ? 'অর্ডার তৈরি হচ্ছে...'
                                            : 'Creating Order...'
                                        : bn
                                          ? 'অর্ডার নিশ্চিত করুন'
                                          : 'Create Confirmed COD Order'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteTargetIds !== null && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={bn ? 'মুছে ফেলার নিশ্চিতকরণ' : 'Confirm deletion'}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
                    onClick={() => setDeleteTargetIds(null)}
                >
                    <div
                        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-bold text-slate-900">
                            {bn ? 'অসম্পূর্ণ অর্ডার মুছবেন?' : 'Delete incomplete order(s)?'}
                        </h3>
                        <p className="text-sm text-slate-600">
                            {bn
                                ? `আপনি কি নিশ্চিত যে ${deleteTargetIds.length}টি অসম্পূর্ণ অর্ডার স্থায়ীভাবে মুছে ফেলতে চান?`
                                : `Are you sure you want to permanently delete ${deleteTargetIds.length} incomplete order(s)?`}
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteTargetIds(null)}
                                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                                {bn ? 'না' : 'Cancel'}
                            </button>
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={handleConfirmDelete}
                                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                            >
                                {deleting ? (bn ? 'মুছে ফেলা হচ্ছে...' : 'Deleting...') : bn ? 'মুছে ফেলুন' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
