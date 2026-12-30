import type { DeliveryReturnPolicyBlockProps } from '@/types/builder';
import { safeFooterLink } from './footerLinks';

const POLICY_PICTOGRAMS = [
    <path key="truck" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" />,
    <path key="return" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />,
    <path key="shield" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />,
    <path key="file" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
];

const css = `.lc-policy-root{container-type:inline-size}.lc-policy-items{display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}@container (min-width:640px){.lc-policy-items.lc-policy-full{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

export function DeliveryReturnPolicyBlock({ props, isEditor = false }: { props: DeliveryReturnPolicyBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : 'var(--lc-primary, #16a34a)';
    const full = props.policyLayout !== 'compact';
    const candidates = [
        { id: 'delivery', title: props.deliveryTitle, text: props.deliveryText, url: props.deliveryLink, label: props.deliveryLinkLabel, visible: props.showDelivery },
        { id: 'return', title: props.returnTitle, text: props.returnText, url: props.returnLink, label: props.returnLinkLabel, visible: props.showReturn },
    ];
    const items = candidates.filter(item => item.visible !== false && ((typeof item.text === 'string' && item.text.trim()) || safeFooterLink(item.url)));
    return <section className="lc-block-root lc-policy-root w-full">
        <style>{css}</style>
        <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
            {props.title && <h2 data-lc-el="title" className="mb-6 text-2xl font-bold text-slate-900">{props.title}</h2>}
            {items.length > 0 && <div className={`lc-policy-items ${full ? 'lc-policy-full' : 'lc-policy-compact'}`}>
                {items.map((item, index) => {
                    const url = safeFooterLink(item.url); const label = item.label?.trim() || 'বিস্তারিত দেখুন';
                    const accessibleLabel = item.title?.trim() ? `${item.title}: ${label}` : label;
                    return <article key={item.id} data-lc-el="item" className={full ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5' : 'min-w-0 border-b border-slate-200 py-3'}>
                        <div className="flex items-start gap-3">
                            <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent, color: '#ffffff' }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">{POLICY_PICTOGRAMS[(typeof index === 'number' ? index : 0) % POLICY_PICTOGRAMS.length]}</svg></span>
                            <div className="min-w-0">
                                {item.title && <h3 data-lc-el="item-title" className="break-words font-semibold text-slate-900">{item.title}</h3>}
                                {item.text?.trim() && <p data-lc-el="description" className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{item.text}</p>}
                                {url && <a data-lc-el="link" href={url} aria-label={accessibleLabel} onClick={isEditor ? event => event.preventDefault() : undefined} className="mt-2 inline-block break-words text-sm font-semibold text-slate-800 underline underline-offset-2">{label}</a>}
                            </div>
                        </div>
                    </article>;
                })}
            </div>}
            {isEditor && items.length === 0 && (
                <div className="space-y-3">
                    <div className={`lc-policy-items ${full ? 'lc-policy-full' : 'lc-policy-compact'}`}>
                        {[
                            { id: 'preview-del', title: props.deliveryTitle || 'ডেলিভারি নীতি', hint: 'Content → Delivery policy থেকে আপনার প্রকৃত ডেলিভারির সময় ও চার্জ লিখুন।', icon: 0 },
                            { id: 'preview-ret', title: props.returnTitle || 'রিটার্ন নীতি', hint: 'Content → Return policy থেকে আপনার প্রকৃত রিটার্ন ও এক্সচেঞ্জ শর্ত লিখুন।', icon: 1 },
                        ].map((sample) => (
                            <div key={sample.id} className={full ? 'min-w-0 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5' : 'min-w-0 border-b border-dashed border-slate-300 py-3'}>
                                <div className="flex items-start gap-3">
                                    <span aria-hidden="true" style={{ backgroundColor: accent, color: '#ffffff' }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl opacity-75">
                                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">{POLICY_PICTOGRAMS[sample.icon]}</svg>
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="font-semibold text-slate-800">{sample.title}</h3>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{sample.hint}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    </section>;
}
