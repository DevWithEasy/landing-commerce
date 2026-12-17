import { useState } from 'react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

export interface LinkedProductOption {
    id: number;
    title: string;
    regular_price?: string | number;
    sale_price?: string | number | null;
}

interface LinkedProductsPickerProps {
    products: LinkedProductOption[];
    selectedIds: number[];
    onChange: (nextIds: number[]) => void;
    accent?: 'primary' | 'indigo';
    hint?: string;
}

/** Searchable multi-select checkbox picker shared across Landing Page modals. */
export function LinkedProductsPicker({
    products,
    selectedIds,
    onChange,
    accent = 'primary',
    hint,
}: LinkedProductsPickerProps) {
    const bn = useAdminLanguage() === 'bn';
    const [search, setSearch] = useState('');

    const filtered = products.filter((product) =>
        product.title.toLowerCase().includes(search.trim().toLowerCase())
    );

    const toggle = (id: number) => {
        onChange(
            selectedIds.includes(id)
                ? selectedIds.filter((item) => item !== id)
                : [...selectedIds, id]
        );
    };

    const checkedRowClass =
        accent === 'indigo'
            ? 'bg-indigo-50 font-medium text-indigo-950'
            : 'bg-primary-50 font-medium text-primary-950';
    const checkboxClass =
        accent === 'indigo'
            ? 'h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500'
            : 'h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500';
    const actionLinkClass =
        accent === 'indigo'
            ? 'font-semibold text-indigo-600 hover:underline'
            : 'font-semibold text-primary-600 hover:underline';

    return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                    {bn ? 'সংযুক্ত পণ্যসমূহ' : 'Linked Products'} ({selectedIds.length})
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                    <button
                        type="button"
                        onClick={() => onChange(products.map((product) => product.id))}
                        className={actionLinkClass}
                    >
                        {bn ? 'সব নির্বাচন' : 'Select all'}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                        type="button"
                        onClick={() => onChange([])}
                        className="text-slate-500 hover:underline"
                    >
                        {bn ? 'মুছুন' : 'Clear'}
                    </button>
                </div>
            </div>

            {products.length > 5 && (
                <input
                    type="text"
                    aria-label={bn ? 'সংযুক্ত পণ্য খুঁজুন' : 'Search linked products'}
                    placeholder={bn ? 'পণ্য খুঁজুন...' : 'Search products...'}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
            )}

            <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
                {filtered.length === 0 ? (
                    <p className="py-3 text-center text-xs text-slate-400">
                        {bn ? 'কোনো সক্রিয় পণ্য পাওয়া যায়নি।' : 'No active products found.'}
                    </p>
                ) : (
                    filtered.map((product) => {
                        const checked = selectedIds.includes(product.id);
                        const displayPrice = product.sale_price ?? product.regular_price;

                        return (
                            <label
                                key={product.id}
                                className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs transition ${
                                    checked ? checkedRowClass : 'text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggle(product.id)}
                                    className={checkboxClass}
                                />
                                <span className="flex-1 truncate">{product.title}</span>
                                {displayPrice !== undefined && (
                                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                                        ৳{displayPrice}
                                    </span>
                                )}
                            </label>
                        );
                    })
                )}
            </div>

            {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
        </div>
    );
}
