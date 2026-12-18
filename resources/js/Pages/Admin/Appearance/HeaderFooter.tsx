import { Head, router } from '@inertiajs/react';
import type { FormDataConvertible } from '@inertiajs/core';
import { useEffect, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { MediaPickerModal } from '@/Builder/components/MediaPickerModal';
import { Button } from '@/Shared/Button';
import { SafeImage } from '@/Shared/SafeImage';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { FooterColumn, FooterColumnType, FooterLinkItem, HeaderLayoutPreset, HeaderLinkType, HeaderMenuItem, StorefrontFooterConfig, StorefrontHeaderConfig } from '@/types/storefront';
import { Area, CollapsibleItem, Field, isSafeLink, moveItem, MoveButtons, Panel, Select, Toggle } from './components/HeaderFooterControls';
import { AppearanceNav } from './components/AppearanceNav';

type Named = { id: number; slug: string; name: string };
type Titled = { id: number; slug: string; title: string };
interface Props {
    headerConfig: StorefrontHeaderConfig; footerConfig: StorefrontFooterConfig;
    defaultHeaderConfig: StorefrontHeaderConfig; defaultFooterConfig: StorefrontFooterConfig;
    categories: Named[]; landingPages: Titled[]; policyPages: Titled[];
}
type Picker = { kind: 'logo' } | { kind: 'banner'; columnId: string } | null;
type ResetTarget = 'header' | 'footer' | 'both';
const newId = () => `item_${globalThis.crypto?.randomUUID?.().replaceAll('-', '') ?? `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`}`;
const blankColumn = (): FooterColumn => ({ id: newId(), type: 'links', title: '', visible: true, show_logo: false, description: '', show_social_links: false, links: [], address: '', phone: '', email: '', hours: '', image_url: '', image_alt: '', image_link_url: '', caption: '' });
const blankLink = (): FooterLinkItem => ({ id: newId(), label: '', url: '', open_in_new_tab: false });
const blankMenu = (): HeaderMenuItem => ({ id: newId(), label: '', link_type: 'custom', url: '', ref_id: null, open_in_new_tab: false, visible: true });
const colorValue = (color: string, fallback: string) => {
    if (/^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map(part => part + part).join('')}`;
    return /^#[0-9a-f]{6}$/i.test(color) ? color : fallback;
};

export default function HeaderFooterPage({ headerConfig, footerConfig, defaultHeaderConfig, defaultFooterConfig, categories, landingPages, policyPages }: Props) {
    const bn = useAdminLanguage() === 'bn';
    const [header, setHeader] = useState(headerConfig);
    const [footer, setFooter] = useState(footerConfig);
    const [savedHeader, setSavedHeader] = useState(headerConfig);
    const [savedFooter, setSavedFooter] = useState(footerConfig);
    useEffect(() => {
        setHeader(headerConfig);
        setSavedHeader(headerConfig);
    }, [headerConfig]);
    useEffect(() => {
        setFooter(footerConfig);
        setSavedFooter(footerConfig);
    }, [footerConfig]);
    const [tab, setTab] = useState<'header' | 'footer'>('header');
    const [newMenuId, setNewMenuId] = useState<string | null>(null);
    const [newColumnId, setNewColumnId] = useState<string | null>(null);
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
    const [picker, setPicker] = useState<Picker>(null);
    const [resetTarget, setResetTarget] = useState<ResetTarget | null>(null);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [localError, setLocalError] = useState(false);
    const resetDialog = useAdminDialogFocus(resetTarget !== null, () => { if (!busy) setResetTarget(null); });
    const t = (en: string, bangla: string) => bn ? bangla : en;
    const headerDirty = JSON.stringify(header) !== JSON.stringify(savedHeader);
    const footerDirty = JSON.stringify(footer) !== JSON.stringify(savedFooter);
    const changeHeader = (patch: Partial<StorefrontHeaderConfig>) => setHeader(current => ({ ...current, ...patch }));
    const changeFooter = (patch: Partial<StorefrontFooterConfig>) => setFooter(current => ({ ...current, ...patch }));
    const changeMenu = (id: string, patch: Partial<HeaderMenuItem>) => setHeader(current => ({ ...current, menu_items: current.menu_items.map(item => item.id === id ? { ...item, ...patch } : item) }));
    const changeColumn = (id: string, patch: Partial<FooterColumn>) => setFooter(current => ({ ...current, columns: current.columns.map(column => column.id === id ? { ...column, ...patch } : column) }));
    const changeLink = (column: FooterColumn, id: string, patch: Partial<FooterLinkItem>) => changeColumn(column.id, { links: column.links.map(link => link.id === id ? { ...link, ...patch } : link) });
    const save = () => {
        const urls = [header.announcement.link_url, ...header.menu_items.map(item => item.url), ...Object.values(footer.social_links), ...footer.columns.flatMap(column => [column.image_link_url, ...column.links.map(link => link.url)])];
        if (urls.some(url => !isSafeLink(url))) { setLocalError(true); return; }
        setLocalError(false); setErrors({}); setBusy(true);
        const saveHeader = headerDirty;
        const saveFooter = footerDirty;
        const payload = JSON.parse(JSON.stringify({ headerConfig: header, footerConfig: footer, saveHeader, saveFooter })) as Record<string, FormDataConvertible>;
        router.post('/admin/appearance/header-footer', payload, {
            preserveScroll: true,
            onSuccess: () => { if (saveHeader) setSavedHeader(structuredClone(header)); if (saveFooter) setSavedFooter(structuredClone(footer)); },
            onError: value => setErrors(value),
            onFinish: () => setBusy(false),
        });
    };
    const reset = () => {
        if (!resetTarget) return;
        const target = resetTarget; setBusy(true); setErrors({});
        router.post('/admin/appearance/header-footer/reset', { target }, {
            preserveScroll: true,
            onSuccess: () => {
                if (target === 'header' || target === 'both') { setHeader(structuredClone(defaultHeaderConfig)); setSavedHeader(structuredClone(defaultHeaderConfig)); }
                if (target === 'footer' || target === 'both') { setFooter(structuredClone(defaultFooterConfig)); setSavedFooter(structuredClone(defaultFooterConfig)); }
                setLocalError(false); setResetTarget(null);
            },
            onError: value => setErrors(value),
            onFinish: () => setBusy(false),
        });
    };
    const destination = (item: HeaderMenuItem, type: HeaderLinkType) => {
        changeMenu(item.id, { link_type: type, ref_id: null, url: type === 'shop' ? '/shop' : type === 'track_order' ? '/track-order' : '' });
    };
    const chooseReference = (item: HeaderMenuItem, value: string) => {
        const id = Number(value);
        const dataset = item.link_type === 'category' ? categories : item.link_type === 'landing_page' ? landingPages : policyPages;
        const selected = dataset.find(entry => entry.id === id);
        const prefix = item.link_type === 'category' ? '/category/' : item.link_type === 'landing_page' ? '/p/' : '/pages/';
        changeMenu(item.id, { ref_id: selected?.id ?? null, url: selected ? prefix + encodeURIComponent(selected.slug) : '' });
    };
    const inferFooterDestination = (url: string): HeaderLinkType => {
        if (url === '/shop') return 'shop';
        if (url === '/track-order') return 'track_order';
        if (url.startsWith('/category/')) return 'category';
        if (url.startsWith('/p/')) return 'landing_page';
        if (url.startsWith('/pages/')) return 'policy_page';
        return 'custom';
    };
    const applyFooterPresetUrl = (column: FooterColumn, link: FooterLinkItem, url: string, fallbackLabel?: string) => {
        changeLink(column, link.id, {
            url,
            ...(!link.label.trim() && fallbackLabel ? { label: fallbackLabel } : {}),
        });
    };
    const title = t('Header & Footer', 'হেডার ও ফুটার');
    const previewNav = <div style={{ backgroundColor: colorValue(header.colors.nav_bg_color, '#ffffff'), color: colorValue(header.colors.nav_text_color, '#111111') }} className="flex flex-wrap gap-3 px-3 py-2 text-xs">{header.elements.show_categories_dropdown && <span>{t('Categories', 'ক্যাটাগরি')}</span>}{header.menu_items.filter(item => item.visible).map(item => <span key={item.id}>{item.label || t('Untitled link', 'নামহীন লিংক')}</span>)}</div>;
    const imagePicker = (label: string, url: string, onPick: () => void, clear: () => void) => <div className="space-y-2"><p className="text-sm font-medium text-slate-700">{label}</p>{url && <div className="h-16 w-36 overflow-hidden rounded border bg-slate-50"><SafeImage src={url} alt={label} className="h-full w-full object-contain" /></div>}<div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={onPick}>{t('Choose image', 'ছবি বাছুন')}</Button>{url && <Button variant="secondary" size="sm" onClick={clear}>{t('Remove image', 'ছবি সরান')}</Button>}</div></div>;

    return <AdminLayout title={title} subtitle={t('Customize your storefront navigation and footer.', 'আপনার storefront-এর navigation ও footer সাজান।')}>
        <Head title={title} />
        <div className="space-y-5 pb-10">
            <AppearanceNav
                active="header-footer"
                onBeforeNavigate={(event) => {
                    if ((headerDirty || footerDirty) && !window.confirm(t('Unsaved changes will be lost. Leave this page?', 'অসংরক্ষিত পরিবর্তন হারিয়ে যাবে। অন্য সেকশনে যাবেন?'))) {
                        event.preventDefault();
                    }
                }}
            />
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t('Changes appear on the main storefront after saving. Campaign landing pages are not affected.', 'সংরক্ষণের পর মূল storefront-এ পরিবর্তন দেখা যাবে। ক্যাম্পেইন ল্যান্ডিং পেজ অপরিবর্তিত থাকবে।')}</div>
            <div className="md:sticky md:top-0 z-20 sm:-mx-2 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white/95 p-2.5 shadow-sm backdrop-blur">
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('Customizer section', 'কাস্টমাইজার বিভাগ')}>
                    <Button size="sm" variant={tab === 'header' ? 'accent' : 'outline'} aria-pressed={tab === 'header'} onClick={() => setTab('header')}>{t('Header', 'হেডার')}{headerDirty && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500" aria-label={t('Unsaved changes', 'অসংরক্ষিত পরিবর্তন')} />}</Button>
                    <Button size="sm" variant={tab === 'footer' ? 'accent' : 'outline'} aria-pressed={tab === 'footer'} onClick={() => setTab('footer')}>{t('Footer', 'ফুটার')}{footerDirty && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500" aria-label={t('Unsaved changes', 'অসংরক্ষিত পরিবর্তন')} />}</Button>
                </div>
                <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => setResetTarget(tab)}>{t('Reset to defaults', 'ডিফল্টে ফিরুন')}</Button><Button size="sm" variant="accent" disabled={!headerDirty && !footerDirty} isLoading={busy} onClick={save}>{t('Save changes', 'পরিবর্তন সংরক্ষণ')}</Button></div>
            </div>
            {(localError || Object.keys(errors).length > 0) && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p>{localError ? t('A link is unsafe or invalid. Use a relative path, http, https, tel, mailto or an anchor.', 'কোনো URL নিরাপদ বা বৈধ নয়। Relative path, http, https, tel, mailto অথবা anchor ব্যবহার করুন।') : t('Please correct the following fields:', 'নিচের তথ্যগুলো ঠিক করুন:')}</p>{Object.entries(errors).map(([key, message]) => <p key={key} className="mt-1 break-words">{key.replace(/^headerConfig\.|^footerConfig\./, '').replace(/\./g, ' → ')}: {message}</p>)}</div>}
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
            <fieldset disabled={busy} className="min-w-0 space-y-2 disabled:opacity-60">
            {tab === 'header' ? <>
                <Panel title={t('Header layout', 'হেডারের বিন্যাস')} collapsible initiallyOpen>
                    <div className="grid gap-2 sm:grid-cols-3">{([['classic_two_row', 'Classic 2-Row', 'ক্লাসিক ২ সারি'], ['clean_single_row', 'Clean 1-Row', 'পরিচ্ছন্ন ১ সারি'], ['centered_logo', 'Centered Logo', 'মাঝখানে লোগো']] as const).map(([value, en, bangla]) => <button key={value} type="button" aria-pressed={header.layout_preset === value} onClick={() => changeHeader({ layout_preset: value as HeaderLayoutPreset })} className={`rounded-lg border p-3 text-left text-sm ${header.layout_preset === value ? 'border-emerald-600 bg-emerald-50 font-semibold' : 'border-slate-200'}`}>{t(en, bangla)}</button>)}</div>
                    <Toggle label={t('Sticky header', 'Sticky হেডার')} checked={header.sticky_enabled} onChange={value => changeHeader({ sticky_enabled: value })} />
                </Panel>
                <Panel title={t('Announcement bar', 'ঘোষণা বার')} collapsible>
                    <Toggle label={t('Show announcement', 'ঘোষণা দেখান')} checked={header.announcement.enabled} onChange={value => changeHeader({ announcement: { ...header.announcement, enabled: value } })} />
                    <Field label={t('Announcement text', 'ঘোষণার লেখা')} maxLength={240} value={header.announcement.text} onChange={value => changeHeader({ announcement: { ...header.announcement, text: value } })} />
                    <Field label={t('Announcement link URL', 'ঘোষণার লিংক URL')} value={header.announcement.link_url} onChange={value => changeHeader({ announcement: { ...header.announcement, link_url: value } })} />
                    <div className="grid gap-3 sm:grid-cols-2">{(['bg_color', 'text_color'] as const).map(key => <Field key={key} type="color" label={key === 'bg_color' ? t('Background color', 'পটভূমির রং') : t('Text color', 'লেখার রং')} value={colorValue(header.announcement[key], '#000000')} onChange={value => changeHeader({ announcement: { ...header.announcement, [key]: value } })} />)}</div>
                </Panel>
                <Panel title={t('Branding', 'ব্র্যান্ডিং')} collapsible>
                    {imagePicker(t('Header logo', 'হেডারের লোগো'), header.branding.logo_url, () => setPicker({ kind: 'logo' }), () => changeHeader({ branding: { ...header.branding, logo_url: '' } }))}
                    <Select label={t('Logo size', 'লোগোর আকার')} value={header.branding.logo_size} onChange={value => changeHeader({ branding: { ...header.branding, logo_size: value as 'sm' | 'md' | 'lg' } })}><option value="sm">{t('Small', 'ছোট')}</option><option value="md">{t('Medium', 'মাঝারি')}</option><option value="lg">{t('Large', 'বড়')}</option></Select>
                    <Toggle label={t('Show store name', 'স্টোরের নাম দেখান')} checked={header.branding.show_store_name} onChange={value => changeHeader({ branding: { ...header.branding, show_store_name: value } })} />
                </Panel>
                <Panel title={t('Navigation menu', 'Navigation মেনু')} collapsible>
                    <p className="text-xs text-slate-500">{t('Add up to 12 links. Names and URLs stay exactly as entered.', 'সর্বোচ্চ ১২টি লিংক যোগ করুন। নাম ও URL আপনার দেওয়া অনুযায়ী থাকবে।')}</p>
                    {header.menu_items.length === 0 && <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">{t('No menu links added yet.', 'এখনো কোনো মেনু লিংক যোগ করা হয়নি।')}</p>}
                    {header.menu_items.map((item, index) => <CollapsibleItem key={item.id} title={`${t('Menu item', 'মেনু আইটেম')} ${index + 1}${item.label ? ` — ${item.label}` : ''}`} initiallyOpen={index === 0 || item.id === newMenuId}>
                        <div className="flex items-center justify-between gap-2"><strong className="text-sm">{t('Menu item', 'মেনু আইটেম')} {index + 1}</strong><MoveButtons index={index} length={header.menu_items.length} move={delta => changeHeader({ menu_items: moveItem(header.menu_items, index, delta) })} remove={() => changeHeader({ menu_items: header.menu_items.filter(entry => entry.id !== item.id) })} bn={bn} /></div>
                        <Field label={t('Link label', 'লিংকের নাম')} maxLength={120} value={item.label} onChange={value => changeMenu(item.id, { label: value })} />
                        <Select label={t('Destination', 'গন্তব্য')} value={item.link_type} onChange={value => destination(item, value as HeaderLinkType)}><option value="custom">{t('Custom URL', 'নিজস্ব URL')}</option><option value="shop">{t('Shop', 'শপ')}</option><option value="track_order">{t('Track order', 'অর্ডার ট্র্যাক')}</option><option value="category">{t('Category', 'ক্যাটাগরি')}</option><option value="landing_page">{t('Landing page', 'ল্যান্ডিং পেজ')}</option><option value="policy_page">{t('Policy page', 'নীতিমালা পেজ')}</option></Select>
                        {(['category', 'landing_page', 'policy_page'] as HeaderLinkType[]).includes(item.link_type) && <Select label={t('Choose destination', 'গন্তব্য বাছুন')} value={item.ref_id?.toString() ?? ''} onChange={value => chooseReference(item, value)}><option value="">{t('Select one', 'একটি বাছুন')}</option>{(item.link_type === 'category' ? categories.map(x => ({ ...x, label: x.name })) : (item.link_type === 'landing_page' ? landingPages : policyPages).map(x => ({ ...x, label: x.title }))).map(x => <option value={x.id} key={x.id}>{x.label}</option>)}</Select>}
                        {item.link_type === 'custom' ? <Field label="URL" value={item.url} onChange={value => changeMenu(item.id, { url: value })} /> : <p className="break-all text-xs text-slate-500">URL: {item.url || '—'}</p>}
                        <div className="flex flex-wrap gap-4"><Toggle label={t('Visible', 'দৃশ্যমান')} checked={item.visible} onChange={value => changeMenu(item.id, { visible: value })} /><Toggle label={t('Open in new tab', 'নতুন ট্যাবে খুলুন')} checked={item.open_in_new_tab} onChange={value => changeMenu(item.id, { open_in_new_tab: value })} /></div>
                    </CollapsibleItem>)}
                    <Button variant="outline" size="sm" disabled={header.menu_items.length >= 12} onClick={() => { const item = blankMenu(); setNewMenuId(item.id); changeHeader({ menu_items: [...header.menu_items, item] }); }}>{t('Add link', 'লিংক যোগ করুন')}</Button>
                </Panel>
                <Panel title={t('Header elements', 'হেডারের উপাদান')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
                    ['show_categories_dropdown', 'Categories dropdown', 'ক্যাটাগরি তালিকা'], ['show_search', 'Search', 'খোঁজার সুবিধা'], ['show_hotline', 'Hotline', 'হটলাইন'], ['show_wishlist', 'Wishlist', 'উইশলিস্ট'], ['show_account', 'Account', 'অ্যাকাউন্ট'], ['show_cart', 'Cart', 'কার্ট'], ['show_mobile_bottom_bar', 'Mobile bottom bar', 'মোবাইল নিচের বার'],
                ] as const).map(([key, en, bangla]) => <Toggle key={key} label={t(en, bangla)} checked={header.elements[key]} onChange={value => changeHeader({ elements: { ...header.elements, [key]: value } })} />)}</div></Panel>
                <Panel title={t('Header colors', 'হেডারের রং')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
                    ['bg_color', 'Background', 'পটভূমি'], ['text_color', 'Text', 'লেখা'], ['nav_bg_color', 'Navigation background', 'Navigation পটভূমি'], ['nav_text_color', 'Navigation text', 'Navigation লেখা'], ['border_color', 'Border', 'Border'],
                ] as const).map(([key, en, bangla]) => <Field key={key} type="color" label={t(en, bangla)} value={colorValue(header.colors[key], '#000000')} onChange={value => changeHeader({ colors: { ...header.colors, [key]: value } })} />)}</div></Panel>
            </> : <>
                <Panel title={t('Footer columns', 'ফুটারের কলাম')} collapsible initiallyOpen>
                    <Select label={t('Number of columns', 'কলাম সংখ্যা')} value={String(footer.columns_count)} onChange={value => { const count = Number(value) as 2 | 3 | 4; const columns = [...footer.columns]; while (columns.length < count) columns.push(blankColumn()); changeFooter({ columns_count: count, columns }); }}><option value="2">2</option><option value="3">3</option><option value="4">4</option></Select>
                    <p className="text-xs text-slate-500">{t('Reorder columns to choose which appear first. At least two columns must remain.', 'কোন কলাম আগে দেখাবে তা সাজান। অন্তত দুটি কলাম রাখতে হবে।')}</p>
                    {footer.columns.map((column, index) => <CollapsibleItem key={column.id} title={`${t('Column', 'কলাম')} ${index + 1}${column.title ? ` — ${column.title}` : ''}`} initiallyOpen={index === 0 || column.id === newColumnId}>
                        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{t('Column', 'কলাম')} {index + 1}</strong><MoveButtons index={index} length={footer.columns.length} move={delta => changeFooter({ columns: moveItem(footer.columns, index, delta) })} remove={footer.columns.length > 2 ? () => changeFooter({ columns: footer.columns.filter(entry => entry.id !== column.id) }) : undefined} bn={bn} /></div>
                        <Field label={t('Column title', 'কলামের শিরোনাম')} maxLength={120} value={column.title} onChange={value => changeColumn(column.id, { title: value })} />
                        <Select label={t('Column type', 'কলামের ধরন')} value={column.type} onChange={value => changeColumn(column.id, { type: value as FooterColumnType })}><option value="about">{t('About', 'পরিচিতি')}</option><option value="links">{t('Links', 'লিংক')}</option><option value="contact">{t('Contact', 'যোগাযোগ')}</option><option value="image_banner">{t('Image / payment banner', 'ছবি / পেমেন্ট ব্যানার')}</option></Select>
                        <Toggle label={t('Visible', 'দৃশ্যমান')} checked={column.visible} onChange={value => changeColumn(column.id, { visible: value })} />
                        {column.type === 'about' && <><Toggle label={t('Show logo', 'লোগো দেখান')} checked={column.show_logo} onChange={value => changeColumn(column.id, { show_logo: value })} /><Area label={t('Description', 'বিবরণ')} maxLength={1000} value={column.description} onChange={value => changeColumn(column.id, { description: value })} /><Toggle label={t('Show social links', 'সোশ্যাল লিংক দেখান')} checked={column.show_social_links} onChange={value => changeColumn(column.id, { show_social_links: value })} /></>}
                        {column.type === 'contact' && <div className="grid gap-3 sm:grid-cols-2">{([['address', 'Address', 'ঠিকানা'], ['phone', 'Phone', 'ফোন'], ['email', 'Email', 'ইমেইল'], ['hours', 'Business hours', 'কার্যসময়']] as const).map(([key, en, bangla]) => <Field key={key} label={t(en, bangla)} value={column[key]} onChange={value => changeColumn(column.id, { [key]: value })} />)}</div>}
                        {column.type === 'image_banner' && <>{imagePicker(t('Banner image', 'ব্যানারের ছবি'), column.image_url, () => setPicker({ kind: 'banner', columnId: column.id }), () => changeColumn(column.id, { image_url: '' }))}<Field label={t('Image description', 'ছবির বিবরণ')} value={column.image_alt} onChange={value => changeColumn(column.id, { image_alt: value })} /><Field label={t('Image link URL', 'ছবির লিংক URL')} value={column.image_link_url} onChange={value => changeColumn(column.id, { image_link_url: value })} /><Field label={t('Caption', 'ক্যাপশন')} value={column.caption} onChange={value => changeColumn(column.id, { caption: value })} /></>}
                        {column.type === 'links' && <><p className="text-sm font-medium">{t('Links', 'লিংক')}</p>{column.links.map((link, linkIndex) => {
                            const presetType = inferFooterDestination(link.url);
                            return <CollapsibleItem key={link.id} title={`${t('Link', 'লিংক')} ${linkIndex + 1}${link.label ? ` — ${link.label}` : ''}`} initiallyOpen={linkIndex === 0 || !link.label}>
                                <MoveButtons index={linkIndex} length={column.links.length} bn={bn} move={delta => changeColumn(column.id, { links: moveItem(column.links, linkIndex, delta) })} remove={() => changeColumn(column.id, { links: column.links.filter(entry => entry.id !== link.id) })} />
                                <Field label={t('Link label', 'লিংকের নাম')} value={link.label} onChange={value => changeLink(column, link.id, { label: value })} />
                                <Select label={t('Destination preset', 'গন্তব্য প্রিসেট')} value={presetType} onChange={value => {
                                    const next = value as HeaderLinkType;
                                    if (next === 'shop') applyFooterPresetUrl(column, link, '/shop', t('Shop', 'শপ'));
                                    else if (next === 'track_order') applyFooterPresetUrl(column, link, '/track-order', t('Track Order', 'অর্ডার ট্র্যাক'));
                                    else if (next === 'category' && categories[0]) applyFooterPresetUrl(column, link, `/category/${encodeURIComponent(categories[0].slug)}`, categories[0].name);
                                    else if (next === 'landing_page' && landingPages[0]) applyFooterPresetUrl(column, link, `/p/${encodeURIComponent(landingPages[0].slug)}`, landingPages[0].title);
                                    else if (next === 'policy_page' && policyPages[0]) applyFooterPresetUrl(column, link, `/pages/${encodeURIComponent(policyPages[0].slug)}`, policyPages[0].title);
                                }}>
                                    <option value="custom">{t('Custom URL', 'নিজস্ব URL')}</option>
                                    <option value="shop">{t('Shop', 'শপ')}</option>
                                    <option value="track_order">{t('Track order', 'অর্ডার ট্র্যাক')}</option>
                                    <option value="category">{t('Category', 'ক্যাটাগরি')}</option>
                                    <option value="landing_page">{t('Landing page', 'ল্যান্ডিং পেজ')}</option>
                                    <option value="policy_page">{t('Policy page', 'নীতিমালা পেজ')}</option>
                                </Select>
                                {(['category', 'landing_page', 'policy_page'] as HeaderLinkType[]).includes(presetType) && (
                                    <Select
                                        label={t('Pick page', 'পেজ বাছুন')}
                                        value={link.url}
                                        onChange={selectedUrl => {
                                            const dataset = presetType === 'category'
                                                ? categories.map(x => ({ url: `/category/${encodeURIComponent(x.slug)}`, label: x.name }))
                                                : presetType === 'landing_page'
                                                    ? landingPages.map(x => ({ url: `/p/${encodeURIComponent(x.slug)}`, label: x.title }))
                                                    : policyPages.map(x => ({ url: `/pages/${encodeURIComponent(x.slug)}`, label: x.title }));
                                            const match = dataset.find(entry => entry.url === selectedUrl);
                                            applyFooterPresetUrl(column, link, selectedUrl, match?.label);
                                        }}
                                    >
                                        <option value="">{t('Select one', 'একটি বাছুন')}</option>
                                        {(presetType === 'category'
                                            ? categories.map(x => ({ url: `/category/${encodeURIComponent(x.slug)}`, label: x.name }))
                                            : presetType === 'landing_page'
                                                ? landingPages.map(x => ({ url: `/p/${encodeURIComponent(x.slug)}`, label: x.title }))
                                                : policyPages.map(x => ({ url: `/pages/${encodeURIComponent(x.slug)}`, label: x.title }))
                                        ).map(entry => <option key={entry.url} value={entry.url}>{entry.label}</option>)}
                                    </Select>
                                )}
                                <Field label="URL" value={link.url} onChange={value => changeLink(column, link.id, { url: value })} />
                                <Toggle label={t('Open in new tab', 'নতুন ট্যাবে খুলুন')} checked={link.open_in_new_tab} onChange={value => changeLink(column, link.id, { open_in_new_tab: value })} />
                            </CollapsibleItem>;
                        })}<Button variant="outline" size="sm" disabled={column.links.length >= 10} onClick={() => changeColumn(column.id, { links: [...column.links, blankLink()] })}>{t('Add footer link', 'ফুটারে লিংক যোগ করুন')}</Button></>}
                    </CollapsibleItem>)}
                    <Button variant="outline" size="sm" disabled={footer.columns.length >= 4} onClick={() => { const column = blankColumn(); setNewColumnId(column.id); changeFooter({ columns: [...footer.columns, column] }); }}>{t('Add column', 'কলাম যোগ করুন')}</Button>
                </Panel>
                <Panel title={t('Social links', 'সোশ্যাল লিংক')} collapsible><p className="text-xs text-slate-500">{t('Leave any field empty to hide that social icon in About columns.', 'কোনো ঘর খালি রাখলে ফুটারে সেই সোশ্যাল লিংক দেখাবে না।')}</p><div className="grid gap-3 sm:grid-cols-2">{(['facebook', 'instagram', 'youtube', 'tiktok', 'whatsapp'] as const).map(key => <Field key={key} label={`${key[0].toUpperCase()}${key.slice(1)} URL`} value={footer.social_links[key]} onChange={value => changeFooter({ social_links: { ...footer.social_links, [key]: value } })} />)}</div></Panel>
                <Panel title={t('Bottom bar', 'নিচের বার')} collapsible><Field label={t('Copyright text', 'কপিরাইট লেখা')} maxLength={300} value={footer.bottom_bar.copyright_text} onChange={value => changeFooter({ bottom_bar: { ...footer.bottom_bar, copyright_text: value } })} /><Toggle label={t('Show policy links', 'নীতিমালার লিংক দেখান')} checked={footer.bottom_bar.show_policy_links} onChange={value => changeFooter({ bottom_bar: { ...footer.bottom_bar, show_policy_links: value } })} /></Panel>
                <Panel title={t('Footer colors', 'ফুটারের রং')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
                    ['bg_color', 'Background', 'পটভূমি'], ['heading_color', 'Heading', 'শিরোনাম'], ['text_color', 'Text', 'লেখা'], ['link_hover_color', 'Link hover', 'লিংক hover'], ['border_color', 'Border', 'Border'],
                ] as const).map(([key, en, bangla]) => <Field key={key} type="color" label={t(en, bangla)} value={colorValue(footer.colors[key], '#000000')} onChange={value => changeFooter({ colors: { ...footer.colors, [key]: value } })} />)}</div></Panel>
            </>}
            </fieldset>
            <div className="xl:sticky xl:top-20">
            <Panel title={t('Live preview', 'লাইভ preview')} collapsible initiallyOpen>
                <div className="flex gap-2" role="group" aria-label={t('Preview device', 'প্রিভিউ ডিভাইস')}><Button size="sm" variant={viewport === 'desktop' ? 'accent' : 'outline'} aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}>{t('Desktop', 'ডেস্কটপ')}</Button><Button size="sm" variant={viewport === 'mobile' ? 'accent' : 'outline'} aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}>{t('Mobile', 'মোবাইল')}</Button></div>
                <div className="overflow-x-auto pb-1">
                <div className={`mx-auto overflow-hidden rounded-lg border border-slate-300 ${viewport === 'mobile' ? 'max-w-[360px]' : 'min-w-[520px] w-full'}`} aria-label={t('Storefront preview', 'Storefront preview')}>
                    {header.announcement.enabled && <div style={{ backgroundColor: colorValue(header.announcement.bg_color, '#0b3b2e'), color: colorValue(header.announcement.text_color, '#fff') }} className="px-3 py-2 text-center text-xs break-words">{header.announcement.text}</div>}
                    <div style={{ backgroundColor: colorValue(header.colors.bg_color, '#fff'), color: colorValue(header.colors.text_color, '#111'), borderColor: colorValue(header.colors.border_color, '#ddd') }} className={`border-b p-3 flex flex-wrap items-center gap-3 text-xs ${header.layout_preset === 'centered_logo' ? 'justify-center' : 'justify-between'}`}>
                        <div className="flex items-center gap-2">{header.branding.logo_url && <SafeImage src={header.branding.logo_url} alt={t('Store logo', 'স্টোরের লোগো')} className={`${header.branding.logo_size === 'sm' ? 'h-6' : header.branding.logo_size === 'lg' ? 'h-12' : 'h-8'} w-auto max-w-28 object-contain`} />}{header.branding.show_store_name && <strong>{t('Store name', 'স্টোরের নাম')}</strong>}</div>
                        {header.layout_preset === 'clean_single_row' && previewNav}
                        <span>{[header.elements.show_search && t('Search', 'খুঁজুন'), header.elements.show_account && t('Account', 'অ্যাকাউন্ট'), header.elements.show_cart && t('Cart', 'কার্ট')].filter(Boolean).join(' · ')}</span>
                    </div>
                    {header.layout_preset !== 'clean_single_row' && previewNav}
                    <div className="bg-slate-50 p-5 text-center text-xs text-slate-400">{t('Page content', 'পেজের বিষয়বস্তু')}</div>
                    {(() => {
                        const previewColumns = footer.columns
                            .filter(column => column.visible)
                            .slice(0, footer.columns_count)
                            .filter(column => column.type !== 'links' || column.links.some(link => link.label.trim() && link.url.trim()));
                        const previewColsClass = viewport === 'mobile'
                            ? 'grid-cols-1'
                            : previewColumns.length <= 1
                                ? 'grid-cols-1'
                                : previewColumns.length === 2
                                    ? 'grid-cols-2'
                                    : previewColumns.length === 3
                                        ? 'grid-cols-3'
                                        : 'grid-cols-4';
                        return <div style={{ backgroundColor: colorValue(footer.colors.bg_color, '#0b3b2e'), color: colorValue(footer.colors.text_color, '#d1fae5'), borderColor: colorValue(footer.colors.border_color, '#40675b') }} className="border-t p-4"><div className={`grid gap-3 ${previewColsClass}`}>{previewColumns.map(column => <div key={column.id} className="min-w-0 text-xs break-words">{column.title && <strong className="mb-1 block" style={{ color: colorValue(footer.colors.heading_color, '#fff') }}>{column.title}</strong>}<p>{column.type === 'about' ? column.description : column.type === 'contact' ? column.address : column.type === 'image_banner' ? column.caption : column.links.map(link => link.label).join(' · ')}</p></div>)}</div><div className="mt-3 border-t border-current/20 pt-2 text-xs">{footer.bottom_bar.copyright_text}</div></div>;
                    })()}
                </div>
                </div>
                <p className="text-xs text-slate-500">{t('This is a simplified preview, not the live storefront.', 'এটি সরল preview, লাইভ storefront নয়।')}</p>
            </Panel>
            </div>
            </div>
        </div>
        <MediaPickerModal open={picker !== null} language={bn ? 'bn' : 'en'} title={picker?.kind === 'logo' ? t('Choose header logo', 'হেডারের লোগো বাছুন') : t('Choose banner image', 'ব্যানারের ছবি বাছুন')} onClose={() => setPicker(null)} onSelect={item => { if (picker?.kind === 'logo') setHeader(current => ({ ...current, branding: { ...current.branding, logo_url: item.url } })); else if (picker?.kind === 'banner') setFooter(current => ({ ...current, columns: current.columns.map(column => column.id === picker.columnId ? { ...column, image_url: item.url } : column) })); setPicker(null); }} />
        {resetTarget && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div ref={resetDialog} role="dialog" aria-modal="true" aria-labelledby="header-footer-reset-title" tabIndex={-1} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"><h2 id="header-footer-reset-title" className="font-semibold">{t('Reset to defaults?', 'ডিফল্টে ফিরবেন?')}</h2><fieldset className="mt-3 space-y-2"><legend className="text-sm font-medium">{t('Reset which settings?', 'কোন সেটিংস রিসেট করবেন?')}</legend>{([['header', 'Header only', 'শুধু হেডার'], ['footer', 'Footer only', 'শুধু ফুটার'], ['both', 'Both', 'দুটিই']] as const).map(([value, en, bangla]) => <label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name="reset-target" checked={resetTarget === value} onChange={() => setResetTarget(value)} />{t(en, bangla)}</label>)}</fieldset><p className="mt-2 text-sm text-slate-600">{resetTarget === 'header' ? t('Saved and unsaved header settings will be replaced. Footer edits remain unchanged.', 'সংরক্ষিত ও অসংরক্ষিত হেডার সেটিংস বদলে যাবে। ফুটারের পরিবর্তন অক্ষত থাকবে।') : resetTarget === 'footer' ? t('Saved and unsaved footer settings will be replaced. Header edits remain unchanged.', 'সংরক্ষিত ও অসংরক্ষিত ফুটার সেটিংস বদলে যাবে। হেডারের পরিবর্তন অক্ষত থাকবে।') : t('Saved and unsaved header and footer settings will be replaced.', 'সংরক্ষিত ও অসংরক্ষিত হেডার ও ফুটার সেটিংস বদলে যাবে।')}</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setResetTarget(null)}>{t('Cancel', 'বাতিল')}</Button><Button variant="danger" isLoading={busy} onClick={reset}>{t('Reset', 'রিসেট করুন')}</Button></div></div></div>}
    </AdminLayout>;
}
