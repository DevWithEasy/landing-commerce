import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, FolderTree, Layers, Package, Tag, UploadCloud } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Button } from '@/Shared/Button';
import { Card } from '@/Shared/Card';
import { ComboOptionsEditor, type ComboColorRow } from '@/Shared/ComboOptionsEditor';
import { ImageUploader } from '@/Shared/ImageUploader';
import { RichTextEditor } from '@/Shared/RichTextEditor';
import type { VariantRowItem } from '@/Shared/VariantGenerator';
import { VariantGenerator } from '@/Shared/VariantGenerator';
import type { MediaLibraryItem } from '@/types';

interface CreateProductFormData {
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
    status: 'draft' | 'active' | 'archived';
    stock_quantity: number;
    manage_stock: boolean;
    category_ids: number[];
    variants: VariantRowItem[];
    featured_image?: File | null;
    featured_library_path?: string | null;
    images: File[];
    gallery_library_paths?: string[];
    variant_images?: Record<number, File>;
}

export default function Create({
    categories = [],
}: {
    categories?: Array<{ id: number; name: string; parent_id: number | null }>;
}) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const [featuredFile, setFeaturedFile] = useState<File | null>(null);
    const [featuredLibraryItem, setFeaturedLibraryItem] = useState<MediaLibraryItem | null>(null);
    const [galleryLibraryItems, setGalleryLibraryItems] = useState<MediaLibraryItem[]>([]);

    const { data, setData, post, processing, errors, transform } = useForm<CreateProductFormData>({
        title: '',
        slug: '',
        description: '',
        regular_price: '',
        sale_price: '',
        has_variants: false,
        is_free_shipping: false,
        combo_pack_size: 1,
        combo_colors: [
            { name: '', image_url: null, image_file: null },
            { name: '', image_url: null, image_file: null },
        ],
        combo_color_images: {},
        combo_sizes: ['M', 'L', 'XL', 'XXL'],
        status: 'active',
        stock_quantity: 10,
        manage_stock: true,
        category_ids: [],
        variants: [],
        featured_image: null,
        featured_library_path: null,
        images: [],
        gallery_library_paths: [],
        variant_images: {},
    });

    const [autoSlug, setAutoSlug] = useState(true);

    const handleTitleChange = (title: string) => {
        setData((prev) => ({
            ...prev,
            title,
            slug: autoSlug
                ? title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '')
                : prev.slug,
        }));
    };

    const handleFilesSelected = (incomingFiles: File[]) => {
        setData('images', [...data.images, ...incomingFiles]);
    };

    const handleRemoveFile = (index: number) => {
        setData(
            'images',
            data.images.filter((_, i) => i !== index)
        );
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        const variantImagesMap: Record<number, File> = {};
        data.variants.forEach((v, idx) => {
            if (v.image_file) {
                variantImagesMap[idx] = v.image_file;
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

        transform((currentData) => ({
            ...currentData,
            has_variants: currentData.combo_pack_size > 1 ? false : currentData.has_variants,
            combo_colors: cleanComboColors,
            combo_color_images: comboColorImagesMap,
            featured_image: featuredFile || null,
            featured_library_path: !featuredFile && featuredLibraryItem ? featuredLibraryItem.file_path : null,
            gallery_library_paths: galleryLibraryItems.map((item) => item.file_path),
            variant_images: variantImagesMap,
        }));

        post('/admin/products', {
            forceFormData: true,
        });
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
            title={bn ? "নতুন পণ্য তৈরি" : "Create New Product"}
            subtitle={bn ? "আপনার ক্যাটালগে একক বা একাধিক ভ্যারিয়েন্টের পণ্য যোগ করুন।" : "Add a standalone or multi-variant product to your landing commerce catalog."}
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
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                        onClick={handleSubmit}
                    >
                        <Check className="w-4 h-4 mr-1.5" />
                        {bn ? "পণ্য সংরক্ষণ" : "Save Product"}
                    </Button>
                </div>
            }
        >
            <Head title={bn ? "পণ্য তৈরি - অ্যাডমিন" : "Create Product - Admin"} />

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
                                placeholder={bn ? "যেমন: প্রিমিয়াম লেদার ওয়ালেট" : "e.g., Premium Leather Minimalist Wallet"}
                                value={data.title}
                                onChange={(e) => handleTitleChange(e.target.value)}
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
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                    {bn ? "URL স্লাগ" : "URL Slug"}
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setAutoSlug(!autoSlug)}
                                    className="text-[11px] text-primary-600 hover:text-primary-700"
                                >
                                    {autoSlug ? (bn ? 'নিজে লিখুন' : 'Manual Edit') : (bn ? 'স্বয়ংক্রিয়ভাবে তৈরি' : 'Auto Generate')}
                                </button>
                            </div>
                            <div className="flex rounded-lg shadow-2xs">
                                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-400 text-xs font-mono">
                                    /
                                </span>
                                <input
                                    type="text"
                                    placeholder="product-slug"
                                    value={data.slug}
                                    readOnly={autoSlug}
                                    onChange={(e) => setData('slug', e.target.value)}
                                    className={`w-full text-sm rounded-r-lg border-gray-300 font-mono text-xs focus:border-primary-500 focus:ring-primary-500 ${
                                        autoSlug ? 'bg-gray-50 text-gray-500' : 'bg-white'
                                    }`}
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
                                <option value="active">{bn ? "সক্রিয় (স্টোরে দৃশ্যমান)" : "Active (Visible on Storefront)"}</option>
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
                                {bn ? "নিয়মিত মূল্য (টাকা ৳)" : "Regular Price (BDT ৳)"} <span className="text-rose-600">*</span>
                            </label>
                            <div className="relative rounded-lg shadow-2xs">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 font-medium">
                                    ৳
                                </span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="1200.00"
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
                                    {bn ? "বিক্রয় মূল্য (টাকা ৳)" : "Sale Price (BDT ৳)"}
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
                                    placeholder={bn ? "950.00 (ঐচ্ছিক ছাড়ের মূল্য)" : "950.00 (optional promotional price)"}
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

                {/* Variants & Stock Matrix */}
                <Card padding="md" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                        <div className="flex items-center space-x-2">
                            <Layers className="w-5 h-5 text-primary-600" />
                            <div>
                                <h3 className="text-base font-bold text-gray-900">
                                    {bn ? "পণ্যের ভ্যারিয়েন্ট, কম্বো প্যাক ও স্টক" : "Product Variants, Combo Pack & Inventory"}
                                </h3>
                                <p className="text-xs text-gray-500">
                                    {bn ? "একক পণ্য বা একাধিক পিসের কম্বো প্যাক বাছুন এবং রঙ ও সাইজের ভ্যারিয়েন্ট নির্ধারণ করুন।" : "Choose single piece or multi-piece combo pack (+ slot boxes) and configure Color & Size variants."}
                                </p>
                            </div>
                        </div>

                        {data.combo_pack_size <= 1 && (
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.has_variants}
                                    onChange={(e) => setData('has_variants', e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                                <span className="ml-2 text-xs font-semibold text-gray-700">
                                    {bn ? "একাধিক ভ্যারিয়েন্ট আছে" : "Has Multiple Variants"}
                                </span>
                            </label>
                        )}
                    </div>

                    {/* Combo Pack Selector */}
                    <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                                    {bn ? "কম্বো প্যাকের ধরন (কত পিস?)" : "Combo Pack Mode (কত পিসের কম্বো প্যাক?)"}
                                </label>
                                <p className="text-xs text-gray-600 mt-0.5">
                                    {bn ? '২ বা তার বেশি পিস বাছলে ভ্যারিয়েন্ট তৈরি করতে হবে না। রঙের নাম, ছবি ও সাইজ দিলে গ্রাহক [ + ] বক্স থেকে বাছাই করতে পারবেন।' : 'For two or more pieces, add color names, images and sizes; customers choose them from the [ + ] boxes without generating variants.'}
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
                    ) : !data.has_variants ? (
                        /* Standalone Inventory Settings */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "উপলব্ধ স্টকের পরিমাণ" : "Available Stock Quantity"}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={data.stock_quantity}
                                    disabled={!data.manage_stock}
                                    onChange={(e) =>
                                        setData('stock_quantity', parseInt(e.target.value) || 0)
                                    }
                                    className="w-full text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500 disabled:bg-gray-100"
                                />
                                {errors.stock_quantity && (
                                    <p className="text-xs text-rose-600 mt-1 font-medium">
                                        {errors.stock_quantity}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center pt-6">
                                <label className="flex items-center space-x-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.manage_stock}
                                        onChange={(e) => setData('manage_stock', e.target.checked)}
                                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                                    />
                                    <span className="text-xs font-medium text-gray-700">
                                        {bn ? "এই পণ্যের স্টক স্বয়ংক্রিয়ভাবে হিসাব করুন" : "Track inventory for this product automatically"}
                                    </span>
                                </label>
                            </div>
                        </div>
                    ) : (
                        /* Multi-Variant Matrix Generator */
                        <div className="pt-2">
                            <VariantGenerator
                                language={language}
                                variants={data.variants}
                                onChangeVariants={(newVariants) => setData('variants', newVariants)}
                                basePrice={data.regular_price}
                                baseSalePrice={data.sale_price}
                                productSlug={data.slug}
                            />
                            {errors.variants && (
                                <p className="text-xs text-rose-600 mt-2 font-medium">
                                    {errors.variants}
                                </p>
                            )}
                        </div>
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
                                {bn ? "পণ্যের ছবি আপলোড করুন। উচ্চ রেজল্যুশনের ছবি স্বয়ংক্রিয়ভাবে responsive WebP-তে রূপান্তরিত হবে।" : "Upload product photos. High-resolution images will be automatically optimized to responsive WebP."}
                            </p>
                        </div>
                    </div>

                    <ImageUploader
                        language={language}
                        newFiles={data.images}
                        onFilesSelected={handleFilesSelected}
                        onRemoveNewFile={handleRemoveFile}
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

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                    <Link href="/admin/products">
                        <Button variant="outline" size="md">
                            {bn ? "বাতিল" : "Cancel"}
                        </Button>
                    </Link>
                    <Button type="submit" variant="primary" size="md" isLoading={processing}>
                        <Check className="w-4 h-4 mr-1.5" />
                        {bn ? "পণ্য তৈরি ও প্রকাশ করুন" : "Create & Publish Product"}
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
