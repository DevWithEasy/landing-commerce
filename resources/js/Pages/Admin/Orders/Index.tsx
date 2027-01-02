import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    Ban,
    Check,
    CheckCircle2,
    ChevronRight,
    Clock,
    CreditCard,
    Download,
    ExternalLink,
    Eye,
    FileText,
    Filter,
    Globe,
    Layers,
    MapPin,
    MessageSquare,
    Package,
    Phone,
    Printer,
    RefreshCw,
    RotateCcw,
    Search,
    Shield,
    ShieldCheck,
    ShoppingBag,
    Trash2,
    Truck,
    User as UserIcon,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Badge } from '@/Shared/Badge';
import { Button } from '@/Shared/Button';
import { Card } from '@/Shared/Card';
import { Pagination } from '@/Shared/Pagination';
import type { Order, OrderIndexProps, OrderTimelineNode } from '@/types';

// Map status identifiers to human-readable names and styling
const STATUS_CONFIG: Record<
    string,
    { label: string; badgeVariant: 'warning' | 'info' | 'success' | 'danger' | 'neutral' }
> = {
    pending: { label: 'Pending', badgeVariant: 'warning' },
    confirmed: { label: 'Confirmed', badgeVariant: 'info' },
    processing: { label: 'Processing', badgeVariant: 'info' },
    handed_to_courier: { label: 'Handed to Courier', badgeVariant: 'info' },
    in_transit: { label: 'In Transit', badgeVariant: 'info' },
    delivered: { label: 'Delivered', badgeVariant: 'success' },
    returned: { label: 'Returned', badgeVariant: 'danger' },
    cancelled: { label: 'Cancelled', badgeVariant: 'danger' },
    spam: { label: 'Spam', badgeVariant: 'neutral' },
};

const BN_STATUS: Record<string, string> = {
    pending: 'অপেক্ষমাণ', confirmed: 'নিশ্চিত', processing: 'প্রক্রিয়াধীন',
    handed_to_courier: 'কুরিয়ারে হস্তান্তর', in_transit: 'পথে আছে', delivered: 'ডেলিভারি সম্পন্ন',
    returned: 'ফেরত', cancelled: 'বাতিল', spam: 'স্প্যাম',
};
const BN_PAYMENT_STATUS: Record<string, string> = {
    paid: 'পরিশোধিত', unpaid: 'অপরিশোধিত', pending_verification: 'যাচাই অপেক্ষমাণ',
};

const ALL_STATUS_KEYS = [
    'pending',
    'confirmed',
    'processing',
    'handed_to_courier',
    'in_transit',
    'delivered',
    'returned',
    'cancelled',
    'spam',
];

export default function Index({
    orders,
    openOrder,
    filters,
    statusCounts,
    allowedTransitions,
    permissions,
    courierConfig,
    smsConfig,
}: OrderIndexProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN');
    const statusLabel = (key: string) => (bn && BN_STATUS[key]) || STATUS_CONFIG[key]?.label || key;
    const [search, setSearch] = useState(filters.search || '');
    const [currentStatus, setCurrentStatus] = useState(filters.status || 'all');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    // Bulk selection state
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkModalOpen, setBulkModalOpen] = useState(false);
    const [bulkTargetStatus, setBulkTargetStatus] = useState('confirmed');
    const [bulkComment, setBulkComment] = useState('');
    const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);

    // Order delete confirmation state
    const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
    const [singleDeleteOrder, setSingleDeleteOrder] = useState<Order | null>(null);
    const [isDeletingOrders, setIsDeletingOrders] = useState(false);

    // Order detail drawer state
    const [detailOrder, setDetailOrder] = useState<Order | null>(null);
    const [timeline, setTimeline] = useState<OrderTimelineNode[]>([]);
    const [loadingTimeline, setLoadingTimeline] = useState(false);

    // Single order transition modal/drawer state
    const [targetTransitionStatus, setTargetTransitionStatus] = useState<string | null>(null);
    const [transitionComment, setTransitionComment] = useState('');
    const [isTransitioning, setIsTransitioning] = useState(false);

    // Courier dispatch & live tracking state
    const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
    const [selectedCourierDriver, setSelectedCourierDriver] = useState(
        courierConfig?.default || 'mock'
    );
    const [dispatchRecipientName, setDispatchRecipientName] = useState('');
    const [dispatchRecipientPhone, setDispatchRecipientPhone] = useState('');
    const [dispatchRecipientAddress, setDispatchRecipientAddress] = useState('');
    const [dispatchCodAmount, setDispatchCodAmount] = useState<string | number>('');
    const [dispatchNote, setDispatchNote] = useState('');
    const [dispatchWeight, setDispatchWeight] = useState<string | number>('0.5');
    const [isDispatching, setIsDispatching] = useState(false);
    const [dispatchError, setDispatchError] = useState<{ message?: string } | null>(null);
    const [isTrackingLoading, setIsTrackingLoading] = useState(false);
    const [trackingFeedback, setTrackingFeedback] = useState<{
        status: string;
        message?: string;
        rawStatus?: string;
    } | null>(null);

    // SMS notification state
    const [smsModalOpen, setSmsModalOpen] = useState(false);
    const [selectedSmsDriver, setSelectedSmsDriver] = useState(smsConfig?.default || 'mock');
    const [selectedSmsTemplate, setSelectedSmsTemplate] = useState('order_confirmed');
    const [smsCustomMessage, setSmsCustomMessage] = useState('');
    const [isSmsSending, setIsSmsSending] = useState(false);
    const [smsError, setSmsError] = useState<{ message?: string } | null>(null);
    const [fraudOverrides, setFraudOverrides] = useState<
        Record<number, { is_phone_blocked?: boolean; is_ip_blocked?: boolean }>
    >({});
    const [fraudBlockingKey, setFraudBlockingKey] = useState<string | null>(null);
    const [fraudFeedback, setFraudFeedback] = useState<{
        type: 'success' | 'error';
        message: string;
    } | null>(null);
    const detailRequestId = useRef(0);
    const detailDialog = useAdminDialogFocus(detailOrder !== null, () => closeOrderDetail());
    const dispatchDialog = useAdminDialogFocus(dispatchModalOpen && detailOrder !== null, () => { if (!isDispatching) setDispatchModalOpen(false); });
    const smsDialog = useAdminDialogFocus(smsModalOpen && detailOrder !== null, () => { if (!isSmsSending) setSmsModalOpen(false); });
    const bulkDialog = useAdminDialogFocus(bulkModalOpen, () => { if (!isBulkSubmitting) setBulkModalOpen(false); });
    const deleteDialog = useAdminDialogFocus(bulkDeleteModalOpen || singleDeleteOrder !== null, () => { if (!isDeletingOrders) { setBulkDeleteModalOpen(false); setSingleDeleteOrder(null); } });

    // Sync search and filter changes
    const applyFilters = (statusOverride?: string) => {
        const nextStatus = statusOverride !== undefined ? statusOverride : currentStatus;
        router.get(
            '/admin/orders',
            {
                search: search || undefined,
                status: nextStatus !== 'all' ? nextStatus : undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    const handleFilterSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleStatusTabClick = (statusKey: string) => {
        setCurrentStatus(statusKey);
        applyFilters(statusKey);
    };

    const handleResetFilters = () => {
        setSearch('');
        setCurrentStatus('all');
        setDateFrom('');
        setDateTo('');
        router.get('/admin/orders', {}, { preserveState: true, preserveScroll: true });
    };

    // Selection handlers
    const allVisibleSelected =
        orders.data.length > 0 && orders.data.every((o) => selectedIds.includes(o.id));

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(orders.data.map((o) => o.id));
        }
    };

    const toggleSelectRow = (id: number) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    // Open detail drawer and load audit trail timeline
    const openOrderDetail = (order: Order) => {
        const requestId = ++detailRequestId.current;
        setDetailOrder(order);
        setTimeline([]);
        setTargetTransitionStatus(null);
        setTransitionComment('');
        setLoadingTimeline(true);

        // Prepopulate courier fields
        setSelectedCourierDriver(order.courier_name || courierConfig?.default || 'mock');
        setDispatchRecipientName(order.customer_name);
        setDispatchRecipientPhone(order.customer_phone);
        const destination = order.upazila
            ? `${order.delivery_address}, ${order.upazila}, ${order.district}`
            : `${order.delivery_address}, ${order.district}`;
        setDispatchRecipientAddress(destination);
        setDispatchCodAmount(order.payment_status === 'paid' ? 0 : order.total);
        setDispatchNote(order.notes || '');
        setDispatchWeight('0.5');
        setDispatchError(null);
        setTrackingFeedback(null);
        setSmsModalOpen(false);
        setSmsError(null);
        setSelectedSmsDriver(smsConfig?.default || 'mock');
        setSelectedSmsTemplate(
            order.status === 'handed_to_courier' || order.status === 'in_transit'
                ? 'out_for_delivery'
                : order.status === 'pending'
                  ? 'order_placed'
                  : 'order_confirmed'
        );
        setSmsCustomMessage('');

        fetch(`/admin/orders/${order.id}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
        })
            .then((res) => res.json())
            .then((data: { order: Order; timeline: OrderTimelineNode[] }) => {
                if (requestId !== detailRequestId.current) return;
                setDetailOrder(data.order);
                setTimeline(data.timeline || []);
            })
            .catch(() => {
                // If fetch fails, keep current order data
            })
            .finally(() => {
                if (requestId === detailRequestId.current) setLoadingTimeline(false);
            });
    };

    useEffect(() => {
        if (openOrder) openOrderDetail(openOrder);
        // Only when the page loads: later prop updates must not reopen a closed drawer.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Close detail drawer
    const closeOrderDetail = () => {
        detailRequestId.current += 1;
        setDetailOrder(null);
        setTimeline([]);
        setTargetTransitionStatus(null);
        setDispatchModalOpen(false);
        setDispatchError(null);
        setTrackingFeedback(null);
        setSmsModalOpen(false);
        setSmsError(null);
    };

    // Get live preview of the SMS text for the active order
    const getPreviewMessage = (templateKey: string, order: Order | null) => {
        if (!order) return '';
        if (templateKey === 'custom') return smsCustomMessage;
        const template = smsConfig?.templates?.[templateKey];
        if (!template) return '';
        return template
            .replace(/{customer_name}/g, order.customer_name)
            .replace(/{customer_phone}/g, order.customer_phone)
            .replace(/{order_number}/g, order.order_number)
            .replace(/{total}/g, String(order.total))
            .replace(/{subtotal}/g, String(order.subtotal))
            .replace(/{shipping_fee}/g, String(order.shipping_fee))
            .replace(/{courier_name}/g, order.courier_name || 'courier')
            .replace(/{tracking_id}/g, order.courier_tracking_id || 'N/A')
            .replace(/{tracking_url}/g, order.courier_tracking_url || '');
    };

    // Execute SMS notification dispatch
    const executeSendSms = (e: FormEvent) => {
        e.preventDefault();
        if (!detailOrder) return;
        setIsSmsSending(true);
        setSmsError(null);

        router.post(
            `/admin/orders/${detailOrder.id}/sms/send`,
            {
                driver: selectedSmsDriver,
                template: selectedSmsTemplate,
                message: selectedSmsTemplate === 'custom' ? smsCustomMessage : undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSmsSending(false);
                    setSmsModalOpen(false);
                    openOrderDetail(detailOrder);
                },
                onError: (errors) => {
                    setIsSmsSending(false);
                    setSmsError({ message: Object.values(errors).join(', ') || undefined });
                },
            }
        );
    };

    // Execute courier consignment booking
    const executeCourierDispatch = (e: FormEvent) => {
        e.preventDefault();
        if (!detailOrder) return;
        setIsDispatching(true);
        setDispatchError(null);

        router.post(
            `/admin/orders/${detailOrder.id}/courier/dispatch`,
            {
                driver: selectedCourierDriver,
                recipient_name: dispatchRecipientName,
                recipient_phone: dispatchRecipientPhone,
                recipient_address: dispatchRecipientAddress,
                cod_amount: dispatchCodAmount,
                note: dispatchNote || undefined,
                weight: dispatchWeight ? parseFloat(String(dispatchWeight)) : 0.5,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsDispatching(false);
                    setDispatchModalOpen(false);
                    openOrderDetail(detailOrder);
                },
                onError: (errors) => {
                    setIsDispatching(false);
                    setDispatchError({ message: Object.values(errors).join(', ') || undefined });
                },
            }
        );
    };

    // Execute live courier tracking lookup
    const executeCourierTrack = () => {
        if (!detailOrder || !detailOrder.courier_tracking_id) return;
        setIsTrackingLoading(true);
        setTrackingFeedback(null);

        router.post(
            `/admin/orders/${detailOrder.id}/courier/track`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsTrackingLoading(false);
                    openOrderDetail(detailOrder);
                },
                onError: (errors) => {
                    setIsTrackingLoading(false);
                    setTrackingFeedback({
                        status: 'error',
                        message: Object.values(errors).join(', ') || undefined,
                    });
                },
            }
        );
    };

    // Single order transition execution
    const executeSingleTransition = (toStatus: string) => {
        if (!detailOrder) return;
        setIsTransitioning(true);

        router.post(
            `/admin/orders/${detailOrder.id}/transition`,
            {
                status: toStatus,
                comment: transitionComment || undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsTransitioning(false);
                    setTargetTransitionStatus(null);
                    setTransitionComment('');
                    // Refresh order detail drawer
                    openOrderDetail(detailOrder);
                },
                onError: () => {
                    setIsTransitioning(false);
                },
            }
        );
    };

    // Record that payment was received, or undo it
    const [isPaymentUpdating, setIsPaymentUpdating] = useState(false);
    const updatePaymentStatus = (paymentStatus: 'paid' | 'unpaid') => {
        if (!detailOrder || isPaymentUpdating) return;
        setIsPaymentUpdating(true);
        router.post(
            `/admin/orders/${detailOrder.id}/payment-status`,
            { payment_status: paymentStatus },
            {
                preserveScroll: true,
                onSuccess: () => openOrderDetail({ ...detailOrder, payment_status: paymentStatus }),
                onFinish: () => setIsPaymentUpdating(false),
            }
        );
    };

    // Bulk transition execution
    const executeBulkTransition = (e: FormEvent) => {
        e.preventDefault();
        if (selectedIds.length === 0) return;

        setIsBulkSubmitting(true);
        router.post(
            '/admin/orders/bulk-transition',
            {
                order_ids: selectedIds,
                status: bulkTargetStatus,
                comment: bulkComment || undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsBulkSubmitting(false);
                    setBulkModalOpen(false);
                    setSelectedIds([]);
                    setBulkComment('');
                },
                onError: () => {
                    setIsBulkSubmitting(false);
                },
            }
        );
    };

    // Bulk delete selected orders execution
    const executeBulkDelete = () => {
        if (selectedIds.length === 0 || isDeletingOrders) return;

        const deletingIds = [...selectedIds];
        setIsDeletingOrders(true);
        router.post(
            '/admin/orders/bulk-delete',
            {
                order_ids: deletingIds,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsDeletingOrders(false);
                    setBulkDeleteModalOpen(false);
                    setSelectedIds([]);
                    if (detailOrder && deletingIds.includes(detailOrder.id)) {
                        closeOrderDetail();
                    }
                },
                onError: () => {
                    setIsDeletingOrders(false);
                },
            }
        );
    };

    // Single order delete execution
    const executeSingleDelete = () => {
        if (!singleDeleteOrder || isDeletingOrders) return;

        const targetId = singleDeleteOrder.id;
        setIsDeletingOrders(true);
        router.delete(`/admin/orders/${targetId}`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeletingOrders(false);
                setSingleDeleteOrder(null);
                setSelectedIds((prev) => prev.filter((id) => id !== targetId));
                if (detailOrder && detailOrder.id === targetId) {
                    closeOrderDetail();
                }
            },
            onError: () => {
                setIsDeletingOrders(false);
            },
        });
    };

    // Format currency to BDT
    const formatMoney = (amount: string | number | null | undefined): string => {
        const value = amount === null || amount === undefined || amount === '' ? 0 : typeof amount === 'number' ? amount : parseFloat(amount);
        const num = Number.isNaN(value) ? 0 : value;
        return bn ? `৳${num.toLocaleString('bn-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })}` : `৳${num.toFixed(2)}`;
    };

    // Build CSV export URL preserving current filters
    const csvExportUrl = (() => {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (currentStatus && currentStatus !== 'all') params.append('status', currentStatus);
        if (dateFrom) params.append('date_from', dateFrom);
        if (dateTo) params.append('date_to', dateTo);
        const query = params.toString();
        return `/admin/orders/export${query ? `?${query}` : ''}`;
    })();

    // Allowed transitions for currently viewed detail order
    const currentAllowedTransitions = detailOrder
        ? allowedTransitions[detailOrder.status] || []
        : [];

    const resolvePhoneBlocked = (order: Order): boolean =>
        fraudOverrides[order.id]?.is_phone_blocked ?? Boolean(order.is_phone_blocked);

    const resolveIpBlocked = (order: Order): boolean =>
        fraudOverrides[order.id]?.is_ip_blocked ?? Boolean(order.is_ip_blocked);

    const handleToggleFraudBlock = async (order: Order, target: 'phone' | 'ip') => {
        const key = `${order.id}:${target}`;
        setFraudBlockingKey(key);
        setFraudFeedback(null);

        try {
            const csrfToken =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
                '';

            const response = await fetch(`/admin/orders/${order.id}/fraud/${target}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({}),
            });

            const payload = (await response.json()) as {
                success?: boolean;
                message?: string;
                is_phone_blocked?: boolean;
                is_ip_blocked?: boolean;
            };

            if (!response.ok || !payload.success) {
                setFraudFeedback({
                    type: 'error',
                    message:
                        payload.message ||
                        (bn ? 'ব্লক আপডেট করা যায়নি।' : 'Could not update fraud block status.'),
                });
                return;
            }

            setFraudOverrides((prev) => {
                const next = { ...prev };
                orders.data.forEach((row) => {
                    if (target === 'phone' && row.customer_phone === order.customer_phone) {
                        next[row.id] = {
                            ...next[row.id],
                            is_phone_blocked: payload.is_phone_blocked,
                        };
                    }
                    if (target === 'ip' && order.ip_address && row.ip_address === order.ip_address) {
                        next[row.id] = {
                            ...next[row.id],
                            is_ip_blocked: payload.is_ip_blocked,
                        };
                    }
                });
                next[order.id] = {
                    ...next[order.id],
                    ...(target === 'phone' ? { is_phone_blocked: payload.is_phone_blocked } : {}),
                    ...(target === 'ip' ? { is_ip_blocked: payload.is_ip_blocked } : {}),
                };
                return next;
            });

            setDetailOrder((prev) => {
                if (!prev || prev.id !== order.id) return prev;
                return {
                    ...prev,
                    ...(target === 'phone' ? { is_phone_blocked: payload.is_phone_blocked } : {}),
                    ...(target === 'ip' ? { is_ip_blocked: payload.is_ip_blocked } : {}),
                };
            });

            setFraudFeedback({
                type: 'success',
                message:
                    payload.message ||
                    (bn ? 'ফ্রড শিল্ড স্ট্যাটাস আপডেট হয়েছে।' : 'Fraud block status updated.'),
            });

            router.reload({
                only: ['orders'],
            });
        } catch {
            setFraudFeedback({
                type: 'error',
                message: bn
                    ? 'নেটওয়ার্ক ত্রুটি, আবার চেষ্টা করুন।'
                    : 'Network error while updating block list.',
            });
        } finally {
            setFraudBlockingKey(null);
        }
    };

    return (
        <AdminLayout
            title={bn ? "অর্ডার ও ডেলিভারি ব্যবস্থাপনা" : "Orders & Fulfillment"}
            subtitle={bn ? "সারা বাংলাদেশের ক্যাশ অন ডেলিভারি অর্ডার প্রস্তুত, প্রেরণ ও ট্র্যাক করুন।" : "Process, pack, track, and dispatch Cash on Delivery orders across Bangladesh's 64 districts."}
            actions={
                <div className="flex items-center space-x-2">
                    <a
                        href={csvExportUrl}
                        className="inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-primary-500 px-3.5 py-2 text-sm shadow-sm"
                    >
                        <Download className="w-4 h-4 mr-1.5 text-gray-500" />
                        {bn ? "CSV ডাউনলোড" : "Export to CSV"}
                    </a>
                </div>
            }
        >
            <Head title={bn ? "অর্ডার ও ডেলিভারি - অ্যাডমিন" : "Orders & Fulfillment - Admin"} />

            {fraudFeedback && (
                <div
                    role="status"
                    className={`mb-4 rounded-xl border px-4 py-3 text-xs flex items-center justify-between ${
                        fraudFeedback.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                >
                    <div className="flex items-center gap-2">
                        {fraudFeedback.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span className="font-medium">{fraudFeedback.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFraudFeedback(null)}
                        className="p-1 opacity-70 hover:opacity-100"
                        aria-label={bn ? 'বার্তা বন্ধ করুন' : 'Dismiss'}
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Status Tabs Navigation */}
            <div className="border-b border-gray-200 mb-6 overflow-x-auto">
                <nav className="flex space-x-2 min-w-max pb-2">
                    <button
                        type="button"
                        onClick={() => handleStatusTabClick('all')}
                        aria-pressed={currentStatus === 'all'}
                        className={`px-3 py-2 text-xs font-medium rounded-lg transition-all flex items-center space-x-1.5 ${
                            currentStatus === 'all'
                                ? 'bg-primary-50 text-primary-700 font-semibold ring-1 ring-primary-200'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                    >
                        <span>{bn ? "সব অর্ডার" : "All Orders"}</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                currentStatus === 'all'
                                    ? 'bg-primary-200 text-primary-800'
                                    : 'bg-gray-200 text-gray-700'
                            }`}
                        >
                            {number(statusCounts.all ?? 0)}
                        </span>
                    </button>

                    {ALL_STATUS_KEYS.map((key) => {
                        const count = statusCounts[key] ?? 0;
                        const isActive = currentStatus === key;

                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => handleStatusTabClick(key)}
                                aria-pressed={isActive}
                                className={`px-3 py-2 text-xs font-medium rounded-lg transition-all flex items-center space-x-1.5 ${
                                    isActive
                                        ? 'bg-primary-50 text-primary-700 font-semibold ring-1 ring-primary-200'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                                }`}
                            >
                                <span>{statusLabel(key)}</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                        isActive
                                            ? 'bg-primary-200 text-primary-800'
                                            : 'bg-gray-200 text-gray-700'
                                    }`}
                                >
                                    {number(count)}
                                </span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* Filter Card */}
            <Card padding="sm" className="mb-6">
                <form
                    onSubmit={handleFilterSubmit}
                    className="flex flex-col md:flex-row gap-3 items-end"
                >
                    {/* Search Field */}
                    <div className="flex-1 w-full">
                        <label
                            htmlFor="order-search"
                            className="block text-xs font-medium text-gray-700 mb-1"
                        >
                            {bn ? "অর্ডার খুঁজুন" : "Search Orders"}
                        </label>
                        <div className="relative">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                            <input
                                id="order-search"
                                type="text"
                                placeholder={bn ? "অর্ডার নং, গ্রাহকের নাম বা ফোন নম্বর..." : "Order #, customer name, phone number..."}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                    </div>

                    {/* Date From */}
                    <div className="w-full md:w-40">
                        <label
                            htmlFor="date-from"
                            className="block text-xs font-medium text-gray-700 mb-1"
                        >
                            {bn ? "শুরু তারিখ" : "Date From"}
                        </label>
                        <input
                            id="date-from"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                        />
                    </div>

                    {/* Date To */}
                    <div className="w-full md:w-40">
                        <label
                            htmlFor="date-to"
                            className="block text-xs font-medium text-gray-700 mb-1"
                        >
                            {bn ? "শেষ তারিখ" : "Date To"}
                        </label>
                        <input
                            id="date-to"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                        />
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center space-x-2 w-full md:w-auto">
                        <Button type="submit" variant="primary" size="md">
                            <Filter className="w-3.5 h-3.5 mr-1" />
                            {bn ? "ফিল্টার" : "Filter"}
                        </Button>
                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={handleResetFilters}
                            title={bn ? "সব ফিল্টার রিসেট করুন" : "Reset all filters"}
                        >
                            <RotateCcw className="w-3.5 h-3.5 mr-1" />
                            {bn ? "রিসেট" : "Reset"}
                        </Button>
                    </div>
                </form>
            </Card>

            {/* Bulk Actions Floating Bar */}
            {selectedIds.length > 0 && (
                <div className="mb-4 p-3 bg-slate-900 text-white rounded-xl shadow-md flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex items-center space-x-3 text-sm">
                        <span className="font-semibold px-2 py-0.5 bg-primary-600 rounded text-xs">
                            {number(selectedIds.length)}
                        </span>
                        <span>{bn ? "টি অর্ডার নির্বাচিত" : "order(s) selected"}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="sm" onClick={() => setBulkModalOpen(true)}>
                            {bn ? "অবস্থা পরিবর্তন..." : "Update Status..."}
                        </Button>
                        {permissions.delete && <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setBulkDeleteModalOpen(true)}
                        >
                            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                            {bn ? "নির্বাচিত অর্ডার মুছুন" : "Delete Selected"}
                        </Button>}
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedIds([])}
                            className="!bg-slate-800 !text-slate-200 hover:!bg-slate-700"
                        >
                            {bn ? "সব নির্বাচন সরান" : "Deselect All"}
                        </Button>
                    </div>
                </div>
            )}

            {/* Orders Data Table */}
            <Card padding="none" className="overflow-hidden mb-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600 divide-y divide-gray-200">
                        <thead className="bg-gray-50 text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            <tr>
                                <th scope="col" className="px-4 py-3.5 w-10">
                                    <input
                                        type="checkbox"
                                        checked={allVisibleSelected}
                                        onChange={toggleSelectAll}
                                        aria-label={bn ? "এই পৃষ্ঠার সব অর্ডার বাছুন" : "Select all orders on this page"}
                                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                                    />
                                </th>
                                <th scope="col" className="px-4 py-3.5">
                                    {bn ? "অর্ডার নং / তারিখ" : "Order # / Date"}
                                </th>
                                <th scope="col" className="px-4 py-3.5">
                                    {bn ? "গ্রাহক ও ঠিকানা" : "Customer & Location"}
                                </th>
                                <th scope="col" className="px-4 py-3.5">
                                    {bn ? "পণ্যের সারসংক্ষেপ" : "Items Summary"}
                                </th>
                                <th scope="col" className="px-4 py-3.5">
                                    {bn ? "সর্বমোট প্রদেয়" : "Payable Total"}
                                </th>
                                <th scope="col" className="px-4 py-3.5">
                                    {bn ? "অর্ডারের অবস্থা" : "Pipeline Status"}
                                </th>
                                <th scope="col" className="px-4 py-3.5 text-right">
                                    {bn ? "করণীয়" : "Actions"}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                            {orders.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-12 text-center text-gray-500"
                                    >
                                        <ShoppingBag className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                                        <p className="font-medium text-gray-700">{bn ? "কোনো অর্ডার পাওয়া যায়নি" : "No orders found"}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {bn ? "সার্চ বা স্ট্যাটাস ফিল্টার পরিবর্তন করে চেষ্টা করুন।" : "Try adjusting your search criteria or status filter."}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                orders.data.map((order) => {
                                    const isSelected = selectedIds.includes(order.id);
                                    const statusMeta = STATUS_CONFIG[order.status] || {
                                        label: order.status,
                                        badgeVariant: 'neutral',
                                    };

                                    return (
                                        <tr
                                            key={order.id}
                                            className={`hover:bg-slate-50 transition-colors ${
                                                isSelected ? 'bg-primary-50/40' : ''
                                            }`}
                                        >
                                            {/* Checkbox */}
                                            <td className="px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => toggleSelectRow(order.id)}
                                                    aria-label={`${bn ? 'অর্ডার বাছুন' : 'Select order'} ${order.order_number}`}
                                                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                                                />
                                            </td>

                                            {/* Order Number & Date */}
                                            <td className="px-4 py-3.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openOrderDetail(order)}
                                                    className="font-mono font-semibold text-primary-600 hover:text-primary-800 hover:underline block text-left"
                                                >
                                                    {order.order_number}
                                                </button>
                                                <div className="text-[11px] text-gray-400 flex items-center mt-0.5">
                                                    <Clock className="w-3 h-3 mr-1 inline" />
                                                    {formatAdminDate(
                                                        order.created_at, bn ? 'bn-BD' : 'en-GB',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        }, true
                                                    )}
                                                </div>
                                                {order.courier_tracking_id && (
                                                    <div className="mt-1 flex items-center text-[10px] text-primary-700 bg-primary-50 px-1.5 py-0.5 rounded border border-primary-200 w-fit">
                                                        <Truck className="w-2.5 h-2.5 mr-1 text-primary-600" />
                                                        <span className="font-semibold uppercase mr-1">
                                                            {order.courier_name || (bn ? 'কুরিয়ার' : 'Courier')}:
                                                        </span>
                                                        {order.courier_tracking_url ? (
                                                            <a
                                                                href={order.courier_tracking_url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="underline hover:text-primary-900"
                                                            >
                                                                {order.courier_tracking_id}
                                                            </a>
                                                        ) : (
                                                            <span>{order.courier_tracking_id}</span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Customer & Location */}
                                            <td className="px-4 py-3.5">
                                                {(() => {
                                                    const phoneBlocked = resolvePhoneBlocked(order);
                                                    const ipBlocked = resolveIpBlocked(order);
                                                    const phoneBusy = fraudBlockingKey === `${order.id}:phone`;
                                                    const ipBusy = fraudBlockingKey === `${order.id}:ip`;

                                                    return (
                                                        <>
                                                            <div className="font-medium text-gray-900">
                                                                {order.customer_name}
                                                            </div>
                                                            <div className="text-xs text-gray-500 flex items-center flex-wrap gap-1.5 mt-0.5">
                                                                <span className="inline-flex items-center">
                                                                    <Phone className="w-3 h-3 mr-1 text-gray-400" />
                                                                    <a
                                                                        href={`tel:${order.customer_phone}`}
                                                                        className="hover:underline font-mono"
                                                                    >
                                                                        {order.customer_phone}
                                                                    </a>
                                                                </span>
                                                                {phoneBlocked && (
                                                                    <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-100 text-rose-700">
                                                                        {bn ? 'ব্লকড' : 'Blocked'}
                                                                    </span>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    disabled={phoneBusy}
                                                                    onClick={() => void handleToggleFraudBlock(order, 'phone')}
                                                                    title={
                                                                        phoneBlocked
                                                                            ? bn
                                                                                ? 'ফোন আনব্লক করুন'
                                                                                : 'Unblock Phone'
                                                                            : bn
                                                                              ? 'ফোন ব্লক করুন'
                                                                              : 'Block Phone'
                                                                    }
                                                                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                                                                        phoneBlocked
                                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                                            : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                                    }`}
                                                                >
                                                                    {phoneBlocked ? (
                                                                        <>
                                                                            <ShieldCheck className="w-2.5 h-2.5" />
                                                                            <span>{bn ? 'আনব্লক' : 'Unblock'}</span>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <Ban className="w-2.5 h-2.5" />
                                                                            <span>{bn ? 'ব্লক ফোন' : 'Block Phone'}</span>
                                                                        </>
                                                                    )}
                                                                </button>
                                                            </div>
                                                            <div className="text-[11px] text-gray-400 flex items-center mt-0.5">
                                                                <MapPin className="w-3 h-3 mr-1 text-gray-400" />
                                                                {order.upazila ? `${order.upazila}, ` : ''}
                                                                {order.district}
                                                            </div>
                                                            {order.ip_address && (
                                                                <div className="text-[11px] text-gray-400 flex items-center flex-wrap gap-1.5 mt-0.5">
                                                                    <span className="inline-flex items-center font-mono">
                                                                        <Globe className="w-3 h-3 mr-1 text-gray-400" />
                                                                        {order.ip_address}
                                                                    </span>
                                                                    {ipBlocked && (
                                                                        <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-100 text-rose-700">
                                                                            {bn ? 'ব্লকড' : 'Blocked'}
                                                                        </span>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        disabled={ipBusy}
                                                                        onClick={() => void handleToggleFraudBlock(order, 'ip')}
                                                                        title={
                                                                            ipBlocked
                                                                                ? bn
                                                                                    ? 'IP আনব্লক করুন'
                                                                                    : 'Unblock IP'
                                                                                : bn
                                                                                  ? 'IP ব্লক করুন'
                                                                                  : 'Block IP'
                                                                        }
                                                                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                                                                            ipBlocked
                                                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                                                : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                                        }`}
                                                                    >
                                                                        {ipBlocked ? (
                                                                            <>
                                                                                <ShieldCheck className="w-2.5 h-2.5" />
                                                                                <span>{bn ? 'আনব্লক IP' : 'Unblock IP'}</span>
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <Ban className="w-2.5 h-2.5" />
                                                                                <span>{bn ? 'ব্লক IP' : 'Block IP'}</span>
                                                                            </>
                                                                        )}
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                            </td>

                                            {/* Items Summary */}
                                            <td className="px-4 py-3.5 max-w-xs">
                                                <div className="space-y-0.5">
                                                    {order.items && order.items.length > 0 ? (
                                                        order.items.slice(0, 2).map((item) => (
                                                            <div
                                                                key={item.id}
                                                                className="text-xs text-gray-800 truncate"
                                                                title={`${number(item.quantity)}x ${item.product_title}${item.variant_name ? ` (${item.variant_name})` : ''}`}
                                                            >
                                                                <span className="font-semibold text-gray-600">
                                                                    {number(item.quantity)}x
                                                                </span>{' '}
                                                                {item.product_title}
                                                                {item.variant_name && (
                                                                    <span className="text-gray-400 text-[10px] ml-1">
                                                                        ({item.variant_name})
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))
                                                    ) : (
                                                        <span className="text-xs text-gray-400">
                                                            {bn ? "কোনো পণ্য নেই" : "No items"}
                                                        </span>
                                                    )}
                                                    {order.items && order.items.length > 2 && (
                                                        <div className="text-[10px] text-primary-600 font-medium">
                                                            +{number(order.items.length - 2)} {bn ? 'টি আরও পণ্য' : 'more item(s)'}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Payable Total */}
                                            <td className="px-4 py-3.5">
                                                <div className="font-bold text-gray-900">
                                                    {formatMoney(order.total)}
                                                </div>
                                                <div className="text-[11px] text-gray-500 uppercase tracking-wider flex items-center gap-1.5 mt-0.5">
                                                    <span>{order.payment_method}</span>
                                                    <span
                                                        className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                                            order.payment_status === 'paid'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : order.payment_status === 'pending_verification'
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {bn ? (BN_PAYMENT_STATUS[order.payment_status || 'unpaid'] || order.payment_status) : (order.payment_status || 'unpaid')}
                                                    </span>
                                                </div>
                                                {order.shipping_method_name && (
                                                    <div className="text-[10px] text-slate-400 truncate max-w-[140px] mt-0.5" title={order.shipping_method_name}>
                                                        {order.shipping_method_name}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Pipeline Status */}
                                            <td className="px-4 py-3.5">
                                                <Badge variant={statusMeta.badgeVariant} size="sm">
                                                    {statusLabel(order.status)}
                                                </Badge>
                                            </td>

                                            {/* Actions */}
                                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center space-x-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openOrderDetail(order)}
                                                        className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title={bn ? "অর্ডারের বিস্তারিত ও ইতিহাস দেখুন" : "View Order Details & Audit Trail"}
                                                        aria-label={`${bn ? "অর্ডারের বিস্তারিত ও ইতিহাস দেখুন" : "View Order Details & Audit Trail"}: ${order.order_number}`}
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <a
                                                        href={`/admin/orders/${order.id}/invoice?type=thermal`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title={bn ? "৮০ মিমি থার্মাল স্লিপ প্রিন্ট করুন" : "Print 80mm Thermal Slip"}
                                                        aria-label={`${bn ? "৮০ মিমি থার্মাল স্লিপ প্রিন্ট করুন" : "Print 80mm Thermal Slip"}: ${order.order_number}`}
                                                    >
                                                        <Printer className="w-4 h-4" />
                                                    </a>
                                                    <a
                                                        href={`/admin/orders/${order.id}/invoice?type=a4`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title={bn ? "A4 প্যাকিং স্লিপ প্রিন্ট করুন" : "Print A4 Packing Slip"}
                                                        aria-label={`${bn ? "A4 প্যাকিং স্লিপ প্রিন্ট করুন" : "Print A4 Packing Slip"}: ${order.order_number}`}
                                                    >
                                                        <FileText className="w-4 h-4" />
                                                    </a>
                                                    {permissions.delete && <button
                                                        type="button"
                                                        onClick={() => setSingleDeleteOrder(order)}
                                                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                                                        title={bn ? "অর্ডার মুছুন" : "Delete Order"}
                                                        aria-label={`${bn ? "অর্ডার মুছুন" : "Delete Order"}: ${order.order_number}`}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>}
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
                {orders.total > orders.per_page && (
                    <div className="px-4 py-3 border-t border-gray-200">
                        <Pagination
                            language={language}
                            resultLabel={bn ? 'টি অর্ডার' : 'orders'}
                            links={orders.links}
                            from={orders.from}
                            to={orders.to}
                            total={orders.total}
                        />
                    </div>
                )}
            </Card>

            {/* ORDER DETAIL DRAWER / MODAL */}
            {detailOrder && (
                <div className="fixed inset-0 z-50 overflow-hidden">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                        onClick={closeOrderDetail}
                    />

                    {/* Drawer panel */}
                    <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
                        <div ref={detailDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col">
                            {/* Drawer Header */}
                            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                                <div>
                                    <div className="flex items-center space-x-2.5">
                                        <h2 id="order-detail-title" className="text-lg font-bold font-mono">
                                            {detailOrder.order_number}
                                        </h2>
                                        <Badge
                                            variant={
                                                STATUS_CONFIG[detailOrder.status]?.badgeVariant ||
                                                'neutral'
                                            }
                                            size="sm"
                                        >
                                            {statusLabel(detailOrder.status)}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        {bn ? 'অর্ডারের তারিখ' : 'Placed on'}{' '}
                                        {formatAdminDate(detailOrder.created_at, bn ? 'bn-BD' : 'en-GB')}
                                    </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <a
                                        href={`/admin/orders/${detailOrder.id}/invoice?type=thermal`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                        title={bn ? "৮০ মিমি স্লিপ প্রিন্ট করুন" : "Print 80mm POS Slip"}
                                        aria-label={bn ? "৮০ মিমি স্লিপ প্রিন্ট করুন" : "Print 80mm POS Slip"}
                                    >
                                        <Printer className="w-4 h-4" />
                                    </a>
                                    <a
                                        href={`/admin/orders/${detailOrder.id}/invoice?type=a4`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                        title={bn ? "A4 প্যাকিং স্লিপ প্রিন্ট করুন" : "Print A4 Packing Slip"}
                                        aria-label={bn ? "A4 প্যাকিং স্লিপ প্রিন্ট করুন" : "Print A4 Packing Slip"}
                                    >
                                        <FileText className="w-4 h-4" />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setSmsModalOpen(true)}
                                        className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                        title={bn ? "গ্রাহককে SMS পাঠান" : "Send Customer SMS Notification"}
                                        aria-label={bn ? "গ্রাহককে SMS পাঠান" : "Send Customer SMS Notification"}
                                    >
                                        <MessageSquare className="w-4 h-4" />
                                    </button>
                                    {permissions.delete && <button
                                        type="button"
                                        onClick={() => setSingleDeleteOrder(detailOrder)}
                                        className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-950/60 rounded-lg transition-colors"
                                        title={bn ? "অর্ডার মুছুন" : "Delete Order"}
                                        aria-label={bn ? "অর্ডার মুছুন" : "Delete Order"}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>}
                                    <button
                                        type="button"
                                        onClick={closeOrderDetail}
                                        aria-label={bn ? 'অর্ডারের বিস্তারিত বন্ধ করুন' : 'Close order details'}
                                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Drawer Content Scrollable Area */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                {/* Courier Consignment & Dispatch Action Card */}
                                <div className="p-4 bg-primary-50/70 border border-primary-200 rounded-xl space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-2.5">
                                            <span className="p-2 bg-primary-600 text-white rounded-lg shadow-xs">
                                                <Truck className="w-4 h-4" />
                                            </span>
                                            <div>
                                                <div className="text-xs font-bold text-primary-950 uppercase tracking-wide flex items-center gap-1.5">
                                                    <span>
                                                        {detailOrder.courier_name
                                                            ? `${detailOrder.courier_name.toUpperCase()} ${bn ? 'কুরিয়ার' : 'COURIER'}`
                                                            : (bn ? 'কুরিয়ারে প্রেরণ' : 'COURIER DISPATCH')}
                                                    </span>
                                                    {detailOrder.courier_tracking_id && (
                                                        <span className="inline-block px-1.5 py-0.2 text-[10px] bg-emerald-100 text-emerald-800 rounded font-semibold border border-emerald-300">
                                                            {bn ? "বুকিং সম্পন্ন" : "Booked"}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-primary-700">
                                                    {detailOrder.courier_tracking_id
                                                        ? `${bn ? 'ট্র্যাকিং আইডি' : 'Tracking ID'}: ${detailOrder.courier_tracking_id}`
                                                        : (bn ? 'কুরিয়ারে পার্সেল বুকিংয়ের জন্য প্রস্তুত' : 'Ready to book parcel consignment with local courier')}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-2">
                                            {detailOrder.courier_tracking_id ? (
                                                <>
                                                    {detailOrder.courier_tracking_url && (
                                                        <a
                                                            href={detailOrder.courier_tracking_url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-white border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors shadow-2xs"
                                                            title={bn ? "কুরিয়ার পোর্টালে ট্র্যাক করুন" : "Track on Courier Portal"}
                                                            aria-label={bn ? "কুরিয়ার পোর্টালে ট্র্যাক করুন" : "Track on Courier Portal"}
                                                        >
                                                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                                                            {bn ? "অনলাইনে ট্র্যাক করুন" : "Track Online"}
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={isTrackingLoading}
                                                        onClick={executeCourierTrack}
                                                        className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors shadow-2xs disabled:opacity-50"
                                                        title={bn ? "কুরিয়ারের বর্তমান অবস্থা আনুন" : "Sync live status from courier"}
                                                        aria-label={bn ? "কুরিয়ারের বর্তমান অবস্থা আনুন" : "Sync live status from courier"}
                                                    >
                                                        <RefreshCw
                                                            className={`w-3.5 h-3.5 mr-1 ${isTrackingLoading ? 'animate-spin' : ''}`}
                                                        />
                                                        {isTrackingLoading
                                                            ? (bn ? 'আপডেট হচ্ছে...' : 'Syncing...')
                                                            : (bn ? 'অবস্থা আপডেট করুন' : 'Sync Status')}
                                                    </button>
                                                </>
                                            ) : (
                                                <Button
                                                    type="button"
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => setDispatchModalOpen(true)}
                                                    className="bg-primary-600 hover:bg-primary-700 text-white shadow-xs"
                                                >
                                                    <Truck className="w-3.5 h-3.5 mr-1" />
                                                    {bn ? "কুরিয়ারে পাঠান" : "Send to Courier"}
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Tracking Feedback alert if present */}
                                    {trackingFeedback && (
                                        <div className="p-2.5 bg-white border border-primary-200 rounded-lg text-xs text-primary-900 flex items-start space-x-2">
                                            <AlertCircle className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-semibold">
                                                    {trackingFeedback.message || (bn ? 'কুরিয়ারের বর্তমান tracking তথ্য পাওয়া যায়নি।' : 'Failed to retrieve live courier tracking.')}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Re-dispatch link if already dispatched */}
                                    {detailOrder.courier_tracking_id && (
                                        <div className="pt-2 border-t border-primary-100 flex items-center justify-between text-[11px] text-primary-600">
                                            <span>{bn ? "পার্সেল বুকিং সম্পন্ন" : "Consignment details booked"}</span>
                                            <button
                                                type="button"
                                                onClick={() => setDispatchModalOpen(true)}
                                                className="underline hover:text-primary-800"
                                            >
                                                {bn ? "পুনরায় পাঠান বা কুরিয়ার পরিবর্তন করুন →" : "Re-dispatch or change courier →"}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Customer SMS Notification Bar */}
                                <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <span className="p-1.5 bg-emerald-600 text-white rounded-lg shadow-xs">
                                            <MessageSquare className="w-3.5 h-3.5" />
                                        </span>
                                        <div>
                                            <p className="text-xs font-bold text-emerald-950">
                                                {bn ? "গ্রাহককে SMS বিজ্ঞপ্তি" : "Customer SMS Notification"}
                                            </p>
                                            <p className="text-[11px] text-emerald-700">
                                                {bn ? 'গ্রাহকের ফোনে অর্ডারের অবস্থা পাঠান' : 'Dispatch status SMS directly to customer'} ({detailOrder.customer_phone})
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setSmsModalOpen(true)}
                                        className="bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100/60 shadow-2xs"
                                    >
                                        <MessageSquare className="w-3 h-3 mr-1 text-emerald-600" />
                                        {bn ? "SMS পাঠান" : "Send SMS"}
                                    </Button>
                                </div>

                                {/* Next Status Transition Action Bar */}
                                {currentAllowedTransitions.length > 0 && (
                                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                                        <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center">
                                            <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-primary-600" />
                                            {bn ? "অর্ডারের অবস্থা পরিবর্তন" : "Pipeline Transition Options"}
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {currentAllowedTransitions.map((nextStatus) => {
                                                const isSelectedForAction =
                                                    targetTransitionStatus === nextStatus;

                                                return (
                                                    <button
                                                        key={nextStatus}
                                                        type="button"
                                                        aria-pressed={isSelectedForAction}
                                                        onClick={() =>
                                                            setTargetTransitionStatus(
                                                                isSelectedForAction
                                                                    ? null
                                                                    : nextStatus
                                                            )
                                                        }
                                                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                                                            isSelectedForAction
                                                                ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                        }`}
                                                    >
                                                        {bn ? `${statusLabel(nextStatus)} করুন` : `Mark as ${statusLabel(nextStatus)}`}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Confirmation & Comment Box */}
                                        {targetTransitionStatus && (
                                            <div className="mt-3.5 pt-3.5 border-t border-slate-200">
                                                <label
                                                    htmlFor="transition-comment-input"
                                                    className="block text-xs font-medium text-gray-700 mb-1"
                                                >
                                                    {bn ? "অবস্থা পরিবর্তনের কারণ / নোট (ঐচ্ছিক)" : "Transition Reason / Fulfillment Note (Optional)"}
                                                </label>
                                                <input
                                                    id="transition-comment-input"
                                                    type="text"
                                                    placeholder={bn ? "যেমন: গ্রাহকের সঙ্গে ফোনে নিশ্চিত, পার্সেল কুরিয়ারে হস্তান্তর..." : "e.g. Phone confirmed with customer, parcel handed to Steadfast rider..."}
                                                    value={transitionComment}
                                                    onChange={(e) =>
                                                        setTransitionComment(e.target.value)
                                                    }
                                                    className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-lg mb-2 focus:ring-primary-500 focus:border-primary-500"
                                                />
                                                <div className="flex items-center justify-end space-x-2">
                                                    <Button
                                                        type="button"
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() =>
                                                            setTargetTransitionStatus(null)
                                                        }
                                                    >
                                                        {bn ? "বাতিল" : "Cancel"}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="primary"
                                                        size="sm"
                                                        disabled={isTransitioning}
                                                        onClick={() =>
                                                            executeSingleTransition(
                                                                targetTransitionStatus
                                                            )
                                                        }
                                                    >
                                                        {isTransitioning ? (
                                                            (bn ? 'আপডেট হচ্ছে...' : 'Updating...')
                                                        ) : (
                                                            <>
                                                                <Check className="w-3.5 h-3.5 mr-1" />
                                                                {bn ? "অবস্থা পরিবর্তন নিশ্চিত করুন" : "Confirm Status Change"}
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Customer & Delivery Snapshot */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5">
                                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center">
                                            <UserIcon className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                            {bn ? "গ্রাহকের তথ্য" : "Customer Information"}
                                        </div>
                                        <p className="font-semibold text-gray-900 text-sm">
                                            {detailOrder.customer_name}
                                        </p>
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                                <Phone className="w-3.5 h-3.5 text-gray-400" />
                                                <a
                                                    href={`tel:${detailOrder.customer_phone}`}
                                                    className="text-primary-600 hover:underline font-mono"
                                                >
                                                    {detailOrder.customer_phone}
                                                </a>
                                                {resolvePhoneBlocked(detailOrder) && (
                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-700">
                                                        {bn ? 'ব্লকড' : 'Blocked'}
                                                    </span>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                disabled={fraudBlockingKey === `${detailOrder.id}:phone`}
                                                onClick={() => void handleToggleFraudBlock(detailOrder, 'phone')}
                                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                                                    resolvePhoneBlocked(detailOrder)
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                        : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                }`}
                                            >
                                                {resolvePhoneBlocked(detailOrder) ? (
                                                    <>
                                                        <ShieldCheck className="w-3 h-3" />
                                                        <span>{bn ? 'ফোন আনব্লক করুন' : 'Unblock Phone'}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Ban className="w-3 h-3" />
                                                        <span>{bn ? 'ফোন ব্লক করুন' : 'Block Phone'}</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                        {detailOrder.ip_address && (
                                            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-gray-200/80">
                                                <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                                    <Globe className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="font-mono">{detailOrder.ip_address}</span>
                                                    {resolveIpBlocked(detailOrder) && (
                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-700">
                                                            {bn ? 'ব্লকড' : 'Blocked'}
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={fraudBlockingKey === `${detailOrder.id}:ip`}
                                                    onClick={() => void handleToggleFraudBlock(detailOrder, 'ip')}
                                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                                                        resolveIpBlocked(detailOrder)
                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                            : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                                    }`}
                                                >
                                                    {resolveIpBlocked(detailOrder) ? (
                                                        <>
                                                            <ShieldCheck className="w-3 h-3" />
                                                            <span>{bn ? 'IP আনব্লক করুন' : 'Unblock IP'}</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Ban className="w-3 h-3" />
                                                            <span>{bn ? 'IP ব্লক করুন' : 'Block IP'}</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                            <MapPin className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                            {bn ? "ডেলিভারির ঠিকানা" : "Delivery Location"}
                                        </div>
                                        <p className="text-xs text-gray-800 font-medium">
                                            {detailOrder.delivery_address}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {detailOrder.upazila ? `${detailOrder.upazila}, ` : ''}
                                            {detailOrder.district}
                                        </p>
                                    </div>
                                </div>

                                {/* Payment & Shipping Method Summary */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                                        <div className="font-semibold text-gray-500 uppercase tracking-wider mb-1 flex items-center">
                                            <CreditCard className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                            {bn ? "পেমেন্ট পদ্ধতি" : "Payment Method"}
                                        </div>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="font-bold text-gray-900 uppercase">
                                                {detailOrder.payment_method}
                                            </span>
                                            <span
                                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                                    detailOrder.payment_status === 'paid'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : detailOrder.payment_status === 'pending_verification'
                                                        ? 'bg-amber-100 text-amber-800'
                                                        : 'bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                {bn ? (BN_PAYMENT_STATUS[detailOrder.payment_status || 'unpaid'] || detailOrder.payment_status) : (detailOrder.payment_status?.toUpperCase() || 'UNPAID')}
                                            </span>
                                        </div>
                                        {detailOrder.payment_transaction_id && (
                                            <div className="mt-1.5 text-gray-600 font-mono">
                                                TrxID: <span className="font-bold text-primary-700">{detailOrder.payment_transaction_id}</span>
                                            </div>
                                        )}
                                        {permissions.updatePayment && (
                                            <button
                                                type="button"
                                                disabled={isPaymentUpdating}
                                                onClick={() => updatePaymentStatus(detailOrder.payment_status === 'paid' ? 'unpaid' : 'paid')}
                                                className="mt-2 rounded-lg border border-gray-300 bg-white px-2.5 py-1 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                                            >
                                                {detailOrder.payment_status === 'paid'
                                                    ? (bn ? 'অপরিশোধিত করুন' : 'Mark as unpaid')
                                                    : (bn ? 'পেমেন্ট পাওয়া গেছে' : 'Mark as paid')}
                                            </button>
                                        )}
                                    </div>

                                    <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                                        <div className="font-semibold text-gray-500 uppercase tracking-wider mb-1 flex items-center">
                                            <Truck className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                            {bn ? "ডেলিভারি পদ্ধতি" : "Shipping Method"}
                                        </div>
                                        <div className="font-bold text-gray-900 mt-1">
                                            {detailOrder.shipping_method_name || (bn ? 'সাধারণ ডেলিভারি' : 'Standard Delivery')}
                                        </div>
                                        <div className="text-gray-500 mt-0.5">
                                            {bn ? 'ডেলিভারি ফি:' : 'Delivery Fee:'} {formatMoney(detailOrder.shipping_fee)}
                                        </div>
                                    </div>
                                </div>

                                {detailOrder.checkout_field_snapshot && detailOrder.checkout_field_snapshot.length > 0 && (
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                                        <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-500">{bn ? "চেকআউটের তথ্য" : "Checkout details"}</h3>
                                        <dl className="space-y-2">{detailOrder.checkout_field_snapshot.map((field) => (
                                            <div key={field.id} className="flex flex-wrap justify-between gap-2"><dt className="text-slate-500">{field.label}</dt><dd className="whitespace-pre-wrap break-words font-medium text-slate-900">{typeof field.value === 'boolean' ? (field.value ? (bn ? 'হ্যাঁ' : 'Yes') : (bn ? 'না' : 'No')) : (field.value || '—')}</dd></div>
                                        ))}</dl>
                                    </div>
                                )}

                                {detailOrder.traffic_source && (
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                                        <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-500">{bn ? 'কোথা থেকে এসেছে' : 'Traffic source'}</h3>
                                        <dl className="space-y-2">{[
                                            [bn ? 'উৎস' : 'Source', detailOrder.traffic_source === 'direct' ? (bn ? 'সরাসরি / অজানা' : 'Direct / unknown') : detailOrder.traffic_source],
                                            [bn ? 'মাধ্যম' : 'Medium', detailOrder.attribution?.utm_medium],
                                            ['Campaign', detailOrder.attribution?.utm_campaign],
                                            [bn ? 'বিজ্ঞাপন' : 'Ad content', detailOrder.attribution?.utm_content],
                                            [bn ? 'Keyword' : 'Keyword', detailOrder.attribution?.utm_term],
                                        ].filter(([, value]) => value).map(([label, value]) => (
                                            <div key={label} className="flex flex-wrap justify-between gap-2"><dt className="text-slate-500">{label}</dt><dd className="break-words font-medium text-slate-900">{value}</dd></div>
                                        ))}</dl>
                                    </div>
                                )}

                                {/* Customer Notes if present */}
                                {detailOrder.notes && (
                                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                                        <span className="font-semibold">{bn ? "গ্রাহকের নোট:" : "Customer Notes:"} </span>
                                        {detailOrder.notes}
                                    </div>
                                )}

                                {/* Order Items Breakdown */}
                                <div>
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                        <Package className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                        {bn ? "অর্ডার করা পণ্য ও মূল্য" : "Ordered Items & Pricing"}
                                    </h3>
                                    <div className="border border-gray-200 rounded-xl overflow-hidden">
                                        <table className="w-full text-xs text-left">
                                            <thead className="bg-gray-50 text-gray-600 uppercase font-medium border-b border-gray-200">
                                                <tr>
                                                    <th className="px-3 py-2">{bn ? "পণ্য" : "Item"}</th>
                                                    <th className="px-3 py-2 text-right">{bn ? "মূল্য" : "Price"}</th>
                                                    <th className="px-3 py-2 text-right">{bn ? "পরিমাণ" : "Qty"}</th>
                                                    <th className="px-3 py-2 text-right">{bn ? "মোট" : "Total"}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {detailOrder.items?.map((item) => (
                                                    <tr key={item.id}>
                                                        <td className="px-3 py-2.5">
                                                            <div className="font-medium text-gray-900">
                                                                {item.product_title}
                                                            </div>
                                                            {item.variant_name && (
                                                                <div className="text-[11px] text-gray-500">
                                                                    {bn ? 'ভ্যারিয়েন্ট:' : 'Variant:'} {item.variant_name}
                                                                </div>
                                                            )}
                                                            {item.is_restocked && (
                                                                <span className="inline-block mt-1 text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                                                    {bn ? "স্টকে ফেরত দেওয়া হয়েছে" : "Inventory Restocked"}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right">
                                                            {formatMoney(item.unit_price)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-medium">
                                                            {number(item.quantity)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-semibold text-gray-900">
                                                            {formatMoney(item.total_price)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-gray-50 border-t border-gray-200 text-xs">
                                                <tr>
                                                    <td
                                                        colSpan={3}
                                                        className="px-3 py-1.5 text-right text-gray-500"
                                                    >
                                                        {bn ? "পণ্যের মোট মূল্য:" : "Subtotal:"}
                                                    </td>
                                                    <td className="px-3 py-1.5 text-right font-medium">
                                                        {formatMoney(detailOrder.subtotal)}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td
                                                        colSpan={3}
                                                        className="px-3 py-1.5 text-right text-gray-500"
                                                    >
                                                        {bn ? "ডেলিভারি ফি:" : "Shipping Fee:"}
                                                    </td>
                                                    <td className="px-3 py-1.5 text-right font-medium">
                                                        {formatMoney(detailOrder.shipping_fee)}
                                                    </td>
                                                </tr>
                                                {parseFloat(String(detailOrder.discount || 0)) >
                                                    0 && (
                                                    <tr>
                                                        <td
                                                            colSpan={3}
                                                            className="px-3 py-1.5 text-right text-emerald-600 font-medium"
                                                        >
                                                            {bn ? "ছাড়:" : "Discount:"}
                                                            {detailOrder.coupon_code && ` ${detailOrder.coupon_code}`}
                                                        </td>
                                                        <td className="px-3 py-1.5 text-right text-emerald-600 font-medium">
                                                            -{formatMoney(detailOrder.discount)}
                                                        </td>
                                                    </tr>
                                                )}
                                                <tr className="font-bold text-sm text-gray-900 border-t border-gray-200">
                                                    <td
                                                        colSpan={3}
                                                        className="px-3 py-2 text-right"
                                                    >
                                                        {bn ? "সর্বমোট প্রদেয় (COD):" : "Total Payable (COD):"}
                                                    </td>
                                                    <td className="px-3 py-2 text-right text-primary-600">
                                                        {formatMoney(detailOrder.total)}
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                </div>

                                {/* Chronological Audit Trail Timeline */}
                                <div>
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center">
                                        <Layers className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                        {bn ? "অর্ডারের ইতিহাস ও অবস্থার পরিবর্তন" : "Chronological Audit Trail & State Transitions"}
                                    </h3>

                                    {loadingTimeline ? (
                                        <div className="py-6 text-center text-xs text-gray-400">
                                            {bn ? "অর্ডারের ইতিহাস লোড হচ্ছে..." : "Loading audit trail..."}
                                        </div>
                                    ) : timeline.length === 0 ? (
                                        <div className="py-4 text-center text-xs text-gray-400">
                                            {bn ? "এখনো কোনো ইতিহাস নেই।" : "No audit entries recorded yet."}
                                        </div>
                                    ) : (
                                        <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                                            {timeline.map((node) => (
                                                <div key={node.id} className="relative group">
                                                    {/* Node bullet */}
                                                    <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-white border-2 border-primary-500 group-hover:border-primary-600 transition-colors" />

                                                    <div className="bg-white border border-gray-200 rounded-lg p-3 text-xs shadow-xs">
                                                        {/* Header: Status transition */}
                                                        <div className="flex items-center justify-between mb-1">
                                                            <div className="flex items-center space-x-1.5 font-medium">
                                                                {node.from_status ? (
                                                                    <>
                                                                        <span className="text-gray-500 uppercase text-[10px]">
                                                                            {statusLabel(node.from_status)}
                                                                        </span>
                                                                        <ChevronRight className="w-3 h-3 text-gray-400" />
                                                                    </>
                                                                ) : (
                                                                    <span className="text-gray-400 text-[10px] italic">
                                                                        {bn ? "অর্ডার করা হয়েছে →" : "Order Placed →"}
                                                                    </span>
                                                                )}
                                                                <span className="font-semibold text-gray-900 uppercase text-[11px]">
                                                                    {statusLabel(node.to_status)}
                                                                </span>
                                                            </div>
                                                            <span
                                                                className="text-[10px] text-gray-400"
                                                                title={node.created_at || ''}
                                                            >
                                                                {bn && node.created_at && !Number.isNaN(new Date(node.created_at).getTime())
                                                                    ? new Date(node.created_at).toLocaleString('bn-BD')
                                                                    : (node.created_at_human || node.created_at)}
                                                            </span>
                                                        </div>

                                                        {/* Performer: User or System */}
                                                        <div className="flex items-center space-x-1 text-[11px] text-gray-500 mb-1">
                                                            {node.is_system ? (
                                                                <span className="inline-flex items-center text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded text-[10px]">
                                                                    <Shield className="w-2.5 h-2.5 mr-1 text-slate-500" />
                                                                    {bn ? "সিস্টেম / ওয়েবহুক" : "System / Webhook"}
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center text-primary-700 bg-primary-50 px-1.5 py-0.2 rounded text-[10px]">
                                                                    <UserIcon className="w-2.5 h-2.5 mr-1 text-primary-600" />
                                                                    {node.user_name || (bn ? 'অ্যাডমিন ব্যবহারকারী' : 'Admin User')}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Comment/Reason if present */}
                                                        {node.comment && (
                                                            <div className="mt-1 text-gray-700 bg-gray-50 p-2 rounded border border-gray-100 font-sans text-xs">
                                                                {node.comment}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* COURIER DISPATCH MODAL */}
            {dispatchModalOpen && detailOrder && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                        <div
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                            onClick={() => setDispatchModalOpen(false)}
                        />

                        <div ref={dispatchDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="courier-dialog-title" className="relative inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full p-6">
                            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                                <div className="flex items-center space-x-2">
                                    <div className="p-2 bg-primary-50 text-primary-600 rounded-lg">
                                        <Truck className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 id="courier-dialog-title" className="text-base font-bold text-gray-900">
                                            {bn ? "অর্ডার কুরিয়ারে পাঠান" : "Send Order to Courier"}
                                        </h3>
                                        <p className="text-xs text-gray-500 font-mono">
                                            #{detailOrder.order_number}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDispatchModalOpen(false)}
                                    aria-label={bn ? 'কুরিয়ার ডায়ালগ বন্ধ করুন' : 'Close courier dialog'}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {dispatchError && (
                                <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                                    <span>{dispatchError.message || (bn ? 'অর্ডার কুরিয়ারে পাঠানো যায়নি।' : 'Failed to dispatch order to courier.')}</span>
                                </div>
                            )}

                            <form onSubmit={executeCourierDispatch} className="space-y-4">
                                {/* Courier Driver Selection */}
                                <div>
                                    <label
                                        htmlFor="courier-driver-select"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >
                                        {bn ? "কুরিয়ার গেটওয়ে নির্বাচন করুন" : "Select Courier Gateway"}
                                    </label>
                                    <select
                                        id="courier-driver-select"
                                        value={selectedCourierDriver}
                                        onChange={(e) => setSelectedCourierDriver(e.target.value)}
                                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    >
                                        {courierConfig?.drivers ? (
                                            Object.entries(courierConfig.drivers).map(
                                                ([key, label]) => {
                                                    const isConfigured =
                                                        courierConfig.configured?.[key] ?? true;
                                                    return (
                                                        <option key={key} value={key}>
                                                            {label}{' '}
                                                            {isConfigured
                                                                ? ''
                                                                : (bn ? '(তথ্য সেট করা নেই)' : '(Credentials Not Set)')}
                                                        </option>
                                                    );
                                                }
                                            )
                                        ) : (
                                            <>
                                                <option value="mock">
                                                    {bn ? "Mock Courier (পরীক্ষা/অফলাইন)" : "Mock Courier (Testing/Offline)"}
                                                </option>
                                                <option value="steadfast">Steadfast Courier</option>
                                                <option value="pathao">Pathao Courier</option>
                                                <option value="redx">RedX Courier</option>
                                            </>
                                        )}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {/* Recipient Name */}
                                    <div>
                                        <label
                                            htmlFor="recipient-name"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "গ্রাহকের নাম" : "Customer Name"}
                                        </label>
                                        <input
                                            id="recipient-name"
                                            type="text"
                                            required
                                            value={dispatchRecipientName}
                                            onChange={(e) =>
                                                setDispatchRecipientName(e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>

                                    {/* Recipient Phone */}
                                    <div>
                                        <label
                                            htmlFor="recipient-phone"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "গ্রাহকের ফোন" : "Customer Phone"}
                                        </label>
                                        <input
                                            id="recipient-phone"
                                            type="text"
                                            required
                                            value={dispatchRecipientPhone}
                                            onChange={(e) =>
                                                setDispatchRecipientPhone(e.target.value)
                                            }
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 font-mono"
                                        />
                                    </div>
                                </div>

                                {/* Delivery Address */}
                                <div>
                                    <label
                                        htmlFor="recipient-address"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >
                                        {bn ? "ডেলিভারির ঠিকানা ও জেলা" : "Delivery Address & District"}
                                    </label>
                                    <textarea
                                        id="recipient-address"
                                        rows={2}
                                        required
                                        value={dispatchRecipientAddress}
                                        onChange={(e) =>
                                            setDispatchRecipientAddress(e.target.value)
                                        }
                                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {/* COD Collection Amount */}
                                    <div>
                                        <label
                                            htmlFor="cod-amount"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "COD সংগ্রহ (৳ BDT)" : "COD Collection (৳ BDT)"}
                                        </label>
                                        <input
                                            id="cod-amount"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            value={dispatchCodAmount}
                                            onChange={(e) => setDispatchCodAmount(e.target.value)}
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 font-mono"
                                        />
                                    </div>

                                    {/* Weight in kg */}
                                    <div>
                                        <label
                                            htmlFor="parcel-weight"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "ওজন (কেজি)" : "Weight (kg)"}
                                        </label>
                                        <input
                                            id="parcel-weight"
                                            type="number"
                                            step="0.1"
                                            min="0.1"
                                            value={dispatchWeight}
                                            onChange={(e) => setDispatchWeight(e.target.value)}
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 font-mono"
                                        />
                                    </div>
                                </div>

                                {/* Special Notes */}
                                <div>
                                    <label
                                        htmlFor="dispatch-note"
                                        className="block text-xs font-semibold text-gray-700 mb-1"
                                    >
                                        {bn ? "ডেলিভারির নির্দেশনা / নোট (ঐচ্ছিক)" : "Delivery Instructions / Note (Optional)"}
                                    </label>
                                    <input
                                        id="dispatch-note"
                                        type="text"
                                        placeholder={bn ? 'যেমন: ডেলিভারির আগে ফোন করুন, ভঙ্গুর প্যাকেট' : 'e.g. Call before delivery, fragile package'}
                                        value={dispatchNote}
                                        onChange={(e) => setDispatchNote(e.target.value)}
                                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                    />
                                </div>

                                <div className="pt-3 border-t border-gray-100 flex items-center justify-end space-x-2">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setDispatchModalOpen(false)}
                                    >
                                        {bn ? "বাতিল" : "Cancel"}
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="sm"
                                        disabled={isDispatching}
                                        className="bg-primary-600 hover:bg-primary-700 text-white"
                                    >
                                        {isDispatching ? (
                                            (bn ? 'পার্সেল বুক করা হচ্ছে...' : 'Booking Consignment...')
                                        ) : (
                                            <>
                                                <Truck className="w-3.5 h-3.5 mr-1" />
                                                {bn ? "নিশ্চিত করে পাঠান" : "Confirm & Dispatch"}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* SMS NOTIFICATION MODAL */}
            {smsModalOpen && detailOrder && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                        <div
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                            onClick={() => {
                                if (!isSmsSending) setSmsModalOpen(false);
                            }}
                        />

                        <div ref={smsDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="sms-dialog-title" className="relative inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full p-6">
                            <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
                                <div className="flex items-center space-x-2">
                                    <span className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                                        <MessageSquare className="w-5 h-5" />
                                    </span>
                                    <div>
                                        <h3 id="sms-dialog-title" className="text-base font-bold text-gray-900">
                                            {bn ? "SMS বিজ্ঞপ্তি পাঠান" : "Send SMS Notification"}
                                        </h3>
                                        <p className="text-xs text-gray-500">
                                            {bn ? 'প্রাপক:' : 'Recipient:'} {detailOrder.customer_name} (
                                            {detailOrder.customer_phone})
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSmsModalOpen(false)}
                                    aria-label={bn ? 'SMS ডায়ালগ বন্ধ করুন' : 'Close SMS dialog'}
                                    className="text-gray-400 hover:text-gray-600 p-1"
                                    disabled={isSmsSending}
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {smsError && (
                                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start space-x-2">
                                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                    <span>{smsError.message || (bn ? 'SMS বিজ্ঞপ্তি পাঠানো যায়নি।' : 'Failed to send SMS notification.')}</span>
                                </div>
                            )}

                            <form onSubmit={executeSendSms}>
                                <div className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="sms-gateway-driver"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "SMS গেটওয়ে প্রদানকারী" : "SMS Gateway Provider"}
                                        </label>
                                        <select
                                            id="sms-gateway-driver"
                                            value={selectedSmsDriver}
                                            onChange={(e) => setSelectedSmsDriver(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                        >
                                            {smsConfig?.drivers ? (
                                                Object.entries(smsConfig.drivers).map(
                                                    ([driverKey, driverLabel]) => {
                                                        const isConfigured =
                                                            smsConfig.configured?.[driverKey] ??
                                                            false;
                                                        return (
                                                            <option
                                                                key={driverKey}
                                                                value={driverKey}
                                                            >
                                                                {driverLabel}
                                                                {driverKey === 'mock'
                                                                    ? (bn ? ' (সিমুলেশন)' : ' (Simulation)')
                                                                    : isConfigured
                                                                      ? (bn ? ' (প্রস্তুত)' : ' (Ready)')
                                                                      : (bn ? ' (তথ্য সেট করা নেই)' : ' (Missing Credentials)')}
                                                            </option>
                                                        );
                                                    }
                                                )
                                            ) : (
                                                <>
                                                    <option value="mock">
                                                        {bn ? "Mock SMS (স্থানীয় সিমুলেশন)" : "Mock SMS (Local Simulation)"}
                                                    </option>
                                                    <option value="greenweb">Greenweb SMS</option>
                                                    <option value="sslwireless">
                                                        SSL Wireless SMS
                                                    </option>
                                                    <option value="smspoh">SMSPoh</option>
                                                </>
                                            )}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="sms-notification-template"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "বিজ্ঞপ্তির টেমপ্লেট" : "Notification Template"}
                                        </label>
                                        <select
                                            id="sms-notification-template"
                                            value={selectedSmsTemplate}
                                            onChange={(e) => setSelectedSmsTemplate(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                        >
                                            <option value="order_placed">
                                                {bn ? "অর্ডার করা হয়েছে টেমপ্লেট" : "Order Placed Template"}
                                            </option>
                                            <option value="order_confirmed">
                                                {bn ? "অর্ডার নিশ্চিত টেমপ্লেট" : "Order Confirmed Template"}
                                            </option>
                                            <option value="out_for_delivery">
                                                {bn ? "ডেলিভারিতে পাঠানো হয়েছে টেমপ্লেট" : "Out For Delivery Template"}
                                            </option>
                                            <option value="custom">{bn ? "নিজের বার্তা (ম্যানুয়াল)" : "Custom Message (Manual)"}</option>
                                        </select>
                                    </div>

                                    {selectedSmsTemplate === 'custom' && (
                                        <div>
                                            <label
                                                htmlFor="sms-custom-message"
                                                className="block text-xs font-semibold text-gray-700 mb-1"
                                            >
                                                {bn ? "নিজের বার্তার বিষয়বস্তু" : "Custom Message Content"}
                                            </label>
                                            <textarea
                                                id="sms-custom-message"
                                                rows={4}
                                                value={smsCustomMessage}
                                                onChange={(e) =>
                                                    setSmsCustomMessage(e.target.value)
                                                }
                                                placeholder={bn ? 'গ্রাহকের জন্য নিজের SMS বার্তা লিখুন...' : 'Write custom SMS message for the customer...'}
                                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                                required
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-semibold text-gray-700">
                                                {bn ? "বার্তার প্রিভিউ" : "Message Preview"}
                                            </span>
                                            <span className="text-[11px] text-gray-400 font-mono">
                                                {
                                                    getPreviewMessage(
                                                        selectedSmsTemplate,
                                                        detailOrder
                                                    ).length
                                                }{' '}
                                                {bn ? 'অক্ষর (~' : 'chars (~'}
                                                {Math.max(
                                                    1,
                                                    Math.ceil(
                                                        getPreviewMessage(
                                                            selectedSmsTemplate,
                                                            detailOrder
                                                        ).length / 160
                                                    )
                                                )}{' '}
                                                SMS)
                                            </span>
                                        </div>
                                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 leading-relaxed whitespace-pre-wrap">
                                            {getPreviewMessage(
                                                selectedSmsTemplate,
                                                detailOrder
                                            ) || (
                                                <span className="text-gray-400 italic">
                                                    {bn ? "কোনো বার্তা নেই" : "No message content"}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 flex justify-end space-x-3">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setSmsModalOpen(false)}
                                        disabled={isSmsSending}
                                    >
                                        {bn ? "বাতিল" : "Cancel"}
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="sm"
                                        disabled={
                                            isSmsSending ||
                                            !getPreviewMessage(
                                                selectedSmsTemplate,
                                                detailOrder
                                            ).trim()
                                        }
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                        {isSmsSending ? (
                                            (bn ? 'SMS পাঠানো হচ্ছে...' : 'Dispatching SMS...')
                                        ) : (
                                            <>
                                                <MessageSquare className="w-3.5 h-3.5 mr-1" />
                                                {bn ? "এখন SMS পাঠান" : "Send SMS Now"}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* BULK STATUS UPDATE MODAL */}
            {bulkModalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                        <div
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                            onClick={() => setBulkModalOpen(false)}
                        />

                        <div ref={bulkDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bulk-status-title" className="relative inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full p-6">
                            <h3 id="bulk-status-title" className="text-base font-bold text-gray-900 mb-1">
                                {bn ? "একাধিক অর্ডারের অবস্থা পরিবর্তন" : "Bulk Update Order Status"}
                            </h3>
                            <p className="text-xs text-gray-500 mb-4">
                                {bn ? `${number(selectedIds.length)}টি নির্বাচিত অর্ডারের অবস্থা পরিবর্তন করুন। স্ট্যাটাস পরিবর্তনের নিয়ম ও স্টক পুনরুদ্ধারের সুরক্ষা কার্যকর থাকবে।` : `Update pipeline status for ${selectedIds.length} selected order(s). State transition rules and restocking protections will be strictly applied.`}
                            </p>

                            <form onSubmit={executeBulkTransition}>
                                <div className="space-y-4">
                                    <div>
                                        <label
                                            htmlFor="bulk-target-status"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "নতুন অর্ডার অবস্থা" : "Target Pipeline Status"}
                                        </label>
                                        <select
                                            id="bulk-target-status"
                                            value={bulkTargetStatus}
                                            onChange={(e) => setBulkTargetStatus(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            {ALL_STATUS_KEYS.map((k) => (
                                                <option key={k} value={k}>
                                                    {statusLabel(k)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="bulk-comment-input"
                                            className="block text-xs font-semibold text-gray-700 mb-1"
                                        >
                                            {bn ? "কারণ / নোট (ঐচ্ছিক)" : "Optional Reason / Note"}
                                        </label>
                                        <textarea
                                            id="bulk-comment-input"
                                            rows={2}
                                            placeholder={bn ? 'যেমন: কুরিয়ারে ব্যাচ পাঠানো, ফোনে যাচাই...' : 'e.g. Batch dispatched with courier, bulk call verification...'}
                                            value={bulkComment}
                                            onChange={(e) => setBulkComment(e.target.value)}
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>

                                <div className="mt-5 sm:mt-6 flex items-center justify-end space-x-2">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="md"
                                        onClick={() => setBulkModalOpen(false)}
                                    >
                                        {bn ? "বাতিল" : "Cancel"}
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        size="md"
                                        disabled={isBulkSubmitting}
                                    >
                                        {isBulkSubmitting ? (
                                            (bn ? 'প্রয়োগ হচ্ছে...' : 'Applying...')
                                        ) : (
                                            <>
                                                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                                                {bn ? `${number(selectedIds.length)}টি অর্ডারে প্রয়োগ করুন` : `Apply to ${selectedIds.length} Order(s)`}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* BULK / SINGLE ORDER DELETE CONFIRMATION MODAL */}
            {(bulkDeleteModalOpen || singleDeleteOrder) && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
                        <div
                            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                            onClick={() => {
                                if (!isDeletingOrders) {
                                    setBulkDeleteModalOpen(false);
                                    setSingleDeleteOrder(null);
                                }
                            }}
                        />

                        <div ref={deleteDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="order-delete-title" className="relative inline-block align-bottom bg-white rounded-xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full p-6">
                            <div className="flex items-start space-x-3.5">
                                <div className="p-2.5 rounded-full bg-rose-50 text-rose-600 shrink-0">
                                    <Trash2 className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                    <h3 id="order-delete-title" className="text-base font-bold text-gray-900">
                                        {singleDeleteOrder
                                            ? (bn ? `অর্ডার ${singleDeleteOrder.order_number} মুছবেন?` : `Delete Order ${singleDeleteOrder.order_number}?`)
                                            : (bn ? `${number(selectedIds.length)}টি নির্বাচিত অর্ডার মুছবেন?` : `Delete ${selectedIds.length} Selected Order(s)?`)}
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                                        {singleDeleteOrder
                                            ? (bn ? `অর্ডার ${singleDeleteOrder.order_number} (${singleDeleteOrder.customer_name}) স্থায়ীভাবে মুছতে চান? ডেলিভারি না হওয়া অর্ডারের যেসব পণ্য এখনো স্টকে ফেরত যায়নি সেগুলো ফেরত যাবে; অর্ডারের পণ্য ও ইতিহাস মুছে যাবে।` : `Are you sure you want to permanently delete order ${singleDeleteOrder.order_number} (${singleDeleteOrder.customer_name})? Un-restocked items for non-delivered orders will be restored to stock, and all order items & history logs will be removed.`)
                                            : (bn ? `নির্বাচিত ${number(selectedIds.length)}টি অর্ডার স্থায়ীভাবে মুছতে চান? ডেলিভারি না হওয়া অর্ডারের যেসব পণ্য এখনো স্টকে ফেরত যায়নি সেগুলো ফেরত যাবে; অর্ডারের পণ্য ও ইতিহাস মুছে যাবে।` : `Are you sure you want to permanently delete ${selectedIds.length} selected order(s)? Un-restocked items for non-delivered orders will be restored to stock, and all order items & history logs will be removed.`)}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-6 flex items-center justify-end space-x-2.5 pt-4 border-t border-gray-100">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={isDeletingOrders}
                                    onClick={() => {
                                        setBulkDeleteModalOpen(false);
                                        setSingleDeleteOrder(null);
                                    }}
                                >
                                    {bn ? "বাতিল" : "Cancel"}
                                </Button>
                                <Button
                                    type="button"
                                    variant="danger"
                                    size="sm"
                                    isLoading={isDeletingOrders}
                                    onClick={
                                        singleDeleteOrder
                                            ? executeSingleDelete
                                            : executeBulkDelete
                                    }
                                >
                                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                                    {singleDeleteOrder
                                        ? (bn ? 'অর্ডার মুছুন' : 'Delete Order')
                                        : (bn ? `${number(selectedIds.length)}টি অর্ডার মুছুন` : `Delete ${selectedIds.length} Order(s)`)}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
