import { Link, router } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Filter,
    FolderTree,
    LayoutGrid,
    List,
    Search,
    ShoppingCart,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { StorefrontLayout } from '@/Layouts/StorefrontLayout';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import { Pagination } from '@/Shared/Pagination';
import { formatBdt, ProductCard } from '@/Shared/ProductCard';
import { SafeImage } from '@/Shared/SafeImage';
import { SeoHead } from '@/Shared/SeoHead';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { productGridClasses } from '@/Shared/Storefront/productGrid';
import type { StorefrontShopProps } from '@/types/storefront';

export default function Shop({
    products,
    categories,
    selectedCategory,
    filters,
    theme,
    storefrontProductCardConfigured, storefrontProductCard, storefrontProductCheckoutConfigured, storefrontProductCheckout,
}: StorefrontShopProps) {
    const { t } = useStorefrontLanguage();
    const shop = storefrontProductCheckoutConfigured ? storefrontProductCheckout?.shop : undefined;
    const shopLayout = shop?.shop_layout === 'top_filter_bar' || shop?.shop_layout === 'compact_catalog' ? shop.shop_layout : 'left_sidebar';
    const headerStyle = shop?.shop_hero_style === 'clean_minimal_header' || shop?.shop_hero_style === 'compact_breadcrumb' ? shop.shop_hero_style : 'brand_banner';
    const [search, setSearch] = useState(filters.search || '');
    const [sort, setSort] = useState(filters.sort || 'latest');
    const [inStock, setInStock] = useState(filters.in_stock || false);
    const [minPrice, setMinPrice] = useState(filters.min_price || '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price || '');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => shopLayout === 'compact_catalog' && shop?.default_view === 'list' ? 'list' : 'grid');
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    const drawerRef = useAdminDialogFocus(isMobileFilterOpen, () => setIsMobileFilterOpen(false));

    // Collapsible filter sections
    const [openSections, setOpenSections] = useState({
        categories: true,
        price: true,
        availability: true,
    });

    const toggleSection = (key: keyof typeof openSections) => {
        setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const applyFilters = (
        newFilters: Partial<{
            search: string;
            category: string;
            sort: string;
            in_stock: boolean;
            min_price: string;
            max_price: string;
        }>
    ) => {
        const merged = {
            search: newFilters.search !== undefined ? newFilters.search : search,
            category: newFilters.category !== undefined ? newFilters.category : filters.category,
            sort: newFilters.sort !== undefined ? newFilters.sort : sort,
            in_stock: newFilters.in_stock !== undefined ? newFilters.in_stock : inStock,
            min_price: newFilters.min_price !== undefined ? newFilters.min_price : minPrice,
            max_price: newFilters.max_price !== undefined ? newFilters.max_price : maxPrice,
        };

        router.get('/shop', cleanFilterParams(merged), { preserveState: true });
    };

    const cleanFilterParams = (values: {search: string; category: string; sort: string; in_stock: boolean; min_price: string; max_price: string}) => {
        const cleanParams: Record<string, string> = {};
        if (values.search.trim()) cleanParams.search = values.search.trim();
        if (values.category) cleanParams.category = values.category;
        if (values.sort && values.sort !== 'latest') cleanParams.sort = values.sort;
        if (values.in_stock) cleanParams.in_stock = '1';
        if (values.min_price.trim()) cleanParams.min_price = values.min_price.trim();
        if (values.max_price.trim()) cleanParams.max_price = values.max_price.trim();
        return cleanParams;
    };
    const categoryHref = (category: string) => {
        const query = new URLSearchParams(cleanFilterParams({ search: filters.search || '', category, sort: filters.sort || 'latest', in_stock: Boolean(filters.in_stock), min_price: filters.min_price || '', max_price: filters.max_price || '' })).toString();
        return `/shop${query ? `?${query}` : ''}`;
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handlePriceSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ min_price: minPrice, max_price: maxPrice });
    };

    const handleSortChange = (newSort: string) => {
        setSort(newSort);
        applyFilters({ sort: newSort });
    };

    const handleStockChange = (newInStock: boolean) => {
        setInStock(newInStock);
        applyFilters({ in_stock: newInStock });
    };

    const clearAllFilters = () => {
        setSearch('');
        setSort('latest');
        setInStock(false);
        setMinPrice('');
        setMaxPrice('');
        router.get('/shop');
    };

    const hasActiveFilters = Boolean(
        filters.search ||
            filters.category ||
            filters.in_stock ||
            filters.min_price ||
            filters.max_price ||
            (filters.sort && filters.sort !== 'latest')
    );

    const pageTitle = selectedCategory
        ? `${selectedCategory.name} - ${theme.store_name}`
        : `Shop Collection - ${theme.store_name}`;

    const canonicalUrl = selectedCategory
        ? `/category/${selectedCategory.slug}`
        : '/shop';

    const pageDescription = selectedCategory?.description
        ? selectedCategory.description
        : `Explore premium products and curated collections at ${theme.store_name}.`;

    const breadcrumbJsonLd = useMemo(() => {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const items: Array<Record<string, unknown>> = [
            {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: `${origin}/`,
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: 'Shop',
                item: `${origin}/shop`,
            },
        ];

        if (selectedCategory) {
            items.push({
                '@type': 'ListItem',
                position: 3,
                name: selectedCategory.name,
                item: `${origin}/category/${selectedCategory.slug}`,
            });
        }

        return {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: items,
        };
    }, [selectedCategory]);

    const renderFilterContent = (closeDrawer?: () => void) => (
        <div className="space-y-5">
            {/* Search Box */}
            <form onSubmit={handleSearchSubmit} className="relative">
                <input
                    type="text"
                    placeholder="Search products..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-page border border-line rounded-xl text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </form>

            {/* Categories Section */}
            <div className="border-t border-stone-100 pt-4">
                <button
                    type="button"
                    onClick={() => toggleSection('categories')}
                    className="w-full flex items-center justify-between text-sm font-bold text-gray-900 mb-3"
                >
                    <span>Categories</span>
                    {openSections.categories ? (
                        <ChevronUp className="w-4 h-4 text-gray-500" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                    )}
                </button>

                {openSections.categories && (
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                        <Link
                            href={categoryHref('')}
                            onClick={closeDrawer}
                            className="flex items-center gap-2.5 py-1 text-xs group"
                        >
                            <span
                                className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                                    !filters.category
                                        ? 'bg-brand border-brand text-brand-text'
                                        : 'border-stone-300 bg-surface group-hover:border-brand'
                                }`}
                            >
                                {!filters.category && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span
                                className={`flex-1 ${
                                    !filters.category ? 'font-bold text-gray-900' : 'text-gray-600 group-hover:text-gray-900'
                                }`}
                            >
                                All Products
                            </span>
                        </Link>

                        {categories.map((cat) => {
                            const isSelected = filters.category === cat.slug;
                            return (
                                <div key={cat.id} className="space-y-1">
                                    <Link
                                        href={categoryHref(cat.slug)}
                                        onClick={closeDrawer}
                                        className="flex items-center gap-2.5 py-1 text-xs group"
                                    >
                                        <span
                                            className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                                                isSelected
                                                    ? 'bg-brand border-brand text-brand-text'
                                                    : 'border-stone-300 bg-surface group-hover:border-brand'
                                            }`}
                                        >
                                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                                        </span>
                                        <span
                                            className={`flex-1 truncate ${
                                                isSelected
                                                    ? 'font-bold text-gray-900'
                                                    : 'text-gray-600 group-hover:text-gray-900'
                                            }`}
                                        >
                                            {cat.name}
                                        </span>
                                        {cat.children && cat.children.length > 0 && (
                                            <span className="text-[11px] text-gray-400">({cat.children.length})</span>
                                        )}
                                    </Link>

                                    {cat.children && cat.children.length > 0 && (
                                        <div className="pl-6 space-y-1">
                                            {cat.children.map((sub) => {
                                                const isSubSelected = filters.category === sub.slug;
                                                return (
                                                    <Link
                                                        key={sub.id}
                                                        href={categoryHref(sub.slug)}
                                                        onClick={closeDrawer}
                                                        className="flex items-center gap-2 py-0.5 text-[11px] group"
                                                    >
                                                        <span
                                                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition ${
                                                                isSubSelected
                                                                    ? 'bg-brand border-brand text-brand-text'
                                                                    : 'border-stone-300 bg-surface group-hover:border-brand'
                                                            }`}
                                                        >
                                                            {isSubSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                                        </span>
                                                        <span
                                                            className={`truncate ${
                                                                isSubSelected
                                                                    ? 'font-semibold text-gray-900'
                                                                    : 'text-gray-500 group-hover:text-gray-900'
                                                            }`}
                                                        >
                                                            {sub.name}
                                                        </span>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Price Range Section */}
            <div className="border-t border-stone-100 pt-4">
                <button
                    type="button"
                    onClick={() => toggleSection('price')}
                    className="w-full flex items-center justify-between text-sm font-bold text-gray-900 mb-3"
                >
                    <span>Price Range</span>
                    {openSections.price ? (
                        <ChevronUp className="w-4 h-4 text-gray-500" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                    )}
                </button>

                {openSections.price && (
                    <form onSubmit={handlePriceSubmit} className="space-y-3">
                        <input
                            type="range"
                            min={0}
                            max={10000}
                            step={100}
                            value={maxPrice === '' ? 10000 : Math.min(10000, Math.max(0, Number(maxPrice) || 0))}
                            onChange={(e) => setMaxPrice(e.target.value)}
                            className="w-full accent-brand cursor-pointer h-1.5 bg-stone-200 rounded-lg"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                            <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">৳</span>
                                <input
                                    type="number"
                                    min={0}
                                    placeholder="0"
                                    aria-label="Min price"
                                    value={minPrice}
                                    onChange={(e) => setMinPrice(e.target.value)}
                                    className="w-full pl-6 pr-2 py-1.5 bg-surface border border-line rounded-lg text-xs text-gray-800 focus:outline-none focus:border-brand"
                                />
                            </div>
                            <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">৳</span>
                                <input
                                    type="number"
                                    min={0}
                                    placeholder="10,000"
                                    aria-label="Max price"
                                    value={maxPrice}
                                    onChange={(e) => setMaxPrice(e.target.value)}
                                    className="w-full pl-6 pr-2 py-1.5 bg-surface border border-line rounded-lg text-xs text-gray-800 focus:outline-none focus:border-brand"
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            onClick={closeDrawer}
                            className="w-full py-1.5 bg-brand hover:bg-brand-hover text-brand-text text-xs font-semibold rounded-lg transition"
                        >
                            Apply Price
                        </button>
                    </form>
                )}
            </div>

            {/* Availability Section */}
            <div className="border-t border-stone-100 pt-4">
                <button
                    type="button"
                    onClick={() => toggleSection('availability')}
                    className="w-full flex items-center justify-between text-sm font-bold text-gray-900 mb-3"
                >
                    <span>Availability</span>
                    {openSections.availability ? (
                        <ChevronUp className="w-4 h-4 text-gray-500" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                    )}
                </button>

                {openSections.availability && (
                    <label className="flex items-center gap-2.5 cursor-pointer group">
                        <input
                            type="checkbox"
                            checked={inStock}
                            onChange={(e) => {
                                handleStockChange(e.target.checked);
                                if (closeDrawer) closeDrawer();
                            }}
                            className="h-4 w-4 rounded border-stone-300 text-brand focus:ring-brand accent-brand"
                        />
                        <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">
                            {t('In Stock Only')}
                        </span>
                    </label>
                )}
            </div>

            {hasActiveFilters && (
                <div className="border-t border-stone-100 pt-4">
                    <button
                        type="button"
                        onClick={() => {
                            clearAllFilters();
                            if (closeDrawer) closeDrawer();
                        }}
                        className="w-full py-2 px-3 bg-page hover:bg-stone-200/70 border border-line text-gray-700 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                        <X className="w-3.5 h-3.5" />
                        <span>{t('Reset Filters', 'সব ফিল্টার রিসেট')}</span>
                    </button>
                </div>
            )}
        </div>
    );

    const activeParentCategory = useMemo(() => {
        if (!selectedCategory) return null;
        const asParent = categories.find((c) => c.id === selectedCategory.id);
        if (asParent) return asParent;
        const parentOfChild = categories.find((c) =>
            c.children?.some((sub) => sub.id === selectedCategory.id)
        );
        return parentOfChild || null;
    }, [categories, selectedCategory]);

    return (
        <StorefrontLayout theme={theme} categories={categories} currentSearch={search}>
            <SeoHead
                title={pageTitle}
                description={pageDescription}
                canonicalUrl={canonicalUrl}
                theme={theme}
                jsonLd={breadcrumbJsonLd}
            />

            {/* Top Collection Banner matching Velure Shop & Category Reference */}
            {headerStyle === 'brand_banner' ? <section data-shop-header="brand_banner" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                <div className="sf-brand-panel bg-brand relative rounded-2xl overflow-hidden text-brand-text min-h-[155px] sm:min-h-[185px] flex items-center">
                    {/* Right warm cream decorative split */}
                    <div
                        className="hidden md:block absolute right-0 top-0 bottom-0 w-[44%] bg-soft"
                        style={{ clipPath: 'ellipse(95% 120% at 95% 50%)' }}
                    />
                    <div className="relative z-10 w-full px-6 sm:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="max-w-xl">
                            {/* Breadcrumb inside Hero Banner */}
                            <nav className="flex items-center gap-1.5 text-[11px] sm:text-xs opacity-80 mb-2">
                                <Link href="/" className="hover:opacity-100 transition">
                                    Home
                                </Link>
                                <ChevronRight className="w-3 h-3 opacity-60" />
                                <Link
                                    href="/shop"
                                    className={!selectedCategory ? 'font-semibold opacity-100' : 'hover:opacity-100 transition'}
                                >
                                    Shop
                                </Link>
                                {activeParentCategory &&
                                    selectedCategory &&
                                    activeParentCategory.id !== selectedCategory.id && (
                                        <>
                                            <ChevronRight className="w-3 h-3 opacity-60" />
                                            <Link
                                                href={`/category/${activeParentCategory.slug}`}
                                                className="hover:opacity-100 transition"
                                            >
                                                {activeParentCategory.name}
                                            </Link>
                                        </>
                                    )}
                                {selectedCategory && (
                                    <>
                                        <ChevronRight className="w-3 h-3 opacity-60" />
                                        <span className="font-semibold">{selectedCategory.name}</span>
                                    </>
                                )}
                            </nav>

                            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
                                {selectedCategory ? selectedCategory.name : 'Shop Collection'}
                            </h1>
                            <p className="text-xs sm:text-sm opacity-90 mt-1.5 max-w-lg">
                                {selectedCategory?.description ||
                                    'Explore premium products crafted for everyday style, quality, and comfort.'}
                            </p>
                        </div>

                        {selectedCategory?.image_url ? (
                            <div className="hidden md:flex items-center justify-center w-36 h-28 rounded-xl overflow-hidden bg-surface shadow-sm border border-line/70 shrink-0 mr-4">
                                <SafeImage
                                    src={selectedCategory.image_url}
                                    alt={selectedCategory.name}
                                    className="w-full h-full object-cover"
                                    fallbackText={selectedCategory.name}
                                />
                            </div>
                        ) : (
                            <div className="hidden md:flex flex-col items-end justify-center text-right text-heading pr-2 shrink-0">
                                <span className="text-[11px] font-bold uppercase tracking-widest opacity-70">Catalog</span>
                                <span className="font-serif text-2xl font-bold mt-0.5">{products.total} Items</span>
                                <span className="text-xs text-body mt-0.5">{categories.length} Categories</span>
                            </div>
                        )}
                    </div>
                </div>
            </section> : <header data-shop-header={headerStyle} className={headerStyle === 'compact_breadcrumb' ? 'border-b border-line bg-page' : 'border-b border-line bg-surface'}>
                <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${headerStyle === 'compact_breadcrumb' ? 'flex flex-wrap items-center gap-x-4 gap-y-1 py-3' : 'py-5 sm:py-7'}`}>
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted"><Link href="/">Home</Link><ChevronRight className="h-3 w-3" /><Link href="/shop">Shop</Link>{activeParentCategory && selectedCategory && activeParentCategory.id !== selectedCategory.id && <><ChevronRight className="h-3 w-3" /><Link href={categoryHref(activeParentCategory.slug)}>{activeParentCategory.name}</Link></>}{selectedCategory && <><ChevronRight className="h-3 w-3" /><span aria-current="page">{selectedCategory.name}</span></>}</nav>
                    <h1 className={`font-serif font-bold text-ink ${headerStyle === 'compact_breadcrumb' ? 'text-lg' : 'mt-3 text-3xl sm:text-4xl'}`}>{selectedCategory?.name || 'Shop Collection'}</h1>
                    {headerStyle === 'clean_minimal_header' && <p className="mt-2 max-w-2xl text-sm text-muted">{selectedCategory?.description || `Explore collections at ${theme.store_name}.`}</p>}
                </div>
            </header>}

            {/* Horizontal Sub-Category / Quick Category Pills Strip */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2">
                <div className="flex items-center gap-2 sf-scroll-x pb-1">
                    {activeParentCategory && activeParentCategory.children && activeParentCategory.children.length > 0 ? (
                        <>
                            <Link
                                href={categoryHref(activeParentCategory.slug)}
                                className={`inline-flex min-h-9 items-center px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition border ${
                                    selectedCategory?.id === activeParentCategory.id
                                        ? 'bg-cta text-cta-text border-highlight shadow-xs'
                                        : 'bg-surface text-gray-700 border-line hover:border-highlight'
                                }`}
                            >
                                All {activeParentCategory.name}
                            </Link>
                            {activeParentCategory.children.map((sub) => (
                                <Link
                                    key={sub.id}
                                    href={categoryHref(sub.slug)}
                                    className={`inline-flex min-h-9 items-center px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition border ${
                                        selectedCategory?.id === sub.id
                                            ? 'bg-cta text-cta-text border-highlight shadow-xs'
                                            : 'bg-surface text-gray-700 border-line hover:border-highlight'
                                    }`}
                                >
                                    {sub.name}
                                </Link>
                            ))}
                        </>
                    ) : (
                        <>
                            <Link
                                href={categoryHref('')}
                                className={`inline-flex min-h-9 items-center px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition border ${
                                    !selectedCategory
                                        ? 'bg-cta text-cta-text border-highlight shadow-xs'
                                        : 'bg-surface text-gray-700 border-line hover:border-highlight'
                                }`}
                            >
                                All Products
                            </Link>
                            {categories.slice(0, 8).map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={categoryHref(cat.slug)}
                                    className={`inline-flex min-h-9 items-center px-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition border ${
                                        selectedCategory?.id === cat.id
                                            ? 'bg-cta text-cta-text border-highlight shadow-xs'
                                            : 'bg-surface text-gray-700 border-line hover:border-highlight'
                                    }`}
                                >
                                    {cat.name}
                                </Link>
                            ))}
                        </>
                    )}
                </div>
            </div>

            {shopLayout === 'top_filter_bar' && <div data-shop-filter-bar className="mx-auto max-w-7xl px-4 pt-3 sm:px-6 lg:px-8"><div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
                <form onSubmit={handleSearchSubmit} className="min-w-36 flex-1"><label htmlFor="top-search" className="mb-1 block text-xs font-semibold text-ink">{t('Search')}</label><div className="flex gap-1"><input id="top-search" value={search} onChange={e => setSearch(e.target.value)} className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-page px-3 text-sm text-ink" /><button type="submit" className="sf-cta w-10 rounded-lg bg-brand text-brand-text [&>svg]:mx-auto" aria-label="Search products"><Search className="h-4 w-4" /></button></div></form>
                <label className="text-xs font-semibold text-ink">{t('Categories', 'ক্যাটাগরি')}<select aria-label="Category" value={filters.category || ''} onChange={e => applyFilters({category:e.target.value})} className="mt-1 block h-10 max-w-52 rounded-lg border border-line bg-page px-3 py-0 text-sm text-ink"><option value="">{t('All Products')}</option>{categories.map(cat => <optgroup key={cat.id} label={cat.name}><option value={cat.slug}>{cat.name}</option>{cat.children?.map(sub => <option key={sub.id} value={sub.slug}>{sub.name}</option>)}</optgroup>)}</select></label>
                <form onSubmit={handlePriceSubmit} className="flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-ink">{t('Min price', 'সর্বনিম্ন মূল্য')}<input aria-label="Min price" type="number" min="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)} className="mt-1 block h-10 w-24 rounded-lg border border-line bg-page px-3 text-sm" /></label><label className="text-xs font-semibold text-ink">{t('Max price', 'সর্বোচ্চ মূল্য')}<input aria-label="Max price" type="number" min="0" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} className="mt-1 block h-10 w-24 rounded-lg border border-line bg-page px-3 text-sm" /></label><button type="submit" className="h-10 rounded-lg border border-brand/30 bg-brand/5 px-3.5 text-xs font-semibold text-heading transition hover:bg-brand/10">{t('Apply Price', 'প্রয়োগ করুন')}</button></form>
                <label className="flex min-h-10 items-center gap-2 text-xs font-semibold text-ink"><input type="checkbox" checked={inStock} onChange={e=>handleStockChange(e.target.checked)} className="accent-brand text-brand rounded border-stone-300 focus:ring-brand" />{t('In Stock Only')}</label>
                {hasActiveFilters && <button type="button" onClick={clearAllFilters} className="min-h-10 rounded-lg border border-line px-3 text-xs font-semibold text-ink">{t('Reset Filters', 'সব ফিল্টার রিসেট')}</button>}
            </div>{hasActiveFilters && <div aria-label="Active filters" className="flex flex-wrap gap-2 pt-2">
                {filters.category && <button type="button" onClick={() => applyFilters({category:''})} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink">{selectedCategory?.name || filters.category} ×</button>}
                {filters.search && <button type="button" onClick={() => {setSearch('');applyFilters({search:''});}} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink">{filters.search} ×</button>}
                {filters.in_stock && <button type="button" onClick={() => handleStockChange(false)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink">In Stock ×</button>}
                {(filters.min_price || filters.max_price) && <button type="button" onClick={() => {setMinPrice('');setMaxPrice('');applyFilters({min_price:'',max_price:''});}} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink">Price ×</button>}
                {filters.sort && filters.sort !== 'latest' && <button type="button" onClick={() => handleSortChange('latest')} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink">Sort ×</button>}
            </div>}</div>}

            {/* Main 2-Column Shop Body */}
            <div data-shop-layout={shopLayout} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 pb-14">
                <div className={`flex flex-col items-start ${shopLayout === 'top_filter_bar' ? '' : 'lg:flex-row'} ${shopLayout === 'compact_catalog' ? 'gap-4' : 'gap-7'}`}>
                    {/* Left Filter Sidebar (Desktop) */}
                    {shopLayout !== 'top_filter_bar' && <aside className={`hidden lg:sticky lg:top-32 lg:block shrink-0 rounded-2xl border border-line/80 bg-surface shadow-xs ${shopLayout === 'compact_catalog' ? 'w-48 p-3' : 'w-64 xl:w-68 p-5'}`}>
                        {renderFilterContent()}
                    </aside>}

                    {/* Right Product Listing Area */}
                    <div className="flex-1 w-full">
                        {/* Top Header Bar: Category Title + Count + Sort + Grid/List */}
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div className="flex items-baseline gap-2.5">
                                <h2 className="font-serif text-xl sm:text-2xl font-bold text-gray-900">
                                    {selectedCategory ? selectedCategory.name : 'All Products'}
                                </h2>
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">
                                    ({products.total} Products)
                                </span>
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setIsMobileFilterOpen(true)}
                                    className={`${shopLayout === 'top_filter_bar' ? 'hidden' : 'lg:hidden inline-flex'} items-center gap-1.5 px-3.5 py-2 bg-surface border border-line hover:bg-stone-50 text-gray-800 rounded-xl text-xs font-semibold transition`}
                                >
                                    <Filter className="w-3.5 h-3.5 text-gray-600" />
                                    <span>Filters</span>
                                </button>

                                <div className="flex items-center gap-2">
                                    <label htmlFor="shop-sort" className="text-xs text-muted hidden sm:inline">
                                        Sort by:
                                    </label>
                                    <select
                                        id="shop-sort"
                                        aria-label="Sort by"
                                        value={sort}
                                        onChange={(e) => handleSortChange(e.target.value)}
                                        className="px-3 py-2 bg-surface border border-line rounded-lg text-xs font-semibold text-stone-700 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                                    >
                                        <option value="popular">Popular</option>
                                        <option value="latest">Newest</option>
                                        <option value="price_low_high">Price: Low to High</option>
                                        <option value="price_high_low">Price: High to Low</option>
                                    </select>
                                </div>

                                <div className={`${shopLayout === 'compact_catalog' ? 'flex' : 'hidden sm:flex'} items-center gap-1.5`}>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('grid')}
                                        aria-label="Grid view"
                                        aria-pressed={viewMode === 'grid'}
                                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
                                            viewMode === 'grid'
                                                ? 'bg-brand text-brand-text'
                                                : 'bg-surface border border-line text-body hover:bg-page'
                                        }`}
                                    >
                                        <LayoutGrid className="w-4 h-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewMode('list')}
                                        aria-label="List view"
                                        aria-pressed={viewMode === 'list'}
                                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
                                            viewMode === 'list'
                                                ? 'bg-brand text-brand-text'
                                                : 'bg-surface border border-line text-body hover:bg-page'
                                        }`}
                                    >
                                        <List className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Product Results */}
                        {products.data.length === 0 ? (
                            <div className="bg-surface rounded-xl border border-line/80 p-12 text-center">
                                <FolderTree className="w-12 h-12 text-stone-300 mx-auto mb-3" />
                                <h3 className="text-base font-serif font-bold text-heading">No products found</h3>
                                <p className="text-xs sm:text-sm text-muted mt-1 max-w-sm mx-auto">
                                    No products matched your selected filters. Try clearing filters or browsing another category.
                                </p>
                                <div className="mt-5">
                                    <button
                                        type="button"
                                        onClick={clearAllFilters}
                                        className="px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-text rounded-lg text-xs font-semibold transition"
                                    >
                                        View All Products
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {viewMode === 'grid' ? (
                                    <div className={shopLayout === 'compact_catalog' ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5' : productGridClasses(storefrontProductCardConfigured ? storefrontProductCard : null, 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5')}>
                                        {products.data.map((product) => shopLayout === 'compact_catalog' ? <div key={product.id} className="min-w-0 flex flex-col rounded-xl border border-line/80 bg-surface overflow-hidden"><div className="flex-1"><ProductCard product={product} /></div><p className="border-t border-line/60 bg-page/60 px-2.5 py-1.5 truncate text-[11px] text-muted">{product.variants?.[0]?.sku && <>SKU: {product.variants[0].sku}{!(storefrontProductCardConfigured && storefrontProductCard?.card_variant === 'tech_spec') && ' · '}</>}{!(storefrontProductCardConfigured && storefrontProductCard?.card_variant === 'tech_spec') && (!product.variants?.length || product.variants.some(v => !v.manage_stock || v.stock_quantity > 0) ? t('In stock', 'স্টকে আছে') : t('Stock Out', 'স্টক শেষ'))}</p></div> : <ProductCard key={product.id} product={product} />)}
                                    </div>
                                ) : (
                                    <div className="space-y-3.5">
                                        {products.data.map((product) => {
                                            const hasDiscount = product.sale_price !== null && product.sale_price !== undefined && Number(product.sale_price) < Number(product.regular_price);
                                            const activePrice = hasDiscount ? product.sale_price! : product.regular_price;
                                            const available = !product.variants?.length || product.variants.some(v => !v.manage_stock || v.stock_quantity > 0);

                                            return (
                                                <div
                                                    key={product.id}
                                                    className="bg-surface rounded-xl border border-line/80 hover:border-stone-300 p-3.5 flex items-center gap-4 transition"
                                                >
                                                    <Link
                                                        href={`/product/${product.slug}`}
                                                        className="w-22 h-28 sm:w-24 sm:h-30 rounded-lg bg-soft overflow-hidden shrink-0"
                                                    >
                                                        <SafeImage
                                                            src={product.primaryImage?.url || product.primary_image?.url}
                                                            alt={product.title}
                                                            className="w-full h-full object-cover"
                                                            fallbackText={product.title}
                                                        />
                                                    </Link>
                                                    <div className="flex-1 min-w-0">
                                                        <Link href={`/product/${product.slug}`}>
                                                            <h3 className="text-sm sm:text-base font-semibold text-ink hover:text-heading truncate">
                                                                {product.title}
                                                            </h3>
                                                        </Link>
                                                        {product.categories && product.categories.length > 0 && (
                                                            <p className="text-xs text-stone-400 mt-0.5">
                                                                {product.categories[0].name}
                                                            </p>
                                                        )}
                                                        {shopLayout === 'compact_catalog' && <p className="mt-1 text-xs text-muted">{product.variants?.[0]?.sku && <span>SKU: {product.variants[0].sku} · </span>}{product.variants && product.variants.length > 1 && <span>{product.variants.length} options · </span>}<span>{available ? t('In stock', 'স্টকে আছে') : t('Stock Out', 'স্টক শেষ')}</span></p>}
                                                        <div className="flex items-baseline gap-2 mt-2">
                                                            <span className="text-base font-bold text-price">
                                                                {formatBdt(activePrice)}
                                                            </span>
                                                            {hasDiscount && (
                                                                <span className="text-xs text-stone-400 line-through">
                                                                    {formatBdt(product.regular_price)}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <Link
                                                        href={`/product/${product.slug}`}
                                                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-cta hover:bg-cta-hover text-cta-text text-xs font-semibold transition shrink-0"
                                                    >
                                                        <ShoppingCart className="w-3.5 h-3.5" />
                                                        <span className="hidden sm:inline">View</span>
                                                    </Link>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* Bottom Pagination */}
                                {products.links && products.links.length > 3 && (
                                    <div className="mt-8 pt-4 border-t border-line/80">
                                        <Pagination
                                            links={products.links}
                                            from={products.from}
                                            to={products.to}
                                            total={products.total}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile Filter Slide-over Drawer */}
            {isMobileFilterOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-stone-900/50 backdrop-blur-xs"
                        onClick={() => setIsMobileFilterOpen(false)}
                    />
                    <div ref={drawerRef} role="dialog" aria-modal="true" aria-label="Filters" tabIndex={-1} className="relative ml-auto w-4/5 max-w-sm bg-surface h-full shadow-xl p-6 z-10 overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 mb-4 border-b border-stone-100">
                            <span className="font-serif font-bold text-heading text-base">Filters</span>
                            <button
                                type="button"
                                onClick={() => setIsMobileFilterOpen(false)}
                                aria-label="Close filters"
                                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {renderFilterContent(() => setIsMobileFilterOpen(false))}
                    </div>
                </div>
            )}
        </StorefrontLayout>
    );
}
