import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Copy,
    Edit3,
    Filter,
    Package,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Badge } from '@/Shared/Badge';
import { Button } from '@/Shared/Button';
import { Card } from '@/Shared/Card';
import { Pagination } from '@/Shared/Pagination';
import { SafeImage } from '@/Shared/SafeImage';
import type { Product, ProductIndexProps } from '@/types';

export default function Index({ products, filters, stats }: ProductIndexProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN');
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [stockLevel, setStockLevel] = useState(filters.stock_level || '');
    const [deleteModalProduct, setDeleteModalProduct] = useState<Product | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const deleteDialog = useAdminDialogFocus(deleteModalProduct !== null, () => { if (!isDeleting) setDeleteModalProduct(null); });
    const [duplicatingProductId, setDuplicatingProductId] = useState<number | null>(null);

    const handleDuplicate = (product: Product) => {
        setDuplicatingProductId(product.id);
        router.post(
            `/admin/products/${product.id}/duplicate`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setDuplicatingProductId(null),
            }
        );
    };

    const handleFilterSubmit = (e?: FormEvent) => {
        if (e) e.preventDefault();
        router.get(
            '/admin/products',
            {
                search: search || undefined,
                status: status || undefined,
                stock_level: stockLevel || undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    const handleResetFilters = () => {
        setSearch('');
        setStatus('');
        setStockLevel('');
        router.get('/admin/products', {}, { preserveState: true, preserveScroll: true });
    };

    const confirmDelete = () => {
        if (!deleteModalProduct) return;
        setIsDeleting(true);
        router.delete(`/admin/products/${deleteModalProduct.id}`, {
            onFinish: () => {
                setIsDeleting(false);
                setDeleteModalProduct(null);
            },
        });
    };

    const calculateTotalStock = (product: Product): number => {
        if (!product.variants || product.variants.length === 0) {
            return 0;
        }
        return product.variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
    };

    const formatMoney = (amount: string | number | null | undefined): string => {
        const value = amount === null || amount === undefined || amount === '' ? 0 : typeof amount === 'number' ? amount : parseFloat(amount);
        const num = Number.isFinite(value) ? value : 0;
        return bn ? `৳${num.toLocaleString('bn-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })}` : `৳${num.toFixed(2)}`;
    };

    return (
        <AdminLayout
            title={bn ? "পণ্য ও ইনভেন্টরি" : "Products & Inventory"}
            subtitle={bn ? "পণ্য, ভ্যারিয়েন্ট, স্টক ও মূল্য পরিচালনা করুন।" : "Manage your catalog items, multi-variant options, stock quantities, and product pricing."}
            actions={
                <Link href="/admin/products/create">
                    <Button variant="primary" size="md">
                        <Plus className="w-4 h-4 mr-1.5" />
                        {bn ? "নতুন পণ্য যোগ করুন" : "Add New Product"}
                    </Button>
                </Link>
            }
        >
            <Head title={bn ? "পণ্য ও ইনভেন্টরি - অ্যাডমিন" : "Products & Inventory - Admin"} />

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <Card padding="sm" className="flex items-center space-x-3.5">
                    <div className="p-3 bg-blue-50 text-primary-600 rounded-xl">
                        <Package className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {bn ? "মোট পণ্য" : "Total Products"}
                        </p>
                        <p className="text-xl font-bold text-gray-900">{number(stats.total)}</p>
                    </div>
                </Card>

                <Card padding="sm" className="flex items-center space-x-3.5">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                        <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {bn ? "সক্রিয় পণ্য" : "Active Catalog"}
                        </p>
                        <p className="text-xl font-bold text-gray-900">{number(stats.active)}</p>
                    </div>
                </Card>

                <Card padding="sm" className="flex items-center space-x-3.5">
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                        <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {bn ? "কম স্টক (≤৫)" : "Low Stock (≤5)"}
                        </p>
                        <p className="text-xl font-bold text-gray-900">{number(stats.low_stock)}</p>
                    </div>
                </Card>

                <Card padding="sm" className="flex items-center space-x-3.5">
                    <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                        <XCircle className="w-5 h-5" />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {bn ? "স্টক নেই" : "Out of Stock"}
                        </p>
                        <p className="text-xl font-bold text-gray-900">{number(stats.out_of_stock)}</p>
                    </div>
                </Card>
            </div>

            {/* Filters Bar */}
            <Card padding="sm" className="mb-6">
                <form
                    onSubmit={handleFilterSubmit}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder={bn ? "নাম, স্লাগ বা ভ্যারিয়েন্ট SKU দিয়ে খুঁজুন..." : "Search by title, slug, or variant SKU..."}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                        />
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <select
                            aria-label={bn ? 'পণ্যের অবস্থা' : 'Product status'}
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                router.get(
                                    '/admin/products',
                                    {
                                        search: search || undefined,
                                        status: e.target.value || undefined,
                                        stock_level: stockLevel || undefined,
                                    },
                                    { preserveState: true }
                                );
                            }}
                            className="text-sm rounded-lg border-gray-300 py-2 focus:border-primary-500 focus:ring-primary-500"
                        >
                            <option value="">{bn ? "সব অবস্থা" : "All Statuses"}</option>
                            <option value="active">{bn ? "সক্রিয়" : "Active"}</option>
                            <option value="draft">{bn ? "খসড়া" : "Draft"}</option>
                            <option value="archived">{bn ? "আর্কাইভ করা" : "Archived"}</option>
                        </select>

                        <select
                            aria-label={bn ? 'স্টকের অবস্থা' : 'Stock level'}
                            value={stockLevel}
                            onChange={(e) => {
                                setStockLevel(e.target.value);
                                router.get(
                                    '/admin/products',
                                    {
                                        search: search || undefined,
                                        status: status || undefined,
                                        stock_level: e.target.value || undefined,
                                    },
                                    { preserveState: true }
                                );
                            }}
                            className="text-sm rounded-lg border-gray-300 py-2 focus:border-primary-500 focus:ring-primary-500"
                        >
                            <option value="">{bn ? "সব স্টক" : "All Stock Levels"}</option>
                            <option value="in_stock">{bn ? "স্টকে আছে" : "In Stock"}</option>
                            <option value="low_stock">{bn ? "কম স্টক (≤৫)" : "Low Stock (≤5)"}</option>
                            <option value="out_of_stock">{bn ? "স্টক নেই" : "Out of Stock"}</option>
                        </select>

                        <Button type="submit" variant="secondary" size="md">
                            <Filter className="w-4 h-4 mr-1.5" />
                            {bn ? "ফিল্টার" : "Filter"}
                        </Button>

                        {(search || status || stockLevel) && (
                            <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onClick={handleResetFilters}
                                title={bn ? "ফিল্টার রিসেট করুন" : "Reset filters"}
                                aria-label={bn ? "ফিল্টার রিসেট করুন" : "Reset filters"}
                            >
                                <RotateCcw className="w-4 h-4 text-gray-500" />
                            </Button>
                        )}
                    </div>
                </form>
            </Card>

            {/* Products Data Table */}
            <Card padding="none" className="overflow-hidden">
                {products.data.length === 0 ? (
                    <div className="text-center py-16 px-4">
                        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
                            <Package className="w-6 h-6" />
                        </div>
                        <h3 className="text-sm font-semibold text-gray-900">{bn ? "কোনো পণ্য পাওয়া যায়নি" : "No products found"}</h3>
                        <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-5">
                            {search || status || stockLevel
                                ? (bn ? 'নির্বাচিত ফিল্টারে কোনো পণ্য পাওয়া যায়নি। ফিল্টার সরিয়ে আবার চেষ্টা করুন।' : 'No products matched your active filters. Try clearing your search parameters.')
                                : (bn ? 'ভ্যারিয়েন্ট ও মূল্য দিয়ে প্রথম পণ্য তৈরি করুন।' : 'Get started by creating your first product with variants and pricing.')}
                        </p>
                        {search || status || stockLevel ? (
                            <Button variant="outline" size="sm" onClick={handleResetFilters}>
                                {bn ? "ফিল্টার সরান" : "Clear Filters"}
                            </Button>
                        ) : (
                            <Link href="/admin/products/create">
                                <Button variant="primary" size="sm">
                                    <Plus className="w-4 h-4 mr-1" />
                                    {bn ? "পণ্য তৈরি করুন" : "Create Product"}
                                </Button>
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm divide-y divide-gray-200">
                            <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600">
                                <tr>
                                    <th className="py-3 px-4">{bn ? "পণ্য" : "Product"}</th>
                                    <th className="py-3 px-4">{bn ? "মূল্য" : "Pricing"}</th>
                                    <th className="py-3 px-4">{bn ? "ভ্যারিয়েন্ট" : "Variants"}</th>
                                    <th className="py-3 px-4">{bn ? "স্টক" : "Inventory"}</th>
                                    <th className="py-3 px-4">{bn ? "অবস্থা" : "Status"}</th>
                                    <th className="py-3 px-4 text-right">{bn ? "করণীয়" : "Actions"}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {products.data.map((product) => {
                                    const primaryImage =
                                        product.images?.find((img) => img.is_primary) ||
                                        product.images?.[0];
                                    const comboFallbackUrl =
                                        product.combo_colors?.find((c) => c?.image_url)?.image_url ??
                                        null;
                                    const thumbnailSrc = primaryImage
                                        ? primaryImage.thumb_url || primaryImage.url
                                        : comboFallbackUrl;
                                    const totalStock = calculateTotalStock(product);

                                    return (
                                        <tr
                                            key={product.id}
                                            className="hover:bg-gray-50/75 transition-colors"
                                        >
                                            {/* Product title & thumbnail */}
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center space-x-3">
                                                    <div className="w-11 h-11 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                                        <SafeImage
                                                            src={thumbnailSrc}
                                                            alt={product.title}
                                                            className="w-full h-full object-cover"
                                                            fallbackIconSize="w-5 h-5"
                                                            fallbackText=""
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <Link
                                                            href={`/admin/products/${product.id}/edit`}
                                                            className="font-medium text-gray-900 hover:text-primary-600 truncate block text-sm"
                                                        >
                                                            {product.title}
                                                        </Link>
                                                        <span className="text-xs text-gray-400 font-mono">
                                                            /{product.slug}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Pricing */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-gray-900">
                                                        {formatMoney(
                                                            product.sale_price ??
                                                                product.regular_price
                                                        )}
                                                    </span>
                                                    {product.sale_price && (
                                                        <span className="text-xs text-gray-400 line-through">
                                                            {formatMoney(product.regular_price)}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Variants */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {product.combo_pack_size && product.combo_pack_size > 1 ? (
                                                    <Badge variant="warning">
                                                        {number(product.combo_pack_size)} {bn ? 'পিস কম্বো' : 'Pcs Combo'}
                                                    </Badge>
                                                ) : product.has_variants ? (
                                                    <Badge variant="info">
                                                        {number(product.variants?.length || 0)} {bn ? 'টি ভ্যারিয়েন্ট' : 'Variants'}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-xs text-gray-500">
                                                        {bn ? "একক / সাধারণ" : "Single / Standard"}
                                                    </span>
                                                )}
                                            </td>

                                            {/* Inventory */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {totalStock <= 0 ? (
                                                    <Badge variant="danger">{bn ? "স্টক নেই" : "Out of Stock"}</Badge>
                                                ) : totalStock <= 5 ? (
                                                    <Badge variant="warning">
                                                        {bn ? 'কম স্টক' : 'Low Stock'} ({number(totalStock)})
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="success">
                                                        {bn ? 'স্টকে আছে' : 'In Stock'} ({number(totalStock)})
                                                    </Badge>
                                                )}
                                            </td>

                                            {/* Status */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {product.status === 'active' && (
                                                    <Badge variant="success">{bn ? "সক্রিয়" : "Active"}</Badge>
                                                )}
                                                {product.status === 'draft' && (
                                                    <Badge variant="neutral">{bn ? "খসড়া" : "Draft"}</Badge>
                                                )}
                                                {product.status === 'archived' && (
                                                    <Badge variant="warning">{bn ? "আর্কাইভ করা" : "Archived"}</Badge>
                                                )}
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3.5 px-4 whitespace-nowrap text-right">
                                                <div className="inline-flex items-center space-x-1.5">
                                                    <Link
                                                        href={`/admin/products/${product.id}/edit`}
                                                    >
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="px-2.5 py-1 text-xs"
                                                            title={bn ? "পণ্য সম্পাদনা" : "Edit product"}
                                                        >
                                                            <Edit3 className="w-3.5 h-3.5 mr-1" />
                                                            {bn ? "সম্পাদনা" : "Edit"}
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="px-2.5 py-1 text-xs"
                                                        isLoading={duplicatingProductId === product.id}
                                                        onClick={() => handleDuplicate(product)}
                                                        title={bn ? "পণ্যের অনুলিপি তৈরি" : "Duplicate product"}
                                                    >
                                                        <Copy className="w-3.5 h-3.5 mr-1" />
                                                        {bn ? "অনুলিপি" : "Duplicate"}
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="px-2 py-1 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                                        onClick={() =>
                                                            setDeleteModalProduct(product)
                                                        }
                                                        title={bn ? "পণ্য মুছুন" : "Delete product"}
                                                        aria-label={`${bn ? 'পণ্য মুছুন' : 'Delete product'}: ${product.title}`}
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {products.data.length > 0 && (
                    <div className="px-4">
                        <Pagination
                            language={language}
                            resultLabel={bn ? 'টি পণ্য' : 'products'}
                            links={products.links}
                            from={products.from}
                            to={products.to}
                            total={products.total}
                        />
                    </div>
                )}
            </Card>

            {/* Delete Confirmation Modal */}
            {deleteModalProduct && (
                <div ref={deleteDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="product-delete-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-xs">
                    <Card padding="md" className="max-w-md w-full shadow-xl">
                        <div className="flex items-start space-x-3.5">
                            <div className="p-2.5 rounded-full bg-rose-50 text-rose-600">
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                                <h3 id="product-delete-title" className="text-base font-bold text-gray-900">
                                    {bn ? 'মুছবেন' : 'Delete'} &ldquo;{deleteModalProduct.title}&rdquo;?
                                </h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    {bn ? "আপনি কি পণ্যটি মুছতে চান? এর সব ভ্যারিয়েন্ট, SKU এবং ছবি স্থায়ীভাবে মুছে যাবে।" : "Are you sure you want to delete this product? All attached variants, SKUs, and media images will be permanently removed."}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end space-x-2.5 mt-6 pt-4 border-t border-gray-100">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeleteModalProduct(null)}
                                disabled={isDeleting}
                            >
                                {bn ? "বাতিল" : "Cancel"}
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                isLoading={isDeleting}
                                onClick={confirmDelete}
                            >
                                {bn ? "পণ্য মুছুন" : "Delete Product"}
                            </Button>
                        </div>
                    </Card>
                </div>
            )}
        </AdminLayout>
    );
}
