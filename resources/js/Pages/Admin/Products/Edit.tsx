import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, Copy, FolderTree, Package, Tag, Trash2, UploadCloud } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Button } from '@/Shared/Button';
import { Card } from '@/Shared/Card';
import { ComboOptionsEditor, type ComboColorRow } from '@/Shared/ComboOptionsEditor';
import { ImageUploader } from '@/Shared/ImageUploader';
import { RichTextEditor } from '@/Shared/RichTextEditor';
import { VariantGenerator, type VariantRowItem } from '@/Shared/VariantGenerator';
import type { MediaLibraryItem, ProductEditProps, ProductImage } from '@/types';

interface EditProductFormData {
    _method: string;
    title: string;
    slug: string;
    description: string;
    regular_price: string;
    sale_price: string;
    has_variants: boolean;
    is_free_shipping: boolean;
    combo_pack_size: number;
    combo_colors: ComboColorRow[];
    combo_color_images?: Record<number, File>;
    combo_sizes: string[];
    stock_quantity: number;
    original_stock_quantity: number | null;
    manage_stock: boolean;
    status: 'draft' | 'active' | 'archived';
    category_ids: number[];
    variants: VariantRowItem[];
    featured_image?: File | null;
    featured_library_path?: string | null;
    images: File[];
    gallery_library_paths?: string[];
    variant_images?: Record<number, File>;
    remove_variant_images?: number[];
}

type EditableProduct = ProductEditProps['product'];

function toVariantRows(product: EditableProduct): VariantRowItem[] {
    return (product.variants || []).map((v) => ({
        id: v.id,
        name: v.name,
        sku: v.sku,
        attributes: v.attributes,
        regular_price: v.regular_price,
        sale_price: v.sale_price,
        stock_quantity: v.stock_quantity,
        original_stock_quantity: v.stock_quantity,
        manage_stock: Boolean(v.manage_stock),
        image_url: v.images?.[0]?.thumb_url || v.images?.[0]?.url || null,
        image_file: null,
    }));
}

export default function Edit({
    product,
    categories = [],
}: ProductEditProps & {
    categories?: Array<{ id: number; name: string; parent_id: number | null }>;
}) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    // The rows this form was last loaded with: what is missing from the form on save was removed by the admin.
    const [loadedVariants, setLoadedVariants] = useState<VariantRowItem[]>(() => toVariantRows(product));

    const initialComboColors: ComboColorRow[] =
        Array.isArray(product.combo_colors) && product.combo_colors.length > 0
            ? product.combo_colors.map((c) => ({
                  name: c.name || '',
                  image_url: c.image_url || null,
                  image_file: null,
              }))
            : [
                  { name: '', image_url: null, image_file: null },
                  { name: '', image_url: null, image_file: null },
              ];

    const initialComboSizes: string[] =
        Array.isArray(product.combo_sizes) && product.combo_sizes.length > 0
            ? product.combo_sizes
            : ['M', 'L', 'XL', 'XXL'];

    const defaultVariant = product.variants?.[0];

    const [featuredFile, setFeaturedFile] = useState<File | null>(null);
    const [featuredLibraryItem, setFeaturedLibraryItem] = useState<MediaLibraryItem | null>(null);
    const [galleryLibraryItems, setGalleryLibraryItems] = useState<MediaLibraryItem[]>([]);
    const [isDuplicating, setIsDuplicating] = useState(false);

    const { data, setData, post, processing, errors, transform } = useForm<EditProductFormData>({
        _method: 'put',
        title: product.title || '',
        slug: product.slug || '',
        description: product.description || '',
        regular_price: product.regular_price !== null ? String(product.regular_price) : '',
        sale_price: product.sale_price !== null ? String(product.sale_price) : '',
        has_variants: Boolean(product.has_variants),
        is_free_shipping: Boolean(product.is_free_shipping),
        combo_pack_size: product.combo_pack_size && product.combo_pack_size > 0 ? Number(product.combo_pack_size) : 1,
        combo_colors: initialComboColors,
        combo_color_images: {},
        combo_sizes: initialComboSizes,
        stock_quantity: defaultVariant ? Number(defaultVariant.stock_quantity) : 10,
        original_stock_quantity: defaultVariant ? Number(defaultVariant.stock_quantity) : null,
        manage_stock: defaultVariant ? Boolean(defaultVariant.manage_stock) : true,
        status: product.status || 'draft',
        category_ids: (product.categories || []).map((c) => c.id),
        variants: loadedVariants,
        featured_image: null,
        featured_library_path: null,
        images: [],
        gallery_library_paths: [],
        variant_images: {},
        remove_variant_images: [],
    });

    const removalError = (errors as Record<string, string | undefined>).removed_variant_ids;

    const [isDeletingProduct, setIsDeletingProduct] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const deleteDialog = useAdminDialogFocus(showDeleteModal, () => { if (!isDeletingProduct) setShowDeleteModal(false); });

    const handleFilesSelected = (incomingFiles: File[]) => {
        setData('images', [...data.images, ...incomingFiles]);
    };

    const handleRemoveNewFile = (index: number) => {
        setData(
            'images',
            data.images.filter((_, i) => i !== index)
        );
    };

    const handleSetPrimaryImage = (img: ProductImage) => {
        router.post(
            `/admin/products/${product.id}/images/${img.id}/primary`,
            {},
            { preserveScroll: true }
        );
    };

    const handleDeleteExistingImage = (img: ProductImage) => {
        if (confirm(bn ? 'আপনি কি এই ছবিটি মুছতে চান?' : 'Are you sure you want to delete this image?')) {
            router.delete(`/admin/products/${product.id}/images/${img.id}`, {
                preserveScroll: true,
            });
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const variantImagesMap: Record<number, File> = {};
        const removeVariantIds: number[] = [];

        data.variants.forEach((v, idx) => {
            if (v.image_file) {
                const key = v.id ?? idx;
                variantImagesMap[key] = v.image_file;
            }
            if (v.remove_image && v.id) {
                removeVariantIds.push(v.id);
            }
        });

        const comboColorImagesMap: Record<number, File> = {};
        const cleanComboColors = data.combo_colors.map((c, idx) => {
            if (c.image_file) {
                comboColorImagesMap[idx] = c.image_file;
            }
            return {
                name: c.name,
                image_url: c.image_file ? null : c.image_url,
            };
        });

        const isCombo = data.combo_pack_size > 1;
        const keptVariantIds = new Set(data.variants.map((v) => v.id));
        const removedVariantIds = isCombo
            ? []
            : loadedVariants.flatMap((v) => (v.id && !keptVariantIds.has(v.id) ? [v.id] : []));

        transform((currentData) => ({
            ...currentData,
            // Combo stock is edited in its own field, so its hidden variant rows must not overwrite it.
            variants: isCombo ? [] : currentData.variants,
            removed_variant_ids: removedVariantIds,
            has_variants: currentData.combo_pack_size > 1 ? false : currentData.has_variants,
            combo_colors: cleanComboColors,
            combo_color_images: comboColorImagesMap,
            featured_image: featuredFile || null,
            featured_library_path: !featuredFile && featuredLibraryItem ? featuredLibraryItem.file_path : null,
            gallery_library_paths: galleryLibraryItems.map((item) => item.file_path),
            variant_images: variantImagesMap,
            remove_variant_images: removeVariantIds,
        }));

        post(`/admin/products/${product.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: (page) => {
                setFeaturedFile(null);
                setFeaturedLibraryItem(null);
                setGalleryLibraryItems([]);
                // Start the next edit from what was saved: new variant IDs and current stock.
                const saved = (page.props as unknown as ProductEditProps).product;
                const rows = toVariantRows(saved);
                const savedStock = rows[0] ? Number(rows[0].stock_quantity) : null;
                setLoadedVariants(rows);
                setData((prev) => ({
                    ...prev,
                    images: [],
                    variants: rows,
                    has_variants: Boolean(saved.has_variants),
                    stock_quantity: savedStock ?? prev.stock_quantity,
                    original_stock_quantity: savedStock,
                }));
            },
            onError: (formErrors) => {
                if (!formErrors.removed_variant_ids) return;
                // The server refused the removal, so put the rows back.
                setData((prev) => ({
                    ...prev,
                    variants: [
                        ...loadedVariants.filter((v) => v.id && removedVariantIds.includes(v.id)),
                        ...prev.variants,
                    ],
                }));
            },
        });
    };

    const handleDeleteProduct = () => {
        setIsDeletingProduct(true);
        router.delete(`/admin/products/${product.id}`, {
            onFinish: () => {
                setIsDeletingProduct(false);
                setShowDeleteModal(false);
            },
        });
    };

    const handleDuplicateProduct = () => {
        setIsDuplicating(true);
        router.post(
            `/admin/products/${product.id}/duplicate`,
            {},
            {
                onFinish: () => setIsDuplicating(false),
            }
        );
    };

    const calculateDiscountPercent = (): number | null => {
        const reg = parseFloat(data.regular_price);
        const sale = parseFloat(data.sale_price);
        if (!isNaN(reg) && !isNaN(sale) && reg > 0 && sale < reg) {
            return Math.round(((reg - sale) / reg) * 100);
        }
        return null;
    };

    const discountPercent = calculateDiscountPercent();

    return (
        <AdminLayout
            title={`${bn ? 'সম্পাদনা' : 'Edit'}: ${product.title}`}
            subtitle={bn ? "পণ্যের বিবরণ, ভ্যারিয়েন্টের মূল্য, স্টক ও ছবি সম্পাদনা করুন।" : "Modify product specifications, variant pricing, inventory stock, and media gallery."}
            actions={
                <div className="flex items-center space-x-2.5">
                    <Link href="/admin/products">
                        <Button variant="outline" size="sm">
                            <ArrowLeft className="w-4 h-4 mr-1.5" />
                            {bn ? "পণ্যের তালিকায় ফিরুন" : "Back to Products"}
                        </Button>
                    </Link>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isDuplicating}
                        onClick={handleDuplicateProduct}
                    >
                        <Copy className="w-4 h-4 mr-1.5" />
                        {bn ? "অনুলিপি" : "Duplicate"}
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                        onClick={handleSubmit}
                    >
                        <Check className="w-4 h-4 mr-1.5" />
                        {bn ? "পরিবর্তন সংরক্ষণ" : "Save Changes"}
                    </Button>
                </div>
            }
        >
            <Head title={`${bn ? 'সম্পাদনা' : 'Edit'} ${product.title} - ${bn ? 'অ্যাডমিন' : 'Admin'}`} />

            <form onSubmit={handleSubmit} className="max-w-5xl mx-auto space-y-6">
                {/* General Information */}
                <Card padding="md" className="space-y-4">
                    <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                        <Package className="w-5 h-5 text-primary-600" />
                        <h3 className="text-base font-bold text-gray-900">{bn ? "সাধারণ তথ্য" : "General Information"}</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                {bn ? "পণ্যের নাম" : "Product Title"} <span className="text-rose-600">*</span>
                            </label>
                            <input
                                type="text"
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                className="w-full text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                required
                            />
                            {errors.title && (
                                <p className="text-xs text-rose-600 mt-1 font-medium">
                                    {errors.title}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                {bn ? "URL স্লাগ" : "URL Slug"}
                            </label>
                            <div className="flex rounded-lg shadow-2xs">
                                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-400 text-xs font-mono">
                                    /
                                </span>
                                <input
                                    type="text"
                                    value={data.slug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    className="w-full text-sm rounded-r-lg border-gray-300 font-mono text-xs focus:border-primary-500 focus:ring-primary-500"
                                />
                            </div>
                            {errors.slug && (
                                <p className="text-xs text-rose-600 mt-1 font-medium">
                                    {errors.slug}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                {bn ? "অবস্থা" : "Status"}
                            </label>
                            <select
                                value={data.status}
                                onChange={(e) =>
                                    setData(
                                        'status',
                                        e.target.value as 'draft' | 'active' | 'archived'
                                    )
                                }
                                className="w-full text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                            >
                                <option value="active">{bn ? "সক্রিয় (দৃশ্যমান)" : "Active (Visible)"}</option>
                                <option value="draft">{bn ? "খসড়া (অপ্রকাশিত)" : "Draft (Unpublished)"}</option>
                                <option value="archived">{bn ? "আর্কাইভ করা" : "Archived"}</option>
                            </select>
                            {errors.status && (
                                <p className="text-xs text-rose-600 mt-1 font-medium">
                                    {errors.status}
                                </p>
                            )}
                        </div>

                        <div className="sm:col-span-2">
                            <RichTextEditor
                                language={language}
                                label={bn ? "বিবরণ" : "Description"}
                                placeholder={bn ? "পণ্যের বৈশিষ্ট্য, উপাদান, বিবরণ ও ওয়ারেন্টির তথ্য লিখুন..." : "Write key marketing highlights, materials, specifications, and warranty info..."}
                                value={data.description}
                                onChange={(content) => setData('description', content)}
                                error={errors.description}
                                minHeight="200px"
                            />
                        </div>
                    </div>
                </Card>

                {/* Categories */}
                {categories && categories.length > 0 && (
                    <Card padding="md" className="space-y-4">
                        <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                            <FolderTree className="w-5 h-5 text-primary-600" />
                            <div>
                                <h3 className="text-base font-bold text-gray-900">{bn ? "ক্যাটাগরি" : "Categories"}</h3>
                                <p className="text-xs text-gray-500">
                                    {bn ? "পণ্যটি এক বা একাধিক স্টোর ক্যাটাগরিতে যুক্ত করুন।" : "Assign this product to one or more storefront categories."}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {categories.map((cat) => {
                                const isChecked = data.category_ids.includes(cat.id);
                                return (
                                    <label
                                        key={cat.id}
                                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-sm transition ${
                                            isChecked
                                                ? 'border-primary-500 bg-primary-50/40 text-primary-900 font-semibold'
                                                : 'border-gray-200 text-gray-700 hover:border-gray-300'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setData('category_ids', [...data.category_ids, cat.id]);
                                                } else {
                                                    setData(
                                                        'category_ids',
                                                        data.category_ids.filter((id) => id !== cat.id)
                                                    );
                                                }
                                            }}
                                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                        />
                                        <span className="truncate">
                                            {cat.parent_id ? `↳ ${cat.name}` : cat.name}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </Card>
                )}

                {/* Pricing Structure */}
                <Card padding="md" className="space-y-4">
                    <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                        <Tag className="w-5 h-5 text-primary-600" />
                        <h3 className="text-base font-bold text-gray-900">{bn ? "মূল্য ও ছাড়" : "Pricing & Discounts"}</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                {bn ? "নিয়মিত মূল মূল্য (টাকা ৳)" : "Regular Base Price (BDT ৳)"} <span className="text-rose-600">*</span>
                            </label>
                            <div className="relative rounded-lg shadow-2xs">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-medium">
                                    ৳
                                </span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.regular_price}
                                    onChange={(e) => setData('regular_price', e.target.value)}
                                    className="w-full pl-8 text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                    required
                                />
                            </div>
                            {errors.regular_price && (
                                <p className="text-xs text-rose-600 mt-1 font-medium">
                                    {errors.regular_price}
                                </p>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                    {bn ? "ছাড়ের মূল্য (টাকা ৳)" : "Sale Promotional Price (BDT ৳)"}
                                </label>
                                {discountPercent !== null && (
                                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        {bn ? 'সাশ্রয়' : 'Save'} {bn ? discountPercent.toLocaleString('bn-BD') : discountPercent}%
                                    </span>
                                )}
                            </div>
                            <div className="relative rounded-lg shadow-2xs">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-medium">
                                    ৳
                                </span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder={bn ? "ঐচ্ছিক" : "Optional"}
                                    value={data.sale_price}
                                    onChange={(e) => setData('sale_price', e.target.value)}
                                    className="w-full pl-8 text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                />
                            </div>
                            {errors.sale_price && (
                                <p className="text-xs text-rose-600 mt-1 font-medium">
                                    {errors.sale_price}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-100">
                        <label className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_free_shipping}
                                onChange={(e) => setData('is_free_shipping', e.target.checked)}
                                className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div>
                                <span className="text-sm font-semibold text-gray-900 block">
                                    {bn ? 'ফ্রি ডেলিভারি (Free Delivery)' : 'Free Delivery'}
                                </span>
                                <span className="text-xs text-gray-500">
                                    {bn
                                        ? 'অর্ডারের সব পণ্যে এটি চালু থাকলে ডেলিভারি চার্জ ৳0 (ফ্রি) হবে। সাথে এটি বন্ধ থাকা কোনো পণ্য থাকলে সাধারণ ডেলিভারি চার্জ লাগবে।'
                                        : 'Delivery is free (৳0) when every product in the order has this enabled. If the order also has a product without it, the normal delivery charge applies.'}
                                </span>
                            </div>
                        </label>
                    </div>
                </Card>

                {/* Variants & Inventory */}
                <Card padding="md" className="space-y-4">
                    {/* Combo Pack Selector */}
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                                    {bn ? "কম্বো প্যাকের ধরন (কত পিস?)" : "Combo Pack Mode (কত পিসের কম্বো প্যাক?)"}
                                </label>
                                <p className="text-xs text-gray-600 mt-0.5">
                                    {bn ? '২ বা তার বেশি পিস বাছলে পণ্যের পেজে রঙ ও সাধারণ সাইজ বাছাইয়ের জন্য [ + ] বক্স দেখাবে।' : 'For two or more pieces, the product page shows [ + ] boxes for choosing colors and a common size.'}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                            {[
                                { size: 1, label: '1 Piece (Single)' },
                                { size: 2, label: '2 Pcs Combo' },
                                { size: 3, label: '3 Pcs Combo' },
                                { size: 4, label: '4 Pcs Combo' },
                                { size: 5, label: '5 Pcs Combo' },
                                { size: 6, label: '6 Pcs Combo' },
                            ].map((opt) => {
                                const isActive = (data.combo_pack_size || 1) === opt.size;
                                return (
                                    <button
                                        key={opt.size}
                                        type="button"
                                        onClick={() => {
                                            setData((prev) => ({
                                                ...prev,
                                                combo_pack_size: opt.size,
                                                has_variants: opt.size > 1 ? false : prev.has_variants,
                                            }));
                                        }}
                                        className={`px-3 py-2 rounded-lg text-xs font-bold border transition text-center ${
                                            isActive
                                                ? 'bg-primary-600 text-white border-primary-600 shadow-xs'
                                                : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400'
                                        }`}
                                    >
                                        {bn ? (opt.size === 1 ? '১ পিস (একক)' : `${opt.size.toLocaleString('bn-BD')} পিস কম্বো`) : opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {data.combo_pack_size > 1 ? (
                        <ComboOptionsEditor
                            language={language}
                            comboPackSize={data.combo_pack_size}
                            colors={data.combo_colors}
                            onChangeColors={(colors) => setData('combo_colors', colors)}
                            sizes={data.combo_sizes}
                            onChangeSizes={(sizes) => setData('combo_sizes', sizes)}
                            stockQuantity={data.stock_quantity}
                            onChangeStockQuantity={(qty) => setData('stock_quantity', qty)}
                            manageStock={data.manage_stock}
                            onChangeManageStock={(manage) => setData('manage_stock', manage)}
                        />
                    ) : (
                        <>
                            <VariantGenerator
                                language={language}
                                variants={data.variants}
                                onChangeVariants={(newVariants) => {
                                    setData((prev) => ({
                                        ...prev,
                                        variants: newVariants,
                                        has_variants: newVariants.length > 1 ? true : prev.has_variants,
                                    }));
                                }}
                                basePrice={data.regular_price}
                                baseSalePrice={data.sale_price}
                                productSlug={data.slug}
                            />
                            {removalError && (
                                <p role="alert" className="text-xs text-rose-600 mt-2 font-medium">
                                    {removalError}
                                </p>
                            )}
                            {errors.variants && (
                                <p className="text-xs text-rose-600 mt-2 font-medium">
                                    {errors.variants}
                                </p>
                            )}
                        </>
                    )}
                </Card>

                {/* Media & Gallery Images */}
                <Card padding="md" className="space-y-4">
                    <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
                        <UploadCloud className="w-5 h-5 text-primary-600" />
                        <div>
                            <h3 className="text-base font-bold text-gray-900">
                                {bn ? "পণ্য ও গ্যালারির ছবি" : "Media & Gallery Images"}
                            </h3>
                            <p className="text-xs text-gray-500">
                                {bn ? "বিদ্যমান ছবি পরিচালনা করুন বা নতুন ছবি যোগ করুন। তারকা চিহ্ন প্রধান ছবিটি নির্দেশ করে।" : "Manage existing product photos or attach new ones. Star icon marks the primary thumbnail."}
                            </p>
                        </div>
                    </div>

                    <ImageUploader
                        language={language}
                        existingImages={product.images}
                        newFiles={data.images}
                        onFilesSelected={handleFilesSelected}
                        onRemoveNewFile={handleRemoveNewFile}
                        onSetPrimaryExistingImage={handleSetPrimaryImage}
                        onDeleteExistingImage={handleDeleteExistingImage}
                        featuredFile={featuredFile}
                        featuredLibraryItem={featuredLibraryItem}
                        onFeaturedFileChange={setFeaturedFile}
                        onFeaturedLibrarySelect={setFeaturedLibraryItem}
                        galleryLibraryItems={galleryLibraryItems}
                        onGalleryLibraryAdd={(items) =>
                            setGalleryLibraryItems((prev) => [...prev, ...items])
                        }
                        onRemoveGalleryLibraryItem={(idx) =>
                            setGalleryLibraryItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        error={errors.images}
                    />
                </Card>

                {/* Danger Zone: Delete Product */}
                <Card padding="md" className="border-rose-200 bg-rose-50/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h4 className="text-sm font-bold text-rose-900">{bn ? "সতর্কতামূলক কাজ" : "Danger Zone"}</h4>
                            <p className="text-xs text-rose-600">
                                {bn ? "সব ভ্যারিয়েন্ট ও ছবিসহ এই পণ্য স্থায়ীভাবে মুছে ফেলুন।" : "Permanently delete this product along with all variants and images."}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => setShowDeleteModal(true)}
                        >
                            <Trash2 className="w-3.5 h-3.5 mr-1" />
                            {bn ? "পণ্য মুছুন" : "Delete Product"}
                        </Button>
                    </div>
                </Card>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                    <Link href="/admin/products">
                        <Button variant="outline" size="md">
                            {bn ? "বাতিল" : "Cancel"}
                        </Button>
                    </Link>
                    <Button type="submit" variant="primary" size="md" isLoading={processing}>
                        <Check className="w-4 h-4 mr-1.5" />
                        {bn ? "পণ্য আপডেট করুন" : "Update Product"}
                    </Button>
                </div>
            </form>

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div ref={deleteDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="product-edit-delete-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-xs">
                    <Card padding="md" className="max-w-md w-full shadow-xl">
                        <div className="flex items-start space-x-3.5">
                            <div className="p-2.5 rounded-full bg-rose-50 text-rose-600">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                                <h3 id="product-edit-delete-title" className="text-base font-bold text-gray-900">
                                    {bn ? 'মুছবেন' : 'Delete'} &ldquo;{product.title}&rdquo;?
                                </h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    {bn ? "আপনি কি পণ্যটি মুছতে চান? এর সব ভ্যারিয়েন্ট, SKU এবং ছবি স্থায়ীভাবে মুছে যাবে। আগে অর্ডার হয়ে থাকলে পণ্যটি মোছা হবে না, আর্কাইভ হবে।" : "Are you sure you want to delete this product? All attached variants, SKUs, and media images will be permanently removed. If it already has orders, it will be archived instead."}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end space-x-2.5 mt-6 pt-4 border-t border-gray-100">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowDeleteModal(false)}
                                disabled={isDeletingProduct}
                            >
                                {bn ? "বাতিল" : "Cancel"}
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                isLoading={isDeletingProduct}
                                onClick={handleDeleteProduct}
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
