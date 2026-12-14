import { useEffect, useState } from 'react';
import { ColorControl, SelectControl, SliderControl } from '../controls';
import { DEFAULT_GRADIENT, formatBackgroundGradient, parseBackgroundGradient, type BackgroundGradient } from './backgroundGradient';
import type { BlockStyles } from '@/types';

function GradientColor({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-slate-600">{label}</span>
            <div className="flex items-center gap-1 rounded border border-slate-300 p-1">
                <input type="text" aria-label={`${label} hex`} value={draft} maxLength={7}
                    onChange={(event) => {
                        const next = event.target.value;
                        setDraft(next);
                        if (/^#[\da-f]{6}$/i.test(next)) onChange(next);
                    }}
                    onBlur={() => setDraft(value)}
                    className="h-6 w-20 border-0 bg-transparent p-0 text-center font-mono text-[11px] outline-none" />
                <input type="color" aria-label={`${label} picker`} value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0" />
            </div>
        </div>
    );
}

export function BackgroundControls({ styles, onChange }: { styles: BlockStyles; onChange: (patch: Partial<BlockStyles>) => void }) {
    const raw = styles.background || '';
    const isGradient = /gradient\s*\(/i.test(raw);
    const gradient = parseBackgroundGradient(raw);
    const unsupported = isGradient && !gradient;
    const current = gradient || DEFAULT_GRADIENT;
    const setGradient = (patch: Partial<BackgroundGradient>) => onChange({
        background: formatBackgroundGradient({ ...current, ...patch }), backgroundColor: 'transparent',
    });
    const setSolid = (value: string) => onChange({ background: value, backgroundColor: value });
    const solidColor = styles.backgroundColor && styles.backgroundColor !== 'transparent'
        ? styles.backgroundColor : (/^#[\da-f]{3,8}$/i.test(raw) ? raw : '');

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600">Background Type</span>
                <div className="inline-flex overflow-hidden rounded border border-slate-300" role="group" aria-label="Background type">
                    <button type="button" aria-pressed={!isGradient} onClick={() => { if (isGradient) setSolid('#ffffff'); }}
                        className={`px-3 py-1.5 text-[11px] ${!isGradient ? 'bg-slate-200 font-semibold text-slate-900' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>Solid</button>
                    <button type="button" aria-pressed={isGradient} onClick={() => { if (!isGradient) setGradient({}); }}
                        className={`border-l border-slate-300 px-3 py-1.5 text-[11px] ${isGradient ? 'bg-slate-200 font-semibold text-slate-900' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>Gradient</button>
                </div>
            </div>
            {!isGradient ? (
                <ColorControl label="Background Color" value={solidColor} fallback="#ffffff" onChange={setSolid} />
            ) : unsupported ? (
                <div className="space-y-2 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                    <p>This custom gradient is preserved. Replace it only if you want to edit it here.</p>
                    <button type="button" onClick={() => setGradient({})} className="rounded border border-amber-300 bg-white px-2 py-1 font-semibold">Replace with editable gradient</button>
                </div>
            ) : (
                <>
                    <details className="text-[11px] text-slate-600">
                        <summary className="cursor-pointer font-medium">Gradient presets</summary>
                        <div className="mt-2 grid grid-cols-2 gap-1">
                            {[
                                ['Slate Dark', '#1e293b', '#0f172a'],
                                ['Emerald', '#065f46', '#022c22'],
                                ['Sunset', '#fff1f2', '#fef3c7'],
                                ['Cool Ice', '#f0fdfa', '#e0f2fe'],
                                ['Midnight', '#1e1b4b', '#0f172a'],
                            ].map(([name, firstColor, secondColor]) => (
                                <button key={name} type="button" onClick={() => setGradient({ type: 'linear', angle: 135, firstColor, secondColor, firstPosition: 0, secondPosition: 100 })}
                                    className="rounded border border-slate-200 px-2 py-1 text-left hover:bg-slate-50">{name}</button>
                            ))}
                        </div>
                    </details>
                    <div className="h-9 rounded border border-slate-200" style={{ background: raw }} aria-label="Gradient preview" />
                    <GradientColor label="Color" value={current.firstColor} onChange={(value) => setGradient({ firstColor: value })} />
                    <SliderControl label="Location" value={`${current.firstPosition}%`} min={0} max={100} unit="%" onChange={(value) => setGradient({ firstPosition: parseFloat(value) })} />
                    <GradientColor label="Second Color" value={current.secondColor} onChange={(value) => setGradient({ secondColor: value })} />
                    <SliderControl label="Second Location" value={`${current.secondPosition}%`} min={0} max={100} unit="%" onChange={(value) => setGradient({ secondPosition: parseFloat(value) })} />
                    <SelectControl label="Type" value={current.type} options={[{ label: 'Linear', value: 'linear' }, { label: 'Radial', value: 'radial' }]}
                        onChange={(value) => setGradient({ type: value === 'radial' ? 'radial' : 'linear' })} />
                    {current.type === 'linear' && <SliderControl label="Angle" value={`${current.angle}deg`} min={0} max={360} unit="deg" onChange={(value) => setGradient({ angle: parseFloat(value) })} />}
                </>
            )}
        </div>
    );
}
