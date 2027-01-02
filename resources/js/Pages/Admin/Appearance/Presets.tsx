import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Eye, LayoutGrid, MonitorSmartphone, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { AppearanceNav } from './components/AppearanceNav';
import { PresetLivePreview } from './components/PresetLivePreview';
import { PresetPreview } from './components/PresetPreview';
import { LAYOUT_NAMES, SHOP_CATEGORY_NAMES, SHOP_HERO_NAMES } from './components/homepageSectionLabels';
import type { Preset, PresetGroup, PresetSamples, PresetScope, Translate } from './components/presetTypes';

interface Props { presets: Preset[]; activePreset: string | null; canUndo: boolean; currentStoreName: string; currentLogoUrl: string; currentColors: Record<string, string>; samples: PresetSamples }
type Pending = { kind: 'apply' | 'details'; preset: Preset } | { kind: 'undo' } | null;

const GROUPS: Array<{ key: PresetGroup | 'all'; en: string; bn: string }> = [
    { key: 'all', en: 'All', bn: 'সব' },
    { key: 'fashion', en: 'Fashion & Sports', bn: 'ফ্যাশন ও স্পোর্টস' },
    { key: 'beauty', en: 'Beauty & Jewelry', bn: 'বিউটি ও গয়না' },
    { key: 'electronics', en: 'Electronics', bn: 'ইলেকট্রনিকস' },
    { key: 'grocery', en: 'Grocery & Health', bn: 'গ্রোসারি ও স্বাস্থ্য' },
    { key: 'home', en: 'Home', bn: 'হোম' },
    { key: 'general', en: 'General & Kids', bn: 'সাধারণ ও কিডস' },
];

function headerLabel(preset: Preset, t: Translate) {
    if (preset.header.layout_preset === 'centered_logo') return t('Centered Header', 'মাঝখানে লোগো');
    if (preset.header.layout_preset === 'clean_single_row') return t('Single-row Header', '১ সারির হেডার');
    return t('Two-row Header', '২ সারির হেডার');
}
function aspectLabel(preset: Preset, t: Translate) {
    if (preset.product_card.image_aspect === '4/3') return t('4:3 Landscape', '৪:৩ চওড়া ছবি');
    return preset.product_card.image_aspect === '4/5' ? t('4:5 Portrait', '৪:৫ লম্বা ছবি') : t('1:1 Square', '১:১ বর্গাকার ছবি');
}
function styleLabel(style: string, t: Translate) {
    const labels: Record<string, [string, string]> = {
        ...SHOP_HERO_NAMES, ...SHOP_CATEGORY_NAMES,
        minimal: ['Minimal', 'সাধারণ'], bordered: ['Bordered', 'বর্ডারসহ'], shadow: ['Shadow', 'ছায়াসহ'],
        solid: ['Solid', 'সলিড'], outline: ['Outline', 'আউটলাইন'], icon_cart: ['Cart icon', 'কার্ট আইকন'],
        add_to_cart: ['Add to cart', 'কার্টে যোগ'], order_now: ['Order now', 'অর্ডার করুন'], both: ['Both buttons', 'দুটি বাটন'], none: ['No button', 'বাটন নেই'],
        boxed_slider: ['Boxed slider', 'বক্সড স্লাইডার'], bento_split: ['Bento split', 'বেন্টো স্প্লিট'], sidebar_mega_hero: ['Category sidebar', 'ক্যাটাগরি সাইডবার'], compact_flash_hero: ['Compact flash', 'কম্প্যাক্ট ফ্ল্যাশ'], full_cover: ['Full-width cover', 'পুরো চওড়া কভার'],
        gallery_frame: ['Tall gallery frame', 'পর্দাজোড়া ছবি'], banner_row: ['Slim banner row', 'সরু ব্যানারের সারি'], name_index: ['Large category names', 'বড় ক্যাটাগরির নাম'], directory: ['Category directory', 'ক্যাটাগরির তালিকা'], aisle_shelf: ['Tinted small tiles', 'রঙিন ছোট টাইল'],
        grid_cards: ['Grid cards', 'গ্রিড কার্ড'], circle_story: ['Circle stories', 'বৃত্তাকার স্টোরি'], icon_pills: ['Icon pills', 'আইকন পিল'], tall_lookbook: ['Tall lookbook', 'লম্বা লুকবুক'], mosaic_tiles: ['Photo mosaic', 'ছবির মোজাইক'],
        classic: ['Classic', 'ক্লাসিক'], editorial_minimal: ['Editorial minimal', 'এডিটোরিয়াল মিনিমাল'], tech_spec: ['Tech & spec', 'টেক ও স্পেক'], grocery_quick_qty: ['Grocery quick-add', 'গ্রোসারি কুইক-অ্যাড'], bazaar_express: ['Express COD', 'এক্সপ্রেস সিওডি'],
        left_sidebar: ['Left sidebar', 'বাম সাইডবার'], top_filter_bar: ['Top filter bar', 'উপরের ফিল্টার বার'], compact_catalog: ['Compact catalog', 'কম্প্যাক্ট ক্যাটালগ'],
        split_gallery: ['Split gallery', 'স্প্লিট গ্যালারি'], editorial_stacked: ['Editorial stacked', 'এডিটোরিয়াল লুকবুক'], spec_first_wide: ['Spec first wide', 'স্পেক ও হাইলাইটস'],
        two_column_classic: ['Two-column classic', 'দুই কলাম ক্লাসিক'], express_single_column: ['Express single-column', 'এক্সপ্রেস সিঙ্গেল কলাম'], compact_boxed: ['Compact boxed', 'কম্প্যাক্ট বক্সড'],
    };
    const label = labels[style];
    return label ? t(...label) : style.replaceAll('_', ' ');
}

export default function Presets({ presets, activePreset, canUndo, currentStoreName, currentLogoUrl, currentColors, samples }: Props) {
    const language = useAdminLanguage();
    const bn = language === 'bn';
    const t: Translate = (en, bangla) => bn ? bangla : en;
    const [pending, setPending] = useState<Pending>(null);
    const [scope, setScope] = useState<PresetScope>('all');
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [group, setGroup] = useState<PresetGroup | 'all'>('all');
    const [query, setQuery] = useState('');
    const [liveId, setLiveId] = useState<string | null>(null);
    const active = presets.find(preset => preset.id === activePreset);
    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return presets.filter(preset => (group === 'all' || preset.group === group)
            && (!needle || [preset.name.en, preset.name.bn, preset.tagline.en, preset.tagline.bn, ...preset.best_for.en, ...preset.best_for.bn].some(text => text.toLowerCase().includes(needle))));
    }, [presets, group, query]);
    const livePreset = presets.find(preset => preset.id === liveId);
    const stepLive = (direction: -1 | 1) => {
        const list = visible.some(preset => preset.id === liveId) ? visible : presets;
        const index = list.findIndex(preset => preset.id === liveId);
        setLiveId(list[(index + direction + list.length) % list.length].id);
    };
    const dialog = useAdminDialogFocus(pending !== null, () => { if (!busy) setPending(null); });
    const pendingKind = pending?.kind ?? null;
    const askToApply = (preset: Preset) => { setScope('all'); setPending({ kind: 'apply', preset }); };
    const pendingPresetId = pending && 'preset' in pending ? pending.preset.id : null;
    useEffect(() => {
        if (!pendingKind || !dialog.current) return;
        dialog.current.scrollTop = 0;
        if (pendingKind === 'details') {
            dialog.current.focus();
            return;
        }
        dialog.current.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }, [pendingKind, pendingPresetId, dialog]);
    const submit = () => {
        if (!pending || pending.kind === 'details' || busy) return;
        const path = pending.kind === 'apply' ? '/admin/appearance/presets/apply' : '/admin/appearance/presets/undo';
        const data = pending.kind === 'apply' ? { preset_id: pending.preset.id, ...(scope === 'all' ? {} : { scope }) } : {};
        setBusy(true); setErrors({});
        router.post(path, data, { preserveScroll: true, onSuccess: () => setPending(null), onError: setErrors, onFinish: () => setBusy(false) });
    };
    return <AdminLayout title={t('Theme Presets', 'থিম প্রিসেট')} subtitle={t('A fresh look, made for your industry.', 'আপনার ব্যবসার জন্য নতুন ডিজাইন।')}>
        <Head title={t('Theme Presets', 'থিম প্রিসেট')} />
        <div className="mx-auto max-w-7xl space-y-4 pb-10">
            <AppearanceNav active="presets" />
            <section aria-label={t('Current design', 'এখনকার ডিজাইন')} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex h-2">{['brand', 'cta', 'highlight', 'soft', 'footer'].map(key => <span key={key} className="flex-1" style={{ backgroundColor: currentColors[key] }} />)}</div>
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
                    <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{t('Your store now', 'আপনার দোকানে এখন')}</p><h2 className="mt-0.5 text-lg font-bold text-slate-900">{active ? active.name[language] : t('Your own custom design', 'আপনার নিজের সাজানো ডিজাইন')}</h2><p className="mt-0.5 text-sm text-slate-500">{t('Changing the theme keeps your products, text and menus.', 'থিম বদলালেও পণ্য, লেখা ও মেনু অক্ষত থাকে।')}</p></div>
                    <div className="flex flex-wrap gap-2">
                        {canUndo && <Button variant="outline" size="sm" disabled={busy} onClick={() => setPending({ kind: 'undo' })}><RotateCcw size={14} className="mr-1.5" />{t('Undo Last Preset', 'আগের থিমে ফিরে যান')}</Button>}
                        <Link href="/admin/appearance/storefront" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><SlidersHorizontal size={14} />{t('Fine-tune', 'নিজের মতো সাজান')}</Link>
                        <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ExternalLink size={14} />{t('Open store', 'দোকান দেখুন')}</a>
                    </div>
                </div>
            </section>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Filter by shop type', 'ব্যবসার ধরন দিয়ে বাছুন')}>
                    {GROUPS.map(item => {
                        const count = item.key === 'all' ? presets.length : presets.filter(preset => preset.group === item.key).length;
                        return count > 0 && <button key={item.key} type="button" aria-pressed={group === item.key} onClick={() => setGroup(item.key)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${group === item.key ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}>{t(item.en, item.bn)} <span className="opacity-70">{count}</span></button>;
                    })}
                </div>
                <label className="relative block w-full lg:w-72"><span className="sr-only">{t('Search themes', 'থিম খুঁজুন')}</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Search by product, e.g. watch', 'পণ্য লিখে খুঁজুন, যেমন ঘড়ি')} className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0B3B2E] focus:outline-none focus:ring-2 focus:ring-[#0B3B2E]/20" /></label>
            </div>
            {!pending && Object.keys(errors).length > 0 && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}</div>}
            <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {visible.map(preset => <article key={preset.id} className={`flex flex-col rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${activePreset === preset.id ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'}`}>
                    <button type="button" onClick={() => setLiveId(preset.id)} aria-label={t(`Live preview: ${preset.name.en}`, `লাইভ প্রিভিউ: ${preset.name.bn}`)} className="group relative block w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B3B2E]">
                        <PresetPreview preset={preset} storeName={currentStoreName} logoUrl={currentLogoUrl} samples={samples.products} t={t} />
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-lg ring-1 ring-slate-900/10 transition-transform group-hover:scale-105"><MonitorSmartphone size={14} />{t('See on my store', 'আমার দোকানে দেখুন')}</span>
                    </button>
                    <div className="mt-4 flex items-start justify-between gap-2"><h3 className="font-bold text-slate-900">{preset.name[language]}</h3>{activePreset === preset.id && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"><Check size={12} />{t('Active', 'সক্রিয়')}</span>}</div>
                    <p className="mt-1 min-h-10 text-sm text-slate-500">{preset.tagline[language]}</p>
                    <div className="mt-3 flex items-center gap-1.5" aria-label={t('Theme colors', 'থিমের Color')}>{preset.swatch_colors.map((color, i) => <span key={`${color}-${i}`} title={color} className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}</div>
                    <div className="mt-3 flex flex-wrap gap-1.5">{[aspectLabel(preset, t), `${preset.product_card.desktop_columns} ${t('Cols', 'কলাম')}`, styleLabel(preset.homepage.hero_layout, t), styleLabel(preset.homepage.category_layout, t), ...Object.values(preset.homepage_layouts ?? {}).slice(0, 1).map(layout => t(...(LAYOUT_NAMES[layout] ?? [layout, layout])))].map(label => <span key={label} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{label}</span>)}</div>
                    <div className="mt-4"><p className="mb-1.5 text-xs font-semibold text-slate-500">{t('Best for', 'উপযোগী')}</p><div className="flex flex-wrap gap-1.5">{preset.best_for[language].map(item => <span key={item} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-600">{item}</span>)}</div></div>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => setPending({ kind: 'details', preset })} className="w-full"><Eye size={14} className="mr-1.5 shrink-0" />{t('Preview Details', 'Preview বিস্তারিত')}</Button>
                        <Button variant="accent" size="sm" disabled={busy || activePreset === preset.id} onClick={() => askToApply(preset)} className="w-full">{activePreset === preset.id ? <><Check size={14} className="mr-1 shrink-0" />{t('Active', 'সক্রিয়')}</> : t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button>
                    </div>
                </article>)}
            </div>
            {visible.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"><p className="text-sm text-slate-600">{t('No theme matches this search.', 'এই খোঁজে কোনো থিম পাওয়া যায়নি।')}</p><Button variant="outline" size="sm" className="mt-3" onClick={() => { setQuery(''); setGroup('all'); }}>{t('Show all themes', 'সব থিম দেখান')}</Button></div>}
        </div>
        {livePreset && !pending && <PresetLivePreview preset={livePreset} pages={samples.pages} active={activePreset === livePreset.id} language={language} t={t} onStep={stepLive} onClose={() => setLiveId(null)} onApply={() => { setLiveId(null); askToApply(livePreset); }} />}
        {pending && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="preset-dialog-title" tabIndex={-1} className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6 ${pending.kind === 'details' ? 'max-w-2xl' : 'max-w-md'}`}>
            {pending.kind === 'details' ? <>
                <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-700">{t('Theme preview', 'থিম preview')}</p><h2 id="preset-dialog-title" className="mt-1 text-xl font-bold text-slate-900">{pending.preset.name[language]}</h2><p className="mt-1 text-sm text-slate-500">{pending.preset.tagline[language]}</p></div><button type="button" onClick={() => setPending(null)} aria-label={t('Close', 'বন্ধ করুন')} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"><X size={18} /></button></div>
                <div className="mt-4 grid gap-5 sm:grid-cols-2"><PresetPreview preset={pending.preset} storeName={currentStoreName} logoUrl={currentLogoUrl} samples={samples.products} t={t} /><div><h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><LayoutGrid size={16} />{t('Layout details', 'বিন্যাসের বিস্তারিত')}</h3><dl className="mt-2 space-y-2 text-xs text-slate-600">{[[t('Hero Layout', 'হিরো লেআউট'), styleLabel(pending.preset.homepage.hero_layout, t)], [t('Categories', 'ক্যাটাগরি'), styleLabel(pending.preset.homepage.category_layout, t)], [t('Card Variant', 'কার্ডের ধরন'), styleLabel(pending.preset.product_card.card_variant, t)], [t('Shop Layout', 'শপ লেআউট'), styleLabel(pending.preset.product_checkout.shop.shop_layout, t)], [t('Product Layout', 'পণ্য লেআউট'), styleLabel(pending.preset.product_checkout.product_detail.detail_layout, t)], [t('Checkout Layout', 'চেকআউট লেআউট'), styleLabel(pending.preset.product_checkout.checkout.checkout_layout, t)], [t('Header', 'হেডার'), headerLabel(pending.preset, t)], [t('Sticky header', 'স্টিকি হেডার'), pending.preset.header.sticky_enabled ? t('On', 'চালু') : t('Off', 'বন্ধ')], [t('Product image', 'পণ্যের ছবি'), aspectLabel(pending.preset, t)], [t('Desktop / mobile columns', 'ডেস্কটপ / মোবাইল কলাম'), `${pending.preset.product_card.desktop_columns} / ${pending.preset.product_card.mobile_columns}`], [t('Card style', 'কার্ড স্টাইল'), styleLabel(pending.preset.product_card.card_style, t)], [t('Button style', 'বাটন স্টাইল'), `${styleLabel(pending.preset.product_card.button_style, t)} · ${styleLabel(pending.preset.product_card.button_mode, t)}`], [t('Footer columns', 'ফুটার কলাম'), String(pending.preset.footer.columns_count)], [t('Font', 'ফন্ট'), pending.preset.theme.font_family]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-slate-100 pb-1"><dt>{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>)}</dl></div></div>
                <h3 className="mt-5 text-sm font-semibold text-slate-900">{t('Full color palette', 'সম্পূর্ণ Color Palette')}</h3><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(pending.preset.storefront_colors).map(([name, color]) => <div key={name} className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-100 p-1.5"><span className="h-7 w-7 shrink-0 rounded-md border border-black/10" style={{ backgroundColor: color }} /><span className="min-w-0"><span className="block truncate text-xs font-medium capitalize text-slate-700">{name.replaceAll('-', ' ')}</span><span className="block text-[10px] uppercase text-slate-500">{color}</span></span></div>)}</div>
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><strong>{t('Your content stays yours.', 'আপনার content অক্ষত থাকবে।')}</strong> {t('Products, logo, menus, custom text and campaign pages are not replaced. Homepage sections change order and layout, not text or visibility. Sections you added stay.', 'পণ্য, Logo, Menu, নিজের লেখা ও campaign page বদলানো হয় না। হোমপেজ section-এর লেখা বা দৃশ্যমানতা নয়, শুধু ক্রম ও লেআউট বদলায়।')}</div>
                <p className="mt-3 text-xs text-slate-500">{t('Preview is illustrative, not a live storefront.', 'এটি নমুনা preview, লাইভ storefront নয়।')}</p>
                <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => { setLiveId(pending.preset.id); setPending(null); }}><MonitorSmartphone size={15} className="mr-1.5" />{t('See on my store', 'আমার দোকানে দেখুন')}</Button><Button variant="accent" onClick={() => askToApply(pending.preset)}>{t('Apply Theme', 'থিম প্রয়োগ করুন')}</Button></div>
            </> : <><h2 id="preset-dialog-title" className="font-semibold text-slate-900">{pending.kind === 'apply' ? t('Apply this theme?', 'এই থিম প্রয়োগ করবেন?') : t('Restore the previous theme?', 'আগের থিম ফিরিয়ে আনবেন?')}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{pending.kind === 'apply' ? t(`Apply ${pending.preset.name.en}? Your current visual settings will be saved for one undo. Applying another preset replaces that undo snapshot.`, `${pending.preset.name.bn} প্রয়োগ করবেন? বর্তমান visual settings একবার ফেরানোর জন্য সংরক্ষিত হবে। আরেকটি preset প্রয়োগ করলে সেই snapshot বদলে যাবে।`) : t('Your current visual settings will be replaced with the previous snapshot, including any changes made since the last preset.', 'বর্তমান visual settings আগের snapshot-এ ফিরে যাবে; শেষ preset-এর পরের পরিবর্তনগুলোও প্রতিস্থাপিত হবে।')}</p>
                {pending.kind === 'apply' && <fieldset className="mt-4 space-y-2"><legend className="text-sm font-semibold text-slate-900">{t('What to apply', 'কী প্রয়োগ করবেন')}</legend>{([
                    ['all', t('Everything', 'সবকিছু'), t('Layout, colors and font', 'লেআউট, রং ও ফন্ট')],
                    ['layout', t('Layout only', 'শুধু লেআউট'), t('Keep your current colors and font', 'এখনকার রং ও ফন্ট থাকবে')],
                    ['colors', t('Colors only', 'শুধু রং'), t('Keep your current layout', 'এখনকার লেআউট থাকবে')],
                ] as const).map(([value, label, hint]) => <label key={value} className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-sm ${scope === value ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'}`}><input type="radio" name="preset-scope" value={value} checked={scope === value} disabled={busy} onChange={() => setScope(value)} className="mt-0.5 text-emerald-700 focus:ring-emerald-500" /><span><span className="block font-medium text-slate-900">{label}</span><span className="block text-xs text-slate-500">{hint}</span></span></label>)}</fieldset>}
                {Object.keys(errors).length > 0 && <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}</div>}
                <div className="mt-5 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setPending(null)}>{t('Cancel', 'বাতিল')}</Button><Button variant={pending.kind === 'undo' ? 'danger' : 'accent'} isLoading={busy} onClick={submit}>{pending.kind === 'apply' ? t('Apply Theme', 'থিম প্রয়োগ করুন') : t('Restore', 'ফিরিয়ে আনুন')}</Button></div>
            </>}
        </div></div>}
    </AdminLayout>;
}
