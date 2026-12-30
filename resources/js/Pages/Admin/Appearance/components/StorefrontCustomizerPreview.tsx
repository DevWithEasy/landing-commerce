import type { CSSProperties } from 'react';
import { Headphones, Heart, RefreshCw, ShieldCheck, ShoppingCart, Truck } from 'lucide-react';
import type { StorefrontHomepageConfig, StorefrontProductCardConfig, StorefrontProductCheckoutConfig } from '@/types/storefront';
import { sectionName, type Translate } from './StorefrontCustomizerControls';

const color = (value: string, fallback: string) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback;
const badge = (bg: string, text: string): CSSProperties => ({backgroundColor:color(bg,'#f96d16'),color:color(text,'#ffffff')});

export function CardPreview({config: c, t, viewport = 'desktop'}: {config: StorefrontProductCardConfig; t: Translate; viewport?: 'desktop' | 'mobile'}) {
    const co = c.colors;
    const cardStyle: CSSProperties = {backgroundColor:color(co.card_bg,'#fff'),borderColor:color(co.card_border,'#e7e5e4'),color:color(co.title_color,'#1c1917'),textAlign:c.text_align};
    const radius = {none:'rounded-none',md:'rounded-md',xl:'rounded-xl','2xl':'rounded-2xl'}[c.border_radius];
    const aspect = {'1/1':'aspect-square','4/5':'aspect-[4/5]','4/3':'aspect-[4/3]'}[c.image_aspect];
    const style = c.card_style === 'shadow' ? 'border shadow-lg' : c.card_style === 'minimal' ? 'border border-transparent' : 'border';
    const buttonStyle = (bg: string, text: string): CSSProperties => c.button_style === 'outline'
        ? {border:`1px solid ${color(bg,'#f96d16')}`,color:color(bg,'#f96d16'),backgroundColor:'transparent'}
        : {backgroundColor:color(bg,'#f96d16'),color:color(text,'#fff')};
    const variant = c.card_variant ?? 'classic';
    const buttonLayout = viewport === 'mobile' ? (c.mobile_button_layout ?? 'two_rows') : (c.desktop_button_layout ?? 'same_row');
    const isDualButtons = c.button_mode === 'both';
    const buttonGrid = isDualButtons ? (buttonLayout === 'two_rows' ? 'grid-cols-1' : 'grid-cols-2') : 'grid-cols-1';
    const singleCard = (compact: boolean) => <div className={`group overflow-hidden ${radius} ${variant === 'editorial_minimal' ? 'border border-transparent' : style}`} style={cardStyle} data-testid={compact ? undefined : 'card-preview'} data-preview-card-variant={variant}>
        {variant === 'tech_spec' && <div className="flex justify-between border-b px-2 py-1 text-[10px]"><span>{t('In stock','স্টকে আছে')}</span><span>−20%</span></div>}
        <div className={`relative overflow-hidden bg-slate-100 ${aspect}`}><div className={`flex h-full items-center justify-center ${compact ? 'text-2xl' : 'text-4xl'} text-slate-300 transition-transform ${c.hover_zoom ? 'group-hover:scale-105' : ''}`} aria-hidden="true">◇</div>
            {c.show_discount_badge && <span className="absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px]" style={badge(co.badge_bg,co.badge_text)}>{variant === 'bazaar_express' ? 'Save ৳200' : '-20%'}</span>}
            {c.show_wishlist && <span className="absolute right-2 top-2 rounded-full bg-white p-1.5 text-slate-600"><Heart aria-label={t('Wishlist','উইশলিস্ট')} className="h-3.5 w-3.5" /></span>}
            {c.show_stock_badge && <span className="absolute bottom-2 left-2 rounded bg-slate-800 px-2 py-0.5 text-[10px] text-white">{c.out_of_stock_label}</span>}
        </div>
        <div className="space-y-1.5 p-2.5">{c.show_category && <p className="text-[11px] text-slate-500">{t('Sample category','নমুনা ক্যাটাগরি')}</p>}<p className={`text-xs sm:text-sm ${variant === 'editorial_minimal' ? 'font-serif text-sm sm:text-base' : 'font-semibold'}`}>{t('Sample product','নমুনা পণ্য')}</p>
            <p className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm" style={{justifyContent:c.text_align === 'center' ? 'center' : 'flex-start'}}><strong style={{color:color(co.sale_price_color,'#ea580c')}}>৳800</strong><span className="text-[11px] line-through" style={{color:color(co.regular_price_color,'#78716c')}}>৳1,000</span></p>
            {variant === 'tech_spec' && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{t('Options available','বিকল্প আছে')}</span>}
            {variant === 'grocery_quick_qty' && c.button_mode !== 'none' && <span className="inline-block rounded border px-1.5 py-0.5 text-[10px]">− &nbsp;1&nbsp; +</span>}
            {c.button_mode !== 'none' && <div data-preview-button-layout={buttonLayout} className={`grid gap-1.5 ${variant === 'tech_spec' ? 'border-t pt-2' : ''} ${buttonGrid}`}>
                {(c.button_mode === 'icon_cart' || c.button_mode === 'add_to_cart' || c.button_mode === 'both') && <span className="flex items-center justify-center truncate rounded-md px-2 py-1 text-[10px] font-semibold" style={buttonStyle(co.button_bg,co.button_text)}>{c.button_mode === 'icon_cart' ? <ShoppingCart aria-label={t('Cart icon','কার্ট আইকন')} className="h-3.5 w-3.5" /> : c.add_to_cart_label}</span>}
                {(c.button_mode === 'order_now' || c.button_mode === 'both') && <span className="flex items-center justify-center truncate rounded-md px-2 py-1 text-[10px] font-semibold" style={buttonStyle(co.secondary_button_bg,co.secondary_button_text)}>{c.order_now_label}</span>}
            </div>}
        </div>
    </div>;
    if (viewport === 'mobile') {
        return <div className="mx-auto max-w-[300px] rounded-xl border border-slate-200 bg-slate-50 p-3" data-testid="card-preview" data-preview-viewport="mobile">
            <div className={`grid gap-2.5 ${c.mobile_columns === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {singleCard(true)}
                {c.mobile_columns === 2 && singleCard(true)}
            </div>
        </div>;
    }
    return <div className="mx-auto max-w-56">{singleCard(false)}</div>;
}

export function HomepagePreview({config: c, t}: {config: StorefrontHomepageConfig; t: Translate}) {
    const icons = {truck: Truck, shield: ShieldCheck, refresh: RefreshCw, headphones: Headphones};
    return <div className="space-y-2" data-testid="homepage-preview">{c.sections.filter(item => item.enabled).map(item => <div key={item.key} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
        <p className={`text-xs font-semibold text-slate-500 ${c.section_heading_style === 'centered' ? 'text-center border-b pb-1' : c.section_heading_style === 'accent_bar' ? 'border-l-4 border-emerald-600 pl-2' : ''}`}>{sectionName(item.key,t)}</p>
        {item.key === 'hero_slider' && <div data-preview-hero={c.hero_layout ?? 'boxed_slider'} className={`mt-2 grid gap-1 ${c.hero_layout === 'full_cover' ? '-mx-2 h-16' : 'h-14'} ${c.hero_layout === 'bento_split' || c.hero_layout === 'sidebar_mega_hero' ? 'grid-cols-3' : 'grid-cols-1'}`}>{c.hero_layout === 'sidebar_mega_hero' && <span className="rounded bg-slate-300" />}<span className={`rounded bg-emerald-800 ${c.hero_layout === 'bento_split' || c.hero_layout === 'sidebar_mega_hero' ? 'col-span-2' : ''}`} />{c.hero_layout === 'bento_split' && <span className="col-start-3 row-start-1 rounded bg-emerald-300" />}</div>}
        {item.key === 'categories' && <div data-preview-category={c.category_layout ?? 'grid_cards'} className={`mt-2 gap-1 ${c.category_layout === 'mosaic_tiles' ? 'grid h-12 grid-cols-4 grid-rows-2' : 'flex'} ${c.category_layout === 'icon_pills' ? 'overflow-hidden' : ''}`}>{(c.category_layout === 'mosaic_tiles' ? [0,1,2,3,4] : [0,1,2,3]).map(i => <span key={i} className={`bg-emerald-200 ${c.category_layout === 'mosaic_tiles' ? `rounded ${i === 0 ? 'col-span-2 row-span-2' : ''}` : c.category_layout === 'circle_story' ? 'h-6 w-6 rounded-full' : c.category_layout === 'icon_pills' ? 'h-4 w-12 rounded-full' : c.category_layout === 'tall_lookbook' ? 'h-10 w-6 rounded' : 'h-6 w-6 rounded'}`} />)}</div>}
        {item.key === 'promo_banners' && <div data-preview-promo={c.promo_layout ?? 'dual_split'} className={`mt-2 grid gap-1 ${c.promo_layout === 'full_strip' ? 'grid-cols-1' : c.promo_layout === 'three_column_mini' ? 'grid-cols-3' : 'grid-cols-2'}`}><span className="h-5 rounded bg-emerald-700" /><span className="h-5 rounded bg-amber-200" />{c.promo_layout === 'three_column_mini' && <span className="h-5 rounded bg-slate-300" />}</div>}{item.title && <p className="mt-1 font-semibold break-words">{item.title}</p>}{item.subtitle && <p className="text-xs break-words">{item.subtitle}</p>}
        {item.key === 'trust_badges' && <div className="mt-2 grid grid-cols-2 gap-1">{c.trust_badges.filter(b => b.visible).map(b => { const Icon = icons[b.icon]; return <div key={b.id} className="rounded bg-white p-2 text-xs break-words"><Icon className="mb-1 h-4 w-4 text-emerald-700" aria-hidden="true" /><strong>{b.title}</strong><p>{b.subtitle}</p></div>; })}</div>}
        {item.view_all_label && ['new_arrivals','categories','category_sections','other_products'].includes(item.key) && <p className="mt-1 text-xs text-emerald-700">{item.view_all_label} →</p>}
    </div>)}</div>;
}

export function ProductCheckoutPreview({config: c, t}: {config: StorefrontProductCheckoutConfig; t: Translate}) {
    const d = c.product_detail, q = c.checkout;
    return <div className="space-y-4 text-sm" data-testid="product-checkout-preview">
        <div data-preview-shop={c.shop?.shop_layout ?? 'left_sidebar'} data-preview-shop-header={c.shop?.shop_hero_style ?? 'brand_banner'} data-preview-shop-view={c.shop?.default_view ?? 'grid'} className="rounded-lg border border-slate-200 p-3"><p className="mb-2 font-semibold">{t('Shop layout preview','শপ লেআউট প্রিভিউ')}</p><div className={`mb-2 rounded ${c.shop?.shop_hero_style === 'compact_breadcrumb' ? 'h-3 bg-slate-200' : c.shop?.shop_hero_style === 'clean_minimal_header' ? 'h-8 border bg-white' : 'h-8 bg-emerald-800'}`} /><div className={`flex gap-2 ${c.shop?.shop_layout === 'top_filter_bar' ? 'flex-col' : ''}`}><div className={`rounded bg-slate-200 ${c.shop?.shop_layout === 'top_filter_bar' ? 'h-3 w-full' : c.shop?.shop_layout === 'compact_catalog' ? 'w-6' : 'w-10'}`} /><div className={`grid flex-1 gap-1 ${c.shop?.default_view === 'list' && c.shop?.shop_layout === 'compact_catalog' ? 'grid-cols-1' : 'grid-cols-3'}`}>{[0,1,2].map(i => <span key={i} className="h-7 rounded bg-emerald-100" />)}</div></div></div>
        <div data-preview-detail={d.detail_layout ?? 'split_gallery'} data-preview-tabs={d.tabs_style ?? 'accordion'} className="rounded-lg border border-slate-200 p-3"><p className="mb-2 font-semibold">{t('Product layout preview','পণ্য লেআউট প্রিভিউ')}</p><div className={`grid gap-2 ${d.detail_layout === 'editorial_stacked' ? 'grid-cols-12' : 'grid-cols-2'}`}><div className={`grid gap-1 ${d.detail_layout === 'editorial_stacked' ? 'col-span-7 grid-cols-2' : ''}`}><span className="h-12 rounded bg-emerald-100" />{d.detail_layout === 'editorial_stacked' && <span className="h-12 rounded bg-emerald-200" />}</div><div className={`space-y-1 ${d.detail_layout === 'editorial_stacked' ? 'col-span-5' : ''}`}><span className="block h-2 rounded bg-slate-300" /><span className="block h-2 rounded bg-slate-200" />{d.detail_layout === 'spec_first_wide' && <span className="block h-5 rounded bg-amber-100" />}</div></div><div className={`mt-2 ${d.tabs_style === 'stacked_cards' ? 'space-y-1' : 'flex gap-1'}`}>{[0,1,2].map(i => <span key={i} className="block h-2 flex-1 rounded bg-slate-200" />)}</div></div>
        <div className="space-y-2 rounded-lg border border-slate-200 p-3"><p className="font-semibold">{t('Sample product','নমুনা পণ্য')}</p><div className="flex flex-wrap gap-2">
            <span className="rounded px-2 py-1.5 text-xs" style={badge(d.colors.secondary_btn_bg,d.colors.secondary_btn_text)}>{d.add_to_cart_label}</span>
            <span className="rounded px-2 py-1.5 text-xs" style={badge(d.colors.primary_btn_bg,d.colors.primary_btn_text)}>{d.order_now_label}</span>
            {d.show_whatsapp_order && <span className="rounded px-2 py-1.5 text-xs" style={badge(d.colors.whatsapp_btn_bg,d.colors.whatsapp_btn_text)}>{d.whatsapp_order_label}</span>}
            {d.show_wishlist_button && <span className="rounded border px-2 py-1.5 text-xs">♡ {t('Wishlist','উইশলিস্ট')}</span>}
        </div>{d.show_delivery_box && <p className="text-xs text-slate-500">{t('Delivery charge information','ডেলিভারি চার্জের তথ্য')}</p>}{d.show_return_policy && <p className="text-xs text-slate-500">{t('Return policy','রিটার্ন নীতিমালা')}</p>}{d.show_related_products && <p className="text-xs font-semibold">{d.related_title}</p>}</div>
        <div data-preview-checkout={q.checkout_layout ?? 'two_column_classic'} className={`rounded-lg border border-slate-200 p-3 ${q.checkout_layout === 'express_single_column' ? 'mx-auto max-w-40' : ''}`}><p className="mb-2 text-xs font-semibold">{t('Checkout layout preview','চেকআউট লেআউট প্রিভিউ')}</p><div className={`grid gap-1 ${q.checkout_layout === 'express_single_column' ? 'grid-cols-1' : 'grid-cols-2'}`}><span className="h-10 rounded bg-slate-200"/><span className={`${q.checkout_layout === 'express_single_column' ? 'order-first h-3' : 'h-10'} rounded bg-emerald-100`}/></div></div>
        <div className="space-y-2 rounded-lg border border-slate-200 p-3"><p className="font-semibold break-words">{q.page_title}</p><p className="text-xs text-slate-500 break-words">{q.page_subtitle}</p><span className="inline-block rounded px-3 py-2 text-xs" style={badge(q.submit_button_bg,q.submit_button_text)}>{q.submit_button_label}</span>{q.show_trust_note && <p className="text-xs text-slate-500 break-words">{q.trust_note_text}</p>}</div>
    </div>;
}
