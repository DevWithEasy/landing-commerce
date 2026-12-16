import type { SizeGuideColumn, SizeGuideRow } from '@/types/builder';

export type SizeGuideChart = { columns: SizeGuideColumn[]; rows: SizeGuideRow[] };

// A column operation updates its corresponding cells in the same history entry.
export function moveSizeColumn(chart: SizeGuideChart, index: number, delta: number): SizeGuideChart {
    const target = index + delta;
    if (index < 0 || index >= chart.columns.length || target < 0 || target >= chart.columns.length) return chart;
    const swap = <T,>(items: T[]): T[] => {
        const next = [...items];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
    };
    return { columns: swap(chart.columns), rows: chart.rows.map(row => ({ ...row, cells: swap(row.cells) })) };
}

export function removeSizeColumn(chart: SizeGuideChart, index: number): SizeGuideChart {
    if (chart.columns.length <= 1 || index < 0 || index >= chart.columns.length) return chart;
    return { columns: chart.columns.filter((_, i) => i !== index), rows: chart.rows.map(row => ({ ...row, cells: row.cells.filter((_, i) => i !== index) })) };
}

export function addSizeColumn(chart: SizeGuideChart, id: string): SizeGuideChart {
    if (chart.columns.length >= 8) return chart;
    return { columns: [...chart.columns, { id, label: '' }], rows: chart.rows.map(row => ({ ...row, cells: [...row.cells, ''] })) };
}
