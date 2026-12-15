import type { DeliveryReturnPolicyBlockProps } from '@/types/builder';
import { safeFooterLink } from './footerLinks';

const css = `.lc-policy-root{container-type:inline-size}.lc-policy-items{display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}@container (min-width:640px){.lc-policy-items.lc-policy-full{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

export function DeliveryReturnPolicyBlock({ props, isEditor = false }: { props: DeliveryReturnPolicyBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : '#16a34a';
    const full = props.policyLayout !== 'compact';
    const candidates = [
        { id: 'delivery', title: props.deliveryTitle, text: props.deliveryText, url: props.deliveryLink, label: props.deliveryLinkLabel, visible: props.showDelivery },
        { id: 'return', title: props.returnTitle, text: props.returnText, url: props.returnLink, label: props.returnLinkLabel, visible: props.showReturn },
    ];
    const items = candidates.filter(item => item.visible !== false && ((typeof item.text === 'string' && item.text.trim()) || safeFooterLink(item.url)));
    return <section className="lc-block-root lc-policy-root w-full">
        <style>{css}</style>
        <div className="mx-auto max-w-7xl px-4 py-8">
            {props.title && <h2 data-lc-el="title" className="mb-6 text-2xl font-bold text-slate-900">{props.title}</h2>}
            {items.length > 0 && <div className={`lc-policy-items ${full ? 'lc-policy-full' : 'lc-policy-compact'}`}>
                {items.map(item => {
                    const url = safeFooterLink(item.url); const label = item.label?.trim() || 'বিস্তারিত দেখুন';
                    const accessibleLabel = item.title?.trim() ? `${item.title}: ${label}` : label;
                    return <article key={item.id} data-lc-el="item" className={full ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5' : 'min-w-0 border-b border-slate-200 py-3'}>
                        <div className="flex items-start gap-3">
                            <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent }} className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" />
                            <div className="min-w-0">
                                {item.title && <h3 data-lc-el="item-title" className="break-words font-semibold text-slate-900">{item.title}</h3>}
                                {item.text?.trim() && <p data-lc-el="description" className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{item.text}</p>}
                                {url && <a data-lc-el="link" href={url} aria-label={accessibleLabel} onClick={isEditor ? event => event.preventDefault() : undefined} className="mt-2 inline-block break-words text-sm font-semibold text-slate-800 underline underline-offset-2">{label}</a>}
                            </div>
                        </div>
                    </article>;
                })}
            </div>}
            {isEditor && items.length === 0 && <p className="text-sm text-slate-500">Content থেকে আপনার প্রকৃত শর্ত অথবা policy link যোগ করুন।</p>}
        </div>
    </section>;
}
