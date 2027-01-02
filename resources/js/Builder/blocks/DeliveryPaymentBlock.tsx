import type { ReactNode } from 'react';
import type { DeliveryPaymentBlockProps } from '@/types/builder';

const layoutCss = `
.lc-delivery-payment-root { container-type: inline-size; }
.lc-delivery-payment-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
@container (min-width: 640px) {
 .lc-delivery-payment-items.lc-delivery-payment-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
}`;

function renderDeliveryIcon(icon: string | undefined): ReactNode {
    switch (icon) {
        case 'truck':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" /></svg>;
        case 'shield-check':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>;
        case 'credit-card':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h.01M11 15h2m-8 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
        case 'package':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>;
        case 'map-pin':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
        case 'banknote':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0H7m10 0a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6a2 2 0 012-2m10 0V5m0 4H7m10 4h.01M7 13h.01" /></svg>;
        case 'clock':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
        case 'check-circle':
            return <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
        default:
            return null;
    }
}

export function DeliveryPaymentBlock({ props, isEditor = false }: { props: DeliveryPaymentBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : 'var(--lc-primary, #16a34a)';
    const items = (Array.isArray(props.items) ? props.items : []).filter((item) =>
        item && item.visible !== false && (isEditor || (typeof item.description === 'string' && item.description.trim() !== ''))
    );
    const cards = props.displayLayout !== 'list';
    return (
        <section className="lc-block-root lc-delivery-payment-root w-full">
            <style>{layoutCss}</style>
            <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
                {props.title && <h2 data-lc-el="title" className="mb-6 text-2xl font-bold text-slate-900">{props.title}</h2>}
                <div className={`lc-delivery-payment-items ${cards ? 'lc-delivery-payment-cards' : 'lc-delivery-payment-list'}`}>
                    {items.map((item) => (
                        <div key={item.id} data-lc-el="item" className={cards ? 'rounded-2xl border border-slate-200 bg-white p-5' : 'border-b border-slate-200 py-4'}>
                            <div className="flex items-start gap-3">
                                <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent, color: '#ffffff' }} className={item.icon && item.icon !== 'none' ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs' : 'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full'}>{item.icon && item.icon !== 'none' ? renderDeliveryIcon(item.icon) : null}</span>
                                <div className="min-w-0">
                                    {item.title && <h3 data-lc-inline={`items:${item.id}:title`} data-lc-el="item-title" className="font-semibold text-slate-900">{item.title}</h3>}
                                    <p data-lc-el="description" className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{item.description || (isEditor ? <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-500">তথ্য লিখুন — খালি থাকলে প্রকাশিত পেজে দেখাবে না।</span> : '')}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {isEditor && items.length === 0 && <p><span className="inline-flex items-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-500">তথ্য যোগ করতে Content → Information খুলুন।</span></p>}
            </div>
        </section>
    );
}
