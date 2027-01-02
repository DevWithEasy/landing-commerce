import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { styleLabel } from './styleLabels';
import { useEffect, useState } from 'react';
import { ColorControl, SelectControl, SliderControl } from '../controls';
import { MediaField } from '../MediaPickerModal';
import { DEFAULT_GRADIENT, formatBackgroundGradient, parseBackgroundGradient, type BackgroundGradient } from './backgroundGradient';
import type { BlockStyles } from '@/types';

function GradientColor({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-slate-600">{label}</span>
            <div className="flex items-center gap-1 rounded border border-slate-300 p-1">
                <input type="text" aria-label={bn ? `${label} হেক্স` : `${label} hex`} value={draft} maxLength={7}
                    onChange={(event) => {
                        const next = event.target.value;
                        setDraft(next);
                        if (/^#[\da-f]{6}$/i.test(next)) onChange(next);
                    }}
                    onBlur={() => setDraft(value)}
                    className="h-6 w-20 border-0 bg-transparent p-0 text-center font-mono text-[11px] outline-none" />
                <input type="color" aria-label={bn ? `${label} নির্বাচন` : `${label} picker`} value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0" />
            </div>
        </div>
    );
}

export function BackgroundControls({ styles, onChange }: { styles: BlockStyles; onChange: (patch: Partial<BlockStyles>) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const t = (text: string) => styleLabel(text, bn);
    const raw = styles.background || '';
    const isGradient = /gradient\s*\(/i.test(raw);
    const hasImage = Boolean((styles.backgroundImageUrl || '').trim());
    const [modeOverride, setModeOverride] = useState<'solid' | 'gradient' | 'image' | null>(null);
    const mode: 'solid' | 'gradient' | 'image' = modeOverride ?? (hasImage ? 'image' : isGradient ? 'gradient' : 'solid');

    const gradient = parseBackgroundGradient(raw);
    const unsupported = isGradient && !gradient;
    const current = gradient || DEFAULT_GRADIENT;
    const setGradient = (patch: Partial<BackgroundGradient>) => onChange({
        background: formatBackgroundGradient({ ...current, ...patch }),
        backgroundColor: 'transparent',
        ...(hasImage ? { backgroundImageUrl: '', backgroundOverlayColor: '', backgroundOverlayOpacity: '' } : {}),
    });
    const setSolid = (value: string) => onChange({
        background: value,
        backgroundColor: value,
        ...(hasImage ? { backgroundImageUrl: '', backgroundOverlayColor: '', backgroundOverlayOpacity: '' } : {}),
    });
    const solidColor = styles.backgroundColor && styles.backgroundColor !== 'transparent'
        ? styles.backgroundColor : (/^#[\da-f]{3,8}$/i.test(raw) ? raw : '');
    const tabCls = (active: boolean) => `px-2.5 py-1.5 text-[11px] transition ${active ? 'bg-slate-200 font-semibold text-slate-900' : 'bg-white text-slate-600 hover:bg-slate-50'}`;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600">{t('Background Type')}</span>
                <div className="inline-flex overflow-hidden rounded border border-slate-300" role="group" aria-label={t('Background type')}>
                    <button
                        type="button"
                        aria-pressed={mode === 'solid'}
                        onClick={() => {
                            setModeOverride('solid');
                            if (isGradient || hasImage) setSolid(solidColor || '#ffffff');
                        }}
                        className={tabCls(mode === 'solid')}
                    >
                        {t('Solid')}
                    </button>
                    <button
                        type="button"
                        aria-pressed={mode === 'gradient'}
                        onClick={() => {
                            setModeOverride('gradient');
                            if (!isGradient || hasImage) setGradient({});
                        }}
                        className={`border-l border-slate-300 ${tabCls(mode === 'gradient')}`}
                    >
                        {t('Gradient')}
                    </button>
                    <button
                        type="button"
                        aria-pressed={mode === 'image'}
                        onClick={() => setModeOverride('image')}
                        className={`border-l border-slate-300 ${tabCls(mode === 'image')}`}
                    >
                        {bn ? 'ছবি' : 'Image'}
                    </button>
                </div>
            </div>
            {mode === 'solid' && (
                <ColorControl label={t('Background Color')} value={solidColor} fallback="#ffffff" onChange={setSolid} />
            )}
            {mode === 'image' && (
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                    <MediaField
                        label={bn ? 'ব্যাকগ্রাউন্ড ছবি' : 'Background Image'}
                        value={styles.backgroundImageUrl || ''}
                        onChange={(value) => onChange({
                            backgroundImageUrl: value,
                            backgroundSize: styles.backgroundSize || 'cover',
                            backgroundPosition: styles.backgroundPosition || 'center center',
                            backgroundRepeat: styles.backgroundRepeat || 'no-repeat',
                        })}
                        placeholder="https://example.com/banner.jpg"
                        compact
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                        <SelectControl
                            label={bn ? 'ছবির আকার' : 'Image Size'}
                            value={styles.backgroundSize || 'cover'}
                            options={[
                                { label: 'Cover', value: 'cover' },
                                { label: 'Contain', value: 'contain' },
                                { label: 'Auto', value: 'auto' },
                            ]}
                            onChange={(value) => onChange({ backgroundSize: value })}
                        />
                        <SelectControl
                            label={bn ? 'অবস্থান' : 'Position'}
                            value={styles.backgroundPosition || 'center center'}
                            options={[
                                { label: 'Center', value: 'center center' },
                                { label: 'Top', value: 'center top' },
                                { label: 'Bottom', value: 'center bottom' },
                                { label: 'Left', value: 'left center' },
                                { label: 'Right', value: 'right center' },
                            ]}
                            onChange={(value) => onChange({ backgroundPosition: value })}
                        />
                    </div>
                    <SelectControl
                        label={bn ? 'রিপিট' : 'Repeat'}
                        value={styles.backgroundRepeat || 'no-repeat'}
                        options={[
                            { label: 'No Repeat', value: 'no-repeat' },
                            { label: 'Repeat', value: 'repeat' },
                            { label: 'Repeat X', value: 'repeat-x' },
                        ]}
                        onChange={(value) => onChange({ backgroundRepeat: value })}
                    />
                    <ColorControl
                        label={bn ? 'ওভারলে রং' : 'Overlay Tint'}
                        value={styles.backgroundOverlayColor || ''}
                        fallback="#0f172a"
                        presets={['#0f172a', '#000000', '#ffffff', '#059669', '#1e293b']}
                        onChange={(value) => onChange({
                            backgroundOverlayColor: value,
                            ...(value && !styles.backgroundOverlayOpacity ? { backgroundOverlayOpacity: '0.45' } : {}),
                        })}
                    />
                    {styles.backgroundOverlayColor && (
                        <SliderControl
                            label={bn ? 'ওভারলে গাঢ়ত্ব' : 'Overlay Opacity'}
                            value={styles.backgroundOverlayOpacity || '0.45'}
                            unit={null}
                            min={0}
                            max={1}
                            step={0.05}
                            placeholder="0.45"
                            onChange={(value) => onChange({ backgroundOverlayOpacity: value })}
                        />
                    )}
                    {hasImage && (
                        <button
                            type="button"
                            onClick={() => {
                                setModeOverride('solid');
                                onChange({
                                    backgroundImageUrl: '',
                                    backgroundOverlayColor: '',
                                    backgroundOverlayOpacity: '',
                                });
                            }}
                            className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                            {bn ? 'ব্যাকগ্রাউন্ড ছবি সরান' : 'Remove background image'}
                        </button>
                    )}
                </div>
            )}
            {mode === 'gradient' && (unsupported ? (
                <div className="space-y-2 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                    <p>{t('This custom gradient is preserved. Replace it only if you want to edit it here.')}</p>
                    <button type="button" onClick={() => setGradient({})} className="rounded border border-amber-300 bg-white px-2 py-1 font-semibold">{t('Replace with editable gradient')}</button>
                </div>
            ) : (
                <>
                    <details className="text-[11px] text-slate-600">
                        <summary className="cursor-pointer font-medium">{t('Gradient presets')}</summary>
                        <div className="mt-2 grid grid-cols-2 gap-1">
                            {[
                                ['Slate Dark', '#1e293b', '#0f172a'],
                                ['Emerald', '#065f46', '#022c22'],
                                ['Sunset', '#fff1f2', '#fef3c7'],
                                ['Cool Ice', '#f0fdfa', '#e0f2fe'],
                                ['Midnight', '#1e1b4b', '#0f172a'],
                            ].map(([name, firstColor, secondColor]) => (
                                <button key={name} type="button" onClick={() => setGradient({ type: 'linear', angle: 135, firstColor, secondColor, firstPosition: 0, secondPosition: 100 })}
                                    className="rounded border border-slate-200 px-2 py-1 text-left hover:bg-slate-50">{t(name)}</button>
                            ))}
                        </div>
                    </details>
                    <div className="h-9 rounded border border-slate-200" style={{ background: raw }} aria-label={t('Gradient preview')} />
                    <GradientColor label={t('Color')} value={current.firstColor} onChange={(value) => setGradient({ firstColor: value })} />
                    <SliderControl label={t('Location')} value={`${current.firstPosition}%`} min={0} max={100} unit="%" onChange={(value) => setGradient({ firstPosition: parseFloat(value) })} />
                    <GradientColor label={t('Second Color')} value={current.secondColor} onChange={(value) => setGradient({ secondColor: value })} />
                    <SliderControl label={t('Second Location')} value={`${current.secondPosition}%`} min={0} max={100} unit="%" onChange={(value) => setGradient({ secondPosition: parseFloat(value) })} />
                    <SelectControl label={t('Type')} value={current.type} options={[{ label: t('Linear'), value: 'linear' }, { label: t('Radial'), value: 'radial' }]}
                        onChange={(value) => setGradient({ type: value === 'radial' ? 'radial' : 'linear' })} />
                    {current.type === 'linear' && <SliderControl label={t('Angle')} value={`${current.angle}deg`} min={0} max={360} unit="deg" onChange={(value) => setGradient({ angle: parseFloat(value) })} />}
                </>
            ))}
        </div>
    );
}
