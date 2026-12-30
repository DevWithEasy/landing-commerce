import type { ProductSpecificationsBlockProps } from '@/types/builder';

const layoutCss = `
.lc-specifications-root { container-type: inline-size; }
.lc-specifications-cards { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
@container (min-width: 640px) {
 .lc-specifications-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
}`;

export function ProductSpecificationsBlock({ props, isEditor = false }: { props: ProductSpecificationsBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : 'var(--lc-primary, #16a34a)';
    const rows = (Array.isArray(props.specRows) ? props.specRows : []).filter((row) =>
        row && row.visible !== false && (isEditor || (typeof row.label === 'string' && row.label.trim() !== '' && typeof row.value === 'string' && row.value.trim() !== ''))
    );
    const cards = props.specLayout === 'cards';
    const rowLabel = (label: string) => label?.trim() || (isEditor ? 'নাম লিখুন' : '');
    const rowValue = (value: string) => value?.trim() ? value : (isEditor ? <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs text-slate-500">মান লিখুন — খালি সারি প্রকাশিত পেজে দেখাবে না।</span> : '');
    return (
        <section className="lc-block-root lc-specifications-root w-full">
            <style>{layoutCss}</style>
            <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
                <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent }} className="mb-3 block h-1 w-12 rounded-full" />
                {props.title && <h2 data-lc-el="title" className="text-2xl font-bold text-slate-900">{props.title}</h2>}
                {props.description && <p data-lc-inline="description" data-lc-el="description" className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{props.description}</p>}
                {rows.length > 0 && (cards ? (
                    <dl className="lc-specifications-cards mt-6">
                        {rows.map((row) => <div key={row.id} data-lc-el="row" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
                            <dt data-lc-el="label" className="break-words text-sm font-semibold text-slate-700">{rowLabel(row.label)}</dt>
                            <dd data-lc-el="value" className="mt-1 whitespace-pre-line break-words text-sm text-slate-900">{rowValue(row.value)}</dd>
                        </div>)}
                    </dl>
                ) : (
                    <div className="mt-6 w-full overflow-x-auto">
                        <table aria-label={props.title || 'Product specifications'} className="w-full table-fixed border-collapse overflow-hidden rounded-2xl border border-slate-200 text-left text-sm shadow-xs">
                            <tbody>{rows.map((row) => <tr key={row.id} data-lc-el="row" className="border-b border-slate-200 last:border-b-0 odd:bg-white even:bg-slate-50/70">
                                <th scope="row" data-lc-el="label" className="w-2/5 break-words px-3 py-3 align-top font-semibold text-slate-700">{rowLabel(row.label)}</th>
                                <td data-lc-el="value" className="whitespace-pre-line break-words px-3 py-3 align-top text-slate-900">{rowValue(row.value)}</td>
                            </tr>)}</tbody>
                        </table>
                    </div>
                ))}
                {isEditor && rows.length === 0 && <p className="mt-4 text-sm text-slate-500">তথ্য যোগ করতে Content → Specifications খুলুন।</p>}
            </div>
        </section>
    );
}
