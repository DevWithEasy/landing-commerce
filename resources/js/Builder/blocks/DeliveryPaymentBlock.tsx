import type { DeliveryPaymentBlockProps } from '@/types/builder';

const layoutCss = `
.lc-delivery-payment-root { container-type: inline-size; }
.lc-delivery-payment-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
@container (min-width: 640px) {
 .lc-delivery-payment-items.lc-delivery-payment-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
}`;

export function DeliveryPaymentBlock({ props, isEditor = false }: { props: DeliveryPaymentBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : '#16a34a';
    const items = (Array.isArray(props.items) ? props.items : []).filter((item) =>
        item && item.visible !== false && (isEditor || (typeof item.description === 'string' && item.description.trim() !== ''))
    );
    const cards = props.displayLayout !== 'list';
    return (
        <section className="lc-block-root lc-delivery-payment-root w-full">
            <style>{layoutCss}</style>
            <div className="mx-auto max-w-7xl px-4 py-8">
                {props.title && <h2 data-lc-el="title" className="mb-6 text-2xl font-bold text-slate-900">{props.title}</h2>}
                <div className={`lc-delivery-payment-items ${cards ? 'lc-delivery-payment-cards' : 'lc-delivery-payment-list'}`}>
                    {items.map((item) => (
                        <div key={item.id} data-lc-el="item" className={cards ? 'rounded-2xl border border-slate-200 bg-white p-5' : 'border-b border-slate-200 py-4'}>
                            <div className="flex items-start gap-3">
                                <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent }} className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" />
                                <div className="min-w-0">
                                    {item.title && <h3 data-lc-el="item-title" className="font-semibold text-slate-900">{item.title}</h3>}
                                    <p data-lc-el="description" className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{item.description || (isEditor ? 'তথ্য লিখুন — খালি থাকলে প্রকাশিত পেজে দেখাবে না।' : '')}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {isEditor && items.length === 0 && <p className="text-sm text-slate-500">তথ্য যোগ করতে Content → Information খুলুন।</p>}
            </div>
        </section>
    );
}
