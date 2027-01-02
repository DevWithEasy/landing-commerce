import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import {
    AlignCenter,
    AlignJustify,
    AlignLeft,
    AlignRight,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Info,
    Link2,
    Link2Off,
    Monitor,
    RotateCcw,
    Smartphone,
    Tablet,
    type LucideIcon,
} from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { formatSpacingValue, spacingInputValue, spacingUnit } from './spacing';

/* -------------------------------------------------------------------------
 | Shared compact control primitives
 |-------------------------------------------------------------------------
 | These controls intentionally mirror Elementor's compact inspector language:
 | small labels, 28px rows, inline steppers, and collapsible sections. They are
 | presentation-only and never render merchant-provided HTML or CSS.
 */

export {
    IconPickerControl,
    resolvePickerIcon,
    type IconPickerControlProps,
    type IconPickerOption,
} from './IconPickerControl';

const DIMENSION_PATTERN = /^(-?(?:\d+\.?\d*|\.\d+))\s*([a-zA-Z%]*)$/;

function parseDimension(
    raw: string | undefined,
    defaultUnit: string
): { number: string; unit: string } {
    const text = (raw ?? '').trim();

    if (text === '') {
        return { number: '', unit: defaultUnit };
    }

    const match = text.match(DIMENSION_PATTERN);

    if (!match) {
        return { number: text, unit: defaultUnit };
    }

    return {
        number: match[1],
        unit: match[2] || defaultUnit,
    };
}

function formatStep(value: number): string {
    return String(Math.round(value * 1000) / 1000);
}

export interface NumberUnitInputProps {
    value?: string;
    onChange: (value: string) => void;
    units?: string[];
    /** Force a unit and hide the unit picker. Pass null for unitless values. */
    unit?: string | null;
    min?: number;
    max?: number;
    step?: number;
    placeholder?: string;
    disabled?: boolean;
    ariaLabel?: string;
    showUnitLabel?: boolean;
    className?: string;
}

export function NumberUnitInput({
    value,
    onChange,
    units = ['px'],
    unit: forcedUnit,
    min,
    max,
    step = 1,
    placeholder,
    disabled = false,
    ariaLabel,
    showUnitLabel = true,
    className = '',
}: NumberUnitInputProps) {
    const bn = useAdminLanguage() === 'bn';
    const defaultUnit = forcedUnit === null ? '' : forcedUnit || units[0] || 'px';
    const [number, setNumber] = useState(() => parseDimension(value, defaultUnit).number);
    const [unit, setUnit] = useState(() => parseDimension(value, defaultUnit).unit);

    useEffect(() => {
        const trimmed = (value ?? '').trim();

        if (trimmed === '') {
            setNumber('');
            return;
        }

        const parsed = parseDimension(trimmed, defaultUnit);
        setNumber(parsed.number);
        setUnit(parsed.unit);
    }, [value, defaultUnit]);

    const commit = (nextNumber: string, nextUnit: string) => {
        const trimmed = nextNumber.trim();

        if (trimmed === '') {
            onChange('');
            return;
        }

        // Allow intermediate states while the merchant is typing a decimal.
        if (trimmed === '-' || trimmed === '.' || trimmed === '-.') {
            return;
        }

        onChange(`${trimmed}${nextUnit}`);
    };

    const handleNumberChange = (next: string) => {
        if (!/^-?(?:\d+\.?\d*|\.\d*)?$/.test(next)) {
            return;
        }

        setNumber(next);
        commit(next, unit);
    };

    const handleStep = (direction: 1 | -1) => {
        if (disabled) return;

        const current = Number.parseFloat(number);
        let next = (Number.isFinite(current) ? current : 0) + direction * step;

        if (min !== undefined) next = Math.max(min, next);
        if (max !== undefined) next = Math.min(max, next);

        const text = formatStep(next);
        setNumber(text);
        onChange(`${text}${unit}`);
    };

    const handleUnitChange = (nextUnit: string) => {
        setUnit(nextUnit);
        commit(number, nextUnit);
    };

    return (
        <div
            className={`flex h-8 items-stretch overflow-hidden rounded-md border border-gray-300 bg-white transition focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 ${
                disabled ? 'opacity-50' : ''
            } ${className}`}
        >
            <input
                type="text"
                inputMode="decimal"
                value={number}
                disabled={disabled}
                aria-label={ariaLabel}
                placeholder={placeholder}
                onChange={(event) => handleNumberChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        handleStep(1);
                    }
                    if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        handleStep(-1);
                    }
                }}
                className="min-w-0 flex-1 border-0 bg-transparent px-2 py-0 text-left font-mono text-xs text-gray-800 outline-none placeholder:text-gray-300"
            />

            {forcedUnit !== null && showUnitLabel && units.length <= 1 && (
                <span className="flex shrink-0 items-center justify-center border-l border-gray-100 bg-gray-50/70 px-1.5 text-[9.5px] font-semibold uppercase text-gray-400">
                    {unit}
                </span>
            )}

            {forcedUnit !== null && showUnitLabel && units.length > 1 && (
                <select
                    value={unit}
                    disabled={disabled}
                    aria-label={ariaLabel ? (bn ? `${ariaLabel}-এর একক` : `${ariaLabel} unit`) : (bn ? 'একক' : 'Unit')}
                    onChange={(event) => handleUnitChange(event.target.value)}
                    className="h-full shrink-0 cursor-pointer border-0 border-l border-gray-200 bg-gray-50/70 pl-1.5 pr-5 py-0 text-left text-[10px] font-semibold text-gray-500 outline-none"
                >
                    {units.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            )}

            <div className="flex w-5 shrink-0 flex-col border-l border-gray-200 bg-gray-50/60">
                <button
                    type="button"
                    tabIndex={-1}
                    disabled={disabled}
                    onClick={() => handleStep(1)}
                    title={bn ? 'বাড়ান' : 'Increase'}
                    aria-label={ariaLabel ? (bn ? `${ariaLabel} বাড়ান` : `Increase ${ariaLabel}`) : (bn ? 'মান বাড়ান' : 'Increase value')}
                    className="flex flex-1 items-center justify-center text-gray-400 transition hover:bg-gray-200/70 hover:text-gray-800 disabled:cursor-not-allowed"
                >
                    <ChevronUp className="h-2.5 w-2.5" />
                </button>
                <button
                    type="button"
                    tabIndex={-1}
                    disabled={disabled}
                    onClick={() => handleStep(-1)}
                    title={bn ? 'কমান' : 'Decrease'}
                    aria-label={ariaLabel ? (bn ? `${ariaLabel} কমান` : `Decrease ${ariaLabel}`) : (bn ? 'মান কমান' : 'Decrease value')}
                    className="flex flex-1 items-center justify-center border-t border-gray-200 text-gray-400 transition hover:bg-gray-200/70 hover:text-gray-800 disabled:cursor-not-allowed"
                >
                    <ChevronDown className="h-2.5 w-2.5" />
                </button>
            </div>
        </div>
    );
}

export interface NumberUnitControlProps extends Omit<NumberUnitInputProps, 'ariaLabel' | 'className'> {
    label: string;
    hint?: string;
    className?: string;
}

export function NumberUnitControl({ label, hint, className = '', ...inputProps }: NumberUnitControlProps) {
    return (
        <div className={className}>
            <ControlLabel label={label} hint={hint} />
            <NumberUnitInput {...inputProps} ariaLabel={label} />
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface ColorControlProps {
    label: string;
    value?: string;
    fallback?: string;
    onChange: (value: string) => void;
    onReset?: () => void;
    disableReset?: boolean;
    hint?: string;
    presets?: string[];
}

export function ColorControl({
    label,
    value = '',
    fallback = '#000000',
    onChange,
    onReset,
    disableReset,
    hint,
    presets = [],
}: ColorControlProps) {
    const bn = useAdminLanguage() === 'bn';
    const pickerValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;

    return (
        <div>
            <ControlLabel label={label} hint={hint} />
            <div className="flex h-7 items-center space-x-1.5">
                <label
                    className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-gray-300 shadow-inner"
                    style={{ backgroundColor: pickerValue }}
                    title={label}
                >
                    <input
                        type="color"
                        value={pickerValue}
                        onChange={(event) => onChange(event.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        aria-label={label}
                    />
                </label>
                <input
                    type="text"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={fallback}
                    aria-label={bn ? `${label}-এর মান` : `${label} value`}
                    className="h-7 min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 font-mono text-[10.5px] text-gray-800 outline-none transition focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                />
                <button type="button" onClick={() => (onReset ? onReset() : onChange(''))} disabled={disableReset !== undefined ? disableReset : !value}
                    aria-label={bn ? `${label} রিসেট করুন` : `Reset ${label}`} title={bn ? 'ডিফল্ট বা উত্তরাধিকারসূত্রে পাওয়া মানে ফেরান' : 'Reset to default or inherited value'}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40">
                    <RotateCcw className="h-3 w-3" />
                </button>
            </div>
            {presets.length > 0 && (
                <div className="mt-1 flex items-center gap-1">
                    {presets.map((preset) => (
                        <button
                            key={preset}
                            type="button"
                            title={preset}
                            onClick={() => onChange(preset)}
                            style={{ backgroundColor: preset }}
                            className={`h-4 w-4 rounded-full border border-gray-300 transition hover:scale-110 ${
                                value === preset ? 'ring-2 ring-primary-500 ring-offset-1' : ''
                            }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export interface SelectOption {
    label: string;
    value: string;
}

export interface SelectControlProps {
    label: string;
    value?: string;
    options: SelectOption[];
    onChange: (value: string) => void;
    hint?: string;
}

export function SelectControl({ label, value = '', options, onChange, hint }: SelectControlProps) {
    return (
        <div>
            <ControlLabel label={label} hint={hint} />
            <select
                value={value}
                aria-label={label}
                onChange={(event) => onChange(event.target.value)}
                className="h-8 w-full cursor-pointer rounded-md border border-gray-300 bg-white px-2 py-0 text-xs leading-normal text-gray-800 outline-none transition focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface TextControlProps {
    label?: string;
    value?: string;
    placeholder?: string;
    onChange: (value: string) => void;
    hint?: string;
    type?: 'text' | 'url' | 'email';
}

export function TextControl({
    label,
    value = '',
    placeholder,
    onChange,
    hint,
    type = 'text',
}: TextControlProps) {
    return (
        <div>
            {label && <ControlLabel label={label} hint={hint} />}
            <input
                type={type}
                aria-label={label}
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                className="h-7 w-full rounded-md border border-gray-300 bg-white px-2 text-[11px] text-gray-800 outline-none transition focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            />
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface TextareaControlProps {
    label?: string;
    value?: string;
    placeholder?: string;
    onChange: (value: string) => void;
    hint?: string;
    rows?: number;
}

export function TextareaControl({
    label,
    value = '',
    placeholder,
    onChange,
    hint,
    rows = 2,
}: TextareaControlProps) {
    return (
        <div>
            {label && <ControlLabel label={label} hint={hint} />}
            <textarea
                rows={rows}
                aria-label={label}
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                className="w-full resize-y rounded-md border border-gray-300 bg-white px-2 py-1.5 text-[11px] leading-snug text-gray-800 outline-none transition focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            />
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface ToggleControlProps {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    hint?: string;
}

export function ToggleControl({ label, checked, onChange, hint }: ToggleControlProps) {
    return (
        <div>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-2 py-1.5 transition hover:border-gray-300">
                <span className="min-w-0 truncate text-[10.5px] font-medium text-gray-700">{label}</span>
                <span className="relative inline-flex h-4 w-7 shrink-0 items-center">
                    <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => onChange(event.target.checked)}
                        className="peer sr-only"
                    />
                    <span className="absolute inset-0 rounded-full bg-gray-200 transition peer-checked:bg-primary-600" />
                    <span className="absolute left-0.5 h-3 w-3 rounded-full bg-white shadow transition peer-checked:translate-x-3" />
                </span>
            </label>
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface AlignmentControlProps {
    label?: string;
    value?: string;
    onChange: (value: string) => void;
}

const ALIGNMENT_OPTIONS = [
    { value: 'left', label: 'Left', icon: AlignLeft },
    { value: 'center', label: 'Center', icon: AlignCenter },
    { value: 'right', label: 'Right', icon: AlignRight },
    { value: 'justify', label: 'Justify', icon: AlignJustify },
];

export function AlignmentControl({ label, value = 'left', onChange }: AlignmentControlProps) {
    const bn = useAdminLanguage() === 'bn';
    return (
        <div className="flex items-center justify-between gap-2">
            {label && (
                <span className="truncate text-[11px] font-medium text-gray-700">{label}</span>
            )}
            <div className="inline-flex shrink-0 overflow-hidden rounded-md border border-gray-300 bg-white">
                {ALIGNMENT_OPTIONS.map((option, idx) => {
                    const Icon = option.icon;
                    const active = value === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            title={bn ? ({ Left: 'বামে', Center: 'মাঝে', Right: 'ডানে', Justify: 'জাস্টিফাই' } as Record<string, string>)[option.label] : option.label}
                            aria-label={bn ? ({ Left: 'বামে', Center: 'মাঝে', Right: 'ডানে', Justify: 'জাস্টিফাই' } as Record<string, string>)[option.label] : option.label}
                            aria-pressed={active}
                            onClick={() => onChange(option.value)}
                            className={`flex h-7 w-8 items-center justify-center transition ${
                                idx > 0 ? 'border-l border-gray-200' : ''
                            } ${
                                active
                                    ? 'bg-gray-200/80 text-gray-900'
                                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

interface ControlAccordionContextValue {
    openId: string | null;
    register: (id: string) => () => void;
    toggle: (id: string) => void;
}

const ControlAccordionContext = createContext<ControlAccordionContextValue | null>(null);

/** A separate group is used for each tab and for sections nested inside a section. */
export function ControlAccordion({ children }: { children: ReactNode }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const sections = useRef<string[]>([]);
    const register = useCallback((id: string) => {
        sections.current.push(id);
        setOpenId((current) => current ?? sections.current[0] ?? null);
        return () => {
            sections.current = sections.current.filter((section) => section !== id);
            setOpenId((current) => current === id ? (sections.current[0] ?? null) : current);
        };
    }, []);
    const toggle = useCallback((id: string) => {
        setOpenId((current) => current === id ? null : id);
    }, []);

    return (
        <ControlAccordionContext.Provider value={{ openId, register, toggle }}>
            {children}
        </ControlAccordionContext.Provider>
    );
}

export interface ControlSectionProps {
    title: string;
    icon?: LucideIcon;
    description?: string;
    defaultOpen?: boolean;
    children: ReactNode;
    action?: ReactNode;
}

export function ControlSection({
    title,
    description,
    defaultOpen = false,
    children,
    action,
}: ControlSectionProps) {
    const [localOpen, setLocalOpen] = useState(defaultOpen);
    const contentId = useId();
    const accordion = useContext(ControlAccordionContext);
    const register = accordion?.register;
    useEffect(() => register?.(contentId), [register, contentId]);
    const isOpen = accordion ? accordion.openId === contentId : localOpen;

    return (
        <div className="border-b border-slate-200 bg-white">
            <div className="flex items-center">
                <button
                    type="button"
                    onClick={() => accordion ? accordion.toggle(contentId) : setLocalOpen((current) => !current)}
                    aria-expanded={isOpen}
                    aria-controls={contentId}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-3.5 text-left text-[12px] font-semibold text-slate-900 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-600"
                >
                    <ChevronRight aria-hidden="true" className={`h-3 w-3 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                    <span className="min-w-0 flex-1">{title}</span>
                </button>
                {action && <div className="pr-2">{action}</div>}
            </div>

            <div id={contentId} hidden={!isOpen}>
                {isOpen && (
                    <div className="space-y-3 px-3 pb-4 pt-1">
                        {description && <p className="text-[10px] leading-relaxed text-slate-500">{description}</p>}
                        <ControlAccordion>{children}</ControlAccordion>
                    </div>
                )}
            </div>
        </div>
    );
}

export interface SliderControlProps {
    label: string;
    value?: string;
    onChange: (value: string) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string | null;
    units?: string[];
    placeholder?: string;
    hint?: string;
}

export function SliderControl({
    label,
    value = '',
    onChange,
    min = 0,
    max = 100,
    step = 1,
    unit = 'px',
    units,
    placeholder,
    hint,
}: SliderControlProps) {
    const bn = useAdminLanguage() === 'bn';
    const defaultUnit = unit === null ? '' : unit || units?.[0] || 'px';
    const parsed = parseDimension(value, defaultUnit);
    const numericValue = Number.parseFloat(parsed.number);
    const sliderValue = Number.isFinite(numericValue)
        ? Math.min(max, Math.max(min, numericValue))
        : min;

    return (
        <div>
            <ControlLabel label={label} hint={hint} />
            <div className="flex items-center gap-2">
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={sliderValue}
                    onChange={(event) => {
                        const nextUnit = parsed.unit || defaultUnit;
                        onChange(`${event.target.value}${nextUnit}`);
                    }}
                    aria-label={bn ? `${label} স্লাইডার` : `${label} slider`}
                    className="h-1.5 min-w-12 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-primary-600"
                />
                <NumberUnitInput
                    value={value}
                    onChange={onChange}
                    min={min}
                    max={max}
                    step={step}
                    unit={units ? undefined : unit}
                    units={units || (unit ? [unit] : ['px'])}
                    placeholder={placeholder}
                    ariaLabel={label}
                    className="w-28 shrink-0"
                />
            </div>
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

export interface ResponsiveDeviceBarProps {
    viewport: 'desktop' | 'tablet' | 'mobile';
    onChange: (viewport: 'desktop' | 'tablet' | 'mobile') => void;
    label?: string;
}

export function ResponsiveDeviceBar({
    viewport,
    onChange,
    label = 'Editing for',
}: ResponsiveDeviceBarProps) {
    const bn = useAdminLanguage() === 'bn';
    const devices: Array<{
        id: 'desktop' | 'tablet' | 'mobile';
        label: string;
        icon: LucideIcon;
    }> = [
        { id: 'desktop', label: bn ? 'ডেস্কটপ' : 'Desktop', icon: Monitor },
        { id: 'tablet', label: bn ? 'ট্যাবলেট' : 'Tablet', icon: Tablet },
        { id: 'mobile', label: bn ? 'মোবাইল' : 'Mobile', icon: Smartphone },
    ];

    return (
        <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="text-[11px] font-semibold text-slate-700" title={viewport === 'desktop' ? (bn ? 'মূল স্টাইল' : 'Base styles') : viewport === 'tablet' ? (bn ? 'ডেস্কটপের স্টাইল পায়' : 'Inherits desktop styles') : (bn ? 'ট্যাবলেট, তারপর ডেস্কটপের স্টাইল পায়' : 'Inherits tablet, then desktop styles')}>
                {label}: <span className="capitalize">{devices.find(device => device.id === viewport)?.label}</span>
            </span>
            <div className="flex shrink-0 items-center gap-0.5 rounded-md bg-slate-100 p-0.5">
                {devices.map((device) => {
                    const Icon = device.icon;
                    const active = viewport === device.id;
                    return (
                        <button
                            key={device.id}
                            type="button"
                            onClick={() => onChange(device.id)}
                            title={bn ? `${device.label} ভিউ` : `${device.label} view`}
                            aria-label={bn ? `${device.label} ভিউ` : `${device.label} view`}
                            aria-pressed={active}
                            className={`flex h-6 w-6 items-center justify-center rounded transition ${
                                active
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export interface SpacingControlProps {
    label: string;
    values: [string, string, string, string];
    onChange: (values: [string, string, string, string]) => void;
    unit?: string;
    units?: string[];
    step?: number;
    hint?: string;
    sides?: readonly [string, string, string, string];
    defaultLinked?: boolean;
}

const SPACING_LABELS = ['Top', 'Right', 'Bottom', 'Left'] as const;

export function SpacingControl({
    label,
    values,
    onChange,
    unit: initialUnit = 'px',
    units = ['px', 'rem', '%'],
    step = 1,
    hint,
    sides = SPACING_LABELS,
    defaultLinked = false,
}: SpacingControlProps) {
    const bn = useAdminLanguage() === 'bn';
    const [linked, setLinked] = useState(defaultLinked);
    const [activeUnit, setActiveUnit] = useState(() => spacingUnit(values, initialUnit));
    const displayedUnit = activeUnit === 'mixed' ? initialUnit : activeUnit;
    const [top, right, bottom, left] = values;

    useEffect(() => {
        setLinked(defaultLinked);
    }, [defaultLinked]);

    useEffect(() => {
        setActiveUnit(spacingUnit([top, right, bottom, left], initialUnit));
    }, [top, right, bottom, left, initialUnit]);

    const update = (index: number, rawNumber: string) => {
        const sideUnit = activeUnit === 'mixed' ? parseDimension(values[index], initialUnit).unit : displayedUnit;
        const formatted = formatSpacingValue(rawNumber, sideUnit);
        if (linked) {
            onChange([formatted, formatted, formatted, formatted]);
            return;
        }

        const next = [...values] as [string, string, string, string];
        next[index] = formatted;
        onChange(next);
    };

    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-medium text-gray-700">{label}</span>
                {units.length > 1 && (
                    <select
                        value={activeUnit}
                        aria-label={bn ? `${label}-এর একক` : `${label} unit`}
                        onChange={(event) => setActiveUnit(event.target.value)}
                        className="h-5 cursor-pointer border-0 bg-transparent px-1 py-0 text-[10px] font-semibold text-gray-500 outline-none hover:text-gray-800 focus:ring-0"
                    >
                        {activeUnit === 'mixed' && <option value="mixed" disabled>{bn ? 'মিশ্র' : 'Mixed'}</option>}
                        {activeUnit !== 'mixed' && !units.includes(activeUnit) && <option value={activeUnit}>{activeUnit}</option>}
                        {units.map((u) => (
                            <option key={u} value={u}>
                                {u}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <div className="flex items-stretch">
                {sides.map((side, index) => {
                    return (
                        <div key={side} className="flex min-w-0 flex-1 flex-col items-center">
                            <input
                                type="text"
                                inputMode="decimal"
                                value={spacingInputValue(values[index])}
                                placeholder="0"
                                aria-label={`${label} ${side}`}
                                onChange={(event) => update(index, event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                                    const current = Number.parseFloat(spacingInputValue(values[index]));
                                    if (!Number.isFinite(current)) return;
                                    event.preventDefault();
                                    update(index, formatStep(current + (event.key === 'ArrowUp' ? step : -step)));
                                }}
                                className={`h-8 w-full min-w-0 border border-gray-300 bg-white px-1 py-0 text-center text-xs text-gray-800 outline-none transition placeholder:text-gray-300 focus:z-10 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 ${
                                    index === 0 ? 'rounded-l-md' : '-ml-px'
                                }`}
                            />
                            <span className="mt-1 text-[9px] font-medium text-gray-400">
                                {side}
                            </span>
                        </div>
                    );
                })}
                <div className="flex flex-col items-center">
                    <button
                        type="button"
                        onClick={() => setLinked((current) => !current)}
                        title={linked ? (bn ? 'মান আলাদা করুন' : 'Unlink values') : (bn ? 'মান একসঙ্গে যুক্ত করুন' : 'Link values together')}
                        aria-pressed={linked}
                        aria-label={linked ? (bn ? `${label}-এর মান আলাদা করুন` : `Unlink ${label} values`) : (bn ? `${label}-এর মান যুক্ত করুন` : `Link ${label} values`)}
                        className={`-ml-px flex h-8 w-8 shrink-0 items-center justify-center rounded-r-md border border-gray-300 transition ${
                            linked
                                ? 'bg-gray-200 text-gray-900'
                                : 'bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                        }`}
                    >
                        {linked ? <Link2 className="h-3.5 w-3.5" /> : <Link2Off className="h-3.5 w-3.5" />}
                    </button>
                </div>
            </div>
            {hint && <ControlHint>{hint}</ControlHint>}
        </div>
    );
}

const RADIUS_CORNER_LABELS = ['TL', 'TR', 'BR', 'BL'] as const;

function parseBorderRadiusParts(raw: string): [string, string, string, string] {
    const parts = raw.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return ['', '', '', ''];
    if (parts.length === 1) return [parts[0], parts[0], parts[0], parts[0]];
    if (parts.length === 2) return [parts[0], parts[1], parts[0], parts[1]];
    if (parts.length === 3) return [parts[0], parts[1], parts[2], parts[1]];
    return [parts[0], parts[1], parts[2], parts[3]];
}

function serializeBorderRadiusParts(values: [string, string, string, string]): string {
    const normalized = values.map((v) => v.trim());
    if (normalized.every((v) => v === '')) return '';
    const filled = normalized.map((v) => v || '0px');
    if (filled.every((v) => v === filled[0])) return filled[0];
    return filled.join(' ');
}

export function BorderRadiusControl({
    label = 'Border Radius',
    value = '',
    onChange,
    hint,
}: {
    label?: string;
    value?: string;
    onChange: (value: string) => void;
    hint?: string;
}) {
    const bn = useAdminLanguage() === 'bn';
    const parts = parseBorderRadiusParts(value);
    const allEqual = parts[0] === parts[1] && parts[1] === parts[2] && parts[2] === parts[3];
    const presets = [
        { label: bn ? 'নেই' : '0', val: '' },
        { label: '8px', val: '8px' },
        { label: '16px', val: '16px' },
        { label: '24px', val: '24px' },
        { label: bn ? 'পিল' : 'Pill', val: '9999px' },
    ];

    return (
        <div className="space-y-1.5">
            <SpacingControl
                label={label}
                values={parts}
                sides={RADIUS_CORNER_LABELS}
                units={['px', '%']}
                defaultLinked={allEqual}
                hint={hint}
                onChange={(next) => onChange(serializeBorderRadiusParts(next))}
            />
            <div className="grid grid-cols-5 gap-1">
                {presets.map((preset) => {
                    const active = (value || '') === preset.val;
                    return (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => onChange(preset.val)}
                            className={`h-6 rounded border text-[10px] font-medium transition ${
                                active
                                    ? 'border-primary-600 bg-primary-50 font-bold text-primary-950'
                                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                            }`}
                        >
                            {preset.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function ControlGrid({ children, columns = 2 }: { children: ReactNode; columns?: 1 | 2 }) {
    return (
        <div className={`grid gap-1.5 ${columns === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>{children}</div>
    );
}

export function ControlLabel({ label, hint }: { label: string; hint?: string }) {
    return (
        <div className="mb-0.5 flex items-center justify-between">
            <span className="truncate text-[10px] font-semibold text-gray-600">{label}</span>
            {hint && (
                <span title={hint} className="ml-1 shrink-0 text-gray-300">
                    <Info className="h-3 w-3" />
                </span>
            )}
        </div>
    );
}

export function ControlHint({ children }: { children: ReactNode }) {
    return <p className="mt-0.5 text-[9px] leading-snug text-gray-400">{children}</p>;
}

export function SettingsNotice({
    tone = 'info',
    children,
}: {
    tone?: 'info' | 'warning';
    children: ReactNode;
}) {
    const classes =
        tone === 'warning'
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-indigo-200 bg-indigo-50/70 text-indigo-700';

    return (
        <div className={`flex items-start space-x-1.5 rounded-md border px-2 py-1.5 text-[9.5px] leading-relaxed ${classes}`}>
            <Info className="mt-0.5 h-3 w-3 shrink-0" />
            <span>{children}</span>
        </div>
    );
}
