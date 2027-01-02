import { Head, router } from '@inertiajs/react';
import type { FormDataConvertible } from '@inertiajs/core';
import { useEffect, useState } from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/Shared/Button';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { StorefrontHomepageConfig, StorefrontProductCardConfig, StorefrontProductCheckoutConfig } from '@/types/storefront';
import { Panel } from './components/HeaderFooterControls';
import { HomepageControls, ProductCardControls, ProductCheckoutControls } from './components/StorefrontCustomizerControls';
import { CardPreview, HomepagePreview, ProductCheckoutPreview } from './components/StorefrontCustomizerPreview';
import type { CategoryOption } from './components/HomepageSectionsPanel';
import { AppearanceNav } from './components/AppearanceNav';

interface Props {
    categoryOptions?: CategoryOption[];
    productCardConfig: StorefrontProductCardConfig; homepageConfig: StorefrontHomepageConfig; productCheckoutConfig: StorefrontProductCheckoutConfig;
    defaultProductCardConfig: StorefrontProductCardConfig; defaultHomepageConfig: StorefrontHomepageConfig; defaultProductCheckoutConfig: StorefrontProductCheckoutConfig;
}
type Tab = 'product_card' | 'homepage' | 'product_checkout';

export default function StorefrontCustomizer(props: Props) {
    const bn = useAdminLanguage() === 'bn';
    const t = (en: string, bangla: string) => bn ? bangla : en;
    const [card, setCard] = useState(props.productCardConfig);
    const [home, setHome] = useState(props.homepageConfig);
    const [product, setProduct] = useState(props.productCheckoutConfig);
    const [savedCard, setSavedCard] = useState(props.productCardConfig);
    const [savedHome, setSavedHome] = useState(props.homepageConfig);
    const [savedProduct, setSavedProduct] = useState(props.productCheckoutConfig);
    useEffect(() => { setCard(props.productCardConfig); setSavedCard(props.productCardConfig); }, [props.productCardConfig]);
    useEffect(() => { setHome(props.homepageConfig); setSavedHome(props.homepageConfig); }, [props.homepageConfig]);
    useEffect(() => { setProduct(props.productCheckoutConfig); setSavedProduct(props.productCheckoutConfig); }, [props.productCheckoutConfig]);
    const [tab, setTab] = useState<Tab>('product_card');
    const [cardViewport, setCardViewport] = useState<'desktop' | 'mobile'>('desktop');
    const [busy, setBusy] = useState(false);
    const [resetOpen, setResetOpen] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const dialog = useAdminDialogFocus(resetOpen, () => { if (!busy) setResetOpen(false); });
    const dirty = {product_card:JSON.stringify(card)!==JSON.stringify(savedCard), homepage:JSON.stringify(home)!==JSON.stringify(savedHome), product_checkout:JSON.stringify(product)!==JSON.stringify(savedProduct)};
    const tabs: [Tab, string, string][] = [['product_card','Product Cards','পণ্য কার্ড'],['homepage','Homepage Sections','হোমপেজ সেকশন'],['product_checkout','Product & Checkout','পণ্য ও চেকআউট']];
    const title = t('Storefront Customizer','স্টোরফ্রন্ট কাস্টমাইজার');
    const apply = (target: Tab, config: Props) => {
        if (target === 'product_card') { setCard(structuredClone(config.productCardConfig)); setSavedCard(structuredClone(config.productCardConfig)); }
        if (target === 'homepage') { setHome(structuredClone(config.homepageConfig)); setSavedHome(structuredClone(config.homepageConfig)); }
        if (target === 'product_checkout') { setProduct(structuredClone(config.productCheckoutConfig)); setSavedProduct(structuredClone(config.productCheckoutConfig)); }
    };
    const save = () => {
        const target = tab;
        const current = {product_card:{productCardConfig:card},homepage:{homepageConfig:home},product_checkout:{productCheckoutConfig:product}}[target];
        const payload = JSON.parse(JSON.stringify({section:target,...current})) as Record<string, FormDataConvertible>;
        const snapshot = {productCardConfig:structuredClone(card),homepageConfig:structuredClone(home),productCheckoutConfig:structuredClone(product),defaultProductCardConfig:props.defaultProductCardConfig,defaultHomepageConfig:props.defaultHomepageConfig,defaultProductCheckoutConfig:props.defaultProductCheckoutConfig};
        setBusy(true); setErrors({});
        router.post('/admin/appearance/storefront', payload, {
            preserveScroll:true,
            onSuccess: page => { const returned = page?.props as unknown as Partial<Props> | undefined; apply(target,{...snapshot,...returned}); },
            onError: setErrors, onFinish: () => setBusy(false),
        });
    };
    const reset = () => {
        const target = tab;
        setBusy(true); setErrors({});
        router.post('/admin/appearance/storefront/reset', {section:target}, {
            preserveScroll:true,
            onSuccess: page => {
                const returned = page?.props as unknown as Partial<Props> | undefined;
                apply(target, {productCardConfig:returned?.productCardConfig ?? props.defaultProductCardConfig,homepageConfig:returned?.homepageConfig ?? props.defaultHomepageConfig,productCheckoutConfig:returned?.productCheckoutConfig ?? props.defaultProductCheckoutConfig,defaultProductCardConfig:props.defaultProductCardConfig,defaultHomepageConfig:props.defaultHomepageConfig,defaultProductCheckoutConfig:props.defaultProductCheckoutConfig});
                setResetOpen(false);
            }, onError:setErrors, onFinish:() => setBusy(false),
        });
    };
    return <AdminLayout title={title} subtitle={t('Customize your main storefront.','আপনার মূল storefront সাজান।')}>
        <Head title={title} />
        <div className="space-y-4 pb-10">
            <AppearanceNav
                active="storefront"
                onBeforeNavigate={(event) => {
                    if (Object.values(dirty).some(Boolean) && !window.confirm(t('Unsaved changes will be lost. Leave this page?', 'অসংরক্ষিত পরিবর্তন হারিয়ে যাবে। অন্য সেকশনে যাবেন?'))) {
                        event.preventDefault();
                    }
                }}
            />
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{t('Changes appear on the main storefront after saving. Campaign landing pages are not affected.','সংরক্ষণের পর মূল storefront-এ পরিবর্তন দেখা যাবে। ক্যাম্পেইন ল্যান্ডিং পেজ অপরিবর্তিত থাকবে।')}</div>
            <div className="md:sticky md:top-0 z-20 sm:-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 p-2.5 shadow-sm backdrop-blur">
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('Customizer section','কাস্টমাইজার বিভাগ')}>{tabs.map(([key,en,bangla]) => <Button key={key} size="sm" disabled={busy} variant={tab===key?'accent':'outline'} aria-pressed={tab===key} onClick={() => { setTab(key); setErrors({}); }}>{t(en,bangla)}{dirty[key] && <span aria-label={t('Unsaved changes','অসংরক্ষিত পরিবর্তন')}> •</span>}</Button>)}</div>
                <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => setResetOpen(true)}>{t('Reset current tab','এই tab রিসেট করুন')}</Button><Button size="sm" variant="accent" isLoading={busy} disabled={!dirty[tab]} onClick={save}>{t('Save current tab','এই tab সংরক্ষণ')}</Button></div>
            </div>
            <p className="text-xs text-slate-500">{t('Save each changed tab separately. Changes in other tabs stay unsaved until you save them.','প্রতিটি পরিবর্তিত tab আলাদাভাবে সংরক্ষণ করুন। অন্য tab-এর পরিবর্তন সংরক্ষিত না হওয়া পর্যন্ত থেকে যাবে।')}</p>
            {Object.keys(errors).length>0 && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p>{t('Please correct the following fields:','নিচের তথ্যগুলো ঠিক করুন:')}</p>{Object.entries(errors).map(([key,message]) => <p key={key} className="break-words">{key}: {message}</p>)}</div>}
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
                <fieldset disabled={busy} className="min-w-0 space-y-2 disabled:opacity-60" key={tab}>
                    {tab==='product_card' && <ProductCardControls value={card} onChange={setCard} t={t} bn={bn} />}
                    {tab==='homepage' && <HomepageControls value={home} categories={props.categoryOptions} onChange={setHome} t={t} bn={bn} />}
                    {tab==='product_checkout' && <ProductCheckoutControls value={product} onChange={setProduct} t={t} bn={bn} />}
                </fieldset>
                <div className="xl:sticky xl:top-20"><Panel title={t('Illustrative preview','নমুনা preview')} collapsible initiallyOpen>
                    {tab==='product_card' && <div className="space-y-3">
                        <div className="flex gap-2" role="group" aria-label={t('Preview device', 'প্রিভিউ ডিভাইস')}>
                            <Button size="sm" variant={cardViewport === 'desktop' ? 'accent' : 'outline'} aria-pressed={cardViewport === 'desktop'} onClick={() => setCardViewport('desktop')}>{t('Desktop', 'ডেস্কটপ')}</Button>
                            <Button size="sm" variant={cardViewport === 'mobile' ? 'accent' : 'outline'} aria-pressed={cardViewport === 'mobile'} onClick={() => setCardViewport('mobile')}>{t('Mobile', 'মোবাইল')}</Button>
                        </div>
                        <CardPreview config={card} t={t} viewport={cardViewport} />
                    </div>}
                    {tab==='homepage' && <HomepagePreview config={home} t={t} />}{tab==='product_checkout' && <ProductCheckoutPreview config={product} t={t} />}
                    <p className="text-xs text-slate-500">{t('Illustration only; this is not the live storefront.','এটি নমুনা preview, লাইভ storefront নয়।')}</p>
                </Panel></div>
            </div>
        </div>
        {resetOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="storefront-reset-title" tabIndex={-1} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 id="storefront-reset-title" className="font-semibold">{t('Reset current tab?','এই tab রিসেট করবেন?')}</h2><p className="mt-2 text-sm text-slate-600">{t('Saved and unsaved changes in this tab will be replaced by defaults. Other tabs will not change.','এই tab-এর সংরক্ষিত ও অসংরক্ষিত পরিবর্তন ডিফল্টে ফিরবে। অন্য tab অপরিবর্তিত থাকবে।')}</p>
            <div className="mt-5 flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setResetOpen(false)}>{t('Cancel','বাতিল')}</Button><Button variant="danger" isLoading={busy} onClick={reset}>{t('Reset','রিসেট করুন')}</Button></div>
        </div></div>}
    </AdminLayout>;
}
