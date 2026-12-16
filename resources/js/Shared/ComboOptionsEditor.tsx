import { ImagePlus, Images, Plus, Trash2, X } from 'lucide-react';
import { useId, useState } from 'react';
import { MediaPickerModal } from '@/Builder/components/MediaPickerModal';
import { Button } from '@/Shared/Button';
import type { MediaLibraryItem } from '@/types';

export interface ComboColorRow {
    name: string;
    image_url: string | null;
    image_file?: File | null;
}

interface ComboOptionsEditorProps {
    language?: 'en' | 'bn';
    comboPackSize: number;
    colors: ComboColorRow[];
    onChangeColors: (colors: ComboColorRow[]) => void;
    sizes: string[];
    onChangeSizes: (sizes: string[]) => void;
    stockQuantity: number;
    onChangeStockQuantity: (qty: number) => void;
    manageStock: boolean;
    onChangeManageStock: (manage: boolean) => void;
}

const PRESET_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '28', '30', '32', '34', '36'];

export function ComboOptionsEditor({
    language = 'en',
    comboPackSize,
    colors,
    onChangeColors,
    sizes,
    onChangeSizes,
    stockQuantity,
    onChangeStockQuantity,
    manageStock,
    onChangeManageStock,
}: ComboOptionsEditorProps) {
    const bn = language === 'bn';
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN');
    const id = useId();
    const [customSizeInput, setCustomSizeInput] = useState('');
    const [mediaPickerColorIndex, setMediaPickerColorIndex] = useState<number | null>(null);

    const handleAddColorRow = () => {
        onChangeColors([
            ...colors,
            {
                name: '',
                image_url: null,
                image_file: null,
            },
        ]);
    };

    const handleColorNameChange = (index: number, name: string) => {
        const next = [...colors];
        next[index] = { ...next[index], name };
        onChangeColors(next);
    };

    const handleColorImageChange = (index: number, file: File | null) => {
        if (!file) return;
        const previewUrl = URL.createObjectURL(file);
        const next = [...colors];
        next[index] = {
            ...next[index],
            image_file: file,
            image_url: previewUrl,
        };
        onChangeColors(next);
    };

    const handleSelectColorFromLibrary = (item: MediaLibraryItem) => {
        if (mediaPickerColorIndex === null) return;
        const next = [...colors];
        next[mediaPickerColorIndex] = {
            ...next[mediaPickerColorIndex],
            image_file: null,
            image_url: item.url,
        };
        onChangeColors(next);
        setMediaPickerColorIndex(null);
    };

    const handleRemoveColorImage = (index: number) => {
        const next = [...colors];
        next[index] = {
            ...next[index],
            image_file: null,
            image_url: null,
        };
        onChangeColors(next);
    };

    const handleRemoveColorRow = (index: number) => {
        onChangeColors(colors.filter((_, idx) => idx !== index));
    };

    const handleToggleSize = (size: string) => {
        if (sizes.includes(size)) {
            onChangeSizes(sizes.filter((s) => s !== size));
        } else {
            onChangeSizes([...sizes, size]);
        }
    };

    const handleAddCustomSize = () => {
        const trimmed = customSizeInput.trim();
        if (!trimmed) return;
        if (!sizes.includes(trimmed)) {
            onChangeSizes([...sizes, trimmed]);
        }
        setCustomSizeInput('');
    };

    return (
        <div className="space-y-6 pt-2">
            {/* Info Banner */}
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900">
                <span className="font-bold">{bn ? `${number(comboPackSize)} পিস কম্বো প্যাক চালু আছে:` : `Combo pack mode (${number(comboPackSize)} pieces) is active:`}</span>{' '}
                {bn ? 'আলাদা ভ্যারিয়েন্ট তৈরি করতে হবে না। নিচে রঙের নাম, ছবি ও সাইজ যোগ করুন। গ্রাহক পণ্যের পেজে [ + ] বক্স থেকে সেগুলো বাছাই করতে পারবেন।' : 'You do not need to generate variants. Add the available color names, photos and sizes below; customers can select them using the [ + ] boxes on the product page.'}
            </div>

            {/* 1. Combo Colors (Name + Image) */}
            <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h4 className="text-sm font-bold text-gray-900">
                            {bn ? "১. কম্বোর রঙ ও ছবি যোগ করুন" : "1. Add combo colors and photos"}
                        </h4>
                        <p className="text-xs text-gray-500">
                            {bn ? "যেমন ৫টি রঙ থাকলে প্রতিটির নাম ও ছবি দিন।" : "For example, add a name and photo for each available color."}
                        </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddColorRow}>
                        <Plus className="w-4 h-4 mr-1.5" />
                        {bn ? "রঙ যোগ করুন" : "Add Color Option"}
                    </Button>
                </div>

                {colors.length === 0 ? (
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center space-y-2 bg-gray-50/50">
                        <p className="text-xs text-gray-500">
                            {bn ? "এখনো কোনো রঙ যোগ করা হয়নি। নিচের বাটনে রঙ ও ছবি যোগ করুন।" : "No colors have been added yet. Use the button below to add a color and photo."}
                        </p>
                        <Button type="button" variant="primary" size="sm" onClick={handleAddColorRow}>
                            <Plus className="w-4 h-4 mr-1.5" />
                            {bn ? "প্রথম রঙ যোগ করুন" : "Add First Color"}
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {colors.map((item, idx) => (
                            <div
                                key={idx}
                                className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-white shadow-2xs"
                            >
                                {/* Color Image Upload Box */}
                                <div className="relative w-16 h-16 rounded-lg border border-gray-200 bg-gray-50 shrink-0 overflow-hidden flex items-center justify-center group">
                                    {item.image_url ? (
                                        <>
                                            <img
                                                src={item.image_url}
                                                alt={item.name || `${bn ? 'রঙ' : 'Color'} ${number(idx + 1)}`}
                                                className="w-full h-full object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveColorImage(idx)}
                                                title={bn ? 'ছবি সরান' : 'Remove photo'}
                                                aria-label={`${bn ? 'ছবি সরান' : 'Remove photo'}: ${item.name || number(idx + 1)}`}
                                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </>
                                    ) : (
                                        <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition text-gray-400 hover:text-primary-600">
                                            <ImagePlus className="w-5 h-5" />
                                            <span className="text-[9px] font-semibold mt-0.5">{bn ? "ছবি" : "Photo"}</span>
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleColorImageChange(idx, e.target.files?.[0] || null)
                                                }
                                            />
                                        </label>
                                    )}
                                </div>

                                {/* Color Name Input & Upload/Gallery Buttons */}
                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <label htmlFor={`${id}-color-${idx}`} className="block text-[11px] font-semibold text-gray-500">
                                        {bn ? `রঙ #${number(idx + 1)}-এর নাম` : `Color #${idx + 1} Name`}
                                    </label>
                                    <input
                                        type="text"
                                        id={`${id}-color-${idx}`}
                                        placeholder={bn ? 'যেমন: কালো, নেভি, মেরুন...' : 'e.g. Black, Navy, Maroon...'}
                                        value={item.name}
                                        onChange={(e) => handleColorNameChange(idx, e.target.value)}
                                        className="w-full text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                    />
                                    <div className="flex items-center gap-2 pt-0.5">
                                        <label className="inline-flex items-center gap-1 px-2 py-1 rounded border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[10px] font-semibold text-gray-700 cursor-pointer transition">
                                            <ImagePlus className="w-3 h-3 text-primary-600" />
                                            <span>{bn ? "আপলোড" : "Upload"}</span>
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleColorImageChange(idx, e.target.files?.[0] || null)
                                                }
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setMediaPickerColorIndex(idx)}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-primary-200 bg-primary-50/60 hover:bg-primary-100/70 text-[10px] font-semibold text-primary-700 transition"
                                        >
                                            <Images className="w-3 h-3" />
                                            <span>{bn ? "মিডিয়া লাইব্রেরি" : "From Gallery"}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Delete Color Row */}
                                <button
                                    type="button"
                                    onClick={() => handleRemoveColorRow(idx)}
                                    title={bn ? 'রঙ সরান' : 'Remove color'}
                                    aria-label={`${bn ? 'রঙ সরান' : 'Remove color'}: ${item.name || number(idx + 1)}`}
                                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 2. Combo Common Sizes */}
            <div className="space-y-3 pt-3 border-t border-gray-100">
                <div>
                    <h4 className="text-sm font-bold text-gray-900">
                        {bn ? "২. সাধারণ সাইজগুলো বাছুন" : "2. Select available common sizes"}
                    </h4>
                    <p className="text-xs text-gray-500">
                        {bn ? "পণ্যের পেজে [ + ] বক্সগুলোর নিচে এই সাইজগুলো দেখাবে।" : "These sizes appear below the [ + ] boxes on the product page."}
                    </p>
                </div>

                {/* Preset Size Chips */}
                <div className="flex flex-wrap gap-2">
                    {PRESET_SIZES.map((sz) => {
                        const isSelected = sizes.includes(sz);
                        return (
                            <button
                                key={sz}
                                type="button"
                                onClick={() => handleToggleSize(sz)}
                                aria-pressed={isSelected}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                                    isSelected
                                        ? 'bg-primary-600 text-white border-primary-600'
                                        : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400'
                                }`}
                            >
                                {sz}
                            </button>
                        );
                    })}
                </div>

                {/* Custom Size Input & Selected Tags */}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            placeholder={bn ? 'নিজস্ব সাইজ (যেমন 38, 40, Free Size)' : 'Custom size (e.g. 38, 40, Free Size)'}
                            aria-label={bn ? 'নিজস্ব সাইজ' : 'Custom size'}
                            value={customSizeInput}
                            onChange={(e) => setCustomSizeInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddCustomSize();
                                }
                            }}
                            className="text-xs rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500 w-52"
                        />
                        <Button type="button" variant="outline" size="sm" onClick={handleAddCustomSize}>
                            {bn ? "সাইজ যোগ করুন" : "Add Size"}
                        </Button>
                    </div>

                    {sizes.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pl-2">
                            <span className="text-xs text-gray-500 font-medium">{bn ? "বাছাই করা:" : "Selected:"}</span>
                            {sizes.map((sz) => (
                                <span
                                    key={sz}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary-50 text-primary-800 border border-primary-200"
                                >
                                    {sz}
                                    <button
                                        type="button"
                                        onClick={() => handleToggleSize(sz)}
                                        aria-label={`${bn ? 'সাইজ সরান' : 'Remove size'}: ${sz}`}
                                        className="text-primary-600 hover:text-rose-600"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 3. Combo Pack Stock Quantity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                <div>
                    <label htmlFor={`${id}-stock`} className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                        {bn ? "উপলব্ধ কম্বো স্টকের পরিমাণ" : "Available Combo Stock Quantity"}
                    </label>
                    <input
                        id={`${id}-stock`}
                        type="number"
                        min="0"
                        value={stockQuantity}
                        disabled={!manageStock}
                        onChange={(e) => onChangeStockQuantity(parseInt(e.target.value, 10) || 0)}
                        className="w-full text-sm rounded-lg border-gray-300 focus:border-primary-500 focus:ring-primary-500 disabled:bg-gray-100"
                    />
                </div>

                <div className="flex items-center pt-5">
                    <label className="inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={manageStock}
                            onChange={(e) => onChangeManageStock(e.target.checked)}
                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <span className="ml-2 text-sm text-gray-700 font-medium">
                            {bn ? "এই কম্বোর স্টক হিসাব করুন" : "Track Inventory Stock for this Combo"}
                        </span>
                    </label>
                </div>
            </div>

            <MediaPickerModal
                language={language}
                open={mediaPickerColorIndex !== null}
                onClose={() => setMediaPickerColorIndex(null)}
                onSelect={handleSelectColorFromLibrary}
                multiple={false}
                title={
                    mediaPickerColorIndex !== null
                        ? (bn ? `রঙ #${number(mediaPickerColorIndex + 1)}-এর ছবি বাছুন` : `Select Photo for Color #${mediaPickerColorIndex + 1}`)
                        : (bn ? 'রঙের ছবি বাছুন' : 'Select Color Photo')
                }
            />
        </div>
    );
}
