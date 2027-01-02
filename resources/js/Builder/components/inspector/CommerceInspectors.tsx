import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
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

const commerceLabels: Record<string, string> = {
  "Desktop Cols": "Desktop Columns",
  "Tablet Cols": "Tablet Columns",
  "Mobile Cols": "Mobile Columns",
  "Product Selection": "পণ্য নির্বাচন",
  "Or pre-select specific product": "অথবা নির্দিষ্ট পণ্য আগে থেকে নির্বাচন",
  "-- Auto (First Product) --": "-- স্বয়ংক্রিয় (প্রথম পণ্য) --",
  "Badges & Pricing": "ব্যাজ ও মূল্য",
  "Show Discount % Badge (e.g. SAVE ৳...)": "ছাড়ের % ব্যাজ দেখান",
  "Default Highlight Badge": "ডিফল্ট হাইলাইট ব্যাজ",
  "Featured Product (Single)": "প্রধান পণ্য (একটি)",
  "Featured Product(s) & Selection": "প্রধান পণ্য ও নির্বাচন",
  "Display & Button": "প্রদর্শন ও বাটন",
  "Order Button Text": "অর্ডার বাটনের লেখা",
  "Highlight Badge": "হাইলাইট ব্যাজ",
  "Show Discount % Badge": "ছাড়ের % ব্যাজ দেখান",
  "Display Product Price": "পণ্যের মূল্য দেখান",
  "Display Product Description": "পণ্যের বিবরণ দেখান",
  "Product Source & Query": "পণ্যের উৎস ও অনুসন্ধান",
  "Source": "উৎস",
  "All Products": "সব পণ্য",
  "Categories": "ক্যাটাগরি",
  "Manual Selection": "নিজে নির্বাচন",
  "On Sale": "ছাড়ে বিক্রি হচ্ছে",
  "Latest / New Arrivals": "নতুন পণ্য",
  "Remove category": "ক্যাটাগরি সরান",
  "Add category": "ক্যাটাগরি যোগ করুন",
  "Or manual IDs / slugs (optional)": "অথবা নিজে ID / slug দিন (ঐচ্ছিক)",
  "Comma-separated product IDs or slugs. Overrides Source when filled.": "পণ্যের ID বা slug কমা দিয়ে আলাদা করুন। পূরণ করলে নির্বাচিত উৎসের পরিবর্তে এগুলো ব্যবহৃত হবে।",
  "Order by": "সাজানোর ভিত্তি",
  "Name": "নাম",
  "Date": "তারিখ",
  "Price": "মূল্য",
  "Order": "ক্রম",
  "Ascending": "ছোট থেকে বড়",
  "Descending": "বড় থেকে ছোট",
  "Layout & Display": "Layout ও প্রদর্শন",
  "Section Title (Optional)": "সেকশনের শিরোনাম (ঐচ্ছিক)",
  "Section Subtitle (Optional)": "সেকশনের উপশিরোনাম (ঐচ্ছিক)",
  "Load More Button Text": "আরও দেখানোর বাটনের লেখা",
  "Show Product Price": "পণ্যের মূল্য দেখান",
  "Show Short Description": "সংক্ষিপ্ত বিবরণ দেখান",
  "Show Category Filter Tabs": "ক্যাটাগরি ফিল্টার ট্যাব দেখান",
  "Adds clickable category tabs above the grid so visitors can filter products live.": "Grid-এর ওপরে ক্যাটাগরি ট্যাব দেখায়, যাতে দর্শক পণ্য ফিল্টার করতে পারেন।",
  "All Categories Tab Label": "সব ক্যাটাগরি ট্যাবের নাম",
  "Checkout Product Source": "Checkout-এ পণ্যের উৎস",
  "Pre-load Product(s) in Checkout": "Checkout-এ আগে থেকে পণ্য লোড করুন",
  "Turn OFF to keep checkout empty until a customer clicks an Order button (from Products, Product Showcase, or any linked Button).": "বন্ধ রাখলে ক্রেতা Order বাটনে ক্লিক করা পর্যন্ত Checkout খালি থাকবে।",
  "Order Cart Behavior": "অর্ডার কার্টের আচরণ",
  "Cart Mode lets customers add multiple different products from Products grid into one order.": "Cart Mode-এ ক্রেতা এক অর্ডারে একাধিক পণ্য যোগ করতে পারেন।",
  "Single Product (Replace on click)": "একটি পণ্য (ক্লিকে পরিবর্তন)",
  "Multi-Product Cart Mode (Append items)": "একাধিক পণ্যের Cart Mode (যোগ করুন)",
  "Checkout Fields": "Checkout Fields",
  "Form Fields & Labels": "ফর্ম ফিল্ড ও লেবেল",
  "Name Label": "নামের লেবেল",
  "Name Placeholder": "নামের Placeholder",
  "Phone Label": "ফোনের লেবেল",
  "Phone Placeholder": "ফোনের Placeholder",
  "Address Label": "ঠিকানার লেবেল",
  "Address Placeholder": "ঠিকানার Placeholder",
  "Shipping Dropdown Label": "শিপিং Dropdown-এর লেবেল",
  "Submit Button Text": "সাবমিট বাটনের লেখা",
  "Filter products...": "পণ্য খুঁজুন...",
  "Search products...": "পণ্য খুঁজুন...",
  "e.g. 🔥 Most Popular": "যেমন 🔥 সবচেয়ে জনপ্রিয়",
  "e.g. 🔥 Hot Deal": "যেমন 🔥 বিশেষ অফার",
  "e.g. Most Popular": "যেমন সবচেয়ে জনপ্রিয়",
  "All": "সব",
  "Order now": "অর্ডার করুন",
  "Our popular products": "আমাদের জনপ্রিয় প্রোডাক্টসমূহ",
  "Choose your favorite product and order directly": "পছন্দের পণ্যটি বেছে নিন ও সরাসরি অর্ডার করুন",
  "Show more": "আরও দেখুন",
  "All categories": "সবগুলো",
  "Your name": "আপনার নাম (Your Name)",
  "Enter your full name...": "আপনার পুরো নাম লিখুন...",
  "Mobile number": "মোবাইল নাম্বার",
  "Complete delivery address": "সম্পূর্ণ ডেলিভারি ঠিকানা",
  "House / road / area...": "বাসা/রোড/এলাকা...",
  "Shipping method": "শিপিং মেথড (Shipping Method)",
  "Confirm order — cash on delivery": "অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি"
};
const useCommerceLabels = () => { const bn = useAdminLanguage() === 'bn'; return { bn, t: (text: string) => bn ? (commerceLabels[text] ?? text) : text }; };

export interface CommerceInspectorProps<TProps> {
    props: TProps;
    products: Array<{ id: number; title: string }>;
    onChange: (key: string, value: unknown) => void;
}

interface ProductPickerSectionProps {
    sectionTitle?: string;
    description?: string;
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
    usePageProductFallback?: boolean;
}

function PageProductSyncNotice({
    selectedIds,
    products,
    onChange,
    usePageProductFallback = true,
    onSyncProduct,
}: {
    selectedIds: number[];
    products: Array<{ id: number; title: string }>;
    onChange: (key: string, value: unknown) => void;
    usePageProductFallback?: boolean;
    onSyncProduct?: (productId: number) => void;
}) {
    const bn = useAdminLanguage() === 'bn';
    const pageProductIds = useBuilderStore((state) => state.pageProductIds);
    const linkedProducts = pageProductIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is { id: number; title: string } => Boolean(p));

    if (linkedProducts.length === 0) {
        return null;
    }

    const linkedIds = linkedProducts.map((p) => p.id);
    const linkedSummary = linkedProducts.map((p) => p.title).join(', ');
    const isAutoFallback = selectedIds.length === 0 && usePageProductFallback !== false;
    const isExactSynced =
        selectedIds.length === linkedIds.length &&
        linkedIds.every((id, index) => selectedIds[index] === id);

    if (isExactSynced) {
        return (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-[11px] text-emerald-900">
                <span className="font-semibold">
                    {bn ? 'পেজের সংযুক্ত পণ্যের সাথে সিঙ্ক করা:' : 'Synced with linked product(s):'}{' '}
                </span>
                <span>{linkedSummary}</span>
            </div>
        );
    }

    if (isAutoFallback) {
        return (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-[11px] text-emerald-900">
                <span className="font-semibold">
                    {bn ? 'স্বয়ংক্রিয়ভাবে পেজের পণ্য ব্যবহৃত হচ্ছে:' : 'Using landing page product(s) automatically:'}{' '}
                </span>
                <span>{linkedSummary}</span>
            </div>
        );
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2 text-[11px] text-indigo-900">
            <div className="min-w-0 flex-1 truncate" title={linkedSummary}>
                <span className="font-semibold">{bn ? 'পেজের পণ্য:' : 'Page product(s):'} </span>
                <span>{linkedSummary}</span>
            </div>
            <button
                type="button"
                onClick={() => {
                    if (onSyncProduct) {
                        onSyncProduct(linkedIds[0]);
                    } else {
                        onChange('productIds', linkedIds);
                        onChange('productId', linkedIds[0]);
                    }
                    onChange('usePageProductFallback', true);
                }}
                className="shrink-0 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-700 transition"
            >
                {bn ? 'সিঙ্ক করুন' : 'Sync'}
            </button>
        </div>
    );
}

function ProductPickerSection({
    sectionTitle,
    description,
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
    usePageProductFallback = true,
}: ProductPickerSectionProps) {
    const { bn, t } = useCommerceLabels();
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
            <ControlSection title={sectionTitle || t("Product Selection")} defaultOpen>
                {description && <p className="text-[11px] leading-relaxed text-gray-500">{description}</p>}
                <PageProductSyncNotice
                    selectedIds={selectedIds}
                    products={products}
                    onChange={onChange}
                    usePageProductFallback={usePageProductFallback}
                />
                {/* Customer Selection Mode Control (Radio vs Checkbox) */}
                <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-gray-700">
                        {bn ? "ক্রেতার নির্বাচনের ধরন" : "Customer Selection Mode"}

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
                                {bn ? "Radio Style" : "Radio Style"}

                            </span>
                            <span className="mt-0.5 text-[10px] font-normal text-gray-400">
                                {bn ? "ক্রেতা একটি পণ্য বেছে নেবেন" : "Customer picks 1 item"}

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
                                {bn ? "Checkbox Style" : "Checkbox Style"}

                            </span>
                            <span className="mt-0.5 text-[10px] font-normal text-gray-400">
                                {bn ? "ক্রেতা একাধিক পণ্য বেছে নেবেন" : "Customer picks multiple"}

                            </span>
                        </button>
                    </div>
                </div>

                {/* Default Pre-Selected State on Page Load */}
                <div className="space-y-2 border-t border-gray-100 pt-2">
                    <label className="block text-[11px] font-semibold text-gray-700">
                        {bn ? "পেজ খোলার সময় নির্বাচিত" : "Default Selected on Page Load"}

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
                            {bn ? "প্রথম পণ্য" : "First Item"}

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
                            {bn ? "সব নির্বাচিত" : "All Checked"}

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
                                {bn ? "কোনোটিই নয় (খালি)" : "None (Empty)"}

                            </button>
                        )}
                    </div>

                    {selectedIds.length > 1 && (
                        <SelectControl
                            label={t("Or pre-select specific product")}
                            value={String(defaultSelectedId || 0)}
                            options={[
                                { label: t("-- Auto (First Product) --"), value: '0' },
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
                            {bn ? `পণ্য (${selectedIds.length}টি নির্বাচিত)` : `Products (${selectedIds.length} selected)`}
                        </label>
                        <div className="space-x-2 text-[11px]">
                            <button
                                type="button"
                                onClick={handleSelectAll}
                                className="font-medium text-primary-600 hover:underline"
                            >
                                {bn ? "সব নির্বাচন" : "Select All"}

                            </button>
                            <span className="text-gray-300">|</span>
                            <button
                                type="button"
                                onClick={handleClearAll}
                                className="text-gray-500 hover:underline"
                            >
                                {bn ? "মুছুন" : "Clear"}

                            </button>
                        </div>
                    </div>

                    {products.length > 5 && (
                        <input
                            type="text"
                            placeholder={t("Filter products...")}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="mb-2 w-full rounded-lg border border-gray-300 p-1.5 text-xs focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                    )}

                    <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2">
                        {filtered.length === 0 ? (
                            <div className="py-4 text-center text-xs text-gray-400">
                                {bn ? "মিলেছে এমন পণ্য নেই" : "No products match search"}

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

            <ControlSection title={t("Badges & Pricing")} defaultOpen={false}>
                <ToggleControl
                    label={t("Show Discount % Badge (e.g. SAVE ৳...)")}
                    checked={showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />

                <TextControl
                    label={t("Default Highlight Badge")}
                    value={badgeText || ''}
                    placeholder={t("e.g. 🔥 Most Popular")}
                    onChange={(val) => onChange('badgeText', val)}
                />

                {selectedIds.length > 0 && (
                    <div className="space-y-2 border-t border-gray-100 pt-2">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            {bn ? "নিজস্ব পণ্য ব্যাজ" : "Custom Product Badges"}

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
                                            placeholder={t("e.g. 🔥 Hot Deal")}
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
    const { bn, t } = useCommerceLabels();
    const funnelSettings = useBuilderStore((state) => state.funnelSettings);
    const funnelSelectionOverride =
        funnelSettings?.product_selection_mode === 'single' || funnelSettings?.product_selection_mode === 'multiple'
            ? funnelSettings.product_selection_mode
            : null;

    return (
        <div className="space-y-3">
            {funnelSelectionOverride && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-[11px] text-indigo-900 leading-relaxed">
                    {bn
                        ? `ফানেল সেটিংস অনুযায়ী নির্বাচনের ধরন "${funnelSelectionOverride === 'multiple' ? 'একাধিক পণ্য' : 'একটি পণ্য'}" সেট করা আছে।`
                        : `Funnel Settings overrides selection mode to "${funnelSelectionOverride}".`}
                </div>
            )}

            <ProductPickerSection
                sectionTitle={t("Featured Product(s) & Selection")}
                description={bn ? 'এক বা একাধিক পণ্য নির্বাচন করুন। একাধিক পণ্য থাকলে ক্রেতা ১টি (Radio) নাকি একাধিক (Checkbox) পণ্য অর্ডার লিস্টে নিতে পারবেন তা নির্ধারণ করুন।' : 'Pick one or multiple products. When multiple items are selected, choose whether shoppers can pick 1 item (Radio) or multiple items (Checkbox).'}
                productIds={props.productIds}
                productId={props.productId}
                selectionMode={funnelSelectionOverride ?? props.selectionMode}
                defaultSelection={props.defaultSelection}
                defaultSelectedId={props.defaultSelectedId}
                showDiscountBadge={props.showDiscountBadge}
                badgeText={props.badgeText}
                productBadges={props.productBadges}
                products={products}
                onChange={onChange}
                usePageProductFallback={props.usePageProductFallback !== false}
            />

            <ControlSection title={t("Design Variant")} defaultOpen={false}>
                <SelectControl
                    label={t("Card Style Preset")}
                    value={(props.designVariant as string) || ''}
                    options={[
                        { label: t("Default (Classic)"), value: '' },
                        { label: t("Split Spotlight"), value: 'split-spotlight' },
                        { label: t("Clean Minimal Cards"), value: 'clean-cards' },
                        { label: t("Dark Luxury Edition"), value: 'dark-edition' },
                    ]}
                    onChange={(val) => onChange('designVariant', val)}
                />
            </ControlSection>

            <ControlSection title={t("Display & Button")} defaultOpen>
                <TextControl
                    label={t("Order Button Text")}
                    value={props.orderButtonText || ''}
                    placeholder={t("Order now")}
                    onChange={(val) => onChange('orderButtonText', val)}
                />
                <TextControl
                    label={t("Highlight Badge")}
                    value={props.badgeText || ''}
                    placeholder={t("e.g. Most Popular")}
                    onChange={(val) => onChange('badgeText', val)}
                />
                <ToggleControl
                    label={t("Show Discount % Badge")}
                    checked={props.showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />
                <ToggleControl
                    label={t("Display Product Price")}
                    checked={props.showPrice ?? true}
                    onChange={(val) => onChange('showPrice', val)}
                />
                <ToggleControl
                    label={t("Display Product Description")}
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
    const { bn, t } = useCommerceLabels();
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
            <ControlSection title={t("Product Source & Query")} defaultOpen>
                <SelectControl
                    label={t("Source")}
                    value={source}
                    options={[
                        { label: t("All Products"), value: 'all' },
                        { label: t("Categories"), value: 'categories' },
                        { label: t("Manual Selection"), value: 'manual' },
                        { label: t("On Sale"), value: 'on_sale' },
                        { label: t("Latest / New Arrivals"), value: 'latest' },
                    ]}
                    onChange={(val) => onChange('source', val)}
                />

                {source === 'categories' && (
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            {bn ? "ক্যাটাগরি নির্বাচন করুন" : "Select categories"}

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
                                                title={t("Remove category")}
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
                                    title={t("Add category")}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            {catMenuOpen && (
                                <div className="mt-2 max-h-40 space-y-0.5 overflow-y-auto border-t border-gray-100 pt-1.5">
                                    {unselectedCategories.length === 0 ? (
                                        <div className="px-2 py-1.5 text-[11px] text-gray-400">
                                            {availableCategories.length === 0
                                                ? (bn ? 'সক্রিয় ক্যাটাগরি পাওয়া যায়নি' : 'No active categories found')
                                                : (bn ? 'সব ক্যাটাগরি নির্বাচিত' : 'All categories selected')}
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
                            {bn ? 'মিল আছে এমন পণ্য দেখাতে এক বা একাধিক ক্যাটাগরি নির্বাচন করুন।' : 'Choose one or more categories to display matching products.'}
                        </p>
                    </div>
                )}

                {source === 'manual' && (
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-gray-700">
                            {bn ? `পণ্য বাছুন (${selectedProductIds.length}টি নির্বাচিত)` : `Pick products (${selectedProductIds.length} selected)`}
                        </label>
                        {products.length > 5 && (
                            <input
                                type="text"
                                placeholder={t("Filter products...")}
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
                    label={t("Or manual IDs / slugs (optional)")}
                    value={props.manualQuery || ''}
                    placeholder="e.g. hoodie, 12, 15"
                    hint={t("Comma-separated product IDs or slugs. Overrides Source when filled.")}
                    onChange={(val) => onChange('manualQuery', val)}
                />

                <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-gray-700">
                        {bn ? "পণ্যের সীমা (প্রতি পেজ / লোড)" : "Product limit (Per load / page)"}

                    </label>
                    <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder={t("All")}
                        value={props.limit && props.limit > 0 ? String(props.limit) : ''}
                        onChange={(e) => {
                            const num = parseInt(e.target.value, 10);
                            onChange('limit', Number.isFinite(num) && num > 0 ? num : 0);
                        }}
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                    />
                    <p className="text-[10.5px] italic leading-snug text-gray-500">
                        {bn ? 'সব পণ্য দেখাতে খালি রাখুন বা 0 দিন। Load More ব্যবহার করতে সংখ্যা দিন (যেমন 8)।' : 'Leave blank or 0 to show all matching products. Enter a number (e.g. 8) to split into Load More.'}
                    </p>
                </div>

                <ControlGrid columns={2}>
                    <SelectControl
                        label={t("Order by")}
                        value={props.orderBy || 'name'}
                        options={[
                            { label: t("Name"), value: 'name' },
                            { label: t("Date"), value: 'date' },
                            { label: t("Price"), value: 'price' },
                            { label: 'ID', value: 'id' },
                        ]}
                        onChange={(val) => onChange('orderBy', val)}
                    />
                    <SelectControl
                        label={t("Order")}
                        value={props.order || 'asc'}
                        options={[
                            { label: t("Ascending"), value: 'asc' },
                            { label: t("Descending"), value: 'desc' },
                        ]}
                        onChange={(val) => onChange('order', val)}
                    />
                </ControlGrid>
            </ControlSection>

            <ControlSection title={t("Layout & Display")} defaultOpen={false}>
                <SelectControl
                    label={t("Card Style Preset")}
                    value={(props.designVariant as string) || ''}
                    options={[
                        { label: t("Default (Classic)"), value: '' },
                        { label: t("Minimal Soft Card"), value: 'minimal-card' },
                        { label: t("Elevated Floating Shadow"), value: 'elevated-shadow' },
                        { label: t("Dark Studio"), value: 'dark-studio' },
                        { label: t("Glass Price Pill"), value: 'glass-badge' },
                    ]}
                    onChange={(val) => onChange('designVariant', val)}
                />
                <TextControl
                    label={t("Section Title (Optional)")}
                    value={props.title || ''}
                    placeholder={t("Our popular products")}
                    onChange={(val) => onChange('title', val)}
                />
                <TextControl
                    label={t("Section Subtitle (Optional)")}
                    value={props.subtitle || ''}
                    placeholder={t("Choose your favorite product and order directly")}
                    onChange={(val) => onChange('subtitle', val)}
                />
                <div className="grid grid-cols-3 gap-2">
                    <SelectControl
                        label={t("Desktop Cols")}
                        value={String(props.columns || 4)}
                        options={[
                            { label: '2', value: '2' },
                            { label: '3', value: '3' },
                            { label: '4', value: '4' },
                        ]}
                        onChange={(val) => onChange('columns', Number(val))}
                    />
                    <SelectControl
                        label={t("Tablet Cols")}
                        value={String(props.tabletColumns || 2)}
                        options={[
                            { label: '2', value: '2' },
                            { label: '3', value: '3' },
                        ]}
                        onChange={(val) => onChange('tabletColumns', Number(val))}
                    />
                    <SelectControl
                        label={t("Mobile Cols")}
                        value={String(props.mobileColumns || 2)}
                        options={[
                            { label: '1', value: '1' },
                            { label: '2', value: '2' },
                        ]}
                        onChange={(val) => onChange('mobileColumns', Number(val))}
                    />
                </div>
                <TextControl
                    label={t("Order Button Text")}
                    value={props.orderButtonText || ''}
                    placeholder={t("Order now")}
                    onChange={(val) => onChange('orderButtonText', val)}
                />
                <TextControl
                    label={t("Load More Button Text")}
                    value={props.loadMoreText || ''}
                    placeholder={t("Show more")}
                    onChange={(val) => onChange('loadMoreText', val)}
                />
                <ColorControl
                    label="Accent / Button Color"
                    value={props.accentColor || ''}
                    fallback="#16a34a"
                    onChange={(val) => onChange('accentColor', val)}
                />
                <ToggleControl
                    label={t("Show Product Price")}
                    checked={props.showPrice !== false}
                    onChange={(val) => onChange('showPrice', val)}
                />
                <ToggleControl
                    label={t("Show Discount % Badge")}
                    checked={props.showDiscountBadge !== false}
                    onChange={(val) => onChange('showDiscountBadge', val)}
                />
                <ToggleControl
                    label={t("Show Short Description")}
                    checked={Boolean(props.showDescription)}
                    onChange={(val) => onChange('showDescription', val)}
                />
                <ToggleControl
                    label={t("Show Category Filter Tabs")}
                    checked={Boolean(props.showCategoryTabs)}
                    hint={t("Adds clickable category tabs above the grid so visitors can filter products live.")}
                    onChange={(val) => onChange('showCategoryTabs', val)}
                />
                {props.showCategoryTabs && (
                    <TextControl
                        label={t("All Categories Tab Label")}
                        value={props.allCategoryTabLabel || ''}
                        placeholder={t("All categories")}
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
    const { bn, t } = useCommerceLabels();
    const funnelSettings = useBuilderStore((state) => state.funnelSettings);
    const funnelSourceOverride =
        funnelSettings?.checkout_product_source === 'linked'
            ? true
            : funnelSettings?.checkout_product_source === 'widgets'
              ? false
              : null;
    const funnelSelectionOverride =
        funnelSettings?.product_selection_mode === 'single' || funnelSettings?.product_selection_mode === 'multiple'
            ? funnelSettings.product_selection_mode
            : null;
    const usePredefined = funnelSourceOverride !== null ? funnelSourceOverride : props.usePredefinedProducts !== false;
    const effectiveSelectionMode = funnelSelectionOverride ?? props.selectionMode;
    const pageProps = usePage().props;
    const page = pageProps.landingPage as { id?: number } | undefined;
    const user = (pageProps.auth as { user?: { role?: string } } | undefined)?.user;
    const usesBlockDefaults = pageProps.checkoutUsesBlockDefaults === true;

    return (
        <div className="space-y-3">
            {(funnelSourceOverride !== null || funnelSelectionOverride !== null) && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-[11px] text-indigo-900 leading-relaxed">
                    {bn
                        ? 'এই ল্যান্ডিং পেজের ফানেল সেটিংস (Gear Icon) থেকে চেকআউট সোর্স বা নির্বাচনের ধরন নিয়ন্ত্রিত হচ্ছে। ব্লক-ভিত্তিক নিয়ন্ত্রণ চাইলে ফানেল সেটিংসে "বিল্ডার ব্লকের সেটিংস অনুযায়ী" বেছে নিন।'
                        : 'Controlled by Landing Page Funnel Settings (Gear Icon). Switch Funnel Settings back to "Use builder block setting" to customize per block.'}
                </div>
            )}
            <ControlSection title={bn ? 'চেকআউট মোড ও প্রোডাক্ট সোর্স' : t("Checkout Product Source")} defaultOpen>
                <div className="space-y-2">
                    <div
                        role="group"
                        aria-label={bn ? 'চেকআউট সোর্স মোড' : 'Checkout product source mode'}
                        className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1"
                    >
                        <button
                            type="button"
                            aria-pressed={usePredefined}
                            disabled={funnelSourceOverride !== null}
                            onClick={() => onChange('usePredefinedProducts', true)}
                            className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition ${
                                usePredefined
                                    ? 'bg-white text-primary-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            } disabled:opacity-60`}
                        >
                            {bn ? 'প্রি-সিলেক্ট মোড' : 'Pre-selected'}
                        </button>
                        <button
                            type="button"
                            aria-pressed={!usePredefined}
                            disabled={funnelSourceOverride !== null}
                            onClick={() => onChange('usePredefinedProducts', false)}
                            className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition ${
                                !usePredefined
                                    ? 'bg-white text-primary-700 shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            } disabled:opacity-60`}
                        >
                            {bn ? 'সিলেক্ট-টু-অর্ডার' : 'Pick Before Form'}
                        </button>
                    </div>
                    <p className="text-[10.5px] leading-relaxed text-slate-500">
                        {usePredefined
                            ? bn
                                ? 'চেকআউটে আগে থেকেই পণ্য সিলেক্ট করা থাকবে—কাস্টমার সরাসরি অর্ডার ফর্ম দেখতে পাবে।'
                                : 'Product(s) load automatically inside checkout so customers can order immediately.'
                            : bn
                              ? 'শুরুতে অর্ডার ফর্ম হাইড থাকবে। উপরের Products, Showcase বা যেকোনো প্রোডাক্ট-লিংক Button থেকে সিলেক্ট করলে ফর্ম খুলে যাবে।'
                              : 'Hides checkout fields until the customer clicks a product from Products, Product Showcase, or a linked Order Button.'}
                    </p>
                </div>

                {!usePredefined && (
                    <SelectControl
                        label={t("Order Cart Behavior")}
                        value={effectiveSelectionMode || 'single'}
                        hint={t("Cart Mode lets customers add multiple different products from Products grid into one order.")}
                        options={[
                            { label: t("Single Product (Replace on click)"), value: 'single' },
                            { label: t("Multi-Product Cart Mode (Append items)"), value: 'multiple' },
                        ]}
                        onChange={(val) => onChange('selectionMode', val)}
                    />
                )}

                {(!usePredefined || props.defaultSelection === 'none') && (
                    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                        <span className="block text-[10.5px] font-bold text-slate-700">
                            {bn ? 'প্রোডাক্ট না থাকলে যা দেখাবে (Empty State)' : 'Empty Checkout Prompt'}
                        </span>
                        <TextControl
                            label={bn ? 'শিরোনাম' : 'Empty Headline'}
                            value={props.emptyTitle ?? ''}
                            placeholder={bn ? 'অর্ডার করতে আগে প্রোডাক্ট সিলেক্ট করুন' : 'Select a product first to order'}
                            onChange={(val) => onChange('emptyTitle', val)}
                        />
                        <TextControl
                            label={bn ? 'নির্দেশনা বার্তা' : 'Empty Message'}
                            value={props.emptyProductMessage ?? ''}
                            placeholder={bn ? 'উপরের প্রোডাক্ট তালিকা বা অর্ডার বাটনে ক্লিক করুন...' : 'Pick any product above to unlock checkout...'}
                            onChange={(val) => onChange('emptyProductMessage', val)}
                        />
                        <ControlGrid columns={2}>
                            <TextControl
                                label={bn ? 'বাটনের লেখা' : 'Jump Button Label'}
                                value={props.emptyActionText ?? ''}
                                placeholder={bn ? 'পছন্দের প্রোডাক্ট দেখুন ↑' : 'Choose a Product ↑'}
                                onChange={(val) => onChange('emptyActionText', val)}
                            />
                            <TextControl
                                label={bn ? 'লিংক টার্গেট (ঐচ্ছিক)' : 'Scroll Target (Optional)'}
                                value={props.productSectionTarget ?? ''}
                                placeholder="#products"
                                onChange={(val) => onChange('productSectionTarget', val)}
                            />
                        </ControlGrid>
                    </div>
                )}
            </ControlSection>

            {usePredefined && (
                <ProductPickerSection
                    productIds={props.productIds}
                    productId={props.productId}
                    selectionMode={effectiveSelectionMode}
                    defaultSelection={props.defaultSelection}
                    defaultSelectedId={props.defaultSelectedId}
                    showDiscountBadge={props.showDiscountBadge}
                    badgeText={props.badgeText}
                    productBadges={props.productBadges}
                    products={products}
                    onChange={onChange}
                    allowNoDefaultSelection
                    usePageProductFallback={props.usePageProductFallback !== false}
                />
            )}

            <ControlSection title={t("Checkout Fields")} defaultOpen>
                <p className="text-xs leading-relaxed text-slate-600">{bn ? 'গ্লোবাল বা পেজভিত্তিক ফিল্ড, আবশ্যকতা ও ক্রম পরিচালনা করুন। সেভের পর সেটিংস কার্যকর হবে; প্রিভিউ আপডেট করতে builder রিলোড করুন।' : 'Manage global or page-specific fields, required options and their order. Saved settings apply immediately; reload the builder to update this preview.'}</p>
                {user?.role === 'super_admin' ? <a href={`/admin/checkout-fields?page=${page?.id ?? ''}`} target="_blank" rel="noreferrer" className="inline-block rounded-md bg-primary-600 px-3 py-2 text-xs font-semibold text-white">{bn ? 'Checkout Fields পরিচালনা করুন' : 'Manage checkout fields'}</a> : <p className="text-xs text-slate-500">{bn ? 'Super admin Checkout Fields পরিচালনা করতে পারেন।' : 'A super admin can manage checkout fields.'}</p>}
            </ControlSection>

            <ControlSection title={t("Form Fields & Labels")} defaultOpen>
                {usesBlockDefaults ? <>
                <ControlGrid columns={2}>
                    <TextControl
                        label={t("Name Label")}
                        value={props.nameLabel ?? ''}
                        placeholder={t("Your name")}
                        onChange={(val) => onChange('nameLabel', val)}
                    />
                    <TextControl
                        label={t("Name Placeholder")}
                        value={props.namePlaceholder ?? ''}
                        placeholder={t("Enter your full name...")}
                        onChange={(val) => onChange('namePlaceholder', val)}
                    />
                </ControlGrid>

                <ControlGrid columns={2}>
                    <TextControl
                        label={t("Phone Label")}
                        value={props.phoneLabel ?? ''}
                        placeholder={t("Mobile number")}
                        onChange={(val) => onChange('phoneLabel', val)}
                    />
                    <TextControl
                        label={t("Phone Placeholder")}
                        value={props.phonePlaceholder ?? ''}
                        placeholder="01XXXXXXXXX"
                        onChange={(val) => onChange('phonePlaceholder', val)}
                    />
                </ControlGrid>

                <ControlGrid columns={2}>
                    <TextControl
                        label={t("Address Label")}
                        value={props.addressLabel ?? ''}
                        placeholder={t("Complete delivery address")}
                        onChange={(val) => onChange('addressLabel', val)}
                    />
                    <TextControl
                        label={t("Address Placeholder")}
                        value={props.addressPlaceholder ?? ''}
                        placeholder={t("House / road / area...")}
                        onChange={(val) => onChange('addressPlaceholder', val)}
                    />
                </ControlGrid>

                </> : <p className="text-xs text-slate-500">{bn ? 'ফিল্ডের লেবেল ও Placeholder Checkout Fields-এ পরিচালিত হয়।' : 'Field labels and placeholders are managed in Checkout Fields.'}</p>}

                <TextControl
                    label={t("Shipping Dropdown Label")}
                    value={props.shippingLabel ?? ''}
                    placeholder={t("Shipping method")}
                    onChange={(val) => onChange('shippingLabel', val)}
                />

                <TextControl
                    label={t("Submit Button Text")}
                    value={props.buttonText || ''}
                    placeholder={t("Confirm order — cash on delivery")}
                    onChange={(val) => onChange('buttonText', val)}
                />
            </ControlSection>

            <CodCheckoutDesignSettings mode="content" props={props} onChange={onChange} />
        </div>
    );
}
