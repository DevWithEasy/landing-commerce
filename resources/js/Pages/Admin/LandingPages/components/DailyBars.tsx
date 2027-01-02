import { useState } from 'react';

export interface DailyBar {
    date: string;
    label: string;
    value: number;
}

interface DailyBarsProps {
    title: string;
    bars: DailyBar[];
    format: (value: number) => string;
    unit: string;
}

/** Smallest round axis top that fits the data: 1, 2 or 5 times a power of ten, and never a fraction of a visitor. */
export function axisTop(max: number): number {
    if (max <= 2) return 2;
    const power = 10 ** Math.floor(Math.log10(max));
    return [1, 2, 4, 5, 10].map((step) => step * power).find((top) => top >= max && top % 2 === 0) ?? 10 * power;
}

/** Daily columns for one measure. Each full-height slot is the hover and focus target; the page also has a table. */
export function DailyBars({ title, bars, format, unit }: DailyBarsProps) {
    const [active, setActive] = useState<number | null>(null);
    const top = axisTop(Math.max(0, ...bars.map((bar) => bar.value)));
    const shown = active === null ? null : bars[active];
    const labelEvery = Math.max(1, Math.ceil(bars.length / 6));

    return (
        <figure className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <figcaption className="flex min-h-6 items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-gray-900">{title}</span>
                <span className="text-xs text-gray-600" aria-live="polite">
                    {shown && <><strong className="font-semibold text-gray-900">{format(shown.value)}</strong> {unit} · {shown.label}</>}
                </span>
            </figcaption>
            <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
                <div className="flex h-40 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-gray-500" aria-hidden="true">
                    <span>{format(top)}</span><span>{format(top / 2)}</span><span>{format(0)}</span>
                </div>
                <div className="relative h-40" onMouseLeave={() => setActive(null)}>
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
                        <span className="border-t border-gray-100" /><span className="border-t border-gray-100" /><span className="border-t border-gray-300" />
                    </div>
                    <div className="relative flex h-full items-end" role="list" aria-label={title}>
                        {bars.map((bar, index) => (
                            <div
                                key={bar.date}
                                role="listitem"
                                tabIndex={0}
                                aria-label={`${bar.label}: ${format(bar.value)} ${unit}`}
                                onMouseEnter={() => setActive(index)}
                                onFocus={() => setActive(index)}
                                onBlur={() => setActive(null)}
                                className="flex h-full min-w-0 flex-1 items-end justify-center px-px outline-none focus-visible:bg-gray-100"
                            >
                                <span
                                    className="block w-full max-w-6 rounded-t bg-[#257de0]"
                                    style={{ height: `${(bar.value / top) * 100}%`, minHeight: bar.value > 0 ? 2 : 0, opacity: active === null || active === index ? 1 : 0.55 }}
                                />
                            </div>
                        ))}
                    </div>
                </div>
                <span />
                <div className="mt-1.5 flex text-[11px] text-gray-500" aria-hidden="true">
                    {bars.map((bar, index) => (
                        <span key={bar.date} className="relative h-4 min-w-0 flex-1">
                            {index % labelEvery === 0 && <span className="absolute left-0 whitespace-nowrap">{bar.label}</span>}
                        </span>
                    ))}
                </div>
            </div>
        </figure>
    );
}
