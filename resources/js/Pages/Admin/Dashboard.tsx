import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    Banknote,
    CheckCircle2,
    Clock,
    Layers,
    Package,
    Plus,
    ShoppingBag,
    ShoppingCart,
    TrendingDown,
    TrendingUp,
    Truck,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { SharedProps } from '@/types';

interface TodaySummary {
    orders: number;
    sales: number;
    delivered_revenue: number;
    pending_orders: number;
    yesterday_orders: number;
    yesterday_sales: number;
}

interface OverallSummary {
    total_sales: number;
    delivered_revenue: number;
    total_orders: number;
    average_order_value: number;
    delivery_rate: number;
    total_products: number;
    active_products: number;
    out_of_stock_products: number;
    low_stock_variants: number;
    total_customers: number;
    total_landing_pages: number;
    published_landing_pages: number;
}

interface DailyPoint {
    date: string;
    label: string;
    short_label: string;
    orders: number;
    sales: number;
}

interface TopProductItem {
    product_id: number | null;
    title: string;
    units_sold: number;
    revenue: number;
}

interface LowStockItem {
    id: number;
    product_id: number;
    product_title: string;
    variant_name: string;
    sku: string;
    stock_quantity: number;
}

interface RecentOrderItem {
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    district: string;
    total: number;
    status: string;
    payment_method: string;
    items_count: number;
    created_at_human: string;
    created_at_local?: string | null;
}

interface DashboardSummary {
    today: TodaySummary;
    overall: OverallSummary;
    pipeline: Record<string, number>;
    last7Days: DailyPoint[];
    topProducts: TopProductItem[];
    lowStockAlerts: LowStockItem[];
    recentOrders: RecentOrderItem[];
}

interface AdminDashboardProps {
    summary: DashboardSummary;
}

const STATUS_META: Record<
    string,
    { label: string; pillClass: string; dotClass: string }
> = {
    pending: {
        label: 'Pending',
        pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
        dotClass: 'bg-amber-500',
    },
    confirmed: {
        label: 'Confirmed',
        pillClass: 'bg-sky-50 text-sky-800 border-sky-200',
        dotClass: 'bg-sky-500',
    },
    processing: {
        label: 'Processing',
        pillClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        dotClass: 'bg-indigo-500',
    },
    handed_to_courier: {
        label: 'Courier',
        pillClass: 'bg-violet-50 text-violet-800 border-violet-200',
        dotClass: 'bg-violet-500',
    },
    in_transit: {
        label: 'In Transit',
        pillClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
        dotClass: 'bg-cyan-500',
    },
    delivered: {
        label: 'Delivered',
        pillClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        dotClass: 'bg-emerald-500',
    },
    returned: {
        label: 'Returned',
        pillClass: 'bg-orange-50 text-orange-800 border-orange-200',
        dotClass: 'bg-orange-500',
    },
    cancelled: {
        label: 'Cancelled',
        pillClass: 'bg-rose-50 text-rose-800 border-rose-200',
        dotClass: 'bg-rose-500',
    },
    spam: {
        label: 'Spam',
        pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
        dotClass: 'bg-slate-400',
    },
};

const BN_STATUS: Record<string, string> = {
    pending: 'অপেক্ষমাণ', confirmed: 'নিশ্চিত', processing: 'প্রক্রিয়াধীন',
    handed_to_courier: 'কুরিয়ারে হস্তান্তর', in_transit: 'পথে আছে', delivered: 'ডেলিভারি সম্পন্ন',
    returned: 'ফেরত', cancelled: 'বাতিল', spam: 'স্প্যাম',
};

// Format server-provided calendar values without shifting them to the browser's time zone.
function formatCalendar(value: string, options: Intl.DateTimeFormatOptions): string {
    const parts = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/.exec(value);
    if (!parts) return value;
    const date = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), Number(parts[4] || 0), Number(parts[5] || 0)));
    return new Intl.DateTimeFormat('bn-BD', { ...options, timeZone: 'UTC' }).format(date);
}

function calcGrowth(current: number, previous: number): { pct: number; up: boolean } | null {
    if (previous <= 0 && current <= 0) return null;
    if (previous <= 0) return { pct: 100, up: true };
    const diff = ((current - previous) / previous) * 100;
    return { pct: Math.abs(Math.round(diff)), up: diff >= 0 };
}

export default function Dashboard({ summary }: AdminDashboardProps) {
    const { auth } = usePage<SharedProps>().props;
    const bn = useAdminLanguage() === 'bn';
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN');
    const formatBdt = (amount: number) => `৳${number(Math.round(amount))}`;
    const isFulfillmentOnly = auth.user?.role === 'fulfillment_agent';
    const [chartMetric, setChartMetric] = useState<'sales' | 'orders'>('sales');

    const { today, overall, pipeline, last7Days, topProducts, lowStockAlerts, recentOrders } =
        summary;

    const salesGrowth = calcGrowth(today.sales, today.yesterday_sales);
    const maxChartVal = Math.max(
        1,
        ...last7Days.map((d) => (chartMetric === 'sales' ? d.sales : d.orders))
    );

    return (
        <AdminLayout
            title={bn ? 'স্টোর ড্যাশবোর্ড' : 'Store Dashboard'}
            subtitle={bn ? 'আজকের বিক্রি, অর্ডার ও ইনভেন্টরির সারসংক্ষেপ।' : "Live overview of today's performance, sales, order pipeline, and inventory health."}
            actions={
                <div className="flex items-center gap-2">
                    <Link
                        href="/admin/orders"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>{bn ? 'অর্ডার' : "Orders"}</span>
                    </Link>
                    {!isFulfillmentOnly && (
                        <>
                            <Link
                                href="/admin/landing-pages"
                                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                            >
                                <Layers className="h-3.5 w-3.5" />
                                <span>{bn ? 'ল্যান্ডিং পেজ' : "Landing Pages"}</span>
                            </Link>
                            <Link
                                href="/admin/products/create"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary-700 transition"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{bn ? 'পণ্য যোগ করুন' : "Add Product"}</span>
                            </Link>
                        </>
                    )}
                </div>
            }
        >
            <div className="space-y-6">
                {/* 1. Top 4 Primary KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {/* Today's Sales */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {bn ? 'আজকের বিক্রি' : "Today's Sales"}
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Banknote className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-2xl font-black tracking-tight text-slate-900">
                                {formatBdt(today.sales)}
                            </span>
                            {salesGrowth && (
                                <span
                                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                        salesGrowth.up
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-rose-50 text-rose-700'
                                    }`}
                                >
                                    {salesGrowth.up ? (
                                        <TrendingUp className="h-3 w-3" />
                                    ) : (
                                        <TrendingDown className="h-3 w-3" />
                                    )}
                                    {number(salesGrowth.pct)}%
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            <strong className="font-semibold text-slate-700">
                                {number(today.orders)}
                            </strong>{' '}
                            {bn ? 'আজকের অর্ডার • গতকাল:' : 'orders today • Yesterday:'} {formatBdt(today.yesterday_sales)}
                        </p>
                    </div>

                    {/* Total Revenue */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {bn ? 'মোট বিক্রি' : "Total Sales"}
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <TrendingUp className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-2xl font-black tracking-tight text-slate-900">
                                {formatBdt(overall.total_sales)}
                            </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            {bn ? 'ডেলিভারি সম্পন্ন:' : 'Delivered:'}{' '}
                            <strong className="font-semibold text-emerald-700">
                                {formatBdt(overall.delivered_revenue)}
                            </strong>{' '}
                            • {bn ? 'গড় অর্ডার মূল্য:' : 'AOV:'} {formatBdt(overall.average_order_value)}
                        </p>
                    </div>

                    {/* Pending & Total Orders */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {bn ? 'মোট অর্ডার' : "Total Orders"}
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <ShoppingBag className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-2xl font-black tracking-tight text-slate-900">
                                {number(overall.total_orders)}
                            </span>
                            {pipeline.pending > 0 && (
                                <Link
                                    href="/admin/orders?status=pending"
                                    className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-200 transition"
                                >
                                    <Clock className="h-3 w-3" />
                                    {number(pipeline.pending)} {bn ? 'অপেক্ষমাণ' : 'pending'}
                                </Link>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            {bn ? 'ডেলিভারি সফলতার হার:' : 'Delivery success rate:'}{' '}
                            <strong className="font-semibold text-slate-700">
                                {number(overall.delivery_rate)}%
                            </strong>
                        </p>
                    </div>

                    {/* Products & Catalog */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {bn ? 'সক্রিয় পণ্য' : "Active Products"}
                            </span>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                <Package className="h-5 w-5" />
                            </div>
                        </div>
                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-2xl font-black tracking-tight text-slate-900">
                                {number(overall.active_products)}
                            </span>
                            <span className="text-xs font-medium text-slate-400">
                                / {number(overall.total_products)} {bn ? 'মোট' : 'total'}
                            </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            {overall.low_stock_variants > 0 ? (
                                <span className="font-semibold text-amber-700">
                                    {number(overall.low_stock_variants)} {bn ? 'টি ভ্যারিয়েন্টে কম স্টক' : 'low-stock variants'}
                                </span>
                            ) : (
                                <span className="text-emerald-700 font-medium">
                                    {bn ? 'স্টক পর্যাপ্ত আছে' : "Inventory healthy"}
                                </span>
                            )}
                            {' • '}
                            {number(overall.published_landing_pages)} {bn ? 'টি প্রকাশিত পেজ' : 'live pages'}
                        </p>
                    </div>
                </div>

                {/* 2. Order Pipeline Quick Status Strip */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {bn ? 'অর্ডারের অবস্থা' : "Order Pipeline Status"}
                        </h2>
                        <Link
                            href="/admin/orders"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
                        >
                            <span>{bn ? 'সব অর্ডার পরিচালনা' : "Manage all orders"}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
                        {Object.entries(STATUS_META).map(([statusKey, meta]) => {
                            const count = pipeline[statusKey] ?? 0;
                            return (
                                <Link
                                    key={statusKey}
                                    href={`/admin/orders?status=${statusKey}`}
                                    className="group flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/70 px-2 py-2.5 text-center transition hover:border-slate-300 hover:bg-white"
                                >
                                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                                        <span className="truncate">{bn ? (BN_STATUS[statusKey] ?? meta.label) : meta.label}</span>
                                    </span>
                                    <span className="mt-1 text-lg font-extrabold text-slate-900">
                                        {number(count)}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {/* 3. Analytics Chart + Store Health & Low Stock */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Last 7 Days Chart */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    {bn ? 'গত ৭ দিনের কার্যক্রম' : "Last 7 Days Performance"}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {bn ? (chartMetric === 'sales' ? 'গত সপ্তাহে দৈনিক বৈধ বিক্রি (টাকা)' : 'গত সপ্তাহে প্রতিদিন প্রাপ্ত অর্ডার') : `Daily ${chartMetric === 'sales' ? 'valid sales (BDT)' : 'orders received'} over the past week`}
                                </p>
                            </div>
                            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setChartMetric('sales')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                                        chartMetric === 'sales'
                                            ? 'bg-white text-slate-900 shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    {bn ? 'বিক্রি (৳)' : "Sales (৳)"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setChartMetric('orders')}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                                        chartMetric === 'orders'
                                            ? 'bg-white text-slate-900 shadow-2xs'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    {bn ? 'অর্ডার' : "Orders"}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-52 pt-4">
                            {last7Days.map((day) => {
                                const val = chartMetric === 'sales' ? day.sales : day.orders;
                                const pct = Math.max(4, Math.round((val / maxChartVal) * 100));
                                return (
                                    <div
                                        key={day.date}
                                        className="group flex flex-col items-center h-full justify-end"
                                    >
                                        <span className="mb-1.5 text-[10px] font-bold text-slate-600 truncate max-w-full">
                                            {chartMetric === 'sales'
                                                ? val > 0
                                                    ? formatBdt(val)
                                                    : formatBdt(0)
                                                : number(val)}
                                        </span>
                                        <div className="w-full max-w-[44px] flex-1 flex items-end">
                                            <div
                                                title={`${bn ? formatCalendar(day.date, { weekday: 'short', day: 'numeric', month: 'short' }) : day.label}: ${formatBdt(day.sales)} (${number(day.orders)} ${bn ? 'অর্ডার' : 'orders'})`}
                                                style={{ height: `${pct}%` }}
                                                className={`w-full rounded-t-lg transition-all duration-300 ${
                                                    val > 0
                                                        ? 'bg-gradient-to-t from-primary-600 to-emerald-400 group-hover:from-primary-700 group-hover:to-emerald-500'
                                                        : 'bg-slate-100'
                                                }`}
                                            />
                                        </div>
                                        <span className="mt-2 text-[10px] font-semibold text-slate-500">
                                            {bn ? formatCalendar(day.date, { day: 'numeric', month: 'short' }) : day.short_label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Store Summary & Low Stock Alerts */}
                    <div className="space-y-4 lg:col-span-4">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <h2 className="text-sm font-bold text-slate-900 mb-3">
                                {bn ? 'স্টোরের সারসংক্ষেপ' : "Store Snapshot"}
                            </h2>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                        <Users className="h-3.5 w-3.5 text-indigo-500" />
                                        <span>{bn ? 'গ্রাহক' : "Customers"}</span>
                                    </div>
                                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                                        {number(overall.total_customers)}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                        <Layers className="h-3.5 w-3.5 text-emerald-500" />
                                        <span>{bn ? 'প্রকাশিত পেজ' : "Live Pages"}</span>
                                    </div>
                                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                                        {number(overall.published_landing_pages)}
                                        <span className="text-xs font-normal text-slate-400">
                                            /{number(overall.total_landing_pages)}
                                        </span>
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                        <Truck className="h-3.5 w-3.5 text-violet-500" />
                                        <span>{bn ? 'পথে আছে' : "In Transit"}</span>
                                    </div>
                                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                                        {number((pipeline.handed_to_courier ?? 0) +
                                            (pipeline.in_transit ?? 0))}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>{bn ? 'ডেলিভারি সম্পন্ন' : "Delivered"}</span>
                                    </div>
                                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                                        {number(pipeline.delivered ?? 0)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Low Stock Alerts */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                                    <span>{bn ? 'কম স্টকের সতর্কতা' : "Low Stock Alerts"}</span>
                                </h2>
                                {!isFulfillmentOnly && (
                                    <Link
                                        href="/admin/products"
                                        className="text-xs font-semibold text-primary-600 hover:underline"
                                    >
                                        {bn ? 'ইনভেন্টরি' : "Inventory"}
                                    </Link>
                                )}
                            </div>
                            {lowStockAlerts.length === 0 ? (
                                <p className="text-xs text-slate-500 py-2">
                                    {bn ? 'সব সক্রিয় পণ্যের স্টক পর্যাপ্ত আছে।' : "All active products have healthy stock levels."}
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {lowStockAlerts.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-slate-800">
                                                    {item.product_title}
                                                </p>
                                                <p className="truncate text-[11px] text-slate-500">
                                                    {item.variant_name} • {item.sku}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                                                    item.stock_quantity === 0
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {item.stock_quantity === 0
                                                    ? (bn ? 'শেষ' : 'Out')
                                                    : `${number(item.stock_quantity)} ${bn ? 'বাকি' : 'left'}`}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* 4. Recent Orders + Top Selling Products */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Recent Orders */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden lg:col-span-8">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <h2 className="text-base font-bold text-slate-900">{bn ? 'সাম্প্রতিক অর্ডার' : "Recent Orders"}</h2>
                            <Link
                                href="/admin/orders"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
                            >
                                <span>{bn ? 'সব দেখুন' : "View all"}</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        {recentOrders.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-500">
                                {bn ? 'এখনো কোনো অর্ডার নেই। গ্রাহক অর্ডার করলে এখানে দেখা যাবে।' : "No orders yet. Once customers place orders, they will appear here."}
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3 font-semibold">{bn ? 'অর্ডার' : "Order"}</th>
                                            <th className="px-4 py-3 font-semibold">{bn ? 'গ্রাহক' : "Customer"}</th>
                                            <th className="px-4 py-3 font-semibold">{bn ? 'মোট' : "Total"}</th>
                                            <th className="px-4 py-3 font-semibold">{bn ? 'অবস্থা' : "Status"}</th>
                                            <th className="px-5 py-3 font-semibold text-right">
                                                {bn ? 'সময়' : "Time"}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {recentOrders.map((order) => {
                                            const meta =
                                                STATUS_META[order.status] || STATUS_META.pending;
                                            return (
                                                <tr
                                                    key={order.id}
                                                    className="hover:bg-slate-50/70 transition-colors"
                                                >
                                                    <td className="px-5 py-3 font-bold text-slate-900 whitespace-nowrap">
                                                        <Link
                                                            href={`/admin/orders?search=${encodeURIComponent(order.order_number)}`}
                                                            className="hover:text-primary-600"
                                                        >
                                                            {order.order_number}
                                                        </Link>
                                                        <span className="block text-[10px] font-normal text-slate-400">
                                                            {number(order.items_count)}{' '}
                                                            {bn ? 'টি পণ্য' : order.items_count === 1 ? 'item' : 'items'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="font-semibold text-slate-800 block">
                                                            {order.customer_name}
                                                        </span>
                                                        <span className="text-[11px] text-slate-500">
                                                            {order.customer_phone}
                                                            {order.district
                                                                ? ` • ${order.district}`
                                                                : ''}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                                                        {formatBdt(order.total)}
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.pillClass}`}
                                                        >
                                                            <span
                                                                className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                                                            />
                                                            {bn ? (BN_STATUS[order.status] ?? meta.label) : meta.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-3 text-right text-[11px] text-slate-500 whitespace-nowrap">
                                                        {bn && order.created_at_local ? formatCalendar(order.created_at_local, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : order.created_at_human}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Top Selling Products */}
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-4">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-base font-bold text-slate-900">
                                {bn ? 'সবচেয়ে বেশি বিক্রি হওয়া পণ্য' : "Top Selling Products"}
                            </h2>
                            {!isFulfillmentOnly && (
                                <Link
                                    href="/admin/products"
                                    className="text-xs font-semibold text-primary-600 hover:underline"
                                >
                                    {bn ? 'সব' : "All"}
                                </Link>
                            )}
                        </div>

                        {topProducts.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">
                                {bn ? 'এখনো বিক্রির তথ্য নেই।' : "No sales data recorded yet."}
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {topProducts.map((prod, idx) => (
                                    <div
                                        key={`${prod.product_id ?? idx}-${prod.title}`}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-[11px] font-extrabold text-slate-700">
                                                #{number(idx + 1)}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-slate-900">
                                                    {prod.title}
                                                </p>
                                                <p className="text-[11px] text-slate-500">
                                                    {number(prod.units_sold)} {bn ? 'টি বিক্রি' : 'units sold'}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="shrink-0 text-xs font-extrabold text-emerald-700">
                                            {formatBdt(prod.revenue)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
