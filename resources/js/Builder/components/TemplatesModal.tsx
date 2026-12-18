import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, LayoutTemplate, Plus, Replace, X } from 'lucide-react';
import { LANDING_PAGE_TEMPLATES, LANDING_PAGE_TEMPLATE_LABELS as templateLabels, type LandingPageTemplate } from '../templates/landingPageTemplates';
import type { Block, BlockDefinition, BlockType } from '@/types/builder';
import { safeContactEmail, safeContactPhone } from '../blocks/businessContactLinks';
import { safeGalleryImageUrl } from '../blocks/galleryImageUrl';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

const TemplateLivePreviewModal = lazy(() => import('./TemplateLivePreviewModal'));

const sectionLabels: Record<string, { bn: string; en: string }> = {
    Hero: { bn: 'হিরো', en: 'Hero' }, 'পণ্য': { bn: 'পণ্য', en: 'Product' }, 'ছবির গ্যালারি': { bn: 'ছবির গ্যালারি', en: 'Image gallery' },
    'পণ্যের বিস্তারিত': { bn: 'পণ্যের বিস্তারিত', en: 'Product details' }, 'তথ্য ও বৈশিষ্ট্য': { bn: 'তথ্য ও বৈশিষ্ট্য', en: 'Information and specifications' },
    'সাইজ গাইড': { bn: 'সাইজ গাইড', en: 'Size guide' }, 'ডেলিভারি ও পেমেন্ট': { bn: 'ডেলিভারি ও পেমেন্ট', en: 'Delivery and payment' },
    'ডেলিভারি ও রিটার্ন': { bn: 'ডেলিভারি ও রিটার্ন', en: 'Delivery and returns' }, Checkout: { bn: 'চেকআউট', en: 'Checkout' },
    'যোগাযোগ': { bn: 'যোগাযোগ', en: 'Contact' }, Footer: { bn: 'ফুটার', en: 'Footer' },
};

export interface TemplateProduct {
    id: number; title: string; primary_image?: { url?: string | null } | null; primaryImage?: { url?: string | null } | null;
    images?: Array<{ url?: string | null }>;
}

export interface TemplatesModalProps {
    isOpen: boolean;
    onClose: () => void;
    blockDefinitions: Record<BlockType, BlockDefinition>;
    defaultProductId: number;
    products?: TemplateProduct[];
    hasCanvasContent: boolean;
    operationError?: string | null;
    onApplyTemplate: (blocks: Block[], mode: 'replace' | 'append') => void;
}

export function TemplatesModal({
    isOpen,
    onClose,
    blockDefinitions,
    defaultProductId,
    products = [],
    hasCanvasContent,
    operationError,
    onApplyTemplate,
}: TemplatesModalProps) {
    const bn = useAdminLanguage() === 'bn';
    const [productId, setProductId] = useState('');
    const [businessName, setBusinessName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [useProductImage, setUseProductImage] = useState(true);
    const [setupError, setSetupError] = useState<'unsafeName' | 'phone' | 'email' | null>(null);
    const [previewTemplate, setPreviewTemplate] = useState<LandingPageTemplate | null>(null);
    const initialProductId = products.some(product => product.id === defaultProductId) ? String(defaultProductId) : '';
    const closeRef = useRef<HTMLButtonElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const previewOpenRef = useRef(false);
    previewOpenRef.current = Boolean(previewTemplate);

    useEffect(() => {
        if (!isOpen) return;
        setProductId(initialProductId);
        setBusinessName(''); setPhone(''); setEmail(''); setUseProductImage(true); setSetupError(null); setPreviewTemplate(null);
        closeRef.current?.focus();
    }, [isOpen, initialProductId]);

    useEffect(() => {
        if (!isOpen) return;
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { if (!previewOpenRef.current) onClose(); return; }
            if (event.key !== 'Tab' || !dialogRef.current || previewOpenRef.current) return;
            const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
            if (focusable.length === 0) return;
            const index = focusable.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); focusable[focusable.length - 1].focus(); }
            else if (!event.shiftKey && (index === -1 || index === focusable.length - 1)) { event.preventDefault(); focusable[0].focus(); }
        };
        document.addEventListener('keydown', handleKey);
        return () => { document.removeEventListener('keydown', handleKey); previous?.focus(); };
    }, [isOpen, onClose]);
    if (!isOpen) return null;

    const selectedProduct = products.find(product => String(product.id) === productId);
    const imageUrl = safeGalleryImageUrl(selectedProduct?.primary_image?.url || selectedProduct?.primaryImage?.url || selectedProduct?.images?.[0]?.url || '');
    const buildTemplateBlocks = (template: LandingPageTemplate) =>
        template.buildBlocks(blockDefinitions, {
            productId: template.usesSelectedProduct ? selectedProduct?.id || 0 : 0,
            productTitle: template.usesSelectedProduct ? selectedProduct?.title || '' : '',
            imageUrl: template.usesSelectedProduct && useProductImage ? imageUrl : '',
            businessName,
            phone,
            email,
        });
    const validateSetup = (template: LandingPageTemplate) => {
        if (/<\s*\/?\s*(?:script|iframe|object|embed|applet|meta|link|svg)\b|\bon[a-z]+\s*=|(?:javascript|vbscript)\s*:/i.test(`${businessName} ${template.usesSelectedProduct ? selectedProduct?.title || '' : ''}`)) { setSetupError('unsafeName'); return false; }
        if (phone.trim() && !safeContactPhone(phone)) { setSetupError('phone'); return false; }
        if (email.trim() && !safeContactEmail(email)) { setSetupError('email'); return false; }
        setSetupError(null);
        return true;
    };
    const handleApply = (template: LandingPageTemplate, mode: 'replace' | 'append') => {
        if (!validateSetup(template)) return;
        const blocks = buildTemplateBlocks(template);
        setPreviewTemplate(null);
        onApplyTemplate(blocks, mode);
    };
    const previewBlocks = previewTemplate ? buildTemplateBlocks(previewTemplate) : [];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="templates-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                ref={dialogRef}
                className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {operationError && <div role="alert" className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800">{operationError}</div>}
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                            <LayoutTemplate className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 id="templates-title" className="text-base font-extrabold text-slate-900">
                                {bn ? 'ব্যবসার জন্য তৈরি পেজ' : 'Ready-made business pages'}
                            </h2>
                            <p className="text-xs text-slate-500">
                                {bn ? 'টেমপ্লেটের লেখা, অফার ও শর্ত নিজের ব্যবসার তথ্য দিয়ে যাচাই করুন। পেজ সেটিংস অপরিবর্তিত থাকবে।' : 'Review the template text, offers and terms against your business information. Page settings stay unchanged.'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        ref={closeRef}
                        aria-label={bn ? 'টেমপ্লেট বন্ধ করুন' : 'Close templates'}
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="grid gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <label className="font-semibold text-slate-700">{bn ? 'পণ্য নির্বাচন (ঐচ্ছিক)' : 'Choose product (optional)'}
                        <select aria-label={bn ? 'টেমপ্লেটের পণ্য' : 'Template product'} value={productId} onChange={event => setProductId(event.target.value)} className="mt-1 w-full rounded-md border-slate-300 text-xs"><option value="">{bn ? 'এখন নয়' : 'Not now'}</option>{products.map(product => <option value={product.id} key={product.id}>{product.title}</option>)}</select>
                    </label>
                    <label className="font-semibold text-slate-700">{bn ? 'ব্যবসার নাম (ঐচ্ছিক)' : 'Business name (optional)'}<input aria-label={bn ? 'টেমপ্লেটের ব্যবসার নাম' : 'Template business name'} value={businessName} onChange={event => setBusinessName(event.target.value)} maxLength={120} className="mt-1 w-full rounded-md border-slate-300 text-xs" /></label>
                    <label className="font-semibold text-slate-700">{bn ? 'ফোন (ঐচ্ছিক)' : 'Phone (optional)'}<input aria-label={bn ? 'টেমপ্লেটের ফোন' : 'Template business phone'} value={phone} onChange={event => setPhone(event.target.value)} maxLength={32} className="mt-1 w-full rounded-md border-slate-300 text-xs" /></label>
                    <label className="font-semibold text-slate-700">{bn ? 'ইমেইল (ঐচ্ছিক)' : 'Email (optional)'}<input aria-label={bn ? 'টেমপ্লেটের ইমেইল' : 'Template business email'} value={email} onChange={event => setEmail(event.target.value)} maxLength={254} className="mt-1 w-full rounded-md border-slate-300 text-xs" /></label>
                    <label className="flex items-center gap-2 text-slate-700 sm:col-span-2 lg:col-span-4"><input type="checkbox" checked={useProductImage} onChange={event => setUseProductImage(event.target.checked)} disabled={!imageUrl} /> {bn ? 'নির্বাচিত পণ্যের ছবি হিরো, গ্যালারি ও বিবরণে ব্যবহার করুন।' : 'Use the selected product image in the hero, gallery and details.'} {!imageUrl && (bn ? 'পণ্য বা তার ছবি না থাকলে পরে যোগ করুন।' : 'If there is no product or image, add one later.')}</label>
                    <p className="text-slate-600 sm:col-span-2 lg:col-span-4">{bn ? 'পণ্য ও ছবি শুধু একক পণ্যের টেমপ্লেটে বসে; কালেকশন নিজস্ব পণ্য তালিকা ব্যবহার করে। ব্যবসার তথ্য যোগাযোগ ও ফুটারে কপি হবে—পরে আলাদাভাবে বদলাতে পারবেন। খালি তথ্য, শর্ত ও placeholder প্রকাশের আগে পূরণ করুন।' : 'Product and image apply only to single-product templates; collections use their own product list. Business details are copied to Contact and Footer and can be edited separately. Fill in missing details, terms and placeholders before publishing.'}</p>
                    {setupError && <p role="alert" className="text-rose-700 sm:col-span-2 lg:col-span-4">{setupError === 'unsafeName' ? (bn ? 'ব্যবসা ও পণ্যের নামে script বা event code ব্যবহার করা যাবে না।' : 'Business and product names cannot contain scripts or event code.') : setupError === 'phone' ? (bn ? 'সঠিক ফোন নম্বর দিন অথবা ঘরটি খালি রাখুন।' : 'Enter a valid phone number or leave it blank.') : (bn ? 'সঠিক ইমেইল দিন অথবা ঘরটি খালি রাখুন।' : 'Enter a valid email address or leave it blank.')}</p>}
                </div>
                {hasCanvasContent && <p className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900">{bn ? 'প্রতিস্থাপন করলে বর্তমান ব্লক বদলে যাবে; নিশ্চিত করতে বলা হবে। নিচে যোগ করলে আগের কাজ অক্ষত থাকবে।' : 'Replace changes the current blocks and asks for confirmation. Append adds below your existing work.'}</p>}
                <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-3">
                    {LANDING_PAGE_TEMPLATES.map((tpl) => (
                        <div
                            key={tpl.id}
                            className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-primary-300 hover:shadow-md"
                        >
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="inline-flex rounded-full bg-primary-50 px-2.5 py-0.5 text-[10px] font-bold text-primary-700">
                                    {bn ? tpl.badge : (templateLabels[tpl.id]?.enBadge ?? tpl.badge)}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-400">
                                    {tpl.sections.length} {bn ? 'টি ব্লক' : 'blocks'}
                                </span>
                            </div>

                            <h3 className="text-sm font-extrabold text-slate-900">{bn ? (templateLabels[tpl.id]?.bnName ?? tpl.name) : tpl.name}</h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                {bn ? tpl.description : (templateLabels[tpl.id]?.enDescription ?? tpl.description)}
                            </p>

                            <p className="mt-2 text-[11px] font-semibold text-primary-700">{bn ? tpl.bestFor : (templateLabels[tpl.id]?.enBestFor ?? tpl.bestFor)}</p>
                            <div className="mt-3 rounded-xl bg-slate-50 p-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    {bn ? 'যেসব সেকশন আছে' : 'Included Sections'}
                                </p>
                                <ul className="mt-1.5 space-y-1">
                                    {tpl.sections.map((sec) => (
                                        <li
                                            key={sec}
                                            className="flex items-center gap-1.5 text-[11px] text-slate-700"
                                        >
                                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                                            <span className="truncate">{sectionLabels[sec]?.[bn ? 'bn' : 'en'] ?? sec}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="mt-auto pt-4 flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={() => { if (validateSetup(tpl)) setPreviewTemplate(tpl); }}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
                                >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>{bn ? 'লাইভ প্রিভিউ দেখুন' : 'Live Preview'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleApply(tpl, 'replace')}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-primary-700 cursor-pointer"
                                >
                                    <Replace className="h-3.5 w-3.5" />
                                    <span>{hasCanvasContent ? (bn ? 'ক্যানভাস প্রতিস্থাপন করুন' : 'Replace Canvas') : (bn ? 'টেমপ্লেট ব্যবহার করুন' : 'Use Template')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleApply(tpl, 'append')}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>{hasCanvasContent ? (bn ? 'নিচে যোগ করুন' : 'Append Below') : (bn ? 'ক্যানভাসে যোগ করুন' : 'Add to Canvas')}</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                </div>
            </div>

            {previewTemplate && (
                <Suspense fallback={null}>
                    <TemplateLivePreviewModal
                        isOpen={Boolean(previewTemplate)}
                        onClose={() => setPreviewTemplate(null)}
                        title={bn ? (templateLabels[previewTemplate.id]?.bnName ?? previewTemplate.name) : previewTemplate.name}
                        badge={bn ? previewTemplate.badge : (templateLabels[previewTemplate.id]?.enBadge ?? previewTemplate.badge)}
                        subtitle={bn ? previewTemplate.description : (templateLabels[previewTemplate.id]?.enDescription ?? previewTemplate.description)}
                        blocks={previewBlocks}
                        products={products}
                        actions={[
                            {
                                label: hasCanvasContent ? (bn ? 'ক্যানভাস প্রতিস্থাপন' : 'Replace Canvas') : (bn ? 'টেমপ্লেট ব্যবহার করুন' : 'Use Template'),
                                variant: 'primary',
                                icon: 'replace',
                                onClick: () => handleApply(previewTemplate, 'replace'),
                            },
                            {
                                label: hasCanvasContent ? (bn ? 'নিচে যোগ করুন' : 'Append Below') : (bn ? 'ক্যানভাসে যোগ' : 'Add to Canvas'),
                                variant: 'secondary',
                                icon: 'append',
                                onClick: () => handleApply(previewTemplate, 'append'),
                            },
                        ]}
                    />
                </Suspense>
            )}
        </div>
    );
}
