import { router } from '@inertiajs/react';
import type { FormDataConvertible } from '@inertiajs/core';
import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/Shared/Button';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { LandingPageData, LandingPageFunnelSettings } from '@/types';
import { LinkedProductsPicker } from './LinkedProductsPicker';

export interface FunnelVariant { id: number; product_id: number; name: string; regular_price: string | number; sale_price: string | number | null; stock_quantity: number; manage_stock: boolean }
export interface FunnelProduct { id: number; title: string; regular_price?: string | number; sale_price?: string | number | null; variants?: FunnelVariant[] }
export interface FunnelShipping { id: number; name: string; rate: string | number }
export interface FunnelPayment { id: number; name: string; code: string }
interface Props { page: LandingPageData; defaults: LandingPageFunnelSettings; products: FunnelProduct[]; shippingMethods: FunnelShipping[]; paymentMethods: FunnelPayment[]; onClose: () => void }
const control = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const EMPTY_UPSELL: LandingPageFunnelSettings['upsell'] = { enabled: false, product_id: null, variant_id: null, headline: '', description: '', offer_price: null };
const label = 'mb-1 block text-xs font-semibold text-slate-700';

export default function FunnelSettingsModal({ page, defaults, products, shippingMethods, paymentMethods, onClose }: Props) {
    const bn = useAdminLanguage() === 'bn';
    const t = (en: string, bangla: string) => bn ? bangla : en;
    const [linkedProductIds, setLinkedProductIds] = useState<number[]>(() => {
        if (Array.isArray(page.product_ids) && page.product_ids.length > 0) {
            return [...new Set(page.product_ids.map((id) => Number(id)).filter((id) => id > 0))];
        }
        return page.product_id ? [page.product_id] : [];
    });
    const [form, setForm] = useState<LandingPageFunnelSettings>(() => ({ ...structuredClone(defaults), ...page.funnel_settings,
        checkout_product_source: page.funnel_settings?.checkout_product_source ?? defaults.checkout_product_source ?? 'block_default',
        product_selection_mode: page.funnel_settings?.product_selection_mode ?? defaults.product_selection_mode ?? 'block_default',
        order_bump: { ...defaults.order_bump, ...page.funnel_settings?.order_bump },
        upsell: { ...EMPTY_UPSELL, ...defaults.upsell, ...page.funnel_settings?.upsell },
        thank_you: { ...defaults.thank_you, ...page.funnel_settings?.thank_you },
    }));
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const dialog = useAdminDialogFocus(true, () => { if (!busy) onClose(); });
    const bump = form.order_bump;
    const updateBump = (patch: Partial<LandingPageFunnelSettings['order_bump']>) => setForm(old => ({ ...old, order_bump: { ...old.order_bump, ...patch } }));
    const upsell = form.upsell;
    const updateUpsell = (patch: Partial<LandingPageFunnelSettings['upsell']>) => setForm(old => ({ ...old, upsell: { ...old.upsell, ...patch } }));
    const upsellVariants = products.find(product => product.id === upsell.product_id)?.variants ?? [];
    const updateThanks = (patch: Partial<LandingPageFunnelSettings['thank_you']>) => setForm(old => ({ ...old, thank_you: { ...old.thank_you, ...patch } }));
    const selectedProduct = products.find(product => product.id === bump.product_id);
    const selectedVariant = selectedProduct?.variants?.find(variant => variant.id === bump.variant_id);
    const missingShipping = form.shipping_method_ids.filter(id => !shippingMethods.some(method => method.id === id));
    const missingPayment = form.payment_method_codes.filter(code => !paymentMethods.some(method => method.code === code));
    const save = () => {
        setBusy(true); setErrors({});
        const payload = JSON.parse(JSON.stringify({ ...form, product_id: linkedProductIds[0] ?? null, product_ids: linkedProductIds, order_bump: { ...bump, offer_price: bump.offer_price === '' ? null : bump.offer_price }, upsell: { ...upsell, offer_price: upsell.offer_price === '' ? null : upsell.offer_price } })) as Record<string, FormDataConvertible>;
        router.patch(`/admin/landing-pages/${page.id}/funnel`, payload, { preserveScroll: true, onSuccess: onClose, onError: setErrors, onFinish: () => setBusy(false) });
    };
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"><div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="funnel-modal-title" tabIndex={-1} className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4"><div><h2 id="funnel-modal-title" className="text-lg font-bold text-slate-900">{t('Funnel / Checkout', 'ফানেল সেটিংস')}</h2><p className="text-xs text-slate-500">{page.title} · /p/{page.slug}</p></div><button type="button" disabled={busy} onClick={onClose} aria-label={t('Close', 'বন্ধ করুন')} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><X size={18} /></button></div>
        <div className="space-y-2 overflow-y-auto p-4">
            <p className="rounded-lg bg-indigo-50 p-3 text-xs leading-5 text-indigo-900">{t('These settings affect only this landing page. Checkout prices and stock are verified on the server.', 'এই সেটিংস শুধু এই landing page-এ প্রযোজ্য। Checkout-এর দাম ও Stock server যাচাই করে।')}</p>
            {Object.keys(errors).length > 0 && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><p className="font-semibold">{t('Please correct these fields:', 'নিচের তথ্যগুলো ঠিক করুন:')}</p>{Object.entries(errors).map(([key, message]) => <p key={key} className="break-words text-xs">{key.replace(/^order_bump\./, `${t('Order Bump', 'অর্ডার বাম্প')} → `).replace(/^thank_you\./, `${t('Thank You', 'ধন্যবাদ বার্তা')} → `)}: {message}</p>)}</div>}
            <fieldset disabled={busy} className="space-y-2 disabled:opacity-60">
                <LinkedProductsPicker
                    products={products}
                    selectedIds={linkedProductIds}
                    onChange={setLinkedProductIds}
                    accent="indigo"
                    hint={t('Select one or more products. Syncs automatically with checkout and product widgets on this landing page.', 'এক বা একাধিক পণ্য নির্বাচন করুন। এই ল্যান্ডিং পেজের চেকআউট ও প্রোডাক্ট উইজেটের সাথে স্বয়ংক্রিয়ভাবে সিঙ্ক হবে।')}
                />
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">{t('Product Selection & Checkout Flow', 'পণ্য নির্বাচন ও চেকআউট আচরণ')}</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label>
                            <span className={label}>{t('Customer selection mode', 'ক্রেতার পণ্য নির্বাচনের ধরন')}</span>
                            <select
                                className={control}
                                value={form.product_selection_mode ?? 'block_default'}
                                onChange={e => setForm(old => ({ ...old, product_selection_mode: e.target.value as LandingPageFunnelSettings['product_selection_mode'] }))}
                            >
                                <option value="block_default">{t('Use builder block setting', 'বিল্ডার ব্লকের সেটিংস অনুযায়ী')}</option>
                                <option value="multiple">{t('Multiple products (Checkbox / Cart)', 'একাধিক পণ্য (একসাথে বা কার্ট মোড)')}</option>
                                <option value="single">{t('Single product (Pick 1 only)', 'একটি মাত্র পণ্য (নির্বাচিত তালিকা থেকে ১টি)')}</option>
                            </select>
                        </label>
                        <label>
                            <span className={label}>{t('Checkout product source', 'চেকআউটে পণ্য লোডের ধরন')}</span>
                            <select
                                className={control}
                                value={form.checkout_product_source ?? 'block_default'}
                                onChange={e => setForm(old => ({ ...old, checkout_product_source: e.target.value as LandingPageFunnelSettings['checkout_product_source'] }))}
                            >
                                <option value="block_default">{t('Use builder block setting', 'বিল্ডার ব্লকের সেটিংস অনুযায়ী')}</option>
                                <option value="linked">{t('Pre-load linked products in checkout', 'সংযুক্ত পণ্য চেকআউটে সরাসরি দেখাবে')}</option>
                                <option value="widgets">{t('Start empty (add from Products / Showcase buttons)', 'অফ রাখুন — Products / Showcase উইজেট থেকে অর্ডারে যোগ হবে')}</option>
                            </select>
                        </label>
                    </div>
                </div>
                <details open className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-900">1. {t('Shipping', 'ডেলিভারি / শিপিং')}</summary><div className="space-y-3 border-t border-slate-100 p-4">
                    <label><span className={label}>{t('Shipping mode', 'ডেলিভারি পদ্ধতি')}</span><select className={control} value={form.shipping_mode} onChange={e => setForm(old => ({ ...old, shipping_mode: e.target.value as LandingPageFunnelSettings['shipping_mode'] }))}><option value="global">{t('Global methods', 'স্টোরের পদ্ধতি')}</option><option value="free">{t('Free delivery', 'ফ্রি ডেলিভারি')}</option><option value="custom_methods">{t('Specific methods', 'নির্দিষ্ট পদ্ধতি')}</option></select></label>
                    {form.shipping_mode === 'free' && <label><span className={label}>{t('Free delivery label', 'ফ্রি ডেলিভারির নাম')}</span><input className={control} maxLength={120} value={form.free_shipping_label} onChange={e => setForm(old => ({ ...old, free_shipping_label: e.target.value }))} /></label>}
                    {form.shipping_mode === 'custom_methods' && <div><p className={label}>{t('Allowed active methods', 'অনুমোদিত সক্রিয় পদ্ধতি')}</p>{shippingMethods.length === 0 && <p className="text-xs text-amber-800">{t('No active methods. Configure shipping first.', 'কোনো সক্রিয় পদ্ধতি নেই। আগে শিপিং সেট করুন।')}</p>}<div className="space-y-1">{shippingMethods.map(method => <label key={method.id} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.shipping_method_ids.includes(method.id)} onChange={e => setForm(old => ({ ...old, shipping_method_ids: e.target.checked ? [...old.shipping_method_ids, method.id] : old.shipping_method_ids.filter(id => id !== method.id) }))} />{method.name} · ৳{method.rate}</label>)}</div>{missingShipping.length > 0 && <button type="button" className="mt-2 text-xs text-rose-700 underline" onClick={() => setForm(old => ({ ...old, shipping_method_ids: old.shipping_method_ids.filter(id => !missingShipping.includes(id)) }))}>{t('Remove unavailable methods', 'অনুপলব্ধ পদ্ধতি বাদ দিন')} ({missingShipping.length})</button>}</div>}
                </div></details>
                <details open={Object.keys(errors).some(k => k.startsWith('payment')) || undefined} className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-900">2. {t('Payment', 'পেমেন্ট পদ্ধতি')}</summary><div className="space-y-3 border-t border-slate-100 p-4">
                    <label><span className={label}>{t('Payment mode', 'পেমেন্ট ধরন')}</span><select className={control} value={form.payment_mode} onChange={e => setForm(old => ({ ...old, payment_mode: e.target.value as LandingPageFunnelSettings['payment_mode'] }))}><option value="global">{t('Global / COD', 'স্টোরের পদ্ধতি / COD')}</option><option value="cod_only">{t('COD only', 'শুধু ক্যাশ অন ডেলিভারি')}</option><option value="custom_methods">{t('Specific methods', 'নির্দিষ্ট পদ্ধতি')}</option></select></label>
                    {form.payment_mode === 'custom_methods' && <div><p className={label}>{t('Allowed active payment methods', 'অনুমোদিত সক্রিয় পেমেন্ট')}</p>{paymentMethods.length === 0 && <p className="text-xs text-amber-800">{t('No active payment methods.', 'কোনো সক্রিয় পেমেন্ট পদ্ধতি নেই।')}</p>}<div className="space-y-1">{paymentMethods.map(method => <label key={method.id} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.payment_method_codes.includes(method.code)} onChange={e => setForm(old => ({ ...old, payment_method_codes: e.target.checked ? [...old.payment_method_codes, method.code] : old.payment_method_codes.filter(code => code !== method.code) }))} />{method.name}</label>)}</div>{missingPayment.length > 0 && <button type="button" className="mt-2 text-xs text-rose-700 underline" onClick={() => setForm(old => ({ ...old, payment_method_codes: old.payment_method_codes.filter(code => !missingPayment.includes(code)) }))}>{t('Remove unavailable methods', 'অনুপলব্ধ পদ্ধতি বাদ দিন')} ({missingPayment.length})</button>}</div>}
                </div></details>
                <details open={bump.enabled || Object.keys(errors).some(k => k.startsWith('order_bump')) || undefined} className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-900">3. {t('1-Click Order Bump', '১-ক্লিক অর্ডার বাম্প')}</summary><div className="space-y-3 border-t border-slate-100 p-4">
                    <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={bump.enabled} onChange={e => updateBump({ enabled: e.target.checked })} />{t('Enable order bump', 'অর্ডার বাম্প চালু করুন')}</label>
                    {bump.enabled && <><div className="grid gap-3 sm:grid-cols-2"><label><span className={label}>{t('Product', 'পণ্য')}</span><select className={control} value={bump.product_id ?? ''} onChange={e => updateBump({ product_id: e.target.value ? Number(e.target.value) : null, variant_id: null })}><option value="">{t('Select product', 'পণ্য নির্বাচন')}</option>{products.map(product => <option key={product.id} value={product.id}>{product.title}</option>)}</select></label>
                    <label><span className={label}>{t('Variant', 'ভ্যারিয়েন্ট')}</span><select className={control} value={bump.variant_id ?? ''} onChange={e => updateBump({ variant_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t('Select variant', 'ভ্যারিয়েন্ট নির্বাচন')}</option>{(selectedProduct?.variants ?? []).map(variant => <option key={variant.id} value={variant.id}>{variant.name} · ৳{variant.sale_price ?? variant.regular_price}{variant.manage_stock && variant.stock_quantity < 1 ? ` (${t('out of stock', 'স্টক নেই')})` : ''}</option>)}</select></label></div>
                    {bump.product_id && !selectedProduct && <p className="text-xs text-rose-700">{t('Saved product is unavailable; choose an active product.', 'সংরক্ষিত পণ্য অনুপলব্ধ; সক্রিয় পণ্য নির্বাচন করুন।')}</p>}
                    {selectedVariant && <p className="text-xs text-slate-500">{t('Current price', 'বর্তমান মূল্য')}: ৳{selectedVariant.sale_price ?? selectedVariant.regular_price} · {t('Stock', 'স্টক')}: {selectedVariant.manage_stock ? selectedVariant.stock_quantity : t('unlimited', 'অসীম')}</p>}
                    <label><span className={label}>{t('Offer Price (optional)', 'অফার মূল্য (ঐচ্ছিক)')}</span><input className={control} inputMode="decimal" placeholder="0.00" value={bump.offer_price ?? ''} onChange={e => updateBump({ offer_price: e.target.value })} /><span className="text-xs text-slate-500">{t('Leave empty to use the current variant price. Cannot exceed it.', 'ফাঁকা রাখলে বর্তমান মূল্য ব্যবহৃত হবে। এর বেশি দেওয়া যাবে না।')}</span></label>
                    <div className="grid gap-3 sm:grid-cols-2"><label><span className={label}>{t('Badge text', 'ব্যাজের লেখা')}</span><input className={control} maxLength={80} value={bump.badge_text} onChange={e => updateBump({ badge_text: e.target.value })} /></label><label><span className={label}>{t('Highlight Color', 'হাইলাইট রঙ')}</span><input className={control} type="color" value={bump.highlight_color} onChange={e => updateBump({ highlight_color: e.target.value })} /></label></div>
                    <label><span className={label}>{t('Headline', 'শিরোনাম')}</span><input className={control} maxLength={160} value={bump.headline} onChange={e => updateBump({ headline: e.target.value })} /></label><label><span className={label}>{t('Description', 'বিবরণ')}</span><textarea className={control} rows={2} maxLength={500} value={bump.description} onChange={e => updateBump({ description: e.target.value })} /></label></>}
                </div></details>
                <details open={upsell.enabled || Object.keys(errors).some(k => k.startsWith('upsell')) || undefined} className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-900">4. {t('Offer after the order (upsell)', 'অর্ডারের পরের অফার (upsell)')}</summary><div className="space-y-3 border-t border-slate-100 p-4">
                    <p className="text-xs text-slate-500">{t('After a cash on delivery order, the thank-you page offers one more product. One tap adds it to the same order with no extra delivery charge.', 'ক্যাশ অন ডেলিভারি অর্ডারের পরে ধন্যবাদ পেজে আরেকটি পণ্যের অফার দেখাবে। এক চাপে একই অর্ডারে যোগ হয়, বাড়তি ডেলিভারি চার্জ লাগে না।')}</p>
                    <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={upsell.enabled} onChange={e => updateUpsell({ enabled: e.target.checked })} />{t('Show this offer', 'এই অফার দেখান')}</label>
                    {upsell.enabled && <><div className="grid gap-3 sm:grid-cols-2">
                        <label><span className={label}>{t('Product', 'পণ্য')}</span><select className={control} value={upsell.product_id ?? ''} onChange={e => updateUpsell({ product_id: e.target.value ? Number(e.target.value) : null, variant_id: null })}><option value="">{t('Select product', 'পণ্য নির্বাচন')}</option>{products.map(product => <option key={product.id} value={product.id}>{product.title}</option>)}</select></label>
                        <label><span className={label}>{t('Variant', 'ভ্যারিয়েন্ট')}</span><select className={control} value={upsell.variant_id ?? ''} onChange={e => updateUpsell({ variant_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t('Select variant', 'ভ্যারিয়েন্ট নির্বাচন')}</option>{upsellVariants.map(variant => <option key={variant.id} value={variant.id}>{variant.name} · ৳{variant.sale_price ?? variant.regular_price}</option>)}</select></label>
                    </div>
                    <label><span className={label}>{t('Offer Price (optional)', 'অফার মূল্য (ঐচ্ছিক)')}</span><input className={control} inputMode="decimal" placeholder="0.00" value={upsell.offer_price ?? ''} onChange={e => updateUpsell({ offer_price: e.target.value })} /></label>
                    <label><span className={label}>{t('Headline', 'শিরোনাম')}</span><input className={control} maxLength={160} value={upsell.headline} onChange={e => updateUpsell({ headline: e.target.value })} /></label>
                    <label><span className={label}>{t('Description', 'বিবরণ')}</span><textarea className={control} rows={2} maxLength={500} value={upsell.description} onChange={e => updateUpsell({ description: e.target.value })} /></label></>}
                </div></details>
                <details open={Object.keys(errors).some(k => k.startsWith('thank_you')) || undefined} className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-900">5. {t('Optional Thank You Note', 'ঐচ্ছিক ধন্যবাদ বার্তা')}</summary><div className="space-y-3 border-t border-slate-100 p-4">
                    <label><span className={label}>{t('Custom title', 'শিরোনাম')}</span><input className={control} maxLength={160} value={form.thank_you.custom_title} onChange={e => updateThanks({ custom_title: e.target.value })} /></label>
                    <label><span className={label}>{t('Custom message', 'বার্তা')}</span><textarea className={control} rows={3} maxLength={2000} value={form.thank_you.custom_message} onChange={e => updateThanks({ custom_message: e.target.value })} /></label>
                    <label><span className={label}>{t('WhatsApp button text', 'হোয়াটসঅ্যাপ বাটনের লেখা')}</span><input className={control} maxLength={120} value={form.thank_you.whatsapp_button_text} onChange={e => updateThanks({ whatsapp_button_text: e.target.value })} /></label>
                    <label><span className={label}>{t('WhatsApp message prefix', 'হোয়াটসঅ্যাপ বার্তার শুরুতে লেখা')}</span><input className={control} maxLength={500} value={form.thank_you.whatsapp_message_prefix} onChange={e => updateThanks({ whatsapp_message_prefix: e.target.value })} /><span className="text-xs text-slate-500">{t('Order number (#...) and total amount are appended automatically.', 'অর্ডার নম্বর (#...) ও মোট টাকা স্বয়ংক্রিয়ভাবে শেষে যোগ হবে।')}</span></label>
                    <p className="text-xs text-slate-500">{t('Leave empty to keep the default Thank You page. Text is not HTML.', 'ফাঁকা রাখলে ডিফল্ট ধন্যবাদ পেজ থাকবে। এখানে HTML নয়, সাধারণ লেখা দিন।')}</p>
                </div></details>
            </fieldset>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 bg-white p-4"><Button variant="outline" disabled={busy} onClick={onClose}>{t('Cancel', 'বাতিল')}</Button><Button variant="accent" isLoading={busy} onClick={save}>{t('Save settings', 'সেটিংস সংরক্ষণ')}</Button></div>
    </div></div>;
}
