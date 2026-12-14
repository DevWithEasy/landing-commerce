import { usePage } from '@inertiajs/react';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { CodCheckoutBlockProps, ProductSelectorBlockProps, ProductsBlockProps } from '@/types';
import { useBuilderStore } from '../../stores/useBuilderStore';
import { CodCheckoutDesignSettings } from '../CodCheckoutDesignSettings';
import {
    ColorControl,
    ControlGrid,
    ControlSection,
    SelectControl,
    TextControl,
    ToggleControl,
} from '../controls';

export interface CommerceInspectorProps<TProps> {
    props: TProps;
    products: Array<{ id: number; title: string }>;
    onChange: (key: string, value: unknown) => void;
}

interface ProductPickerSectionProps {
    productIds?: number[];
    productId?: number;
    selectionMode?: 'single' | 'multiple';
    defaultSelection?: 'first' | 'all' | 'specific' | 'none';
    defaultSelectedId?: number;
    showDiscountBadge?: boolean;
    badgeText?: string;
    productBadges?: Record<string | number, string>;
    products: Array<{ id: number; title: string }>;
    onChange: (key: string, value: unknown) => void;
    allowNoDefaultSelection?: boolean;
}

function ProductPickerSection({
    productIds = [],
    productId,
    selectionMode = 'single',
    defaultSelection = 'first',
    defaultSelectedId = 0,
    showDiscountBadge = true,
    badgeText = '',
    productBadges = {},
    products,
    onChange,
    allowNoDefaultSelection = false,
}: ProductPickerSectionProps) {
    const [search, setSearch] = useState('');

    const selectedIds =
        Array.isArray(productIds) && productIds.length > 0
            ? productIds
            : productId
              ? [productId]
              : [];

    const handleToggleProduct = (id: number) => {
        const next = selectedIds.includes(id)
            ? selectedIds.filter((p) => p !== id)
            : [...selectedIds, id];
        onChange('productIds', next);
        onChange('productId', next[0] || 0);
    };

    const handleSelectAll = () => {
        const allIds = products.map((p) => p.id);
        onChange('productIds', allIds);
        onChange('productId', allIds[0] || 0);
    };

    const handleClearAll = () => {
        onChange('productIds', []);
        onChange('productId', 0);
    };

    const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="space-y-3">
            <ControlSection title="Product Selection" defaultOpen>
                {/* Customer Selection Mode Control (Radio vs Checkbox) */}
                <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-gray-700">
                        Customer Selection Mode
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                        <button
                            type="button"
                            onClick={() => onChange('selectionMode', 'single')}
                            className={`flex flex-col rounded-lg border p-2 text-left transition ${
                                selectionMode === 'single'
                                    ? 'border-primary-600 bg-primary-50 font-bold text-primary-900 ring-1 ring-primary-500'
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            <span className="flex items-center">
                                <span className="mr-1.5 flex h-3 w-3 items-center justify-center rounded-full border border-primary-600">
                                    {selectionMode === 'single' && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-primary-600" />
                                    )}
                                </span>
                                Radio Style
                            </span>
                            <span className="mt-0.5 text-[10px] font-normal text-gray-400">
                                Customer picks 1 item
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => onChange('selectionMode', 'multiple')}
                            className={`flex flex-col rounded-lg border p-2 text-left transition ${
                                selectionMode === 'multiple'
                                    ? 'border-primary-600 bg-primary-50 font-bold text-primary-900 ring-1 ring-primary-500'
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            <span className="flex items-center">
                                <span className="mr-1.5 flex h-3 w-3 items-center justify-center rounded border border-primary-600 text-[10px] leading-none text-primary-600">
                                    {selectionMode === 'multiple' && '✓'}
                                </span>
                                Checkbox Style
                            </span>
                            <span className="mt-0.5 text-[10px] font-normal text-gray-400">
                                Customer picks multiple
                            </span>
                        </button>
                    </div>
                </div>

                {/* Default Pre-Selected State on Page Load */}
                <div className="space-y-2 border-t border-gray-100 pt-2">
                    <label className="block text-[11px] font-semibold text-gray-700">
                        Default Selected on Page Load
                    </label>
                    <div className={`grid ${allowNoDefaultSelection ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 text-xs`}>
                        <button
                            type="button"
                            onClick={() => onChange('defaultSelection', 'first')}
                            className={`rounded-md border p-1.5 text-center font-medium transition ${
                                defaultSelection === 'first'
                                    ? 'border-primary-600 bg-primary-50 font-bold text-primary-900'
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            First Item
                        </button>
                        <button
                            type="button"
                            onClick={() => onChange('defaultSelection', 'all')}
                            className={`rounded-md border p-1.5 text-center font-medium transition ${
                                defaultSelection === 'all'
                                    ? 'border-primary-600 bg-primary-50 font-bold text-primary-900'
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                            All Checked
                        </button>
                        {allowNoDefaultSelection && (
                            <button
                                type="button"
                                onClick={() => onChange('defaultSelection', 'none')}
                                className={`rounded-md border p-1.5 text-center font-medium transition ${
                                    defaultSelection === 'none'
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-900'
                                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                None (Empty)
                            </button>
                        )}
                    </div>

                    {selectedIds.length > 1 && (
                        <SelectControl
                            label="Or pre-select specific product"
                            value={String(defaultSelectedId || 0)}
                            options={[
                                { label: '-- Auto (First Product) --', value: '0' },
                                ...products
                                    .filter((p) => selectedIds.includes(p.id))
                                    .map((p) => ({
                                        label: p.title,
                                        value: String(p.id),
                                    })),
                            ]}
                            onChange={(val) => {
                                const num = Number(val);
                                onChange('defaultSelectedId', num);
                                if (num > 0) onChange('defaultSelection', 'specific');
                            }}
                        />
                    )}
                </div>

                {/* Product Checkbox Selection List */}
                <div className="border-t border-gray-100 pt-2">
                    <div className="mb-1.5 flex items-center justify-between">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            Products ({selectedIds.length} selected)
                        </label>
                        <div className="space-x-2 text-[11px]">
                            <button
                                type="button"
                                onClick={handleSelectAll}
                                className="font-medium text-primary-600 hover:underline"
                            >
                                Select All
                            </button>
                            <span className="text-gray-300">|</span>
                            <button
                                type="button"
                                onClick={handleClearAll}
                                className="text-gray-500 hover:underline"
                            >
                                Clear
                            </button>
                        </div>
                    </div>

                    {products.length > 5 && (
                        <input
                            type="text"
                            placeholder="Filter products..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="mb-2 w-full rounded-lg border border-gray-300 p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                    )}

                    <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2">
                        {filtered.length === 0 ? (
                            <div className="py-4 text-center text-xs text-gray-400">
                                No products match search
                            </div>
                        ) : (
                            filtered.map((prod) => {
                                const isChecked = selectedIds.includes(prod.id);
                                return (
                                    <label
                                        key={prod.id}
                                        className={`flex cursor-pointer items-center space-x-2.5 rounded-lg p-1.5 text-xs transition ${
                                            isChecked
                                                ? 'bg-primary-50 font-medium text-primary-900'
                                                : 'text-gray-700 hover:bg-gray-50'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => handleToggleProduct(prod.id)}
                                            className="h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                        />
                                        <span className="flex-1 truncate">{prod.title}</span>
                                        <span className="font-mono text-[10px] text-gray-400">
                                            #{prod.id}
                                        </span>
                                    </label>
                                );
                            })
                        )}
                    </div>
                </div>
            </ControlSection>

            <ControlSection title="Badges & Pricing" defaultOpen={false}>
                <ToggleControl
                    label="Show Discount % Badge (e.g. SAVE ৳...)"
                    checked={showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />

                <TextControl
                    label="Default Highlight Badge"
                    value={badgeText || ''}
                    placeholder="e.g. 🔥 Most Popular"
                    onChange={(val) => onChange('badgeText', val)}
                />

                {selectedIds.length > 0 && (
                    <div className="space-y-2 border-t border-gray-100 pt-2">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            Custom Product Badges
                        </label>
                        <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                            {selectedIds.map((pid) => {
                                const prod = products.find((p) => p.id === pid);
                                const currentBadge = (productBadges || {})[pid] || '';
                                return (
                                    <div key={pid} className="flex items-center space-x-2 text-xs">
                                        <span
                                            className="w-28 shrink-0 truncate text-[11px] font-medium text-gray-600"
                                            title={prod?.title}
                                        >
                                            {prod?.title || `Product #${pid}`}:
                                        </span>
                                        <input
                                            type="text"
                                            value={currentBadge}
                                            placeholder="e.g. 🔥 Hot Deal"
                                            onChange={(e) => {
                                                const next = {
                                                    ...(productBadges || {}),
                                                    [pid]: e.target.value,
                                                };
                                                onChange('productBadges', next);
                                            }}
                                            className="flex-1 rounded border border-gray-300 bg-white p-1 text-xs"
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </ControlSection>
        </div>
    );
}

export function ProductSelectorBlockInspector({
    props,
    products,
    onChange,
}: CommerceInspectorProps<ProductSelectorBlockProps>) {
    const [search, setSearch] = useState('');
    const activeProductId =
        props.productId ||
        (Array.isArray(props.productIds) && props.productIds.length > 0 ? props.productIds[0] : 0);

    const filtered = products.filter((p) =>
        p.title.toLowerCase().includes(search.trim().toLowerCase())
    );

    const handleSelectSingleProduct = (id: number) => {
        onChange('productId', id);
        onChange('productIds', id > 0 ? [id] : []);
        onChange('selectionMode', 'single');
    };

    return (
        <div className="space-y-3">
            <ControlSection title="Featured Product (Single)" defaultOpen>
                <p className="text-[11px] leading-relaxed text-gray-500">
                    Product Showcase displays one featured product with gallery, variants, and direct checkout order button. Use the <strong>Products</strong> block for multi-product grids.
                </p>

                {products.length > 5 && (
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    />
                )}

                <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2">
                    {filtered.length === 0 ? (
                        <div className="py-4 text-center text-xs text-gray-400">
                            No products match search
                        </div>
                    ) : (
                        filtered.map((prod) => {
                            const isSelected = activeProductId === prod.id;
                            return (
                                <label
                                    key={prod.id}
                                    className={`flex cursor-pointer items-center space-x-2.5 rounded-lg p-1.5 text-xs transition ${
                                        isSelected
                                            ? 'bg-primary-50 font-semibold text-primary-900'
                                            : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="showcase_single_product"
                                        checked={isSelected}
                                        onChange={() => handleSelectSingleProduct(prod.id)}
                                        className="h-3.5 w-3.5 border-gray-300 text-primary-600 focus:ring-primary-500"
                                    />
                                    <span className="flex-1 truncate">{prod.title}</span>
                                    <span className="font-mono text-[10px] text-gray-400">
                                        #{prod.id}
                                    </span>
                                </label>
                            );
                        })
                    )}
                </div>
            </ControlSection>

            <ControlSection title="Display & Button" defaultOpen>
                <TextControl
                    label="Order Button Text"
                    value={props.orderButtonText || ''}
                    placeholder="অর্ডার করুন"
                    onChange={(val) => onChange('orderButtonText', val)}
                />
                <TextControl
                    label="Highlight Badge"
                    value={props.badgeText || ''}
                    placeholder="e.g. Most Popular"
                    onChange={(val) => onChange('badgeText', val)}
                />
                <ToggleControl
                    label="Show Discount % Badge"
                    checked={props.showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />
                <ToggleControl
                    label="Display Product Price"
                    checked={props.showPrice ?? true}
                    onChange={(val) => onChange('showPrice', val)}
                />
                <ToggleControl
                    label="Display Product Description"
                    checked={props.showDescription ?? true}
                    onChange={(val) => onChange('showDescription', val)}
                />
            </ControlSection>
        </div>
    );
}

export function ProductsBlockInspector({
    props,
    products,
    onChange,
}: CommerceInspectorProps<ProductsBlockProps>) {
    const availableCategories = useBuilderStore((state) => state.availableCategories);
    const [catMenuOpen, setCatMenuOpen] = useState(false);
    const [manualSearch, setManualSearch] = useState('');

    const source = props.source || 'all';
    const selectedCategoryIds = Array.isArray(props.categoryIds) ? props.categoryIds : [];
    const selectedProductIds = Array.isArray(props.productIds) ? props.productIds : [];

    const toggleCategory = (catId: number) => {
        const next = selectedCategoryIds.includes(catId)
            ? selectedCategoryIds.filter((id) => id !== catId)
            : [...selectedCategoryIds, catId];
        onChange('categoryIds', next);
    };

    const toggleManualProduct = (pid: number) => {
        const next = selectedProductIds.includes(pid)
            ? selectedProductIds.filter((id) => id !== pid)
            : [...selectedProductIds, pid];
        onChange('productIds', next);
    };

    const unselectedCategories = availableCategories.filter(
        (cat) => !selectedCategoryIds.includes(cat.id)
    );

    const filteredManualProducts = products.filter((p) =>
        p.title.toLowerCase().includes(manualSearch.trim().toLowerCase())
    );

    return (
        <div className="space-y-3">
            <ControlSection title="Product Source & Query" defaultOpen>
                <SelectControl
                    label="Source"
                    value={source}
                    options={[
                        { label: 'All Products', value: 'all' },
                        { label: 'Categories', value: 'categories' },
                        { label: 'Manual Selection', value: 'manual' },
                        { label: 'On Sale', value: 'on_sale' },
                        { label: 'Latest / New Arrivals', value: 'latest' },
                    ]}
                    onChange={(val) => onChange('source', val)}
                />

                {source === 'categories' && (
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            Select categories
                        </label>
                        <div className="relative rounded-lg border border-gray-300 bg-white p-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {selectedCategoryIds.map((catId) => {
                                    const cat = availableCategories.find((c) => c.id === catId);
                                    if (!cat) return null;
                                    return (
                                        <span
                                            key={cat.id}
                                            className="inline-flex items-center gap-1 rounded bg-slate-700 px-2 py-0.5 text-[11px] font-medium text-white"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => toggleCategory(cat.id)}
                                                className="text-slate-300 hover:text-white"
                                                title="Remove category"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                            <span>
                                                {cat.name}
                                                {typeof cat.products_count === 'number'
                                                    ? ` (${cat.products_count})`
                                                    : ''}
                                            </span>
                                        </span>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={() => setCatMenuOpen((prev) => !prev)}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-slate-700 text-white transition hover:bg-slate-800"
                                    title="Add category"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            {catMenuOpen && (
                                <div className="mt-2 max-h-40 space-y-0.5 overflow-y-auto border-t border-gray-100 pt-1.5">
                                    {unselectedCategories.length === 0 ? (
                                        <div className="px-2 py-1.5 text-[11px] text-gray-400">
                                            {availableCategories.length === 0
                                                ? 'No active categories found'
                                                : 'All categories selected'}
                                        </div>
                                    ) : (
                                        unselectedCategories.map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => {
                                                    toggleCategory(cat.id);
                                                    setCatMenuOpen(false);
                                                }}
                                                className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs text-gray-700 hover:bg-primary-50 hover:text-primary-900"
                                            >
                                                <span className="truncate">{cat.name}</span>
                                                <span className="ml-2 text-[10px] text-gray-400">
                                                    ({cat.products_count ?? 0})
                                                </span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                        <p className="text-[10.5px] italic leading-snug text-gray-500">
                            Choose one or more categories to display matching products.
                        </p>
                    </div>
                )}

                {source === 'manual' && (
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            Pick products ({selectedProductIds.length} selected)
                        </label>
                        {products.length > 5 && (
                            <input
                                type="text"
                                placeholder="Filter products..."
                                value={manualSearch}
                                onChange={(e) => setManualSearch(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            />
                        )}
                        <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2">
                            {filteredManualProducts.map((prod) => {
                                const isChecked = selectedProductIds.includes(prod.id);
                                return (
                                    <label
                                        key={prod.id}
                                        className={`flex cursor-pointer items-center space-x-2 rounded p-1 text-xs ${
                                            isChecked
                                                ? 'bg-primary-50 font-medium text-primary-900'
                                                : 'text-gray-700 hover:bg-gray-50'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => toggleManualProduct(prod.id)}
                                            className="h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                        />
                                        <span className="flex-1 truncate">{prod.title}</span>
                                        <span className="font-mono text-[10px] text-gray-400">
                                            #{prod.id}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                    </div>
                )}

                <TextControl
                    label="Or manual IDs / slugs (optional)"
                    value={props.manualQuery || ''}
                    placeholder="e.g. hoodie, 12, 15"
                    hint="Comma-separated product IDs or slugs. Overrides Source when filled."
                    onChange={(val) => onChange('manualQuery', val)}
                />

                <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-gray-700">
                        Product limit (Per load / page)
                    </label>
                    <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="All"
                        value={props.limit && props.limit > 0 ? String(props.limit) : ''}
                        onChange={(e) => {
                            const num = parseInt(e.target.value, 10);
                            onChange('limit', Number.isFinite(num) && num > 0 ? num : 0);
                        }}
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    />
                    <p className="text-[10.5px] italic leading-snug text-gray-500">
                        Leave blank or 0 to show all matching products. Enter a number (e.g. 8) to split into Load More.
                    </p>
                </div>

                <ControlGrid columns={2}>
                    <SelectControl
                        label="Order by"
                        value={props.orderBy || 'name'}
                        options={[
                            { label: 'Name', value: 'name' },
                            { label: 'Date', value: 'date' },
                            { label: 'Price', value: 'price' },
                            { label: 'ID', value: 'id' },
                        ]}
                        onChange={(val) => onChange('orderBy', val)}
                    />
                    <SelectControl
                        label="Order"
                        value={props.order || 'asc'}
                        options={[
                            { label: 'Ascending', value: 'asc' },
                            { label: 'Descending', value: 'desc' },
                        ]}
                        onChange={(val) => onChange('order', val)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title="Layout & Display" defaultOpen={false}>
                <TextControl
                    label="Section Title (Optional)"
                    value={props.title || ''}
                    placeholder="আমাদের জনপ্রিয় প্রোডাক্টসমূহ"
                    onChange={(val) => onChange('title', val)}
                />
                <TextControl
                    label="Section Subtitle (Optional)"
                    value={props.subtitle || ''}
                    placeholder="পছন্দের পণ্যটি বেছে নিন ও সরাসরি অর্ডার করুন"
                    onChange={(val) => onChange('subtitle', val)}
                />
                <div className="grid grid-cols-3 gap-2">
                    <SelectControl
                        label="Desktop Cols"
                        value={String(props.columns || 4)}
                        options={[
                            { label: '2', value: '2' },
                            { label: '3', value: '3' },
                            { label: '4', value: '4' },
                        ]}
                        onChange={(val) => onChange('columns', Number(val))}
                    />
                    <SelectControl
                        label="Tablet Cols"
                        value={String(props.tabletColumns || 2)}
                        options={[
                            { label: '2', value: '2' },
                            { label: '3', value: '3' },
                        ]}
                        onChange={(val) => onChange('tabletColumns', Number(val))}
                    />
                    <SelectControl
                        label="Mobile Cols"
                        value={String(props.mobileColumns || 2)}
                        options={[
                            { label: '1', value: '1' },
                            { label: '2', value: '2' },
                        ]}
                        onChange={(val) => onChange('mobileColumns', Number(val))}
                    />
                </div>
                <TextControl
                    label="Order Button Text"
                    value={props.orderButtonText || ''}
                    placeholder="অর্ডার করুন"
                    onChange={(val) => onChange('orderButtonText', val)}
                />
                <TextControl
                    label="Load More Button Text"
                    value={props.loadMoreText || ''}
                    placeholder="আরও দেখুন"
                    onChange={(val) => onChange('loadMoreText', val)}
                />
                <ColorControl
                    label="Accent / Button Color"
                    value={props.accentColor || ''}
                    fallback="#16a34a"
                    onChange={(val) => onChange('accentColor', val)}
                />
                <ToggleControl
                    label="Show Product Price"
                    checked={props.showPrice !== false}
                    onChange={(val) => onChange('showPrice', val)}
                />
                <ToggleControl
                    label="Show Discount % Badge"
                    checked={props.showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />
                <ToggleControl
                    label="Show Short Description"
                    checked={Boolean(props.showDescription)}
                    onChange={(val) => onChange('showDescription', val)}
                />
                <ToggleControl
                    label="Show Category Filter Tabs"
                    checked={Boolean(props.showCategoryTabs)}
                    hint="Adds clickable category tabs above the grid so visitors can filter products live."
                    onChange={(val) => onChange('showCategoryTabs', val)}
                />
                {props.showCategoryTabs && (
                    <TextControl
                        label="All Categories Tab Label"
                        value={props.allCategoryTabLabel || ''}
                        placeholder="সবগুলো"
                        onChange={(val) => onChange('allCategoryTabLabel', val)}
                    />
                )}
            </ControlSection>
        </div>
    );
}

export function CodCheckoutBlockInspector({
    props,
    products,
    onChange,
}: CommerceInspectorProps<CodCheckoutBlockProps>) {
    const usePredefined = props.usePredefinedProducts !== false;
    const pageProps = usePage().props;
    const page = pageProps.landingPage as { id?: number } | undefined;
    const user = (pageProps.auth as { user?: { role?: string } } | undefined)?.user;
    const usesBlockDefaults = pageProps.checkoutUsesBlockDefaults === true;

    return (
        <div className="space-y-3">
            <ControlSection title="Checkout Product Source" defaultOpen>
                <ToggleControl
                    label="Pre-load Product(s) in Checkout"
                    checked={usePredefined}
                    hint="Turn OFF to keep checkout empty until a customer clicks an Order button (from Products, Product Showcase, or any linked Button)."
                    onChange={(val) => onChange('usePredefinedProducts', val)}
                />
                {!usePredefined && (
                    <SelectControl
                        label="Order Cart Behavior"
                        value={props.selectionMode || 'single'}
                        hint="Cart Mode lets customers add multiple different products from Products grid into one order."
                        options={[
                            { label: 'Single Product (Replace on click)', value: 'single' },
                            { label: 'Multi-Product Cart Mode (Append items)', value: 'multiple' },
                        ]}
                        onChange={(val) => onChange('selectionMode', val)}
                    />
                )}
            </ControlSection>

            {usePredefined && (
                <ProductPickerSection
                    productIds={props.productIds}
                    productId={props.productId}
                    selectionMode={props.selectionMode}
                    defaultSelection={props.defaultSelection}
                    defaultSelectedId={props.defaultSelectedId}
                    showDiscountBadge={props.showDiscountBadge}
                    badgeText={props.badgeText}
                    productBadges={props.productBadges}
                    products={products}
                    onChange={onChange}
                    allowNoDefaultSelection
                />
            )}

            <ControlSection title="Checkout Fields" defaultOpen>
                <p className="text-xs leading-relaxed text-slate-600">Manage global or page-specific fields, required options and their order. Saved settings apply immediately; reload the builder to update this preview.</p>
                {user?.role === 'super_admin' ? <a href={`/admin/checkout-fields?page=${page?.id ?? ''}`} target="_blank" rel="noreferrer" className="inline-block rounded-md bg-primary-600 px-3 py-2 text-xs font-semibold text-white">Manage checkout fields</a> : <p className="text-xs text-slate-500">A super admin can manage checkout fields.</p>}
            </ControlSection>

            <ControlSection title="Form Fields & Labels" defaultOpen>
                {usesBlockDefaults ? <>
                <ControlGrid columns={2}>
                    <TextControl
                        label="Name Label"
                        value={props.nameLabel ?? ''}
                        placeholder="আপনার নাম (Your Name)"
                        onChange={(val) => onChange('nameLabel', val)}
                    />
                    <TextControl
                        label="Name Placeholder"
                        value={props.namePlaceholder ?? ''}
                        placeholder="আপনার পুরো নাম লিখুন..."
                        onChange={(val) => onChange('namePlaceholder', val)}
                    />
                </ControlGrid>

                <ControlGrid columns={2}>
                    <TextControl
                        label="Phone Label"
                        value={props.phoneLabel ?? ''}
                        placeholder="মোবাইল নাম্বার"
                        onChange={(val) => onChange('phoneLabel', val)}
                    />
                    <TextControl
                        label="Phone Placeholder"
                        value={props.phonePlaceholder ?? ''}
                        placeholder="01XXXXXXXXX"
                        onChange={(val) => onChange('phonePlaceholder', val)}
                    />
                </ControlGrid>

                <ControlGrid columns={2}>
                    <TextControl
                        label="Address Label"
                        value={props.addressLabel ?? ''}
                        placeholder="সম্পূর্ণ ডেলিভারি ঠিকানা"
                        onChange={(val) => onChange('addressLabel', val)}
                    />
                    <TextControl
                        label="Address Placeholder"
                        value={props.addressPlaceholder ?? ''}
                        placeholder="বাসা/রোড/এলাকা..."
                        onChange={(val) => onChange('addressPlaceholder', val)}
                    />
                </ControlGrid>

                </> : <p className="text-xs text-slate-500">Field labels and placeholders are managed in Checkout Fields.</p>}

                <TextControl
                    label="Shipping Dropdown Label"
                    value={props.shippingLabel ?? ''}
                    placeholder="শিপিং মেথড (Shipping Method)"
                    onChange={(val) => onChange('shippingLabel', val)}
                />

                <TextControl
                    label="Submit Button Text"
                    value={props.buttonText || ''}
                    placeholder="অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি"
                    onChange={(val) => onChange('buttonText', val)}
                />
            </ControlSection>

            <CodCheckoutDesignSettings mode="content" props={props} onChange={onChange} />
        </div>
    );
}
