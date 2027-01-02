import { useInspectorLabels } from './inspector/inspectorLabels';
import {
    Box,
    LayoutTemplate,
    ListChecks,
    Sparkles,
    Square,
    Truck,
    Type,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import {
    ColorControl,
    ControlGrid,
    ControlSection,
    NumberUnitControl,
    SelectControl,
    SettingsNotice,
    SpacingControl,
    TextControl,
    TextareaControl,
    ToggleControl,
} from './controls';
import { CHECKOUT_THEME_KEYS } from '../blocks/codCheckoutDesign';
import { useBuilderStore } from '../stores/useBuilderStore';
import { resolveEffectivePagePrimaryColor } from '../styleSystem';
import { CheckoutQuickLook } from './CheckoutQuickLook';
import type { CodCheckoutBlockProps } from '@/types';

const THEME_KEYS: ReadonlySet<string> = new Set(CHECKOUT_THEME_KEYS);
/** Theme-following colours that use a light tint instead of the full colour. */
const TINT_KEYS: ReadonlySet<string> = new Set(['badgeBgColor', 'productCardSelectedBgColor', 'shippingBgColor']);

function tintOf(hex: string): string {
    const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
    const channels = [1, 3, 5].map((start) => parseInt(full.slice(start, start + 2), 16));
    return '#' + channels.map((channel) => Math.round(255 * 0.92 + channel * 0.08).toString(16).padStart(2, '0')).join('');
}

type CheckoutPropKey = Extract<keyof CodCheckoutBlockProps, string>;

type CheckoutFieldKind =
    | 'text'
    | 'textarea'
    | 'color'
    | 'select'
    | 'toggle'
    | 'number'
    | 'spacing';

interface CheckoutField {
    id?: string;
    key: CheckoutPropKey;
    label: string;
    kind?: CheckoutFieldKind;
    /** Additional keys written together by a spacing (four-side) control. */
    keys?: CheckoutPropKey[];
    placeholder?: string;
    hint?: string;
    fallback?: string;
    options?: Array<{ label: string; value: string }>;
    unit?: string | null;
    units?: string[];
    min?: number;
    max?: number;
    step?: number;
    width?: 'full' | 'half';
}

type CheckoutSectionGroup = 'content' | 'styles';

interface CheckoutSection {
    id: string;
    group: CheckoutSectionGroup;
    title: string;
    description: string;
    icon: LucideIcon;
    fields: CheckoutField[];
}

const ALIGN_OPTIONS = [
    { label: 'Left', value: 'left' },
    { label: 'Center', value: 'center' },
    { label: 'Right', value: 'right' },
];

const TEXT_TRANSFORM_OPTIONS = [
    { label: 'Normal', value: 'none' },
    { label: 'Uppercase', value: 'uppercase' },
    { label: 'Lowercase', value: 'lowercase' },
    { label: 'Capitalize', value: 'capitalize' },
];

const BORDER_STYLE_OPTIONS = [
    { label: 'Solid', value: 'solid' },
    { label: 'Dashed', value: 'dashed' },
    { label: 'Dotted', value: 'dotted' },
    { label: 'None', value: 'none' },
];

const FONT_WEIGHT_OPTIONS = [
    { label: 'Light (300)', value: '300' },
    { label: 'Regular (400)', value: '400' },
    { label: 'Medium (500)', value: '500' },
    { label: 'Semibold (600)', value: '600' },
    { label: 'Bold (700)', value: '700' },
    { label: 'Extra Bold (800)', value: '800' },
    { label: 'Black (900)', value: '900' },
];

const IMAGE_FIT_OPTIONS = [
    { label: 'Cover (Crop)', value: 'cover' },
    { label: 'Contain (Fit)', value: 'contain' },
];

const SECTIONS: CheckoutSection[] = [
    {
        id: 'content',
        group: 'content',
        title: 'Header & Content',
        description: 'Control checkout copy and which sections are visible.',
        icon: LayoutTemplate,
        fields: [
            { key: 'showHeader', label: 'Show Header', kind: 'toggle' },
            { key: 'showHeaderBadge', label: 'Show Header Badge', kind: 'toggle' },
            { key: 'showHeaderTitle', label: 'Show Header Title', kind: 'toggle' },
            { key: 'showHeaderSubtitle', label: 'Show Header Subtitle', kind: 'toggle' },
            {
                key: 'headerBadgeText',
                label: 'Badge Text',
                placeholder: 'Fast & Secure Checkout',
            },
            {
                key: 'headerTitle',
                label: 'Header Title',
                placeholder: 'Cash On Delivery Available Nationwide',
            },
            {
                key: 'headerSubtitle',
                label: 'Header Subtitle',
                kind: 'textarea',
                placeholder: 'Pay in cash only after receiving and inspecting your parcel.',
            },
            {
                key: 'headerAlign',
                label: 'Header Alignment',
                kind: 'select',
                options: ALIGN_OPTIONS,
            },
            {
                key: 'showProductSelector',
                label: 'Show Product Selection Cards',
                kind: 'toggle',
            },
            { key: 'showVariants', label: 'Show Variant Buttons', kind: 'toggle' },
            { key: 'showSummary', label: 'Show Order Summary', kind: 'toggle' },
            { key: 'showTrustBadges', label: 'Show Trust Row', kind: 'toggle' },
            { key: 'showRequiredMark', label: 'Show Required (*) Mark', kind: 'toggle' },
            { key: 'trustText1', label: 'Trust Text 1', placeholder: '১০০% ক্যাশ অন ডেলিভারি' },
            {
                key: 'trustText2',
                label: 'Trust Text 2',
                placeholder: 'প্রোডাক্ট দেখে মূল্য পরিশোধ',
            },
            {
                key: 'productsSectionTitle',
                label: 'Products Section Heading',
                placeholder: 'Your Products',
            },
            {
                key: 'productsSectionHintSingle',
                label: 'Single Select Hint',
                placeholder: 'Select Product',
                width: 'half',
            },
            {
                key: 'productsSectionHintMultiple',
                label: 'Multi Select Hint',
                placeholder: 'Multiple Selection',
                width: 'half',
            },
            {
                key: 'billingTitle',
                label: 'Billing Column Heading',
                placeholder: 'Billing details',
                width: 'half',
            },
            {
                key: 'orderSummaryTitle',
                label: 'Order Summary Heading',
                placeholder: 'Your order',
                width: 'half',
            },
            {
                key: 'summaryProductLabel',
                label: 'Summary Product Label',
                placeholder: 'Product',
                width: 'half',
            },
            {
                key: 'summarySubtotalLabel',
                label: 'Summary Subtotal Label',
                placeholder: 'Subtotal',
                width: 'half',
            },
            {
                key: 'summaryShipmentLabel',
                label: 'Summary Shipment Label',
                placeholder: 'Shipment',
                width: 'half',
            },
            {
                key: 'summaryTotalLabel',
                label: 'Summary Total Label',
                placeholder: 'Total',
                width: 'half',
            },
            {
                key: 'paymentTitle',
                label: 'Payment Method Title',
                placeholder: 'Cash on delivery',
            },
            {
                key: 'paymentDescription',
                label: 'Payment Method Description',
                placeholder: 'Pay with cash upon delivery.',
            },
            {
                key: 'privacyNoticeText',
                label: 'Privacy Notice Text',
                kind: 'textarea',
                placeholder:
                    'Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy.',
            },
            {
                key: 'emptyProductMessage',
                label: 'Empty Product Prompt',
                kind: 'textarea',
                placeholder: 'অর্ডার করতে উপরে থেকে একটি প্রোডাক্ট সিলেক্ট করুন অথবা অর্ডার বাটনে ক্লিক করুন।',
            },
        ],
    },
    {
        id: 'checkout-layout',
        group: 'content',
        title: 'Checkout Layout',
        description: 'Choose the checkout and delivery option arrangements.',
        icon: LayoutTemplate,
        fields: [
            {
                key: 'checkoutLayout', label: 'Checkout Columns', kind: 'select', fallback: 'two-column',
                options: [
                    { label: 'Two columns', value: 'two-column' },
                    { label: 'One column', value: 'one-column' },
                ],
                hint: 'Two columns stack on smaller screens.',
            },
            {
                key: 'formSide', label: 'Order Form Side', kind: 'select', fallback: 'left',
                options: [
                    { label: 'Left', value: 'left' },
                    { label: 'Right', value: 'right' },
                ],
                hint: 'Applies to two columns on large screens.',
            },
            {
                key: 'shippingLayout', label: 'Delivery Options Layout', kind: 'select', fallback: 'one-column',
                options: [
                    { label: 'One per row', value: 'one-column' },
                    { label: 'Two per row', value: 'two-column' },
                ],
                hint: 'Changes the arrangement only; delivery rates remain unchanged.',
            },
        ],
    },
    {
        id: 'layout',
        group: 'styles',
        title: 'Layout & Font',
        description: 'Container width, spacing and font.',
        icon: Box,
        fields: [
            {
                key: 'fontFamily',
                label: 'Font Family',
                placeholder: "e.g. 'Hind Siliguri', sans-serif",
                hint: 'Leave empty to inherit the page font.',
            },
            {
                key: 'containerMaxWidth',
                label: 'Content Max Width',
                kind: 'number',
                unit: 'px',
                min: 240,
                max: 1600,
                step: 8,
                placeholder: '1280',
                width: 'half',
            },
            {
                id: 'containerPadding',
                key: 'containerPaddingX',
                label: 'Content Padding (All Sides)',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 120,
                placeholder: '16',
                hint: 'Applied equally to top, bottom, left and right.',
                width: 'half',
            },
            {
                key: 'fieldGap',
                label: 'Gap Between Fields',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '16',
                width: 'half',
            },
        ],
    },
    {
        id: 'card',
        group: 'styles',
        title: 'Card & Header Design',
        description: 'Card surface, header, badge and heading typography.',
        icon: Square,
        fields: [
            {
                key: 'cardBgColor',
                label: 'Card Background',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'cardBorderColor',
                label: 'Card Border Color',
                kind: 'color',
                fallback: '#10b981',
                width: 'half',
            },
            {
                key: 'cardBorderWidth',
                label: 'Card Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 20,
                placeholder: '0',
                width: 'half',
            },
            {
                key: 'cardBorderStyle',
                label: 'Card Border Style',
                kind: 'select',
                options: BORDER_STYLE_OPTIONS,
                width: 'half',
            },
            {
                key: 'cardBorderRadius',
                label: 'Card Border Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '24',
                width: 'half',
            },
            {
                key: 'cardMinHeight',
                label: 'Card Min Height',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 2000,
                placeholder: 'Optional',
                width: 'half',
            },
            {
                id: 'cardPadding',
                key: 'cardPaddingTop',
                keys: [
                    'cardPaddingTop',
                    'cardPaddingRight',
                    'cardPaddingBottom',
                    'cardPaddingLeft',
                ],
                label: 'Card Padding',
                kind: 'spacing',
                unit: 'px',
                step: 1,
            },
            {
                key: 'cardShadow',
                label: 'Card Shadow',
                placeholder: '0 10px 30px -12px rgb(15 23 42 / 0.16)',
                hint: 'Accepts a CSS box-shadow value, or "none".',
            },
            {
                key: 'headerPaddingTop',
                label: 'Header Top Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 160,
                placeholder: '0',
                width: 'half',
            },
            {
                key: 'headerPaddingBottom',
                label: 'Header Bottom Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 160,
                placeholder: '24',
                width: 'half',
            },
            {
                key: 'headerBorderColor',
                label: 'Header Divider Color',
                kind: 'color',
                fallback: '#f1f5f9',
                width: 'half',
            },
            {
                key: 'headerBorderWidth',
                label: 'Header Divider Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 20,
                placeholder: '1',
                width: 'half',
            },
            {
                key: 'bodyPaddingTop',
                label: 'Body Top Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 160,
                placeholder: '24',
                width: 'half',
            },
            {
                key: 'badgeBgColor',
                label: 'Badge Background',
                kind: 'color',
                fallback: '#d1fae5',
                width: 'half',
            },
            {
                key: 'badgeTextColor',
                label: 'Badge Text Color',
                kind: 'color',
                fallback: '#065f46',
                width: 'half',
            },
            {
                key: 'badgeBorderRadius',
                label: 'Badge Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 100,
                placeholder: '9999',
                width: 'half',
            },
            {
                key: 'badgeFontSize',
                label: 'Badge Font Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 40,
                placeholder: '11',
                width: 'half',
            },
            {
                key: 'badgeFontWeight',
                label: 'Badge Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'badgePaddingX',
                label: 'Badge Padding X',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'badgePaddingY',
                label: 'Badge Padding Y',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '4',
                width: 'half',
            },
            {
                key: 'titleColor',
                label: 'Title Color',
                kind: 'color',
                fallback: '#0f172a',
                width: 'half',
            },
            {
                key: 'titleFontSize',
                label: 'Title Font Size',
                kind: 'number',
                unit: 'px',
                min: 10,
                max: 90,
                placeholder: '30',
                width: 'half',
            },
            {
                key: 'titleFontWeight',
                label: 'Title Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'titleLineHeight',
                label: 'Title Line Height',
                kind: 'number',
                unit: null,
                min: 0.8,
                max: 3,
                step: 0.05,
                placeholder: '1.2',
                width: 'half',
            },
            {
                key: 'titleLetterSpacing',
                label: 'Title Letter Spacing',
                kind: 'number',
                units: ['px', 'em'],
                min: -10,
                max: 20,
                step: 0.01,
                placeholder: '0',
                width: 'half',
            },
            {
                key: 'titleMarginBottom',
                label: 'Title Bottom Margin',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 120,
                placeholder: '4',
                width: 'half',
            },
            {
                key: 'subtitleColor',
                label: 'Subtitle Color',
                kind: 'color',
                fallback: '#64748b',
                width: 'half',
            },
            {
                key: 'subtitleFontSize',
                label: 'Subtitle Font Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 50,
                placeholder: '13',
                width: 'half',
            },
            {
                key: 'subtitleLineHeight',
                label: 'Subtitle Line Height',
                kind: 'number',
                unit: null,
                min: 0.8,
                max: 3,
                step: 0.05,
                placeholder: '1.5',
                width: 'half',
            },
            {
                key: 'subtitleLetterSpacing',
                label: 'Subtitle Letter Spacing',
                kind: 'number',
                units: ['px', 'em'],
                min: -10,
                max: 20,
                step: 0.01,
                placeholder: '0',
                width: 'half',
            },
        ],
    },
    {
        id: 'form',
        group: 'styles',
        title: 'Labels & Inputs',
        description: 'Field labels, inputs, placeholders, focus ring and required mark.',
        icon: Type,
        fields: [
            {
                key: 'labelColor',
                label: 'Label Color',
                kind: 'color',
                fallback: '#334155',
                width: 'half',
            },
            {
                key: 'labelFontSize',
                label: 'Label Font Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 30,
                placeholder: '11',
                width: 'half',
            },
            {
                key: 'labelFontWeight',
                label: 'Label Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'labelLineHeight',
                label: 'Label Line Height',
                kind: 'number',
                unit: null,
                min: 0.8,
                max: 3,
                step: 0.05,
                placeholder: '1.35',
                width: 'half',
            },
            {
                key: 'labelLetterSpacing',
                label: 'Label Letter Spacing',
                kind: 'number',
                units: ['px', 'em'],
                min: -10,
                max: 20,
                step: 0.01,
                placeholder: '0.05',
                width: 'half',
            },
            {
                key: 'labelTextTransform',
                label: 'Label Text Transform',
                kind: 'select',
                options: TEXT_TRANSFORM_OPTIONS,
                width: 'half',
            },
            {
                key: 'labelMarginBottom',
                label: 'Label Bottom Margin',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 40,
                placeholder: '4',
                width: 'half',
            },
            {
                key: 'requiredMarkColor',
                label: 'Required Mark Color',
                kind: 'color',
                fallback: '#f43f5e',
                width: 'half',
            },
            {
                key: 'inputBgColor',
                label: 'Input Background',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'inputTextColor',
                label: 'Input Text Color',
                kind: 'color',
                fallback: '#0f172a',
                width: 'half',
            },
            {
                key: 'inputBorderColor',
                label: 'Input Border Color',
                kind: 'color',
                fallback: '#cbd5e1',
                width: 'half',
            },
            {
                key: 'inputBorderWidth',
                label: 'Input Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 10,
                step: 0.5,
                placeholder: '1',
                width: 'half',
            },
            {
                key: 'inputBorderRadius',
                label: 'Input Border Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'inputPaddingX',
                label: 'Input Padding X',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'inputPaddingY',
                label: 'Input Padding Y',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '10',
                width: 'half',
            },
            {
                key: 'inputFontSize',
                label: 'Input Font Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 36,
                placeholder: '14',
                width: 'half',
            },
            {
                key: 'inputFontWeight',
                label: 'Input Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'inputMinHeight',
                label: 'Input Min Height',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 140,
                placeholder: '44',
                width: 'half',
            },
            {
                key: 'inputIconColor',
                label: 'Input Icon Color',
                kind: 'color',
                fallback: '#94a3b8',
                width: 'half',
            },
            {
                key: 'inputPlaceholderColor',
                label: 'Placeholder Color',
                kind: 'color',
                fallback: '#94a3b8',
                width: 'half',
            },
            {
                key: 'inputFocusColor',
                label: 'Focus Border Color',
                kind: 'color',
                fallback: '#10b981',
                width: 'half',
            },
            {
                key: 'inputFocusRingColor',
                label: 'Focus Ring Color',
                placeholder: 'rgba(16, 185, 129, 0.18)',
                hint: 'Accepts rgba() or hex colors.',
            },
            {
                key: 'inputFocusRingWidth',
                label: 'Focus Ring Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 20,
                step: 0.5,
                placeholder: '3',
                width: 'half',
            },
        ],
    },
    {
        id: 'products',
        group: 'styles',
        title: 'Product Cards',
        description: 'Product panel, card, price, image, badge and variant styling.',
        icon: ListChecks,
        fields: [
            {
                key: 'productPanelBgColor',
                label: 'Panel Background',
                kind: 'color',
                fallback: '#f8fafc',
                width: 'half',
            },
            {
                key: 'productPanelBorderColor',
                label: 'Panel Border Color',
                kind: 'color',
                fallback: '#e2e8f0',
                width: 'half',
            },
            {
                key: 'productPanelBorderRadius',
                label: 'Panel Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'productPanelPadding',
                label: 'Panel Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'productPanelTitleColor',
                label: 'Panel Title Color',
                kind: 'color',
                fallback: '#334155',
                width: 'half',
            },
            {
                key: 'productCardGap',
                label: 'Gap Between Cards',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '8',
                width: 'half',
            },
            {
                key: 'productCardBgColor',
                label: 'Card Background',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'selectedMarkColor',
                label: 'Selected Mark Color',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'productCardSelectedBgColor',
                label: 'Selected Card Background',
                kind: 'color',
                fallback: '#ecfdf5',
                width: 'half',
            },
            {
                key: 'productCardBorderColor',
                label: 'Card Border Color',
                kind: 'color',
                fallback: '#e2e8f0',
                width: 'half',
            },
            {
                key: 'productCardSelectedBorderColor',
                label: 'Selected Card Border',
                kind: 'color',
                fallback: '#10b981',
                width: 'half',
            },
            {
                key: 'productCardBorderWidth',
                label: 'Card Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 10,
                step: 0.5,
                placeholder: '1',
                width: 'half',
            },
            {
                key: 'productCardSelectedBorderWidth',
                label: 'Selected Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 10,
                step: 0.5,
                placeholder: '2',
                width: 'half',
            },
            {
                key: 'productCardBorderRadius',
                label: 'Card Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'productCardPadding',
                label: 'Card Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '10',
                width: 'half',
            },
            {
                key: 'productTitleColor',
                label: 'Product Title Color',
                kind: 'color',
                fallback: '#0f172a',
                width: 'half',
            },
            {
                key: 'productTitleFontSize',
                label: 'Product Title Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 32,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'productTitleFontWeight',
                label: 'Product Title Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'productPriceColor',
                label: 'Price Color',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'productPriceFontSize',
                label: 'Price Font Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 32,
                placeholder: '14',
                width: 'half',
            },
            {
                key: 'productOldPriceColor',
                label: 'Old Price Color',
                kind: 'color',
                fallback: '#94a3b8',
                width: 'half',
            },
            {
                key: 'productInfoTextColor',
                label: 'Product Info Color',
                kind: 'color',
                fallback: '#64748b',
                width: 'half',
            },
            {
                key: 'productInfoFontSize',
                label: 'Product Info Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 24,
                placeholder: '10',
                width: 'half',
            },
            {
                key: 'productImageSize',
                label: 'Image Size',
                kind: 'number',
                unit: 'px',
                min: 16,
                max: 240,
                placeholder: '40',
                width: 'half',
            },
            {
                key: 'productImageRadius',
                label: 'Image Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '8',
                width: 'half',
            },
            {
                key: 'productImageFit',
                label: 'Image Fit',
                kind: 'select',
                options: IMAGE_FIT_OPTIONS,
                width: 'half',
            },
            {
                key: 'productBadgeBgColor',
                label: 'Product Badge Background',
                kind: 'color',
                fallback: '#fef3c7',
                width: 'half',
            },
            {
                key: 'productBadgeTextColor',
                label: 'Product Badge Text',
                kind: 'color',
                fallback: '#92400e',
                width: 'half',
            },
            {
                key: 'productBadgeBorderRadius',
                label: 'Product Badge Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 100,
                placeholder: '9999',
                width: 'half',
            },
            {
                key: 'productBadgeFontSize',
                label: 'Product Badge Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 24,
                placeholder: '9',
                width: 'half',
            },
            {
                key: 'variantBgColor',
                label: 'Variant Background',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'variantTextColor',
                label: 'Variant Text Color',
                kind: 'color',
                fallback: '#334155',
                width: 'half',
            },
            {
                key: 'variantBorderColor',
                label: 'Variant Border Color',
                kind: 'color',
                fallback: '#e2e8f0',
                width: 'half',
            },
            {
                key: 'variantSelectedBgColor',
                label: 'Selected Variant Background',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'variantSelectedTextColor',
                label: 'Selected Variant Text',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'variantSelectedBorderColor',
                label: 'Selected Variant Border',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'variantBorderRadius',
                label: 'Variant Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '6',
                width: 'half',
            },
            {
                key: 'variantFontSize',
                label: 'Variant Font Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 24,
                placeholder: '10',
                width: 'half',
            },
        ],
    },
    {
        id: 'shipping',
        group: 'styles',
        title: 'Shipping & Summary',
        description: 'Shipping selector and order summary box styling.',
        icon: Truck,
        fields: [
            {
                key: 'shippingOptionBgColor',
                label: 'Shipping Option Background',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'shippingOptionBorderColor',
                label: 'Shipping Option Border',
                kind: 'color',
                fallback: '#e2e8f0',
                width: 'half',
            },
            {
                key: 'shippingBgColor',
                label: 'Selected Shipping Background',
                kind: 'color',
                fallback: '#ecfdf5',
                width: 'half',
            },
            {
                key: 'shippingTextColor',
                label: 'Shipping Text Color',
                kind: 'color',
                fallback: '#0f172a',
                width: 'half',
            },
            {
                key: 'shippingBorderColor',
                label: 'Selected Shipping Border',
                kind: 'color',
                fallback: '#10b981',
                width: 'half',
            },
            {
                key: 'shippingBorderWidth',
                label: 'Selected Shipping Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 10,
                step: 0.5,
                placeholder: '2',
                width: 'half',
            },
            {
                key: 'shippingBorderRadius',
                label: 'Shipping Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'shippingPadding',
                label: 'Shipping Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '10',
                width: 'half',
            },
            {
                key: 'shippingFontSize',
                label: 'Shipping Font Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 32,
                placeholder: '14',
                width: 'half',
            },
            {
                key: 'shippingFontWeight',
                label: 'Shipping Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'summaryBgColor',
                label: 'Summary Background',
                kind: 'color',
                fallback: '#f8fafc',
                width: 'half',
            },
            {
                key: 'summaryBorderColor',
                label: 'Summary Border Color',
                kind: 'color',
                fallback: '#e2e8f0',
                width: 'half',
            },
            {
                key: 'summaryBorderWidth',
                label: 'Summary Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 10,
                step: 0.5,
                placeholder: '1',
                width: 'half',
            },
            {
                key: 'summaryBorderRadius',
                label: 'Summary Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'summaryPadding',
                label: 'Summary Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '16',
                width: 'half',
            },
            {
                key: 'summaryRowGap',
                label: 'Summary Row Gap',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 60,
                placeholder: '8',
                width: 'half',
            },
            {
                key: 'summaryTextColor',
                label: 'Summary Text Color',
                kind: 'color',
                fallback: '#475569',
                width: 'half',
            },
            {
                key: 'summaryValueColor',
                label: 'Summary Value Color',
                kind: 'color',
                fallback: '#1e293b',
                width: 'half',
            },
            {
                key: 'summaryTotalColor',
                label: 'Total Amount Color',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'summaryTotalFontSize',
                label: 'Total Amount Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 48,
                placeholder: '18',
                width: 'half',
            },
            {
                key: 'summaryFontSize',
                label: 'Summary Font Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 32,
                placeholder: '12',
                width: 'half',
            },
        ],
    },
    {
        id: 'button',
        group: 'styles',
        title: 'Button & Trust Row',
        description: 'Submit button and trust badge styling.',
        icon: Zap,
        fields: [
            {
                key: 'buttonBgColor',
                label: 'Button Background',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'buttonTextColor',
                label: 'Button Text Color',
                kind: 'color',
                fallback: '#ffffff',
                width: 'half',
            },
            {
                key: 'buttonHoverBgColor',
                label: 'Button Hover Background',
                kind: 'color',
                fallback: '#047857',
                width: 'half',
            },
            {
                key: 'buttonBorderColor',
                label: 'Button Border Color',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'buttonBorderWidth',
                label: 'Button Border Width',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 20,
                step: 0.5,
                placeholder: '0',
                width: 'half',
            },
            {
                key: 'buttonBorderRadius',
                label: 'Button Radius',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '12',
                width: 'half',
            },
            {
                key: 'buttonMinHeight',
                label: 'Button Min Height',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 200,
                placeholder: 'Optional',
                width: 'half',
            },
            {
                key: 'buttonPaddingY',
                label: 'Button Padding Y',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '16',
                width: 'half',
            },
            {
                key: 'buttonPaddingX',
                label: 'Button Padding X',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 120,
                placeholder: '24',
                width: 'half',
            },
            {
                key: 'buttonFontSize',
                label: 'Button Font Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 40,
                placeholder: '16',
                width: 'half',
            },
            {
                key: 'buttonFontWeight',
                label: 'Button Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'buttonLetterSpacing',
                label: 'Button Letter Spacing',
                kind: 'number',
                units: ['px', 'em'],
                min: -10,
                max: 20,
                step: 0.01,
                placeholder: '0',
                width: 'half',
            },
            {
                key: 'buttonWidth',
                label: 'Button Width',
                kind: 'select',
                options: [
                    { label: 'Full Width', value: 'full' },
                    { label: 'Auto', value: 'auto' },
                ],
                width: 'half',
            },
            {
                key: 'buttonTextTransform',
                label: 'Button Text Transform',
                kind: 'select',
                options: TEXT_TRANSFORM_OPTIONS,
                width: 'half',
            },
            {
                key: 'buttonShadow',
                label: 'Button Shadow',
                placeholder: '0 20px 25px -5px rgb(5 150 105 / 0.3)',
            },
            {
                key: 'trustTextColor',
                label: 'Trust Text Color',
                kind: 'color',
                fallback: '#64748b',
                width: 'half',
            },
            {
                key: 'trustFontSize',
                label: 'Trust Font Size',
                kind: 'number',
                unit: 'px',
                min: 6,
                max: 24,
                placeholder: '11',
                width: 'half',
            },
            {
                key: 'trustFontWeight',
                label: 'Trust Font Weight',
                kind: 'select',
                options: FONT_WEIGHT_OPTIONS,
                width: 'half',
            },
            {
                key: 'trustIconColor',
                label: 'Trust Icon Color',
                kind: 'color',
                fallback: '#059669',
                width: 'half',
            },
            {
                key: 'trustIconSize',
                label: 'Trust Icon Size',
                kind: 'number',
                unit: 'px',
                min: 8,
                max: 40,
                placeholder: '14',
                width: 'half',
            },
            {
                key: 'trustGap',
                label: 'Trust Item Gap',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '16',
                width: 'half',
            },
            {
                key: 'trustPaddingTop',
                label: 'Trust Row Top Padding',
                kind: 'number',
                unit: 'px',
                min: 0,
                max: 80,
                placeholder: '8',
                width: 'half',
            },
        ],
    },
];

export interface CodCheckoutDesignSettingsProps {
    props: CodCheckoutBlockProps;
    onChange: (key: string, value: unknown) => void;
    /** Writes several props as one undo step. */
    onBatchChange?: (updates: Partial<CodCheckoutBlockProps>) => void;
    mode?: CheckoutSectionGroup;
}

function toText(value: unknown): string {
    return value === undefined || value === null ? '' : String(value);
}

export function CodCheckoutDesignSettings({
    props,
    onChange,
    onBatchChange,
    mode = 'styles',
}: CodCheckoutDesignSettingsProps) {
    const { bn, t } = useInspectorLabels();
    const visibleSections = SECTIONS.filter((section) => section.group === mode);
    const isStylesMode = mode === 'styles';
    const pageSettings = useBuilderStore((state) => state.ast.settings);
    const themePrimaryColor = useBuilderStore((state) => state.themePrimaryColor);
    const themeColor = resolveEffectivePagePrimaryColor(pageSettings, themePrimaryColor);
    const accentHex = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(props.accentColor ?? '') ? String(props.accentColor) : themeColor;

    const fallbackOf = (field: CheckoutField): string | undefined => {
        if (!THEME_KEYS.has(field.key)) return field.fallback;
        return TINT_KEYS.has(field.key) ? tintOf(accentHex) : accentHex;
    };
    const applyBatch = (updates: Partial<CodCheckoutBlockProps>) => {
        if (onBatchChange) {
            onBatchChange(updates);
            return;
        }
        Object.entries(updates).forEach(([key, value]) => onChange(key, value));
    };

    const renderField = (field: CheckoutField) => {
        const rawValue = props[field.key];
        const value = toText(rawValue);

        switch (field.kind) {
            case 'toggle':
                return (
                    <ToggleControl
                        label={t(field.label)}
                        checked={rawValue === undefined ? true : Boolean(rawValue)}
                        onChange={(checked) => onChange(field.key, checked)}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );

            case 'color':
                return (
                    <ColorControl
                        label={t(field.label)}
                        value={value}
                        fallback={fallbackOf(field)}
                        onChange={(next) => onChange(field.key, next)}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );

            case 'select':
                return (
                    <SelectControl
                        label={t(field.label)}
                        value={value || field.fallback || ''}
                        options={(field.options || []).map(option => ({ ...option, label: t(option.label) }))}
                        onChange={(next) => onChange(field.key, next)}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );

            case 'textarea':
                return (
                    <TextareaControl
                        label={t(field.label)}
                        value={value}
                        placeholder={field.placeholder}
                        onChange={(next) => onChange(field.key, next)}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );

            case 'number':
                return (
                    <NumberUnitControl
                        label={t(field.label)}
                        value={value}
                        onChange={(next) => onChange(field.key, next)}
                        unit={field.unit === undefined ? 'px' : field.unit}
                        units={field.units}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        placeholder={field.placeholder}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );

            case 'spacing': {
                const keys = field.keys || [];
                const rawValues = keys.map((key) => toText(props[key]));
                const values: [string, string, string, string] = [
                    rawValues[0] ?? '',
                    rawValues[1] ?? '',
                    rawValues[2] ?? '',
                    rawValues[3] ?? '',
                ];

                return (
                    <SpacingControl
                        label={t(field.label)}
                        values={values}
                        onChange={(nextValues) => {
                            keys.forEach((key, index) => {
                                onChange(key, nextValues[index]);
                            });
                        }}
                        unit={field.unit === null ? '' : field.unit || 'px'}
                        step={field.step}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );
            }

            default:
                return (
                    <TextControl
                        label={t(field.label)}
                        value={value}
                        placeholder={field.placeholder}
                        onChange={(next) => onChange(field.key, next)}
                        hint={field.hint ? t(field.hint) : undefined}
                    />
                );
        }
    };

    return (
        <div className="space-y-2">
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2">
                <div className="flex items-center space-x-1.5 text-[10.5px] font-bold text-indigo-900">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{isStylesMode ? 'Checkout Designer' : (bn ? 'Checkout কনটেন্ট' : 'Checkout Content')}</span>
                </div>
                <p className="mt-0.5 text-[9.5px] leading-relaxed text-indigo-700">
                    {isStylesMode
                        ? (bn ? 'Card, Input, পণ্য, শিপিং, সারাংশ ও Button-এর Style নির্ধারণ করুন। বাইরের Background, Spacing ও Width নিচের সেকশনে পাবেন।' : 'Fine-tune every card, input, product, shipping, summary and button token. Outer background, spacing and width live in the Background and Spacing sections below.')
                        : (bn ? 'Checkout-এর লেখা, দৃশ্যমান সেকশন ও ফর্মের লেবেল বা Placeholder সম্পাদনা করুন। Color, Spacing, Border ও Typography Styles ট্যাবে পাবেন।' : 'Edit checkout copy, visible sections and form labels or placeholders. Colors, spacing, borders and typography are available in the Styles tab.')}
                </p>
            </div>

            {isStylesMode && <CheckoutQuickLook props={props} themeColor={themeColor} onBatchChange={applyBatch} />}

            {visibleSections.map((section) => (
                <ControlSection
                    key={section.id}
                    title={t(section.title)}
                    description={t(section.description)}
                    icon={section.icon}
                    defaultOpen={section.id === 'content' || section.id === 'checkout-layout' || section.id === 'layout' || section.id === 'card'}
                >
                    <ControlGrid>
                        {section.fields.map((field) => (
                            <div
                                key={field.id || field.key}
                                className={field.width === 'half' ? '' : 'col-span-2'}
                            >
                                {renderField(field)}
                            </div>
                        ))}
                    </ControlGrid>
                </ControlSection>
            ))}

            {isStylesMode && (
                <SettingsNotice tone="warning">
                    {bn ? 'নিরাপত্তার জন্য যেসব মানে নিচের কোড থাকে সেগুলো গ্রহণ করা হয় না:' : 'For security, values containing'}{' '}
                    <code className="font-mono">url()</code>,{' '}
                    <code className="font-mono">@import</code>,{' '}
                    <code className="font-mono">expression()</code> {bn ? 'অথবা' : 'or'}{' '}
                    <code className="font-mono">;</code> {bn ? '' : 'are rejected.'}
                </SettingsNotice>
            )}
        </div>
    );
}
