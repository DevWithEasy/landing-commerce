import { Palette, RotateCcw } from 'lucide-react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { CHECKOUT_THEME_KEYS, DEFAULT_CARD_SHADOW, LEGACY_CARD_SHADOW } from '../blocks/codCheckoutDesign';
import { ColorControl } from './controls';
import type { CodCheckoutBlockProps } from '@/types';

type CheckoutPatch = Partial<CodCheckoutBlockProps>;

interface QuickOption {
    id: string;
    bn: string;
    en: string;
    patch: CheckoutPatch;
}

const CARD_LOOKS: QuickOption[] = [
    { id: 'clean', bn: 'পরিষ্কার', en: 'Clean', patch: { cardBorderWidth: '0px', cardBorderStyle: 'solid', cardShadow: DEFAULT_CARD_SHADOW } },
    { id: 'flat', bn: 'সমতল', en: 'Flat', patch: { cardBorderWidth: '0px', cardBorderStyle: 'solid', cardShadow: 'none' } },
    { id: 'outlined', bn: 'বর্ডারসহ', en: 'Outlined', patch: { cardBorderWidth: '1px', cardBorderStyle: 'solid', cardShadow: 'none' } },
    { id: 'raised', bn: 'গাঢ় ছায়া', en: 'Raised', patch: { cardBorderWidth: '0px', cardBorderStyle: 'solid', cardShadow: LEGACY_CARD_SHADOW } },
];

const corners = (card: string, item: string, image: string, variant: string, button: string): CheckoutPatch => ({
    cardBorderRadius: card,
    inputBorderRadius: item,
    productPanelBorderRadius: item,
    productCardBorderRadius: item,
    shippingBorderRadius: item,
    summaryBorderRadius: item,
    productImageRadius: image,
    variantBorderRadius: variant,
    buttonBorderRadius: button,
});

const CORNER_LOOKS: QuickOption[] = [
    { id: 'sharp', bn: 'সোজা', en: 'Sharp', patch: corners('4px', '4px', '3px', '3px', '4px') },
    { id: 'rounded', bn: 'গোল', en: 'Rounded', patch: corners('24px', '12px', '8px', '6px', '12px') },
    { id: 'pill', bn: 'পুরো গোল', en: 'Pill', patch: corners('28px', '18px', '12px', '9999px', '9999px') },
];

function isActive(props: CodCheckoutBlockProps, patch: CheckoutPatch): boolean {
    const current: Record<string, unknown> = {
        ...props,
        cardBorderStyle: props.cardBorderStyle || 'solid',
        cardBorderWidth: props.cardBorderWidth || (props.cardBorderColor ? '2px' : '0px'),
        cardShadow: props.cardShadow || DEFAULT_CARD_SHADOW,
    };
    return Object.entries(patch).every(([key, value]) => current[key] === value);
}

export interface CheckoutQuickLookProps {
    props: CodCheckoutBlockProps;
    /** The theme colour used while no accent colour is set. */
    themeColor: string;
    onBatchChange: (updates: CheckoutPatch) => void;
}

/** One-click looks and the single colour that drives the button, borders and selected items. */
export function CheckoutQuickLook({ props, themeColor, onBatchChange }: CheckoutQuickLookProps) {
    const bn = useAdminLanguage() === 'bn';
    const customColors = CHECKOUT_THEME_KEYS.filter((key) => Boolean(props[key]));

    const renderOptions = (label: string, options: QuickOption[], columns: string) => (
        <div role="group" aria-label={label}>
            <p className="mb-1 text-[10.5px] font-semibold text-gray-600">{label}</p>
            <div className={`grid gap-1.5 ${columns}`}>
                {options.map((option) => {
                    const active = isActive(props, option.patch);
                    return (
                        <button
                            key={option.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onBatchChange(option.patch)}
                            className={`min-h-8 rounded-md border px-2 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-primary-500 ${
                                active
                                    ? 'border-primary-500 bg-primary-50 text-primary-800'
                                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            {bn ? option.bn : option.en}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div data-checkout-quick-look className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                <Palette className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
                {bn ? 'দ্রুত ডিজাইন' : 'Quick look'}
            </div>

            <ColorControl
                label={bn ? 'Checkout-এর মূল রং' : 'Checkout color'}
                value={props.accentColor || ''}
                fallback={themeColor}
                onChange={(value) => onBatchChange({ accentColor: value })}
                hint={
                    bn
                        ? 'বাটন, বর্ডার ও বাছাই করা আইটেমে এই রং বসে। খালি রাখলে থিমের রং।'
                        : 'Used by the button, borders and selected items. Leave empty to use the theme color.'
                }
            />

            {renderOptions(bn ? 'কার্ড' : 'Card', CARD_LOOKS, 'grid-cols-2')}
            {renderOptions(bn ? 'কোণা' : 'Corners', CORNER_LOOKS, 'grid-cols-3')}

            <button
                type="button"
                disabled={customColors.length === 0}
                onClick={() => onBatchChange(Object.fromEntries(CHECKOUT_THEME_KEYS.map((key) => [key, ''])) as CheckoutPatch)}
                className="flex min-h-8 w-full items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-2 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {customColors.length === 0
                    ? bn ? 'থিমের রং ব্যবহার হচ্ছে' : 'Using theme colors'
                    : bn ? 'সব রং থিমে ফেরান' : 'Reset colors to theme'}
            </button>
        </div>
    );
}
