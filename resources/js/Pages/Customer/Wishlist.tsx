import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { formatBdt } from '@/Shared/ProductCard';
import { SafeImage } from '@/Shared/SafeImage';
import { resolveProductPrice } from '@/Shared/Storefront/productPricing';
import { trackAddToCart } from '@/Shared/Tracking';
import type { CartSummary } from '@/types/cart';
import type { Category, PaginatedData, WishlistItem } from '@/types';
import type { StorefrontTheme } from '@/types/storefront';

interface WishlistProps {
    theme: StorefrontTheme;
    categories: Category[];
    wishlist: PaginatedData<WishlistItem>;
}

export default function CustomerWishlist({ theme, categories, wishlist }: WishlistProps) {
    const [removingId, setRemovingId] = useState<number | null>(null);
    const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
    const [cartError, setCartError] = useState<{ itemId: number; message: string } | null>(null);

    const handleRemove = (id: number) => {
        setRemovingId(id);
        router.delete(`/customer/wishlist/${id}`, {
            preserveScroll: true,
            onFinish: () => setRemovingId(null),
        });
    };

    const handleAddToCart = async (item: WishlistItem) => {
        setAddingToCartId(item.id);
        setCartError(null);
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

        try {
            // The cart endpoint answers with JSON, so it cannot be posted to through Inertia
            const res = await fetch('/cart/items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
                },
                body: JSON.stringify({ product_id: item.product_id, variant_id: item.variant_id ?? null, quantity: 1 }),
            });
            const data = (await res.json()) as { cart?: CartSummary; message?: string };
            if (!res.ok || !data.cart) {
                setCartError({ itemId: item.id, message: data.message || 'কার্টে যোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' });
                return;
            }

            // A product saved without a variant gets its default one from the server
            const added = data.cart.items.find((row) => row.product_id === item.product_id);
            trackAddToCart({
                contentId: item.variant_id ?? added?.variant_id ?? item.product_id,
                name: item.product.title,
                price: resolveProductPrice(item.product, item.variant).effective,
            });
            window.dispatchEvent(new CustomEvent('open-mini-cart', { detail: data.cart }));
            router.reload({ only: ['cart'] });
        } catch {
            setCartError({ itemId: item.id, message: 'নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।' });
        } finally {
            setAddingToCartId(null);
        }
    };

    return (
        <CustomerLayout theme={theme} categories={categories} title="আমার উইশলিস্ট | My Wishlist">
            <Head>
                <title>আমার উইশলিস্ট | My Wishlist</title>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="bg-surface rounded-xl border border-line/80 overflow-hidden">
                <div className="p-6 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-serif font-bold text-heading flex items-center gap-2">
                            <Heart className="w-5 h-5 text-highlight fill-highlight" />
                            <span>আমার সংরক্ষিত পণ্যসমূহ (Wishlist)</span>
                        </h2>
                        <p className="text-xs text-muted mt-0.5">
                            মোট {wishlist.total} টি পছন্দের পণ্য সংরক্ষিত রয়েছে
                        </p>
                    </div>

                    <Link
                        href="/shop"
                        className="inline-flex items-center gap-2 px-3.5 py-2 bg-page hover:bg-stone-100 text-heading rounded-lg text-xs font-semibold transition self-start sm:self-auto border border-line"
                    >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>আরও পণ্য ব্রাউজ করুন</span>
                    </Link>
                </div>

                {wishlist.data.length === 0 ? (
                    <div className="p-16 text-center">
                        <div className="w-16 h-16 bg-page border border-line rounded-full flex items-center justify-center mx-auto text-highlight mb-3">
                            <Heart className="w-8 h-8" />
                        </div>
                        <h3 className="font-serif font-bold text-heading text-sm">আপনার উইশলিস্ট খালি</h3>
                        <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                            আপনি এখনও কোনো পছন্দের পণ্য উইশলিস্টে যুক্ত করেননি। স্টোর ভিজিট করে আপনার প্রিয় পণ্যগুলো সংরক্ষণ করুন।
                        </p>
                        <Link
                            href="/shop"
                            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-text rounded-lg text-xs font-semibold transition"
                        >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>শপ পেজে যান</span>
                        </Link>
                    </div>
                ) : (
                    <div className="p-6">
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                            {wishlist.data.map((item) => {
                                const product = item.product;
                                if (!product) return null;

                                const primaryImg = product.primaryImage || product.images?.find((img) => img.is_primary) || product.images?.[0];
                                const imgUrl = primaryImg ? `/storage/${primaryImg.file_path}` : null;
                                const isUnavailable = product.status !== 'active';

                                const { effective: currentPrice, regular: regularPrice } = resolveProductPrice(product, item.variant);

                                const isSale = Number(regularPrice) > Number(currentPrice);

                                return (
                                    <div
                                        key={item.id}
                                        className="bg-surface rounded-xl border border-line/80 hover:border-stone-300 overflow-hidden transition flex flex-col group relative"
                                    >
                                        {/* Remove from wishlist button */}
                                        <button
                                            type="button"
                                            onClick={() => handleRemove(item.id)}
                                            disabled={removingId === item.id}
                                            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 bg-white/90 hover:bg-rose-50 text-muted hover:text-rose-600 rounded-full flex items-center justify-center transition disabled:opacity-50"
                                            title="উইশলিস্ট থেকে মুছুন"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>

                                        {/* Product Image Link (4:5 Portrait) */}
                                        <Link href={`/product/${product.slug}`} className="block relative aspect-[4/5] bg-soft overflow-hidden">
                                            <SafeImage
                                                src={imgUrl}
                                                alt={product.title}
                                                className="w-full h-full object-cover group-hover:scale-103 transition duration-500"
                                                fallbackIconSize="w-10 h-10"
                                                fallbackText=""
                                            />

                                            {isUnavailable && (
                                                <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-[2px] flex items-center justify-center p-2 text-center">
                                                    <span className="text-white text-xs font-semibold px-2.5 py-1 bg-stone-900/80 rounded-full">
                                                        বর্তমানে অনুপলব্ধ
                                                    </span>
                                                </div>
                                            )}
                                        </Link>

                                        {/* Content info */}
                                        <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                                            <div className="space-y-1">
                                                <Link
                                                    href={`/product/${product.slug}`}
                                                    className="font-medium text-ink text-xs sm:text-sm hover:text-heading transition line-clamp-1 block"
                                                >
                                                    {product.title}
                                                </Link>

                                                {item.variant && (
                                                    <p className="text-[11px] text-heading font-medium">
                                                        ভেরিয়েন্ট: {item.variant.name}
                                                    </p>
                                                )}

                                                <div className="flex items-baseline gap-2 pt-0.5">
                                                    <span className="font-bold text-price text-sm sm:text-base">
                                                        {formatBdt(currentPrice)}
                                                    </span>
                                                    {isSale && (
                                                        <span className="text-xs text-stone-400 line-through">
                                                            {formatBdt(regularPrice)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Action button */}
                                            <div className="pt-1">
                                                {product.has_variants && !item.variant ? (
                                                    <Link
                                                        href={`/product/${product.slug}`}
                                                        className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 bg-surface border border-stone-300 hover:border-brand text-heading rounded-lg text-xs font-semibold transition"
                                                    >
                                                        <span>ভেরিয়েন্ট দেখুন</span>
                                                        <ArrowRight className="w-3.5 h-3.5" />
                                                    </Link>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAddToCart(item)}
                                                        disabled={isUnavailable || addingToCartId === item.id}
                                                        className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 bg-cta hover:bg-cta-hover text-cta-text rounded-lg text-xs font-semibold transition disabled:opacity-50"
                                                    >
                                                        <ShoppingBag className="w-3.5 h-3.5" />
                                                        <span>{addingToCartId === item.id ? 'যোগ হচ্ছে...' : 'কার্টে যোগ করুন'}</span>
                                                    </button>
                                                )}
                                                {cartError?.itemId === item.id && (
                                                    <p role="alert" className="mt-1.5 text-xs text-red-600">{cartError.message}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Pagination if multiple pages */}
                        {wishlist.last_page > 1 && (
                            <div className="mt-8 flex items-center justify-between border-t border-stone-100 pt-4">
                                <div className="text-xs text-muted">
                                    পেজ {wishlist.current_page} এর {wishlist.last_page}
                                </div>
                                <div className="flex items-center gap-2">
                                    {wishlist.links.map((link, idx) => (
                                        <Link
                                            key={idx}
                                            href={link.url || '#'}
                                            preserveScroll
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                                link.active
                                                    ? 'bg-cta text-cta-text'
                                                    : link.url
                                                    ? 'bg-page text-stone-700 hover:bg-stone-200/70'
                                                    : 'text-stone-300 pointer-events-none'
                                            }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </CustomerLayout>
    );
}
