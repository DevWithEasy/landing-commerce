import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import {
    ArrowRight,
    Award,
    Banknote,
    Ban,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    CreditCard,
    Flame,
    Gift,
    Headphones,
    Heart,
    HeartHandshake,
    Leaf,
    Lock,
    MapPin,
    MessageCircle,
    Package,
    Phone,
    RotateCcw,
    Search,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Star,
    Tag,
    ThumbsUp,
    Truck,
    Users,
    Zap,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface IconPickerOption {
    value: string;
    label: string;
    icon?: ComponentType<{ className?: string }>;
}

export interface IconPickerControlProps {
    label?: string;
    value: string;
    options: IconPickerOption[];
    onChange: (value: string) => void;
    compact?: boolean;
}

const LUCIDE_BY_VALUE: Record<string, ComponentType<{ className?: string }>> = {
    none: Ban,
    arrow: ArrowRight,
    ArrowRight,
    cart: ShoppingCart,
    ShoppingCart,
    bag: ShoppingBag,
    ShoppingBag,
    phone: Phone,
    Phone,
    whatsapp: MessageCircle,
    MessageCircle,
    sparkles: Sparkles,
    Sparkles,
    shield: ShieldCheck,
    'shield-check': ShieldCheck,
    ShieldCheck,
    truck: Truck,
    Truck,
    check: Check,
    Check,
    'check-circle': CheckCircle2,
    CheckCircle2,
    star: Star,
    Star,
    'credit-card': CreditCard,
    CreditCard,
    package: Package,
    Package,
    'map-pin': MapPin,
    MapPin,
    banknote: Banknote,
    Banknote,
    clock: Clock,
    Clock,
    flame: Flame,
    Flame,
    tag: Tag,
    Tag,
    gift: Gift,
    Gift,
    award: Award,
    Award,
    refresh: RotateCcw,
    RotateCcw,
    users: Users,
    Users,
    heart: Heart,
    Heart,
    HeartHandshake,
    ThumbsUp,
    Zap,
    Lock,
    Headphones,
    Leaf,
};

export function resolvePickerIcon(value: string): ComponentType<{ className?: string }> {
    if (LUCIDE_BY_VALUE[value]) {
        return LUCIDE_BY_VALUE[value];
    }

    const lower = value.toLowerCase();
    return LUCIDE_BY_VALUE[lower] || Sparkles;
}

export function IconPickerControl({
    label,
    value,
    options,
    onChange,
    compact = false,
}: IconPickerControlProps) {
    const bn = useAdminLanguage() === 'bn';
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const handleOutside = (event: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [open]);

    const selectedOption = options.find((opt) => opt.value === value) || options[0];
    const SelectedIcon = selectedOption?.icon || resolvePickerIcon(value || 'none');

    const filteredOptions = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q)
                || opt.value.toLowerCase().includes(q)
        );
    }, [options, search]);

    return (
        <div ref={rootRef} className="relative">
            {label && (
                <span className="mb-0.5 block truncate text-[10px] font-semibold text-gray-600">
                    {label}
                </span>
            )}

            <button
                type="button"
                aria-expanded={open}
                aria-label={label || (bn ? 'আইকন নির্বাচন করুন' : 'Select icon')}
                onClick={() => {
                    setOpen((prev) => !prev);
                    setSearch('');
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-md border border-gray-300 bg-white px-2 text-left text-xs text-gray-800 transition hover:border-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 ${
                    compact ? 'h-7' : 'h-8'
                }`}
            >
                <span className="flex min-w-0 items-center gap-1.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-slate-700">
                        <SelectedIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate text-[11px] font-medium">
                        {selectedOption?.label || value || 'None'}
                    </span>
                </span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div className="absolute left-0 right-0 z-50 mt-1 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                    <div className="relative mb-2">
                        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={bn ? 'আইকন খুঁজুন...' : 'Search icons...'}
                            aria-label={bn ? 'আইকন খুঁজুন' : 'Search icons'}
                            autoFocus
                            className="h-7 w-full rounded-md border border-slate-200 bg-slate-50 pl-7 pr-2 text-[11px] text-slate-800 outline-none focus:border-primary-500 focus:bg-white"
                        />
                    </div>

                    {filteredOptions.length === 0 ? (
                        <p className="py-3 text-center text-[10px] text-slate-400">
                            {bn ? 'কোনো আইকন পাওয়া যায়নি' : 'No matching icons'}
                        </p>
                    ) : (
                        <div className="grid max-h-44 grid-cols-3 gap-1 overflow-y-auto">
                            {filteredOptions.map((option) => {
                                const IconComp = option.icon || resolvePickerIcon(option.value);
                                const active = option.value === value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        title={option.label}
                                        onClick={() => {
                                            onChange(option.value);
                                            setOpen(false);
                                            setSearch('');
                                        }}
                                        className={`flex flex-col items-center justify-center gap-1 rounded-md border px-1 py-1.5 text-center transition ${
                                            active
                                                ? 'border-primary-600 bg-primary-50 text-primary-900 ring-1 ring-primary-500'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        <IconComp className="h-4 w-4 shrink-0" />
                                        <span className="w-full truncate text-[9px] font-medium leading-tight">
                                            {option.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
