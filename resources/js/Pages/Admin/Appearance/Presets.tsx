import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Eye, LayoutGrid, RotateCcw, Sparkles } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { SafeImage } from '@/Shared/SafeImage';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';

import type { CheckoutLayoutVariant, HeroLayoutVariant, ProductCardVariant, ProductDetailLayoutVariant, ShopLayoutVariant } from '@/types/storefront';

interface Localized<T> { en: T; bn: T }
interface Preset {
    id: string;
    name: Localized<string>;
    tagline: Localized<string>;
    best_for: Localized<string[]>;
    swatch_colors: string[];
    theme: { font_family: string };
    storefront_colors: Record<string, string>;
    header: { layout_preset: string; sticky_enabled: boolean; announcement: { bg_color: string; text_color: string }; colors: { bg_color: string; text_color: string; nav_bg_color: string; nav_text_color: string; border_color: string } };
    footer: { columns_count: number; colors: { bg_color: string; heading_color: string; text_color: string } };
    product_card: { card_variant: ProductCardVariant; card_style: string; image_aspect: string; desktop_columns: number; mobile_columns: number; button_mode: string; button_style: string; border_radius: string; text_align: string; colors: Record<string, string> };
    homepage: { hero_layout: HeroLayoutVariant; category_layout: string; promo_layout: string; section_heading_style: string };
    product_checkout: { shop: { shop_layout: ShopLayoutVariant }; product_detail: { detail_layout: ProductDetailLayoutVariant }; checkout: { checkout_layout: CheckoutLayoutVariant } };
    homepage_order: string[];
}
interface Props { presets: Preset[]; activePreset: string | null; canUndo: boolean; currentStoreName: string; currentLogoUrl: string }
type Pending = { kind: 'apply' | 'details'; preset: Preset } | { kind: 'undo' } | null;
type Translate = (en: string, bn: string) => string;

function headerLabel(preset: Preset, t: Translate) {
    if (preset.header.layout_preset === 'centered_logo') return t('Centered Header', 'মাঝখানে লোগো');
    if (preset.header.layout_preset === 'clean_single_row') return t('Single-row Header', '১ সারির হেডার');
    return t('Two-row Header', '২ সারির হেডার');
}
function aspectLabel(preset: Preset, t: Translate) {
    return preset.product_card.image_aspect === '4/5' ? t('4:5 Portrait', '৪:৫ লম্বা ছবি') : t('1:1 Square', '১:১ বর্গাকার ছবি');
}
function styleLabel(style: string, t: Translate) {
    const labels: Record<string, [string, string]> = {
        minimal: ['Minimal', 'সাধারণ'], bordered: ['Bordered', 'বর্ডারসহ'], shadow: ['Shadow', 'ছায়াসহ'],
        solid: ['Solid', 'সলিড'], outline: ['Outline', 'আউটলাইন'], icon_cart: ['Cart icon', 'কার্ট আইকন'],
        add_to_cart: ['Add to cart', 'কার্টে যোগ'], order_now: ['Order now', 'অর্ডার করুন'], both: ['Both buttons', 'দুটি বাটন'], none: ['No button', 'বাটন নেই'],
        boxed_slider: ['Boxed slider', 'বক্সড স্লাইডার'], bento_split: ['Bento split', 'বেন্টো স্প্লিট'], sidebar_mega_hero: ['Category sidebar', 'ক্যাটাগরি সাইডবার'], compact_flash_hero: ['Compact flash', 'কম্প্যাক্ট ফ্ল্যাশ'],
        classic: ['Classic', 'ক্লাসিক'], editorial_minimal: ['Editorial minimal', 'এডিটোরিয়াল মিনিমাল'], tech_spec: ['Tech & spec', 'টেক ও স্পেক'], grocery_quick_qty: ['Grocery quick-add', 'গ্রোসারি কুইক-অ্যাড'], bazaar_express: ['Express COD', 'এক্সপ্রেস সিওডি'],
        left_sidebar: ['Left sidebar', 'বাম সাইডবার'], top_filter_bar: ['Top filter bar', 'উপরের ফিল্টার বার'], compact_catalog: ['Compact catalog', 'কম্প্যাক্ট ক্যাটালগ'],
        split_gallery: ['Split gallery', 'স্প্লিট গ্যালারি'], editorial_stacked: ['Editorial stacked', 'এডিটোরিয়াল লুকবুক'], spec_first_wide: ['Spec first wide', 'স্পেক ও হাইলাইটস'],
        two_column_classic: ['Two-column classic', 'দুই কলাম ক্লাসিক'], express_single_column: ['Express single-column', 'এক্সপ্রেস সিঙ্গেল কলাম'], compact_boxed: ['Compact boxed', 'কম্প্যাক্ট বক্সড'],
    };
    const label = labels[style];
    return label ? t(...label) : style.replaceAll('_', ' ');
}

/** Static illustration only: merchant content and section visibility are intentionally not simulated. */
function StorefrontPreview({ preset, storeName, logoUrl, t }: { preset: Preset; storeName: string; logoUrl: string; t: Translate }) {
    const { header, footer, product_card: card, storefront_colors: c } = preset;
    const heroLayout = preset.homepage.hero_layout;
    const centered = header.layout_preset === 'centered_logo';
    const singleRow = header.layout_preset === 'clean_single_row';
    const radiusMap: Record<string, number> = { none: 0, sm: 3, md: 5, xl: 8, '2xl': 12 };
    const cardRadius = radiusMap[card.border_radius] ?? 6;
    const storeTitleFallback = <span className="max-w-24 truncate text-[9px] font-extrabold tracking-tight">{storeName || t('Your store', 'আপনার স্টোর')}</span>;
    const logo = logoUrl ? <SafeImage src={logoUrl} alt="" className="max-h-4 max-w-16 object-contain" fallbackText="" fallbackIcon={storeTitleFallback} /> : storeTitleFallback;
    return <div data-testid={`preview-${preset.id}`} aria-label={t('Illustrative storefront preview', 'স্টোরের নমুনা প্রিভিউ')} className="overflow-hidden rounded-xl border border-slate-200 shadow-sm" style={{ backgroundColor: c.page, fontFamily: preset.theme.font_family }}>
        <div className="py-1 text-center text-[7px] font-semibold" style={{ backgroundColor: header.announcement.bg_color, color: header.announcement.text_color }}>{t('A little something for everyone', 'সবার জন্য পছন্দের সংগ্রহ')}</div>
        <div className={`flex h-9 items-center gap-2 px-3 ${centered ? 'justify-between' : ''}`} style={{ backgroundColor: header.colors.bg_color, color: header.colors.text_color, borderBottom: `1px solid ${header.colors.border_color}` }}>
            {centered && <span className="text-[9px]">☰</span>}{logo}
            {singleRow && <div className="mx-auto flex gap-2 opacity-60"><span className="h-1 w-6 rounded-full bg-current" /><span className="h-1 w-7 rounded-full bg-current" /><span className="h-1 w-5 rounded-full bg-current" /></div>}
            <span className={`h-3 rounded-full opacity-15 ${centered || singleRow ? 'hidden' : 'ml-auto w-16'}`} style={{ backgroundColor: header.colors.text_color }} /><span className={centered || singleRow ? '' : 'ml-1'} aria-hidden="true">⌕</span><span aria-hidden="true">♡</span>
        </div>
        {!singleRow && <div className="flex h-4 items-center justify-center gap-3" style={{ backgroundColor: header.colors.nav_bg_color, color: header.colors.nav_text_color }}><span className="h-1 w-7 rounded-full bg-current opacity-50" /><span className="h-1 w-9 rounded-full bg-current opacity-35" /><span className="h-1 w-6 rounded-full bg-current opacity-35" /></div>}
        <div className="p-2.5">
            <div data-preview-hero={heroLayout} className={`flex gap-1 ${heroLayout === 'compact_flash_hero' ? 'h-10' : 'h-14'}`}>
                {heroLayout === 'sidebar_mega_hero' && <div data-preview-rail className="flex w-1/4 flex-col justify-center gap-1 rounded bg-white p-1">{[0,1,2,3].map(i => <span key={i} className="h-1 rounded bg-slate-300" />)}</div>}
                <div className="flex min-w-0 flex-1 items-center justify-between overflow-hidden rounded-md px-3" style={{ backgroundColor: c.soft, color: c.heading }}><div className="space-y-1"><div className="text-[7px] font-semibold uppercase tracking-widest opacity-60">{t('Discover', 'দেখুন')}</div><div className="text-[10px] font-bold">{t('Made for your everyday', 'প্রতিদিনের পছন্দ')}</div><div className="h-1 w-10 rounded-full" style={{ backgroundColor: c.cta }} /></div><div className="h-10 w-12 rounded-full opacity-20" style={{ backgroundColor: c.brand }} /></div>
                {heroLayout === 'bento_split' && <div data-preview-bento className="grid w-1/4 grid-rows-2 gap-1"><span className="rounded opacity-50" style={{backgroundColor:c.brand}} /><span className="rounded opacity-50" style={{backgroundColor:c.cta}} /></div>}
            </div>
            {heroLayout === 'compact_flash_hero' && <div className="mt-1 h-2 rounded opacity-85" style={{ backgroundColor: c.brand }} />}
            <div className="mb-1.5 mt-2 flex items-center justify-between text-[8px] font-bold" style={{ color: c.heading }}><span>{t('Featured products', 'পছন্দের পণ্য')}</span><span className="text-[7px] font-normal">{t('View all', 'সব দেখুন')} →</span></div>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${card.desktop_columns}, minmax(0, 1fr))` }}>
                {Array.from({ length: card.desktop_columns }, (_, i) => <div key={i} data-testid="mini-product" data-card-variant={card.card_variant} className={`min-w-0 overflow-hidden ${card.card_variant !== 'editorial_minimal' && card.card_style === 'shadow' ? 'shadow-md' : ''}`} style={{ backgroundColor: card.colors.card_bg, border: card.card_variant !== 'editorial_minimal' && card.card_style === 'bordered' ? `1px solid ${card.colors.card_border}` : '1px solid transparent', borderRadius: cardRadius, textAlign: card.text_align as 'left' | 'center' | 'right' }}>
                    <div className="relative w-full" style={{ aspectRatio: card.image_aspect.replace('/', ' / '), backgroundColor: c.soft }}><div className="absolute inset-[24%] rounded-full opacity-20" style={{ backgroundColor: c.brand }} />{card.card_variant === 'editorial_minimal' && <div className="absolute inset-x-1 bottom-1 h-1.5 rounded-full bg-white/90" />}</div>
                    <div className="space-y-1 p-1"><div className="h-1 w-4/5 rounded-full" style={{ backgroundColor: card.colors.title_color, opacity: .5 }} /><div className="h-1 w-1/2 rounded-full" style={{ backgroundColor: card.colors.sale_price_color }} />{card.card_variant === 'tech_spec' && <div className="h-1 w-3/4 rounded bg-slate-300" />}{card.card_variant === 'grocery_quick_qty' && <div className="text-[6px] text-slate-500">− 1 +</div>}{card.card_variant === 'bazaar_express' && <div className="text-[6px] font-bold" style={{color:c.cta}}>ORDER</div>}{card.card_variant !== 'editorial_minimal' && card.button_mode !== 'none' && <div className="flex gap-0.5"><div className="h-1.5 flex-1 rounded-sm" style={{ backgroundColor: card.button_style === 'outline' ? 'transparent' : card.colors.button_bg, border: `1px solid ${card.colors.button_bg}` }} />{card.button_mode === 'both' && <div className="h-1.5 flex-1 rounded-sm" style={{ backgroundColor: card.colors.secondary_button_bg }} />}</div>}</div>
                </div>)}
            </div>
        </div>
        <div className="flex gap-3 px-3 py-2" style={{ backgroundColor: footer.colors.bg_color, color: footer.colors.text_color }}>{Array.from({ length: footer.columns_count }, (_, i) => <div key={i} className="flex-1 space-y-1"><div className="h-1 w-3/4 rounded-full" style={{ backgroundColor: footer.colors.heading_color }} /><div className="h-1 w-1/2 rounded-full bg-current opacity-40" /></div>)}</div>
    </div>;
}

export default function Presets({ presets, activePreset, canUndo, currentStoreName, currentLogoUrl }: Props) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const t: Translate = (en, bangla) => bn ? bangla : en;
    const [pending, setPending] = useState<Pending>(null);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const dialog = useAdminDialogFocus(pending !== null, () => { if (!busy) setPending(null); });
    useEffect(() => {
        if (pending && dialog.current && !dialog.current.contains(document.activeElement)) dialog.current.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }, [pending, dialog]);
    const submit = () => {
        if (!pending || pending.kind === 'details' || busy) return;
        const path = pending.kind === 'apply' ? '/admin/appearance/presets/apply' : '/admin/appearance/presets/undo';
        const data = pending.kind === 'apply' ? { preset_id: pending.preset.id } : {};
        setBusy(true); setErrors({});
        router.post(path, data, { preserveScroll: true, onSuccess: () => setPending(null), onError: setErrors, onFinish: () => setBusy(false) });
    };
    return <AdminLayout title={t('Theme Presets', 'থিম প্রিসেট')} subtitle={t('A fresh look, made for your industry.', 'আপনার ব্যবসার জন্য নতুন ডিজাইন।')}>
        <Head title={t('Theme Presets', 'থিম প্রিসেট')} />
        <div className="mx-auto max-w-7xl space-y-5 pb-10">
            <div className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-amber-50 p-5 sm:p-7">
                <div className="relative max-w-3xl"><div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800"><Sparkles size={14} /> {t('ONE-CLICK STOREFRONT STYLE', 'এক ক্লিকে স্টোরের ডিজাইন')}</div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{t('A great first impression starts here.', 'স্টোরের প্রথম দেখাতেই হোক সুন্দর অভিজ্ঞতা।')}</h1>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{t('Industry themes update colors, page layouts, header and footer style, product cards and homepage order. Your products, logo, menus and written content stay safe.', 'Industry theme আপনার Color, Page Layout, Header, Footer, Product Card ও হোমপেজের ক্রম বদলায়। পণ্য, Logo, Menu ও নিজের লেখা অক্ষত থাকে।')}</p>
                </div>
            </div>
            {canUndo && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><div><p className="font-semibold">{t('Changed your mind?', 'আগের ডিজাইন পছন্দ?')}</p><p className="mt-0.5">{t('Restore the settings from before your last preset, once.', 'শেষ preset-এর আগের সেটিংস একবার ফিরিয়ে আনতে পারবেন।')}</p></div><Button variant="outline" disabled={busy} onClick={() => setPending({ kind: 'undo' })}><RotateCcw size={15} className="mr-2" />{t('Undo Last Preset', 'আগের থিমে ফিরে যান')}</Button></div>}
            {!pending && Object.keys(errors).length > 0 && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}</div>}
            <div><h2 className="text-lg font-bold text-slate-900">{t('Explore the collection', 'থিমগুলো দেখুন')}</h2><p className="mt-1 text-sm text-slate-500">{t('Illustrative previews — your real content and section visibility may differ.', 'এগুলো নমুনা preview — আপনার আসল content ও দৃশ্যমান section আলাদা হতে পারে।')}</p></div>
            <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {presets.map(preset => <article key={preset.id} className={`flex flex-col rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${activePreset === preset.id ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'}`}>
                    <StorefrontPreview preset={preset} storeName={currentStoreName} logoUrl={currentLogoUrl} t={t} />
                    <div className="mt-4 flex items-start justify-between gap-2"><h3 className="font-bold text-slate-900">{preset.name[language]}</h3>{activePreset === preset.id && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"><Check size={12} />{t('Active', 'সক্রিয়')}</span>}</div>
                    <p className="mt-1 min-h-10 text-sm text-slate-500">{preset.tagline[language]}</p>
                    <div className="mt-3 flex items-center gap-1.5" aria-label={t('Theme colors', 'থিমের Color')}>{preset.swatch_colors.map((color, i) => <span key={`${color}-${i}`} title={color} className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}</div>
                    <div className="mt-3 flex flex-wrap gap-1.5">{[aspectLabel(preset, t), `${preset.product_card.desktop_columns} ${t('Cols', 'কলাম')}`, headerLabel(preset, t)].map(label => <span key={label} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{label}</span>)}</div>
                    <div className="mt-4"><p className="mb-1.5 text-xs font-semibold text-slate-500">{t('Best for', 'উপযোগী')}</p><div className="flex flex-wrap gap-1.5">{preset.best_for[language].map(item => <span key={item} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-600">{item}</span>)}</div></div>
                    <div className="mt-auto flex flex-wrap gap-2 pt-5"><Button variant="outline" size="sm" disabled={busy} onClick={() => setPending({ kind: 'details', preset })}><Eye size={14} className="mr-1.5" />{t('Preview Details', 'Preview বিস্তারিত')}</Button><Button variant="accent" size="sm" disabled={busy} onClick={() => setPending({ kind: 'apply', preset })}>{t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button></div>
                </article>)}
            </div>
            <Link href="/admin/appearance/theme" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 underline"><ArrowLeft size={15} />{t('Back to Appearance & Theme', 'Appearance ও Theme-এ ফিরে যান')}</Link>
        </div>
        {pending && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="preset-dialog-title" tabIndex={-1} className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6 ${pending.kind === 'details' ? 'max-w-2xl' : 'max-w-md'}`}>
            {pending.kind === 'details' ? <>
                <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-700">{t('Theme preview', 'থিম preview')}</p><h2 id="preset-dialog-title" className="mt-1 text-xl font-bold text-slate-900">{pending.preset.name[language]}</h2><p className="mt-1 text-sm text-slate-500">{pending.preset.tagline[language]}</p></div></div>
                <div className="mt-4 grid gap-5 sm:grid-cols-2"><StorefrontPreview preset={pending.preset} storeName={currentStoreName} logoUrl={currentLogoUrl} t={t} /><div><h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><LayoutGrid size={16} />{t('Layout details', 'বিন্যাসের বিস্তারিত')}</h3><dl className="mt-2 space-y-2 text-xs text-slate-600">{[[t('Hero Layout', 'হিরো লেআউট'), styleLabel(pending.preset.homepage.hero_layout, t)], [t('Card Variant', 'কার্ডের ধরন'), styleLabel(pending.preset.product_card.card_variant, t)], [t('Shop Layout', 'শপ লেআউট'), styleLabel(pending.preset.product_checkout.shop.shop_layout, t)], [t('Product Layout', 'পণ্য লেআউট'), styleLabel(pending.preset.product_checkout.product_detail.detail_layout, t)], [t('Checkout Layout', 'চেকআউট লেআউট'), styleLabel(pending.preset.product_checkout.checkout.checkout_layout, t)], [t('Header', 'হেডার'), headerLabel(pending.preset, t)], [t('Sticky header', 'স্টিকি হেডার'), pending.preset.header.sticky_enabled ? t('On', 'চালু') : t('Off', 'বন্ধ')], [t('Product image', 'পণ্যের ছবি'), aspectLabel(pending.preset, t)], [t('Desktop / mobile columns', 'ডেস্কটপ / মোবাইল কলাম'), `${pending.preset.product_card.desktop_columns} / ${pending.preset.product_card.mobile_columns}`], [t('Card style', 'কার্ড স্টাইল'), styleLabel(pending.preset.product_card.card_style, t)], [t('Button style', 'বাটন স্টাইল'), `${styleLabel(pending.preset.product_card.button_style, t)} · ${styleLabel(pending.preset.product_card.button_mode, t)}`], [t('Footer columns', 'ফুটার কলাম'), String(pending.preset.footer.columns_count)], [t('Font', 'ফন্ট'), pending.preset.theme.font_family]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 pb-1"><dt>{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>)}</dl></div></div>
                <h3 className="mt-5 text-sm font-semibold text-slate-900">{t('Full color palette', 'সম্পূর্ণ Color Palette')}</h3><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(pending.preset.storefront_colors).map(([name, color]) => <div key={name} className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-100 p-1.5"><span className="h-7 w-7 shrink-0 rounded-md border border-black/10" style={{ backgroundColor: color }} /><span className="min-w-0"><span className="block truncate text-xs font-medium capitalize text-slate-700">{name.replaceAll('-', ' ')}</span><span className="block text-[10px] uppercase text-slate-500">{color}</span></span></div>)}</div>
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{t('Your content stays yours.', 'আপনার content অক্ষত থাকবে।')}</strong> {t('Products, logo, menus, custom text and campaign pages are not replaced. Homepage section order changes, not its text or visibility.', 'পণ্য, Logo, Menu, নিজের লেখা ও campaign page বদলানো হয় না। হোমপেজ section-এর লেখা বা দৃশ্যমানতা নয়, শুধু ক্রম বদলায়।')}</div>
                <p className="mt-3 text-xs text-slate-500">{t('Preview is illustrative, not a live storefront.', 'এটি নমুনা preview, লাইভ storefront নয়।')}</p>
                <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setPending(null)}>{t('Close', 'বন্ধ করুন')}</Button><Button variant="accent" onClick={() => setPending({ kind: 'apply', preset: pending.preset })}>{t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button></div>
            </> : <><h2 id="preset-dialog-title" className="font-semibold text-slate-900">{pending.kind === 'apply' ? t('Apply this theme?', 'এই থিম প্রয়োগ করবেন?') : t('Restore the previous theme?', 'আগের থিম ফিরিয়ে আনবেন?')}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{pending.kind === 'apply' ? t(`Apply ${pending.preset.name.en}? Your current visual settings will be saved for one undo. Applying another preset replaces that undo snapshot.`, `${pending.preset.name.bn} প্রয়োগ করবেন? বর্তমান visual settings একবার ফেরানোর জন্য সংরক্ষিত হবে। আরেকটি preset প্রয়োগ করলে সেই snapshot বদলে যাবে।`) : t('Your current visual settings will be replaced with the previous snapshot, including any changes made since the last preset.', 'বর্তমান visual settings আগের snapshot-এ ফিরে যাবে; শেষ preset-এর পরের পরিবর্তনগুলোও প্রতিস্থাপিত হবে।')}</p>
                {Object.keys(errors).length > 0 && <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}</div>}
                <div className="mt-5 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setPending(null)}>{t('Cancel', 'বাতিল')}</Button><Button variant={pending.kind === 'undo' ? 'danger' : 'accent'} isLoading={busy} onClick={submit}>{pending.kind === 'apply' ? t('Apply Theme', 'থিম প্রয়োগ করুন') : t('Restore', 'ফিরিয়ে আনুন')}</Button></div>
            </>}
        </div></div>}
    </AdminLayout>;
}
