import type { SizeGuideBlockProps } from '@/types/builder';
import { safeImageTextUrl } from './ImageTextBlock';

export function SizeGuideBlock({ props, isEditor = false }: { props: SizeGuideBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : 'var(--lc-primary, #16a34a)';
    const columns = Array.isArray(props.sizeChart?.columns) ? props.sizeChart.columns : [];
    const allRows = Array.isArray(props.sizeChart?.rows) ? props.sizeChart.rows : [];
    const rows = allRows.filter((row) => row && row.visible !== false && Array.isArray(row.cells) && (isEditor || (typeof row.cells[0] === 'string' && row.cells[0].trim() !== '')));
    const image = safeImageTextUrl(props.imageUrl, true);
    const guideImage = image ? <img data-lc-el="image" src={image} alt={props.altText || ''} className="my-5 h-auto max-w-full rounded-xl object-contain" loading="lazy" /> : null;
    const unit = props.sizeUnit === 'cm' ? 'cm' : props.sizeUnit === 'in' ? 'inch' : '';
    return (
        <section className="lc-block-root w-full">
            <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
                <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent }} className="mb-3 block h-1 w-12 rounded-full" />
                {props.title && <h2 data-lc-el="title" className="text-2xl font-bold text-slate-900">{props.title}</h2>}
                {props.instructions && <p data-lc-el="instructions" className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{props.instructions}</p>}
                {unit && <p data-lc-el="unit" className="mt-3 text-xs font-semibold text-slate-600">মাপের একক: {unit}</p>}
                {props.guideImagePosition === 'above' && guideImage}
                {columns.length > 0 && rows.length > 0 && (
                    <div className="mt-5 max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label={`${props.title || 'Size guide'} — scrollable size chart`}>
                        <table data-lc-el="table" aria-label={props.title || 'Size guide'} className="w-full border-collapse overflow-hidden rounded-2xl border border-slate-200 text-left text-sm shadow-xs" style={{ minWidth: `${Math.max(320, columns.length * 120)}px` }}>
                            <thead><tr>{columns.map((column, index) => <th key={column.id} scope="col" data-lc-el="header" className="border-b border-slate-300 bg-slate-100/80 px-3 py-3 text-left font-semibold text-slate-900 first:rounded-l-full last:rounded-r-full">{column.label?.trim() || `Column ${index + 1}`}</th>)}</tr></thead>
                            <tbody>{rows.map((row) => <tr key={row.id} data-lc-el="row" className="border-b border-slate-200">
                                {columns.map((column, index) => index === 0
                                    ? <th key={column.id} scope="row" data-lc-el="cell" className="whitespace-pre-line break-words px-3 py-3 text-left font-semibold text-slate-800">{row.cells[index]?.trim() ? row.cells[index] : isEditor ? <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">সাইজ লিখুন</span> : '—'}</th>
                                    : <td key={column.id} data-lc-el="cell" className="whitespace-pre-line break-words px-3 py-3 text-slate-700">{row.cells[index]?.trim() ? row.cells[index] : '—'}</td>)}
                            </tr>)}</tbody>
                        </table>
                    </div>
                )}
                {isEditor && rows.length === 0 && <p className="mt-4 text-sm text-slate-500">Content → Size chart থেকে সারি যোগ করুন।</p>}
                {props.guideImagePosition !== 'above' && guideImage}
            </div>
        </section>
    );
}
