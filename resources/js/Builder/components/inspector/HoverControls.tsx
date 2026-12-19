import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import type { BlockStyles } from '@/types';
import { RotateCcw, Sparkles } from 'lucide-react';
import { ColorControl, ControlSection, SelectControl, TextControl } from '../controls';
import { styleLabel } from './styleLabels';

export const SHADOW_PRESETS = [
    { id: 'none', label: 'None', val: 'none' },
    {
        id: 'sm',
        label: 'Soft',
        val: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    },
    {
        id: 'md',
        label: 'Card',
        val: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    },
    {
        id: 'lg',
        label: 'Float',
        val: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    },
    {
        id: 'xl',
        label: 'Deep',
        val: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    },
    {
        id: 'emerald',
        label: 'Glow',
        val: '0 10px 25px -5px rgba(16, 185, 129, 0.3)',
    },
] as const;

const HOVER_TRANSFORM_PRESETS = [
    { id: 'none', label: 'None', val: '' },
    { id: 'lift', label: 'Lift -4px', val: 'translateY(-4px)' },
    { id: 'zoom-sm', label: 'Scale 1.02', val: 'scale(1.02)' },
    { id: 'zoom-md', label: 'Scale 1.05', val: 'scale(1.05)' },
] as const;

export function hasAnyHoverStyle(styles: Partial<BlockStyles> | undefined): boolean {
    if (!styles) return false;
    return Boolean(
        styles.hoverBackgroundColor
            || styles.hoverColor
            || styles.hoverBorderColor
            || styles.hoverBoxShadow
            || styles.hoverTransform
            || styles.transitionDuration
    );
}

export function StyleStateTabs({
    state,
    hasHover,
    onChange,
}: {
    state: 'normal' | 'hover';
    hasHover: boolean;
    onChange: (next: 'normal' | 'hover') => void;
}) {
    const bn = useAdminLanguage() === 'bn';

    return (
        <div
            role="group"
            aria-label={bn ? 'স্টাইলের অবস্থা' : 'Style state'}
            className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
            <button
                type="button"
                aria-pressed={state === 'normal'}
                onClick={() => onChange('normal')}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold transition ${
                    state === 'normal'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                }`}
            >
                {bn ? 'স্বাভাবিক (Normal)' : 'Normal'}
            </button>
            <button
                type="button"
                aria-pressed={state === 'hover'}
                onClick={() => onChange('hover')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition ${
                    state === 'hover'
                        ? 'bg-white text-primary-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                }`}
            >
                <span>{bn ? 'হোভার (Hover)' : 'Hover'}</span>
                {hasHover && (
                    <span
                        className="h-1.5 w-1.5 rounded-full bg-primary-600"
                        title={bn ? 'হোভার স্টাইল সক্রিয়' : 'Hover styles active'}
                    />
                )}
            </button>
        </div>
    );
}

export function HoverStateFields({
    styles,
    themePrimaryColor,
    onChange,
    onClearHover,
}: {
    styles: Partial<BlockStyles>;
    themePrimaryColor?: string | null;
    onChange: (patch: Partial<BlockStyles>) => void;
    onClearHover: () => void;
}) {
    const bn = useAdminLanguage() === 'bn';
    const t = (text: string) => styleLabel(text, bn);
    const hasHover = hasAnyHoverStyle(styles);
    const colorPresets = themePrimaryColor
        ? [themePrimaryColor, '#0f172a', '#ffffff', '#f8fafc', '#16a34a', '#e11d48']
        : undefined;

    return (
        <ControlSection
            title={bn ? 'হোভার (Hover) ইফেক্ট' : 'Hover Effects'}
            icon={Sparkles}
            description={bn ? 'মাউস নিলে রং, বর্ডার, ছায়া ও হালকা নড়াচড়া পরিবর্তন হবে।' : 'Change colors, border, shadow and lift on mouse hover.'}
            defaultOpen
        >
            <ColorControl
                label={bn ? 'হোভার ব্যাকগ্রাউন্ড (Hover Bg)' : 'Hover Background'}
                value={styles.hoverBackgroundColor || ''}
                fallback="#f8fafc"
                presets={colorPresets}
                onChange={(value) => onChange({ hoverBackgroundColor: value })}
            />

            <ColorControl
                label={bn ? 'হোভার লেখার রং (Hover Text)' : 'Hover Text Color'}
                value={styles.hoverColor || ''}
                fallback="#0f172a"
                presets={colorPresets}
                onChange={(value) => onChange({ hoverColor: value })}
            />

            <ColorControl
                label={bn ? 'হোভার বর্ডার (Hover Border)' : 'Hover Border Color'}
                value={styles.hoverBorderColor || ''}
                fallback="#059669"
                presets={colorPresets}
                onChange={(value) => onChange({ hoverBorderColor: value })}
            />

            <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-gray-600">
                    {bn ? 'হোভার ছায়া (Hover Shadow)' : 'Hover Box Shadow'}
                </span>
                <div className="grid grid-cols-3 gap-1">
                    {SHADOW_PRESETS.map((shadow) => {
                        const active = (styles.hoverBoxShadow || '') === shadow.val;
                        return (
                            <button
                                key={shadow.id}
                                type="button"
                                onClick={() => onChange({ hoverBoxShadow: shadow.val === 'none' ? '' : shadow.val })}
                                className={`h-7 rounded-md border text-[10px] font-medium transition ${
                                    active
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-950 ring-1 ring-primary-500'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                {t(shadow.label)}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-gray-600">
                    {bn ? 'হোভার অ্যানিমেশন (Hover Motion)' : 'Hover Motion'}
                </span>
                <div className="grid grid-cols-2 gap-1">
                    {HOVER_TRANSFORM_PRESETS.map((preset) => {
                        const active = (styles.hoverTransform || '') === preset.val;
                        return (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => onChange({ hoverTransform: preset.val })}
                                className={`h-7 rounded-md border text-[10px] font-medium transition ${
                                    active
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-950 ring-1 ring-primary-500'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                {preset.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
                <SelectControl
                    label={bn ? 'অ্যানিমেশনের গতি' : 'Transition Duration'}
                    value={styles.transitionDuration || '200ms'}
                    options={[
                        { label: '150ms (Fast)', value: '150ms' },
                        { label: '200ms (Smooth)', value: '200ms' },
                        { label: '300ms (Gentle)', value: '300ms' },
                        { label: '500ms (Slow)', value: '500ms' },
                    ]}
                    onChange={(value) => onChange({ transitionDuration: value })}
                />
                <TextControl
                    label={bn ? 'নিজস্ব Transform' : 'Custom Transform'}
                    value={styles.hoverTransform || ''}
                    placeholder="translateY(-4px)"
                    onChange={(value) => onChange({ hoverTransform: value })}
                />
            </div>

            {hasHover && (
                <button
                    type="button"
                    onClick={onClearHover}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                    <RotateCcw className="h-3 w-3" />
                    <span>{bn ? 'সব হোভার স্টাইল মুছুন' : 'Clear hover styles'}</span>
                </button>
            )}
        </ControlSection>
    );
}
