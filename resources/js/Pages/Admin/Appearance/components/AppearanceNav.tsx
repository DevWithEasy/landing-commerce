import { Link } from '@inertiajs/react';
import { Images, LayoutTemplate, Palette, PanelTop, Sparkles } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

export type AppearanceSectionKey =
    | 'presets'
    | 'theme'
    | 'header-footer'
    | 'storefront'
    | 'sliders';

interface AppearanceNavProps {
    active: AppearanceSectionKey;
    onBeforeNavigate?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
    className?: string;
}

const APPEARANCE_TABS: Array<{
    key: AppearanceSectionKey;
    href: string;
    en: string;
    bn: string;
    icon: typeof Sparkles;
}> = [
    {
        key: 'presets',
        href: '/admin/appearance/presets',
        en: 'Theme Presets',
        bn: 'থিম প্রিসেট',
        icon: Sparkles,
    },
    {
        key: 'theme',
        href: '/admin/appearance/theme',
        en: 'Theme & Colors',
        bn: 'থিম ও কালার',
        icon: Palette,
    },
    {
        key: 'header-footer',
        href: '/admin/appearance/header-footer',
        en: 'Header & Footer',
        bn: 'হেডার ও ফুটার',
        icon: PanelTop,
    },
    {
        key: 'storefront',
        href: '/admin/appearance/storefront',
        en: 'Storefront Customizer',
        bn: 'স্টোরফ্রন্ট কাস্টমাইজার',
        icon: LayoutTemplate,
    },
    {
        key: 'sliders',
        href: '/admin/sliders',
        en: 'Hero Sliders',
        bn: 'হিরো স্লাইডার',
        icon: Images,
    },
];

/** Shared hub navigation bar uniting all five Storefront Design sections under one roof. */
export function AppearanceNav({ active, onBeforeNavigate, className = '' }: AppearanceNavProps) {
    const bn = useAdminLanguage() === 'bn';

    return (
        <nav
            aria-label={bn ? 'স্টোর ডিজাইন নেভিগেশন' : 'Storefront design navigation'}
            className={`rounded-2xl border border-stone-200/90 bg-white p-1.5 shadow-2xs ${className}`.trim()}
        >
            <div className="flex flex-wrap items-center gap-1">
                {APPEARANCE_TABS.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.key === active;
                    return (
                        <Link
                            key={item.key}
                            href={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            onClick={(event) => {
                                if (!isActive && onBeforeNavigate) {
                                    onBeforeNavigate(event as unknown as MouseEvent<HTMLAnchorElement>, item.href);
                                }
                            }}
                            className={`inline-flex shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                                isActive
                                    ? 'bg-[#0B3B2E] text-white shadow-xs'
                                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                            }`}
                        >
                            <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#F96D16]' : 'text-stone-400'}`} />
                            <span>{bn ? item.bn : item.en}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
