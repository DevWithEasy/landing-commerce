import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    FolderOpen,
    FolderTree,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { MediaPickerModal } from '@/Builder/components/MediaPickerModal';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Button } from '@/Shared/Button';
import { Pagination } from '@/Shared/Pagination';
import { SafeImage } from '@/Shared/SafeImage';
import type { Category, CategoryIndexProps, MediaLibraryItem } from '@/types';

export default function CategoryIndex({
    categories,
    rootCategories,
    filters,
}: CategoryIndexProps) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const [search, setSearch] = useState(filters.search || '');

    // Media Picker Target State
    type MediaTarget = 'create' | 'edit' | null;
    const [mediaPickerTarget, setMediaPickerTarget] = useState<MediaTarget>(null);

    // Create Modal State
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [createName, setCreateName] = useState('');
    const [createSlug, setCreateSlug] = useState('');
    const [createParentId, setCreateParentId] = useState('');
    const [createDescription, setCreateDescription] = useState('');
    const [createSortOrder, setCreateSortOrder] = useState('0');
    const [createIsActive, setCreateIsActive] = useState(true);
    const [createImage, setCreateImage] = useState<File | null>(null);
    const [createImagePath, setCreateImagePath] = useState<string | null>(null);
    const [createImagePreview, setCreateImagePreview] = useState<string | null>(null);

    // Edit Modal State
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [editName, setEditName] = useState('');
    const [editSlug, setEditSlug] = useState('');
    const [editParentId, setEditParentId] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editSortOrder, setEditSortOrder] = useState('0');
    const [editIsActive, setEditIsActive] = useState(true);
    const [editImage, setEditImage] = useState<File | null>(null);
    const [editImagePath, setEditImagePath] = useState<string | null>(null);
    const [editImagePreview, setEditImagePreview] = useState<string | null>(null);
    const [editRemoveImage, setEditRemoveImage] = useState(false);

    // Delete Modal State
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

    // Submission & Feedback
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const createDialog = useAdminDialogFocus(isCreateOpen, () => setIsCreateOpen(false));
    const editDialog = useAdminDialogFocus(isEditOpen, () => setIsEditOpen(false));
    const deleteDialog = useAdminDialogFocus(isDeleteOpen, () => setIsDeleteOpen(false));

    // Filter Search
    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/categories',
            { search: search.trim() },
            { preserveState: true, replace: true }
        );
    };

    const handleClearSearch = () => {
        setSearch('');
        router.get('/admin/categories', {}, { preserveState: true, replace: true });
    };

    // Toggle Active Status
    const handleToggleStatus = (category: Category) => {
        router.post(
            `/admin/categories/${category.id}/toggle`,
            {},
            { preserveScroll: true }
        );
    };

    // Handle Image Selection from File Input
    const handleImageChange = (
        e: ChangeEvent<HTMLInputElement>,
        isEdit: boolean
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (isEdit) {
            setEditImage(file);
            setEditImagePath(null);
            setEditImagePreview(URL.createObjectURL(file));
            setEditRemoveImage(false);
        } else {
            setCreateImage(file);
            setCreateImagePath(null);
            setCreateImagePreview(URL.createObjectURL(file));
        }
    };

    // Handle Image Selection from Media Library
    const handleMediaSelect = (item: MediaLibraryItem) => {
        if (mediaPickerTarget === 'edit') {
            setEditImage(null);
            setEditImagePath(item.file_path);
            setEditImagePreview(item.url);
            setEditRemoveImage(false);
        } else if (mediaPickerTarget === 'create') {
            setCreateImage(null);
            setCreateImagePath(item.file_path);
            setCreateImagePreview(item.url);
        }
        setMediaPickerTarget(null);
    };

    const handleRemoveCreateImage = () => {
        setCreateImage(null);
        setCreateImagePath(null);
        setCreateImagePreview(null);
    };

    const handleRemoveEditImage = () => {
        setEditImage(null);
        setEditImagePath(null);
        setEditImagePreview(null);
        setEditRemoveImage(true);
    };

    // Open Edit Modal
    const openEditModal = (cat: Category) => {
        setEditingCategory(cat);
        setEditName(cat.name);
        setEditSlug(cat.slug);
        setEditParentId(cat.parent_id ? String(cat.parent_id) : '');
        setEditDescription(cat.description || '');
        setEditSortOrder(String(cat.sort_order));
        setEditIsActive(cat.is_active);
        setEditImage(null);
        setEditImagePath(cat.image_path || null);
        setEditImagePreview(cat.image_url || null);
        setEditRemoveImage(false);
        setFormErrors({});
        setIsEditOpen(true);
    };

    // Create Category Form Submit
    const handleCreateSubmit = (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setFormErrors({});

        const formData = new FormData();
        formData.append('name', createName.trim());
        if (createSlug.trim()) formData.append('slug', createSlug.trim());
        if (createParentId) formData.append('parent_id', createParentId);
        if (createDescription.trim()) formData.append('description', createDescription.trim());
        formData.append('sort_order', createSortOrder);
        formData.append('is_active', createIsActive ? '1' : '0');
        if (createImage) {
            formData.append('image', createImage);
        } else if (createImagePath) {
            formData.append('image_path', createImagePath);
        }

        router.post('/admin/categories', formData, {
            preserveScroll: true,
            onSuccess: () => {
                setIsCreateOpen(false);
                setCreateName('');
                setCreateSlug('');
                setCreateParentId('');
                setCreateDescription('');
                setCreateSortOrder('0');
                setCreateIsActive(true);
                setCreateImage(null);
                setCreateImagePath(null);
                setCreateImagePreview(null);
            },
            onError: (errors) => {
                setFormErrors(errors as Record<string, string>);
            },
            onFinish: () => {
                setIsSubmitting(false);
            },
        });
    };

    // Edit Category Form Submit
    const handleEditSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingCategory) return;
        setIsSubmitting(true);
        setFormErrors({});

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('name', editName.trim());
        if (editSlug.trim()) formData.append('slug', editSlug.trim());
        if (editParentId) formData.append('parent_id', editParentId);
        if (editDescription.trim()) formData.append('description', editDescription.trim());
        formData.append('sort_order', editSortOrder);
        formData.append('is_active', editIsActive ? '1' : '0');

        if (editRemoveImage) {
            formData.append('remove_image', '1');
        } else if (editImage) {
            formData.append('image', editImage);
        } else if (editImagePath) {
            formData.append('image_path', editImagePath);
        }

        router.post(`/admin/categories/${editingCategory.id}`, formData, {
            preserveScroll: true,
            onSuccess: () => {
                setIsEditOpen(false);
                setEditingCategory(null);
                setEditImage(null);
                setEditImagePath(null);
                setEditImagePreview(null);
                setEditRemoveImage(false);
            },
            onError: (errors) => {
                setFormErrors(errors as Record<string, string>);
            },
            onFinish: () => {
                setIsSubmitting(false);
            },
        });
    };

    // Delete Category Submit
    const handleDeleteSubmit = () => {
        if (!deletingCategory) return;
        setIsSubmitting(true);

        router.delete(`/admin/categories/${deletingCategory.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleteOpen(false);
                setDeletingCategory(null);
            },
            onFinish: () => {
                setIsSubmitting(false);
            },
        });
    };

    return (
        <AdminLayout
            title={bn ? "ক্যাটাগরি ব্যবস্থাপনা" : "Category Management"}
            subtitle={bn ? "স্টোরের পণ্য মূল ক্যাটাগরি ও সাবক্যাটাগরিতে সাজান (সর্বোচ্চ ২ স্তর)।" : "Organize your store catalog into hierarchical root categories and subcategories (max 2 levels)."}
            actions={
                <Button
                    onClick={() => {
                        setFormErrors({});
                        setIsCreateOpen(true);
                    }}
                    className="flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" />
                    <span>{bn ? "ক্যাটাগরি যোগ করুন" : "Add Category"}</span>
                </Button>
            }
        >
            <Head title={bn ? "ক্যাটাগরি - অ্যাডমিন" : "Categories - Admin"} />

            {/* Search Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6">
                <form onSubmit={handleSearchSubmit} className="flex gap-3">
                    <div className="relative flex-1">
                        <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={bn ? "নাম বা স্লাগ দিয়ে ক্যাটাগরি খুঁজুন..." : "Search categories by name or slug..."}
                            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    <Button type="submit" variant="secondary">
                        {bn ? "খুঁজুন" : "Search"}
                    </Button>
                </form>
            </div>

            {/* Categories Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-medium">
                                <th className="py-3 px-4">{bn ? "ক্যাটাগরি" : "Category"}</th>
                                <th className="py-3 px-4">{bn ? "ক্যাটাগরির স্তর" : "Hierarchy"}</th>
                                <th className="py-3 px-4">{bn ? "স্লাগ" : "Slug"}</th>
                                <th className="py-3 px-4 text-center">{bn ? "পণ্য" : "Products"}</th>
                                <th className="py-3 px-4 text-center">{bn ? "ক্রম" : "Sort"}</th>
                                <th className="py-3 px-4 text-center">{bn ? "অবস্থা" : "Status"}</th>
                                <th className="py-3 px-4 text-right">{bn ? "করণীয়" : "Actions"}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-gray-800">
                            {categories.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-gray-500">
                                        <FolderTree className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                                        <p className="text-base font-medium">{bn ? "কোনো ক্যাটাগরি পাওয়া যায়নি" : "No categories found"}</p>
                                        <p className="text-xs text-gray-400 mt-1">
                                            {bn ? "প্রথম মূল ক্যাটাগরি তৈরি করতে উপরে ‘ক্যাটাগরি যোগ করুন’ চাপুন।" : "Click \"Add Category\" above to create your first root category."}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                categories.data.map((cat) => (
                                    <tr key={cat.id} className="hover:bg-gray-50 transition">
                                        <td className="py-3.5 px-4 flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                                                <SafeImage
                                                    src={cat.image_url}
                                                    alt={cat.name}
                                                    className="w-full h-full object-cover"
                                                    fallbackIcon={<FolderTree className="w-5 h-5 text-gray-400" />}
                                                    fallbackText=""
                                                />
                                            </div>
                                            <div>
                                                <div className="font-semibold text-gray-900">
                                                    {cat.name}
                                                </div>
                                                {cat.description && (
                                                    <div className="text-xs text-gray-400 truncate max-w-xs">
                                                        {cat.description}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            {cat.parent ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                                    <span>{bn ? "মূল ক্যাটাগরি:" : "Subcategory of:"}</span>
                                                    <strong>{cat.parent.name}</strong>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                    {bn ? "মূল ক্যাটাগরি" : "Root Category"}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-xs text-gray-500">
                                            {cat.slug}
                                        </td>
                                        <td className="py-3.5 px-4 text-center">
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                                {cat.products_count ?? 0}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-center text-xs text-gray-500 font-mono">
                                            {cat.sort_order}
                                        </td>
                                        <td className="py-3.5 px-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(cat)}
                                                aria-label={`${bn ? 'অবস্থা পরিবর্তন করুন:' : 'Toggle status:'} ${cat.name}`}
                                                aria-pressed={cat.is_active}
                                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                                    cat.is_active ? 'bg-primary-600' : 'bg-gray-200'
                                                }`}
                                            >
                                                <span
                                                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                        cat.is_active ? 'translate-x-4' : 'translate-x-0'
                                                    }`}
                                                />
                                            </button>
                                        </td>
                                        <td className="py-3.5 px-4 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(cat)}
                                                    className="p-1.5 rounded-lg text-gray-500 hover:text-primary-600 hover:bg-gray-100 transition"
                                                    title={bn ? "ক্যাটাগরি সম্পাদনা" : "Edit category"}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDeletingCategory(cat);
                                                        setIsDeleteOpen(true);
                                                    }}
                                                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-gray-100 transition"
                                                    title={bn ? "ক্যাটাগরি মুছুন" : "Delete category"}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {categories.total > categories.per_page && (
                    <div className="p-4 border-t border-gray-100">
                        <Pagination
                            language={language}
                            resultLabel={bn ? 'টি ক্যাটাগরি' : 'categories'}
                            links={categories.links}
                            from={categories.from}
                            to={categories.to}
                            total={categories.total}
                        />
                    </div>
                )}
            </div>

            {/* Create Category Modal */}
            {isCreateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                    <div ref={createDialog} role="dialog" aria-modal="true" aria-labelledby="category-create-heading" tabIndex={-1} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 my-8">
                        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
                            <h3 id="category-create-heading" className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Plus className="w-5 h-5 text-primary-600" />
                                <span>{bn ? "ক্যাটাগরি তৈরি করুন" : "Create Category"}</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="text-gray-400 hover:text-gray-600 p-1"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="category-create-name" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "ক্যাটাগরির নাম *" : "Category Name *"}
                                </label>
                                <input
                                    type="text"
                                    required
                                    id="category-create-name"
                                    value={createName}
                                    onChange={(e) => setCreateName(e.target.value)}
                                    placeholder={bn ? "যেমন: পোশাক, ইলেকট্রনিক্স" : "e.g. Men's Fashion, Electronics"}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.name && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-create-slug" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "স্লাগ (URL পরিচিতি)" : "Slug (URL identifier)"}
                                </label>
                                <input
                                    type="text"
                                    id="category-create-slug"
                                    value={createSlug}
                                    onChange={(e) => setCreateSlug(e.target.value)}
                                    placeholder={bn ? "স্বয়ংক্রিয়ভাবে তৈরি করতে ফাঁকা রাখুন" : "Leave blank to generate automatically"}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.slug && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.slug}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-create-parentid" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "মূল ক্যাটাগরি (সর্বোচ্চ ২ স্তর)" : "Parent Category (Max 2 Levels)"}
                                </label>
                                <select
                                    id="category-create-parentid"
                                    value={createParentId}
                                    onChange={(e) => setCreateParentId(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
                                >
                                    <option value="">{bn ? "কোনোটি নয় (মূল ক্যাটাগরি)" : "None (Top-level Root Category)"}</option>
                                    {rootCategories.map((rc) => (
                                        <option key={rc.id} value={rc.id}>
                                            {rc.name}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-gray-400 mt-1">
                                    {bn ? "মূল ক্যাটাগরি নির্বাচন করলে এটি একটি সাবক্যাটাগরি হবে (দ্বিতীয় স্তর)।" : "Assigning a parent makes this category a Subcategory (Level 2)."}
                                </p>
                                {formErrors.parent_id && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.parent_id}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-create-description" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "বিবরণ" : "Description"}
                                </label>
                                <textarea
                                    rows={2}
                                    id="category-create-description"
                                    value={createDescription}
                                    onChange={(e) => setCreateDescription(e.target.value)}
                                    placeholder={bn ? "এই ক্যাটাগরির সংক্ষিপ্ত বিবরণ" : "Brief summary of items in this category"}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.description && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.description}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="category-create-sortorder" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                        {bn ? "সাজানোর ক্রম" : "Sort Order"}
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        id="category-create-sortorder"
                                    value={createSortOrder}
                                        onChange={(e) => setCreateSortOrder(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    />
                                    {formErrors.sort_order && (
                                        <p className="text-xs text-red-600 mt-1">{formErrors.sort_order}</p>
                                    )}
                                </div>
                                <div className="flex items-center pt-5">
                                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={createIsActive}
                                            onChange={(e) => setCreateIsActive(e.target.checked)}
                                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                        />
                                        <span>{bn ? "সক্রিয় / দৃশ্যমান" : "Active / Visible"}</span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="category-create-image-0" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "ক্যাটাগরির ছবি (WebP, PNG, JPEG)" : "Category Image (WebP, PNG, JPEG)"}
                                </label>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        id="category-create-image-0"
                                            onChange={(e) => handleImageChange(e, false)}
                                        className="flex-1 min-w-0 text-xs text-gray-500 file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMediaPickerTarget('create')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition shrink-0 cursor-pointer shadow-xs"
                                    >
                                        <FolderOpen className="w-3.5 h-3.5 text-primary-600" />
                                        <span>{bn ? "মিডিয়া লাইব্রেরি" : "Media Library"}</span>
                                    </button>
                                </div>

                                {createImagePreview && (
                                    <div className="flex items-center gap-3 mt-2.5 p-2 bg-gray-50 rounded-xl border border-gray-200">
                                        <div className="w-14 h-14 rounded-lg border border-gray-200 overflow-hidden shrink-0 bg-white">
                                            <img
                                                src={createImagePreview}
                                                alt={bn ? "প্রিভিউ" : "Preview"}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-xs font-medium text-gray-800 block truncate">
                                                {createImage
                                                    ? createImage.name
                                                    : createImagePath
                                                      ? (bn ? 'মিডিয়া লাইব্রেরি থেকে বাছাই করা' : 'Selected from Media Library')
                                                      : (bn ? 'নতুন ক্যাটাগরির ছবি' : 'New Category Image')}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleRemoveCreateImage}
                                                className="text-xs text-rose-600 hover:text-rose-700 font-semibold hover:underline mt-0.5 cursor-pointer"
                                            >
                                                {bn ? "ছবি সরান" : "Remove Image"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {formErrors.image && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.image}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setIsCreateOpen(false)}
                                    disabled={isSubmitting}
                                >
                                    {bn ? "বাতিল" : "Cancel"}
                                </Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? (bn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (bn ? 'ক্যাটাগরি তৈরি করুন' : 'Create Category')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Category Modal */}
            {isEditOpen && editingCategory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
                    <div ref={editDialog} role="dialog" aria-modal="true" aria-labelledby="category-edit-heading" tabIndex={-1} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-200 my-8">
                        <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
                            <h3 id="category-edit-heading" className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Pencil className="w-5 h-5 text-primary-600" />
                                <span>{bn ? 'ক্যাটাগরি সম্পাদনা:' : 'Edit Category:'} {editingCategory.name}</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsEditOpen(false)}
                                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                                className="text-gray-400 hover:text-gray-600 p-1"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="category-edit-name" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "ক্যাটাগরির নাম *" : "Category Name *"}
                                </label>
                                <input
                                    type="text"
                                    required
                                    id="category-edit-name"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.name && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-edit-slug" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "স্লাগ (URL পরিচিতি)" : "Slug (URL identifier)"}
                                </label>
                                <input
                                    type="text"
                                    id="category-edit-slug"
                                    value={editSlug}
                                    onChange={(e) => setEditSlug(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.slug && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.slug}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-edit-parentid" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "মূল ক্যাটাগরি (সর্বোচ্চ ২ স্তর)" : "Parent Category (Max 2 Levels)"}
                                </label>
                                <select
                                    id="category-edit-parentid"
                                    value={editParentId}
                                    onChange={(e) => setEditParentId(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
                                >
                                    <option value="">{bn ? "কোনোটি নয় (মূল ক্যাটাগরি)" : "None (Top-level Root Category)"}</option>
                                    {rootCategories
                                        .filter((rc) => rc.id !== editingCategory.id)
                                        .map((rc) => (
                                            <option key={rc.id} value={rc.id}>
                                                {rc.name}
                                            </option>
                                        ))}
                                </select>
                                <p className="text-xs text-gray-400 mt-1">
                                    {bn ? "সাবক্যাটাগরির অধীনে আরও ক্যাটাগরি রাখা যায় না। কোনো ক্যাটাগরিকে নিজের মূল ক্যাটাগরি করা যায় না।" : "A subcategory cannot have children. A root category cannot be assigned to itself."}
                                </p>
                                {formErrors.parent_id && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.parent_id}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="category-edit-description" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "বিবরণ" : "Description"}
                                </label>
                                <textarea
                                    rows={2}
                                    id="category-edit-description"
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                                {formErrors.description && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.description}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="category-edit-sortorder" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                        {bn ? "সাজানোর ক্রম" : "Sort Order"}
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        id="category-edit-sortorder"
                                    value={editSortOrder}
                                        onChange={(e) => setEditSortOrder(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    />
                                    {formErrors.sort_order && (
                                        <p className="text-xs text-red-600 mt-1">{formErrors.sort_order}</p>
                                    )}
                                </div>
                                <div className="flex items-center pt-5">
                                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={editIsActive}
                                            onChange={(e) => setEditIsActive(e.target.checked)}
                                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                                        />
                                        <span>{bn ? "সক্রিয় / দৃশ্যমান" : "Active / Visible"}</span>
                                    </label>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="category-edit-image-0" className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                                    {bn ? "ছবি পরিবর্তন করুন (WebP, PNG, JPEG)" : "Change Image (WebP, PNG, JPEG)"}
                                </label>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        id="category-edit-image-0"
                                            onChange={(e) => handleImageChange(e, true)}
                                        className="flex-1 min-w-0 text-xs text-gray-500 file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMediaPickerTarget('edit')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition shrink-0 cursor-pointer shadow-xs"
                                    >
                                        <FolderOpen className="w-3.5 h-3.5 text-primary-600" />
                                        <span>{bn ? "মিডিয়া লাইব্রেরি" : "Media Library"}</span>
                                    </button>
                                </div>

                                {editImagePreview && (
                                    <div className="flex items-center gap-3 mt-2.5 p-2 bg-gray-50 rounded-xl border border-gray-200">
                                        <div className="w-14 h-14 rounded-lg border border-gray-200 overflow-hidden shrink-0 bg-white">
                                            <img
                                                src={editImagePreview}
                                                alt={bn ? "প্রিভিউ" : "Preview"}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <span className="text-xs font-medium text-gray-800 block truncate">
                                                {editImage
                                                    ? editImage.name
                                                    : editImagePath
                                                      ? (bn ? 'মিডিয়া লাইব্রেরি থেকে বাছাই করা' : 'Selected from Media Library')
                                                      : (bn ? 'বর্তমান ক্যাটাগরির ছবি' : 'Current Category Image')}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleRemoveEditImage}
                                                className="text-xs text-rose-600 hover:text-rose-700 font-semibold hover:underline mt-0.5 cursor-pointer"
                                            >
                                                {bn ? "ছবি সরান" : "Remove Image"}
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {formErrors.image && (
                                    <p className="text-xs text-red-600 mt-1">{formErrors.image}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setIsEditOpen(false)}
                                    disabled={isSubmitting}
                                >
                                    {bn ? "বাতিল" : "Cancel"}
                                </Button>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? (bn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : (bn ? 'ক্যাটাগরি আপডেট করুন' : 'Update Category')}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteOpen && deletingCategory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div ref={deleteDialog} role="dialog" aria-modal="true" aria-labelledby="category-delete-heading" tabIndex={-1} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200">
                        <div className="flex items-center gap-3 text-red-600 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                                <AlertCircle className="w-6 h-6" />
                            </div>
                            <h3 id="category-delete-heading" className="text-lg font-bold text-gray-900">
                                {bn ? "ক্যাটাগরি মুছবেন?" : "Delete Category?"}
                            </h3>
                        </div>

                        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                            {bn ? 'আপনি কি এই ক্যাটাগরি মুছতে চান:' : 'Are you sure you want to delete category'}{' '}
                            <strong className="text-gray-900">{deletingCategory.name}</strong>?
                            {' '}{bn ? 'এর সাবক্যাটাগরিগুলো মূল স্তরে সরানো হবে এবং পণ্যগুলো ক্যাটালগে থাকবে।' : 'Any subcategories under it will be safely reassigned to root level, and assigned products will remain in the catalog.'}
                        </p>

                        <div className="flex items-center justify-end gap-3">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setIsDeleteOpen(false)}
                                disabled={isSubmitting}
                            >
                                {bn ? "বাতিল" : "Cancel"}
                            </Button>
                            <Button
                                type="button"
                                onClick={handleDeleteSubmit}
                                disabled={isSubmitting}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                {isSubmitting ? (bn ? 'মুছে ফেলা হচ্ছে...' : 'Deleting...') : (bn ? 'মুছে ফেলা নিশ্চিত করুন' : 'Confirm Delete')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <MediaPickerModal
                language={language}
                open={mediaPickerTarget !== null}
                onClose={() => setMediaPickerTarget(null)}
                onSelect={handleMediaSelect}
                title={bn ? "মিডিয়া লাইব্রেরি থেকে ক্যাটাগরির ছবি বাছুন" : "Select Category Image from Media Library"}
            />
        </AdminLayout>
    );
}
