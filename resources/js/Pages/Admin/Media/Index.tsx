import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { formatAdminDate } from '@/Shared/i18n/adminDate';
import { Head, router, usePage } from '@inertiajs/react';
import {
    ImagePlus,
    Images,
    Layers,
    Loader2,
    Package,
    Trash2,
    UploadCloud,
} from 'lucide-react';
import type { ChangeEvent, DragEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Button } from '@/Shared/Button';
import { Pagination } from '@/Shared/Pagination';
import { SafeImage } from '@/Shared/SafeImage';
import { MediaDetails } from './MediaDetails';
import type { MediaIndexProps, MediaLibraryItem } from '@/types';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 20;

function formatDate(value: string | null, bn: boolean): string {
    if (!value) {
        return '';
    }

    return formatAdminDate(value, bn ? 'bn-BD' : undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }, true);
}

export default function MediaIndex({ media, stats }: MediaIndexProps) {
    const { errors } = usePage<MediaIndexProps>().props;
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [selected, setSelected] = useState<string[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [deleteKeys, setDeleteKeys] = useState<string[]>([]);
    const isDeleteOpen = deleteKeys.length > 0;
    const deleteDialog = useAdminDialogFocus(isDeleteOpen, () => { if (!isDeleting) setDeleteKeys([]); });
    const [detailKey, setDetailKey] = useState<string | null>(null);
    const detailIndex = media.data.findIndex((item) => item.key === detailKey);
    const detail = detailIndex >= 0 ? media.data[detailIndex] : null;
    const previousItem = media.data[detailIndex - 1];
    const nextItem = media.data[detailIndex + 1];
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [uploadError, setUploadError] = useState<
        { kind: 'limit' | 'type' | 'failed' } | { kind: 'size'; filename: string } | { kind: 'server'; message: string } | null
    >(null);

    const pageKeys = useMemo(() => media.data.map((item) => item.key), [media.data]);
    const allSelected = pageKeys.length > 0 && pageKeys.every((key) => selected.includes(key));
    const uploadErrorMessage = !uploadError ? (errors.images ?? errors['images.0'] ?? null)
        : uploadError.kind === 'limit' ? (bn ? `একবারে সর্বোচ্চ ${number(MAX_FILES_PER_UPLOAD)}টি ছবি আপলোড করা যাবে।` : `You can upload up to ${MAX_FILES_PER_UPLOAD} images at a time.`)
        : uploadError.kind === 'type' ? (bn ? 'শুধু JPEG, PNG ও WebP ছবি আপলোড করা যাবে।' : 'Only JPEG, PNG, and WebP images are allowed.')
        : uploadError.kind === 'size' ? (bn ? `“${uploadError.filename}” ১০ MB-এর বেশি।` : `"${uploadError.filename}" is larger than 10 MB.`)
        : uploadError.kind === 'server' ? uploadError.message
        : (bn ? 'আপলোড ব্যর্থ হয়েছে। ছবিগুলো যাচাই করে আবার চেষ্টা করুন।' : 'The upload failed. Please check the selected images and try again.');

    useEffect(() => {
        setSelected([]);
    }, [media.current_page]);

    const typeLabel = (item: MediaLibraryItem) =>
        item.source === 'combo' || item.media_type === 'combo' ? (bn ? 'কম্বো ছবি' : 'Combo Image')
        : item.media_type === 'gallery' ? (bn ? 'গ্যালারির ছবি' : 'Gallery Image')
        : item.source === 'product' || item.media_type === 'product' ? (bn ? 'পণ্যের ছবি' : 'Product Image')
        : (bn ? 'লাইব্রেরি' : 'Library');
    const sourceLabel = (item: MediaLibraryItem) =>
        bn && item.source === 'library' && item.source_label === 'Media Library' ? 'মিডিয়া লাইব্রেরি' : item.source_label;

    const toggleSelected = (key: string) => {
        setSelected((current) =>
            current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
        );
    };

    const toggleAllOnPage = () => {
        setSelected((current) => {
            if (allSelected) {
                return current.filter((key) => !pageKeys.includes(key));
            }

            return Array.from(new Set([...current, ...pageKeys]));
        });
    };

    const uploadFiles = (files: FileList | File[]) => {
        setUploadError(null);

        const fileArray = Array.from(files);

        if (fileArray.length === 0) {
            return;
        }

        if (fileArray.length > MAX_FILES_PER_UPLOAD) {
            setUploadError({ kind: 'limit' });
            return;
        }

        const invalidType = fileArray.find((file) => !ACCEPTED_TYPES.includes(file.type));

        if (invalidType) {
            setUploadError({ kind: 'type' });
            return;
        }

        const oversized = fileArray.find((file) => file.size > MAX_FILE_SIZE);

        if (oversized) {
            setUploadError({ kind: 'size', filename: oversized.name });
            return;
        }

        const formData = new FormData();
        fileArray.forEach((file) => formData.append('images[]', file));

        setIsUploading(true);
        router.post('/admin/media', formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSelected([]);
                setUploadError(null);
            },
            onError: (serverErrors) => {
                const firstError = Object.values(serverErrors)[0];
                setUploadError(
                    typeof firstError === 'string'
                        ? { kind: 'server', message: firstError }
                        : { kind: 'failed' }
                );
            },
            onFinish: () => {
                setIsUploading(false);

                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            uploadFiles(event.target.files);
        }

        event.target.value = '';
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);

        if (!isUploading) {
            uploadFiles(event.dataTransfer.files);
        }
    };

    const copyLink = async (item: MediaLibraryItem) => {
        try {
            await navigator.clipboard.writeText(item.url);
        } catch {
            const textarea = document.createElement('textarea');
            textarea.value = item.url;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
        }

        setCopiedKey(item.key);
        window.setTimeout(() => {
            setCopiedKey((current) => (current === item.key ? null : current));
        }, 2000);
    };

    const deleteSelected = () => {
        if (deleteKeys.length === 0) {
            return;
        }

        setIsDeleting(true);
        router.delete('/admin/media', {
            data: { items: deleteKeys },
            preserveScroll: true,
            onSuccess: () => {
                setSelected((current) => current.filter((key) => !deleteKeys.includes(key)));
                setDeleteKeys([]);
                setDetailKey(null);
            },
            onFinish: () => {
                setIsDeleting(false);
            },
        });
    };

    return (
        <>
            <Head title={bn ? "মিডিয়া লাইব্রেরি" : "Media Library"} />

            <AdminLayout
                title={bn ? "মিডিয়া লাইব্রেরি" : "Media Library"}
                subtitle={bn ? "পণ্য, ল্যান্ডিং পেজ ও প্রচারণার ছবি আপলোড ও পরিচালনা করুন।" : "Upload, reuse, and manage images for products, landing pages, and campaigns."}
            >
                <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                                    <Images className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                        {bn ? "সব মিডিয়া" : "All Media"}
                                    </p>
                                    <p className="text-2xl font-semibold text-gray-900">{number(stats.total)}</p>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <Package className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                        {bn ? "পণ্যের ছবি" : "Product Images"}
                                    </p>
                                    <p className="text-2xl font-semibold text-gray-900">
                                        {number(stats.product_primary ?? stats.product)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                    <Images className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                        {bn ? "গ্যালারির ছবি" : "Gallery Images"}
                                    </p>
                                    <p className="text-2xl font-semibold text-gray-900">
                                        {number(stats.gallery ?? 0)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                                    <Layers className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                        {bn ? "কম্বো ছবি" : "Combo Images"}
                                    </p>
                                    <p className="text-2xl font-semibold text-gray-900">
                                        {number(stats.combo ?? 0)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                    <UploadCloud className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                        {bn ? "লাইব্রেরিতে আপলোড" : "Library Uploads"}
                                    </p>
                                    <p className="text-2xl font-semibold text-gray-900">
                                        {number(stats.library)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div
                        onDragOver={(event) => {
                            event.preventDefault();
                            if (!isUploading) {
                                setIsDragging(true);
                            }
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`rounded-2xl border-2 border-dashed bg-white p-6 text-center shadow-sm transition-colors ${
                            isDragging
                                ? 'border-primary-400 bg-primary-50/60'
                                : 'border-gray-300 hover:border-primary-300'
                        }`}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={handleFileChange}
                        />

                        <div className="mx-auto flex max-w-lg flex-col items-center">
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                                {isUploading ? (
                                    <Loader2 className="h-6 w-6 animate-spin" />
                                ) : (
                                    <ImagePlus className="h-6 w-6" />
                                )}
                            </div>
                            <p className="text-sm font-semibold text-gray-900">
                                {isUploading
                                    ? (bn ? 'ছবি আপলোড হচ্ছে…' : 'Uploading your images…')
                                    : (bn ? 'এখানে ছবি টেনে আনুন' : 'Drag and drop images here')}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                {bn ? "JPEG, PNG বা WebP। প্রতিটি সর্বোচ্চ ১০ MB, একবারে ২০টি ছবি।" : "JPEG, PNG, or WebP. Up to 10 MB each, 20 images per upload."}
                            </p>
                            <Button
                                type="button"
                                variant="primary"
                                className="mt-4 inline-flex items-center gap-2"
                                isLoading={isUploading}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <UploadCloud className="h-4 w-4" />
                                {bn ? "ছবি বাছুন" : "Choose Images"}
                            </Button>
                        </div>

                        {uploadErrorMessage && (
                            <p role="alert" className="mx-auto mt-4 max-w-xl rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                                {uploadErrorMessage}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleAllOnPage}
                                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            {bn ? "এই পৃষ্ঠার সব ছবি বাছুন" : "Select all on this page"}
                        </label>

                        <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-500">
                                {selected.length > 0
                                    ? (bn ? `${number(selected.length)}টি নির্বাচিত` : `${selected.length} selected`)
                                    : (bn ? 'মুছতে ছবি বাছুন' : 'Select images to delete')}
                            </span>
                            {selected.length > 0 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setSelected([])}
                                        className="text-sm font-medium text-gray-600 hover:text-gray-900"
                                    >
                                        {bn ? "নির্বাচন সরান" : "Clear"}
                                    </button>
                                    <Button
                                        type="button"
                                        variant="danger"
                                        size="sm"
                                        className="inline-flex items-center gap-1.5"
                                        onClick={() => setDeleteKeys(selected)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        {bn ? "নির্বাচিত ছবি মুছুন" : "Delete Selected"}
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    {media.data.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center shadow-sm">
                            <Images className="mx-auto h-10 w-10 text-gray-300" />
                            <h3 className="mt-3 text-base font-semibold text-gray-900">
                                {bn ? "এখনো কোনো মিডিয়া নেই" : "No media yet"}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                {bn ? "উপরের জায়গা থেকে প্রথম ছবি আপলোড করুন। পণ্যের ছবি এখানে স্বয়ংক্রিয়ভাবে দেখাবে।" : "Upload your first image using the area above. Product images will appear here automatically."}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-6 xl:grid-cols-8">
                            {media.data.map((item) => {
                                const isSelected = selected.includes(item.key);

                                return (
                                    <div
                                        key={item.key}
                                        className={`group relative aspect-square overflow-hidden rounded-xl border bg-gray-100 transition-shadow hover:shadow-md ${
                                            isSelected
                                                ? 'border-primary-500 ring-2 ring-primary-500/40'
                                                : 'border-gray-200'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setDetailKey(item.key)}
                                            aria-label={`${bn ? 'বিস্তারিত দেখুন' : 'View details'}: ${item.alt_text || item.name}`}
                                            title={item.alt_text || sourceLabel(item)}
                                            className="block h-full w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                                        >
                                            <SafeImage
                                                src={item.thumb_url}
                                                alt=""
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                fallbackIcon={<ImagePlus className="h-6 w-6" />}
                                                fallbackText={bn ? "ছবি পাওয়া যাচ্ছে না" : "Image unavailable"}
                                            />
                                        </button>
                                        <label className="absolute left-1.5 top-1.5 z-10 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/90 shadow-sm">
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleSelected(item.key)}
                                                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                                aria-label={`${bn ? 'বাছুন' : 'Select'} ${item.name}`}
                                            />
                                        </label>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <Pagination
                        language={language}
                        resultLabel={bn ? 'টি ছবি' : 'images'}
                        links={media.links}
                        from={media.from}
                        to={media.to}
                        total={media.total}
                    />
                </div>
            </AdminLayout>

            {detail && (
                <MediaDetails
                    item={detail}
                    typeLabel={typeLabel(detail)}
                    sourceLabel={sourceLabel(detail)}
                    dateLabel={formatDate(detail.created_at, bn)}
                    bn={bn}
                    copied={copiedKey === detail.key}
                    onCopy={() => copyLink(detail)}
                    onDelete={() => setDeleteKeys([detail.key])}
                    onClose={() => setDetailKey(null)}
                    onPrevious={previousItem && (() => setDetailKey(previousItem.key))}
                    onNext={nextItem && (() => setDetailKey(nextItem.key))}
                />
            )}

            {isDeleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-gray-900/50"
                        onClick={() => {
                            if (!isDeleting) {
                                setDeleteKeys([]);
                            }
                        }}
                    />
                    <div ref={deleteDialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="media-delete-title" className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                                <Trash2 className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 id="media-delete-title" className="text-base font-semibold text-gray-900">
                                    {bn ? `${number(deleteKeys.length)}টি ছবি মুছবেন?` : `Delete ${deleteKeys.length} ${deleteKeys.length === 1 ? 'image' : 'images'}?`}
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    {bn ? "নির্বাচিত ফাইলগুলো স্থায়ীভাবে মুছে যাবে। পণ্যের ছবিও তার গ্যালারি থেকে সরানো হবে এবং এই লিংক ব্যবহার করা ল্যান্ডিং পেজে ছবি আর দেখা যাবে না।" : "This permanently removes the selected files. Product images will also be removed from their product galleries, and any landing page using these links will no longer display them."}
                                </p>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setDeleteKeys([])}
                                disabled={isDeleting}
                            >
                                {bn ? "বাতিল" : "Cancel"}
                            </Button>
                            <Button
                                type="button"
                                variant="danger"
                                isLoading={isDeleting}
                                onClick={deleteSelected}
                            >
                                {bn ? "স্থায়ীভাবে মুছুন" : "Delete Permanently"}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
