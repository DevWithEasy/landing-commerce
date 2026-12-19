import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import {
    AlignLeft,
    Box,
    Image as ImageIcon,
    LayoutGrid,
    MousePointerClick,
    Palette,
    Plus,
    Sparkles,
    Trash2,
    Type,
} from 'lucide-react';
import { DEVICE_LABELS } from '../../styleSystem';
import { useBuilderStore } from '../../stores/useBuilderStore';
import { MediaField } from '../MediaPickerModal';
import { CtaDestinationControl } from '../CtaDestinationControl';
import {
    AlignmentControl,
    ColorControl,
    ControlGrid,
    ControlSection,
    IconPickerControl,
    NumberUnitControl,
    SelectControl,
    SettingsNotice,
    SliderControl,
    TextControl,
    TextareaControl,
    ToggleControl,
} from '../controls';
import type {
    Block,
    ButtonBlockProps,
    ContainerBlockProps,
    GridBlockProps,
    HeadingBlockProps,
    ImageBlockProps,
    ImageTextBlockProps,
    TextBlockProps,
    ViewportMode,
} from '@/types';

export interface BlockInspectorProps<TProps> {
    block: Block;
    props: TProps;
    viewport: ViewportMode;
    products?: Array<{
        id: number;
        title: string;
        slug?: string;
        regular_price?: string | number;
        sale_price?: string | number | null;
    }>;
    onChange: (key: string, value: unknown) => void;
}


const basicLabels: Record<string, string> = {
    "Design": "ডিজাইন",
    "Design Variant": "ডিজাইন ভ্যারিয়েন্ট",
    "Default (Classic)": "ডিফল্ট (ক্লাসিক)",
    "Pill Glow": "পিল গ্লো",
    "Soft Glass": "সফট গ্লাস",
    "Container Layout": "কন্টেইনার লেআউট",
    "Flex Direction & Wrap": "ফ্লেক্সের দিক ও র‍্যাপ",
    "Direction": "দিক",
    "Vertical (Column)": "উল্লম্ব (কলাম)",
    "Horizontal (Row)": "অনুভূমিক (সারি)",
    "Flex Wrap": "ফ্লেক্স র‍্যাপ",
    "No Wrap": "র‍্যাপ নয়",
    "Wrap": "র‍্যাপ",
    "Alignment & Gap": "অ্যালাইনমেন্ট ও ফাঁক",
    "Justify Content": "কনটেন্ট জাস্টিফাই",
    "Start": "শুরু",
    "Center": "মাঝে",
    "End": "শেষ",
    "Space Between": "মাঝে ফাঁক",
    "Space Around": "চারপাশে ফাঁক",
    "Space Evenly": "সমান ফাঁক",
    "Align Items": "আইটেম অ্যালাইন",
    "Stretch": "প্রসারিত",
    "Items Gap": "আইটেমের ফাঁক",
    "Grid Layout": "গ্রিড লেআউট",
    "Column Gap": "কলামের ফাঁক",
    "Row Gap": "সারির ফাঁক",
    "Justify Items": "আইটেম জাস্টিফাই",
    "Heading Content": "শিরোনামের কনটেন্ট",
    "https://... or #cod-checkout": "https://... অথবা #cod-checkout",
    "Title": "শিরোনাম",
    "HTML Tag": "HTML ট্যাগ",
    "Alignment": "অ্যালাইনমেন্ট",
    "Heading Typography": "শিরোনামের টাইপোগ্রাফি",
    "Text Color": "লেখার রং",
    "Font Size": "ফন্টের আকার",
    "Font Weight": "ফন্টের ওজন",
    "Regular (400)": "সাধারণ (400)",
    "Medium (500)": "মাঝারি (500)",
    "SemiBold (600)": "সেমিবোল্ড (600)",
    "Bold (700)": "বোল্ড (700)",
    "Extra Bold (800)": "অতিরিক্ত বোল্ড (800)",
    "Black (900)": "ভারী (900)",
    "Text Content": "টেক্সট কনটেন্ট",
    "Paragraph": "অনুচ্ছেদ",
    "Typography": "টাইপোগ্রাফি",
    "Line Height": "লাইনের উচ্চতা",
    "Content": "কনটেন্ট",
    "Heading": "শিরোনাম",
    "Description": "বিবরণ",
    "Image": "ছবি",
    "Choose image": "ছবি বেছে নিন",
    "Image description (alt text)": "ছবির বিবরণ (alt text)",
    "Layout": "লেআউট",
    "Image on desktop / tablet": "ডেস্কটপ / ট্যাবলেটে ছবি",
    "Left": "বামে",
    "Right": "ডানে",
    "Image on mobile": "মোবাইলে ছবি",
    "Before text": "লেখার আগে",
    "After text": "লেখার পরে",
    "Button": "বাটন",
    "Show button": "বাটন দেখান",
    "Button text": "বাটনের লেখা",
    "Button background": "বাটনের ব্যাকগ্রাউন্ড",
    "Button text color": "বাটনের লেখার রং",
    "Image Source": "ছবির উৎস",
    "Choose Image": "ছবি বেছে নিন",
    "Alt Text": "অল্ট টেক্সট",
    "Caption": "ক্যাপশন",
    "Framing & Link": "ফ্রেম ও লিংক",
    "Image Alignment": "ছবির অ্যালাইনমেন্ট",
    "Aspect Ratio": "অনুপাত",
    "Auto (Original)": "স্বয়ংক্রিয় (মূল)",
    "Square (1:1)": "বর্গ (1:1)",
    "Landscape (4:3)": "আড়াআড়ি (4:3)",
    "Widescreen (16:9)": "প্রশস্ত (16:9)",
    "Click Link URL": "ক্লিক লিংকের URL",
    "Button Content & Action": "বাটনের কনটেন্ট ও অ্যাকশন",
    "Button Text": "বাটনের লেখা",
    "Sub-Label (Optional)": "উপলেবেল (ঐচ্ছিক)",
    "Icon": "আইকন",
    "None": "নেই",
    "Arrow Right": "ডান তীর",
    "Shopping Cart": "শপিং কার্ট",
    "Phone Call": "ফোন কল",
    "WhatsApp / Chat": "হোয়াটসঅ্যাপ / চ্যাট",
    "Sparkles": "স্পার্কল",
    "Icon Position": "আইকনের অবস্থান",
    "Link to Product (Auto-select in Checkout)": "পণ্যের সঙ্গে যুক্ত করুন (চেকআউটে স্বয়ংক্রিয় নির্বাচন)",
    "When clicked, automatically selects this product in the Checkout block and scrolls there.": "ক্লিক করলে চেকআউট ব্লকে এই পণ্য স্বয়ংক্রিয়ভাবে নির্বাচিত হবে ও সেখানে নিয়ে যাবে।",
    "-- None (Normal Link) --": "-- নেই (সাধারণ লিংক) --",
    "Size": "আকার",
    "Small": "ছোট",
    "Medium": "মাঝারি",
    "Large": "বড়",
    "Extra Large": "অতিরিক্ত বড়",
    "Width": "প্রস্থ",
    "Auto (Fit)": "স্বয়ংক্রিয় (ফিট)",
    "Full Width": "পূর্ণ প্রস্থ",
    "Button Appearance": "বাটনের চেহারা",
    "Style Variant": "স্টাইলের ধরন",
    "Solid Fill": "সলিড ফিল",
    "Gradient Fill": "গ্রেডিয়েন্ট ফিল",
    "Outline Border": "আউটলাইন বর্ডার",
    "Border / Accent": "বর্ডার / অ্যাকসেন্ট",
    "Background": "ব্যাকগ্রাউন্ড",
    "Gradient End Color": "গ্রেডিয়েন্টের শেষ রং",
    "Border Radius": "বর্ডারের বাঁক",
    "Pulse Animation": "পালস অ্যানিমেশন",
    "Adds an attention-grabbing pulse effect to the CTA button.": "CTA বাটনে দৃষ্টি আকর্ষণের পালস ইফেক্ট যোগ করে।",
    "Enter headline...": "শিরোনাম লিখুন...",
    "Enter paragraph text...": "অনুচ্ছেদের লেখা লিখুন...",
    "Image description for SEO": "SEO-এর জন্য ছবির বিবরণ",
    "Optional caption below image": "ছবির নিচে ঐচ্ছিক ক্যাপশন"
};
const basicTechnicalLabels = new Set<string>(["Container Layout", "Flex Direction & Wrap", "Flex Wrap", "Alignment & Gap", "Justify Content", "Align Items", "Items Gap", "Grid Layout", "Column Gap", "Row Gap", "Justify Items", "Alignment", "Heading Typography", "Text Color", "Font Size", "Font Weight", "Typography", "Line Height", "Layout", "Button background", "Button text color", "Image Alignment", "Aspect Ratio", "Width", "Full Width", "Button Appearance", "Style Variant", "Solid Fill", "Gradient Fill", "Outline Border", "Border / Accent", "Background", "Gradient End Color", "Border Radius", "Pulse Animation"]);
const useBasicLabels = () => { const bn = useAdminLanguage() === 'bn'; return { bn, t: (label: string) => bn && !basicTechnicalLabels.has(label) ? (basicLabels[label] ?? label) : label }; };

const HEADING_COLOR_SWATCHES = ['#0f172a', '#1e293b', '#475569', '#059669', '#dc2626', '#ffffff'];
const TEXT_COLOR_SWATCHES = ['#334155', '#0f172a', '#64748b', '#059669', '#ffffff'];
const BUTTON_BG_SWATCHES = ['#059669', '#16a34a', '#2563eb', '#4f46e5', '#dc2626', '#0f172a'];

export function ContainerBlockInspector({
    block,
    props: p,
    onChange,
}: BlockInspectorProps<ContainerBlockProps>) {
    const { bn, t } = useBasicLabels();
    const updateBlockProps = useBuilderStore((state) => state.updateBlockProps);
    const childCount = block.children?.length ?? 0;

    const CONTAINER_PRESETS: Array<{ label: string; patch: Partial<ContainerBlockProps> }> = [
        {
            label: bn ? 'উল্লম্ব স্ট্যাক' : 'Stack Vertical',
            patch: { direction: 'column', wrap: 'nowrap', justifyContent: 'flex-start', alignItems: 'stretch', gap: '16px' },
        },
        {
            label: bn ? 'সমান রো (Row)' : 'Row Split',
            patch: { direction: 'row', wrap: 'wrap', justifyContent: 'flex-start', alignItems: 'stretch', gap: '16px' },
        },
        {
            label: bn ? 'দুই পাশে (Split)' : 'Space Between',
            patch: { direction: 'row', wrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' },
        },
        {
            label: bn ? 'মাঝে হিরো বক্স' : 'Centered Box',
            patch: { direction: 'column', wrap: 'nowrap', justifyContent: 'center', alignItems: 'center', gap: '12px' },
        },
    ];

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg border border-primary-200 bg-primary-50/70 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                    <Box className="h-4 w-4 text-primary-600" />
                    <span className="font-bold text-primary-900">{t('Container Layout')}</span>
                </div>
                <span className="rounded-full bg-primary-200/60 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-primary-800">
                    {childCount} {bn ? 'টি ব্লক' : childCount === 1 ? 'child' : 'children'}
                </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 space-y-1.5">
                <span className="block text-[10px] font-semibold text-gray-600">
                    {bn ? 'এক-ক্লিক লেআউট প্রিসেট' : 'Quick Layout Presets'}
                </span>
                <div className="grid grid-cols-2 gap-1">
                    {CONTAINER_PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => updateBlockProps(block.id, preset.patch)}
                            className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[10px] font-semibold text-slate-700 transition hover:border-primary-500 hover:bg-primary-50 hover:text-primary-900"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            <ControlSection title={t("Flex Direction & Wrap")} icon={Box} defaultOpen>
                <div>
                    <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                        {t('Direction')}
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                        {[
                            { value: 'column', label: t("Vertical (Column)") },
                            { value: 'row', label: t("Horizontal (Row)") },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => onChange('direction', opt.value)}
                                className={`h-7 rounded-md border px-2 text-[10.5px] font-medium transition ${
                                    (p.direction || 'column') === opt.value
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-900 ring-1 ring-primary-500'
                                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                        {t('Flex Wrap')}
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                        {[
                            { value: 'nowrap', label: t("No Wrap") },
                            { value: 'wrap', label: t("Wrap") },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => onChange('wrap', opt.value)}
                                className={`h-7 rounded-md border px-2 text-[10.5px] font-medium transition ${
                                    (p.wrap || 'nowrap') === opt.value
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-900 ring-1 ring-primary-500'
                                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </ControlSection>

            <ControlSection title={t("Alignment & Gap")} icon={LayoutGrid} defaultOpen>
                <ControlGrid>
                    <SelectControl
                        label={t("Justify Content")}
                        value={p.justifyContent || 'flex-start'}
                        options={[
                            { label: t("Start"), value: 'flex-start' },
                            { label: t("Center"), value: 'center' },
                            { label: t("End"), value: 'flex-end' },
                            { label: t("Space Between"), value: 'space-between' },
                            { label: t("Space Around"), value: 'space-around' },
                            { label: t("Space Evenly"), value: 'space-evenly' },
                        ]}
                        onChange={(value) => onChange('justifyContent', value)}
                    />
                    <SelectControl
                        label={t("Align Items")}
                        value={p.alignItems || 'stretch'}
                        options={[
                            { label: t("Stretch"), value: 'stretch' },
                            { label: t("Start"), value: 'flex-start' },
                            { label: t("Center"), value: 'center' },
                            { label: t("End"), value: 'flex-end' },
                        ]}
                        onChange={(value) => onChange('alignItems', value)}
                    />
                </ControlGrid>

                <SliderControl
                    label={t("Items Gap")}
                    value={p.gap || '16px'}
                    unit="px"
                    min={0}
                    max={96}
                    step={2}
                    placeholder="16px"
                    onChange={(value) => onChange('gap', value)}
                />
            </ControlSection>
        </div>
    );
}

export function GridBlockInspector({
    block,
    props: p,
    viewport,
    onChange,
}: BlockInspectorProps<GridBlockProps>) {
    const { bn, t } = useBasicLabels();
    const updateBlockProps = useBuilderStore((state) => state.updateBlockProps);
    const numberValue = (value: string, fallback: number) => {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    };

    const GRID_PRESETS: Array<{ label: string; cols: number; template: string; fractions: number[] }> = [
        { label: '50 / 50', cols: 2, template: '1fr 1fr', fractions: [1, 1] },
        { label: '60 / 40', cols: 2, template: '3fr 2fr', fractions: [3, 2] },
        { label: '70 / 30', cols: 2, template: '7fr 3fr', fractions: [7, 3] },
        { label: '33 / 33 / 33', cols: 3, template: '1fr 1fr 1fr', fractions: [1, 1, 1] },
        { label: '25 / 50 / 25', cols: 3, template: '1fr 2fr 1fr', fractions: [1, 2, 1] },
        { label: '25 / 25 / 25 / 25', cols: 4, template: '1fr 1fr 1fr 1fr', fractions: [1, 1, 1, 1] },
    ];

    const alignOptions = [
        { label: t("Stretch"), value: 'stretch' },
        { label: t("Start"), value: 'start' },
        { label: t("Center"), value: 'center' },
        { label: t("End"), value: 'end' },
    ];

    const activeColumnsKey =
        viewport === 'mobile'
            ? 'mobileColumns'
            : viewport === 'tablet'
              ? 'tabletColumns'
              : 'columns';

    const activeColumnsValue =
        viewport === 'mobile'
            ? (p.mobileColumns ?? 1)
            : viewport === 'tablet'
              ? (p.tabletColumns ?? Math.min(p.columns ?? 3, 2))
              : (p.columns ?? 3);

    return (
        <div className="space-y-2">
            <ControlSection title={t("Grid Layout")} icon={LayoutGrid} defaultOpen>
                <div className="space-y-1.5">
                    <span className="block text-[10px] font-semibold text-gray-600">
                        {bn ? 'কলামের গঠন প্রিসেট (১-ক্লিক)' : 'Column Structure Presets'}
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                        {GRID_PRESETS.map((preset) => {
                            const active = (p.columnTemplate || '') === preset.template;
                            return (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() =>
                                        updateBlockProps(block.id, {
                                            columns: preset.cols,
                                            columnTemplate: preset.template,
                                        })
                                    }
                                    title={preset.label}
                                    className={`flex flex-col items-stretch gap-1 rounded-md border p-1.5 transition ${
                                        active
                                            ? 'border-primary-600 bg-primary-50 text-primary-900 ring-1 ring-primary-500'
                                            : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                    }`}
                                >
                                    <span className="flex h-3 w-full gap-0.5">
                                        {preset.fractions.map((fr, idx) => (
                                            <span
                                                key={idx}
                                                style={{ flexGrow: fr }}
                                                className={`rounded-[2px] ${active ? 'bg-primary-500' : 'bg-slate-300'}`}
                                            />
                                        ))}
                                    </span>
                                    <span className="text-center text-[9px] font-semibold leading-none">
                                        {preset.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <SliderControl
                    label={`Columns (${DEVICE_LABELS[viewport]})`}
                    value={String(activeColumnsValue)}
                    unit={null}
                    min={1}
                    max={6}
                    step={1}
                    onChange={(value) => {
                        const nextCols = numberValue(value, activeColumnsValue);
                        if (activeColumnsKey === 'columns') {
                            updateBlockProps(block.id, { columns: nextCols, columnTemplate: '' });
                            return;
                        }
                        onChange(activeColumnsKey, nextCols);
                    }}
                />

                <ControlGrid>
                    <NumberUnitControl
                        label={t("Column Gap")}
                        value={p.columnGap ?? '16px'}
                        unit="px"
                        min={0}
                        max={120}
                        onChange={(value) => onChange('columnGap', value)}
                    />
                    <NumberUnitControl
                        label={t("Row Gap")}
                        value={p.rowGap ?? '16px'}
                        unit="px"
                        min={0}
                        max={120}
                        onChange={(value) => onChange('rowGap', value)}
                    />
                    <SelectControl
                        label={t("Align Items")}
                        value={p.alignItems ?? 'stretch'}
                        options={alignOptions}
                        onChange={(value) => onChange('alignItems', value)}
                    />
                    <SelectControl
                        label={t("Justify Items")}
                        value={p.justifyItems ?? 'stretch'}
                        options={alignOptions}
                        onChange={(value) => onChange('justifyItems', value)}
                    />
                </ControlGrid>
            </ControlSection>

            <SettingsNotice>
                {bn ? 'সক্রিয় ডিভাইস অনুযায়ী গ্রিডের ব্লক responsive কলামে সাজে। ভেতরের ব্লক সাজাতে বা ক্রম বদলাতে নেভিগেটর ব্যবহার করুন।' : 'Grid children flow into responsive columns based on the active device breakpoint. Use the Navigator to nest or reorder blocks inside.'}
            </SettingsNotice>
        </div>
    );
}

export function HeadingBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<HeadingBlockProps>) {
    const { t } = useBasicLabels();
    return (
        <div className="space-y-2">
            <ControlSection title={t("Heading Content")} icon={Type} defaultOpen>
                <TextareaControl
                    label={t("Title")}
                    value={p.text || ''}
                    rows={3}
                    placeholder={t("Enter headline...")}
                    onChange={(value) => onChange('text', value)}
                />

                <div>
                    <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                        {t('HTML Tag')}
                    </span>
                    <div className="grid grid-cols-6 gap-1">
                        {(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => onChange('tag', tag)}
                                className={`h-7 rounded-md border text-[10.5px] font-bold uppercase transition ${
                                    (p.tag || 'h2') === tag
                                        ? 'border-primary-600 bg-primary-50 text-primary-900 ring-1 ring-primary-500'
                                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>
                </div>

                <AlignmentControl
                    label={t("Alignment")}
                    value={p.align || 'left'}
                    onChange={(value) => onChange('align', value)}
                />
            </ControlSection>

            <ControlSection title={t("Heading Typography")} icon={Palette} defaultOpen>
                <ColorControl
                    label={t("Text Color")}
                    value={p.color || ''}
                    fallback="#0f172a"
                    presets={HEADING_COLOR_SWATCHES}
                    onChange={(value) => onChange('color', value)}
                />

                <SliderControl
                    label={t("Font Size")}
                    value={p.fontSize || ''}
                    unit="px"
                    min={12}
                    max={96}
                    placeholder="32px"
                    onChange={(value) => onChange('fontSize', value)}
                />

                <SelectControl
                    label={t("Font Weight")}
                    value={p.fontWeight || '700'}
                    options={[
                        { label: t("Regular (400)"), value: '400' },
                        { label: t("Medium (500)"), value: '500' },
                        { label: t("SemiBold (600)"), value: '600' },
                        { label: t("Bold (700)"), value: '700' },
                        { label: t("Extra Bold (800)"), value: '800' },
                        { label: t("Black (900)"), value: '900' },
                    ]}
                    onChange={(value) => onChange('fontWeight', value)}
                />
            </ControlSection>
        </div>
    );
}

export function TextBlockInspector({ props: p, onChange }: BlockInspectorProps<TextBlockProps>) {
    const { t } = useBasicLabels();
    return (
        <div className="space-y-2">
            <ControlSection title={t("Text Content")} icon={AlignLeft} defaultOpen>
                <TextareaControl
                    label={t("Paragraph")}
                    value={p.content || ''}
                    rows={5}
                    placeholder={t("Enter paragraph text...")}
                    onChange={(value) => onChange('content', value)}
                />

                <AlignmentControl
                    label={t("Alignment")}
                    value={p.align || 'left'}
                    onChange={(value) => onChange('align', value)}
                />
            </ControlSection>

            <ControlSection title={t("Typography")} icon={Palette} defaultOpen>
                <ColorControl
                    label={t("Text Color")}
                    value={p.color || ''}
                    fallback="#334155"
                    presets={TEXT_COLOR_SWATCHES}
                    onChange={(value) => onChange('color', value)}
                />

                <SliderControl
                    label={t("Font Size")}
                    value={p.fontSize || ''}
                    unit="px"
                    min={10}
                    max={48}
                    placeholder="16px"
                    onChange={(value) => onChange('fontSize', value)}
                />

                <NumberUnitControl
                    label={t("Line Height")}
                    value={p.lineHeight || ''}
                    unit={null}
                    min={0.8}
                    max={3}
                    step={0.05}
                    placeholder="1.6"
                    onChange={(value) => onChange('lineHeight', value)}
                />
            </ControlSection>
        </div>
    );
}

export function ImageTextBlockInspector({ props: p, onChange }: BlockInspectorProps<ImageTextBlockProps>) {
    const { t } = useBasicLabels();
    const bn = useAdminLanguage() === 'bn';
    return (
        <div className="space-y-2">
            <ControlSection title={t("Content")} icon={Type} defaultOpen>
                <TextControl label={t("Heading")} value={p.title || ''} onChange={(value) => onChange('title', value)} />
                <TextareaControl label={t("Description")} value={p.description || ''} rows={4} onChange={(value) => onChange('description', value)} />
            </ControlSection>
            <ControlSection title={t("Image")} icon={ImageIcon}>
                <MediaField label={t("Choose image")} value={p.imageUrl || ''} onChange={(value) => onChange('imageUrl', value)} />
                <TextControl label={t("Image description (alt text)")} value={p.altText || ''} onChange={(value) => onChange('altText', value)} />
                <TextControl label={t("Badge Text")} value={p.badgeText || ''} placeholder={t("Best seller")} onChange={(value) => onChange('badgeText', value)} />
            </ControlSection>
            <ControlSection title={t("Mini Metrics")} icon={LayoutGrid}>
                {(p.metrics ?? []).map((metric, idx) => (
                    <div key={metric.id || idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold">{bn ? 'মেট্রিক' : 'Metric'} {idx + 1}</span>
                            <button
                                type="button"
                                aria-label={`${t('Metric')} ${idx + 1} ${t('remove')}`}
                                onClick={() => onChange('metrics', (p.metrics ?? []).filter((_, i) => i !== idx))}
                                className="rounded p-1 text-rose-600 hover:bg-white"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <TextControl label={t("Value")} value={metric.value || ''} onChange={(value) => onChange('metrics', (p.metrics ?? []).map((m, i) => (i === idx ? { ...m, value } : m)))} />
                        <TextControl label={t("Label")} value={metric.label || ''} onChange={(value) => onChange('metrics', (p.metrics ?? []).map((m, i) => (i === idx ? { ...m, label: value } : m)))} />
                    </div>
                ))}
                <button
                    type="button"
                    disabled={(p.metrics ?? []).length >= 4}
                    onClick={() => onChange('metrics', [...(p.metrics ?? []), { value: '', label: '' }])}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"
                >
                    <Plus className="h-4 w-4" />
                    {t("Add metric")}
                </button>
            </ControlSection>
            <ControlSection title={t("Layout")} icon={LayoutGrid}>
                <SelectControl label={t("Image on desktop / tablet")} value={p.imagePosition || 'left'} options={[{ label: t("Left"), value: 'left' }, { label: t("Right"), value: 'right' }]} onChange={(value) => onChange('imagePosition', value)} />
                <SelectControl label={t("Image on mobile")} value={p.mobileImagePosition || 'first'} options={[{ label: t("Before text"), value: 'first' }, { label: t("After text"), value: 'last' }]} onChange={(value) => onChange('mobileImagePosition', value)} />
            </ControlSection>
            <ControlSection title={t("Button")} icon={MousePointerClick}>
                <ToggleControl label={t("Show button")} checked={p.showButton !== false} onChange={(value) => onChange('showButton', value)} />
                {p.showButton !== false && <>
                    <TextControl label={t("Button text")} value={p.buttonText || ''} onChange={(value) => onChange('buttonText', value)} />
                    <CtaDestinationControl value={p.buttonTarget || ''} emptyMeansCheckout={false} allowClear onChange={(value) => onChange('buttonTarget', value)} />
                    <ColorControl label={t("Button background")} value={p.buttonBgColor || ''} fallback="#16a34a" onChange={(value) => onChange('buttonBgColor', value)} />
                    <ColorControl label={t("Button text color")} value={p.buttonTextColor || ''} fallback="#ffffff" onChange={(value) => onChange('buttonTextColor', value)} />
                </>}
            </ControlSection>
        </div>
    );
}

export function ImageBlockInspector({ props: p, onChange }: BlockInspectorProps<ImageBlockProps>) {
    const { t } = useBasicLabels();
    return (
        <div className="space-y-2">
            <ControlSection title={t("Image Source")} icon={ImageIcon} defaultOpen>
                <MediaField
                    label={t("Choose Image")}
                    value={p.imageUrl || ''}
                    onChange={(value) => onChange('imageUrl', value)}
                    placeholder="https://images.unsplash.com/..."
                />

                <TextControl
                    label={t("Alt Text")}
                    value={p.altText || ''}
                    placeholder={t("Image description for SEO")}
                    onChange={(value) => onChange('altText', value)}
                />

                <TextControl
                    label={t("Caption")}
                    value={p.caption || ''}
                    placeholder={t("Optional caption below image")}
                    onChange={(value) => onChange('caption', value)}
                />
            </ControlSection>

            <ControlSection title={t("Framing & Link")} icon={LayoutGrid} defaultOpen>
                <AlignmentControl
                    label={t("Image Alignment")}
                    value={p.align || 'center'}
                    onChange={(value) => onChange('align', value)}
                />

                <SelectControl
                    label={t("Aspect Ratio")}
                    value={p.aspectRatio || 'auto'}
                    options={[
                        { label: t("Auto (Original)"), value: 'auto' },
                        { label: t("Square (1:1)"), value: '1/1' },
                        { label: t("Landscape (4:3)"), value: '4/3' },
                        { label: t("Widescreen (16:9)"), value: '16/9' },
                    ]}
                    onChange={(value) => onChange('aspectRatio', value)}
                />

                <TextControl
                    label={t("Click Link URL")}
                    value={p.linkUrl || ''}
                    placeholder={t('https://... or #cod-checkout')}
                    onChange={(value) => onChange('linkUrl', value)}
                />
            </ControlSection>
        </div>
    );
}

export function ButtonBlockInspector({
    props: p,
    onChange,
}: BlockInspectorProps<ButtonBlockProps>) {
    const { bn, t } = useBasicLabels();
    const availableProducts = useBuilderStore((state) => state.availableProducts);

    return (
        <div className="space-y-2">
            <ControlSection title={t("Design")} icon={MousePointerClick}>
                <SelectControl
                    label={t("Design Variant")}
                    value={(p.designVariant as string) || ''}
                    options={[
                        { label: t("Default (Classic)"), value: '' },
                        { label: t("Pill Glow"), value: 'pill-glow' },
                        { label: t("Soft Glass"), value: 'soft-glass' },
                    ]}
                    onChange={(value) => onChange('designVariant', value as ButtonBlockProps['designVariant'])}
                />
            </ControlSection>

            <ControlSection title={t("Button Content & Action")} icon={MousePointerClick} defaultOpen>
                <TextControl
                    label={t("Button Text")}
                    value={p.text || ''}
                    placeholder={bn ? 'অর্ডার করতে ক্লিক করুন' : 'Click to order'}
                    onChange={(value) => onChange('text', value)}
                />

                <TextControl
                    label={t("Sub-Label (Optional)")}
                    value={p.subText || ''}
                    placeholder={bn ? 'যেমন: কোনো অগ্রিম পেমেন্ট নেই' : 'e.g. No advance payment'}
                    onChange={(value) => onChange('subText', value)}
                />

                <ControlGrid>
                    <IconPickerControl
                        label={t("Icon")}
                        value={p.icon || 'none'}
                        options={[
                            { label: t("None"), value: 'none' },
                            { label: t("Arrow Right"), value: 'arrow' },
                            { label: t("Shopping Cart"), value: 'cart' },
                            { label: t("Phone Call"), value: 'phone' },
                            { label: t("WhatsApp / Chat"), value: 'whatsapp' },
                            { label: t("Sparkles"), value: 'sparkles' },
                        ]}
                        onChange={(value) => onChange('icon', value)}
                    />
                    <SelectControl
                        label={t("Icon Position")}
                        value={p.iconPosition || (p.icon === 'arrow' ? 'right' : 'left')}
                        options={[
                            { label: t("Left"), value: 'left' },
                            { label: t("Right"), value: 'right' },
                        ]}
                        onChange={(value) => onChange('iconPosition', value)}
                    />
                </ControlGrid>

                <SelectControl
                    label={t("Link to Product (Auto-select in Checkout)")}
                    value={String(p.productId || 0)}
                    hint={t("When clicked, automatically selects this product in the Checkout block and scrolls there.")}
                    options={[
                        { label: t("-- None (Normal Link) --"), value: '0' },
                        ...availableProducts.map((prod) => ({
                            label: `${prod.title} (#${prod.id})`,
                            value: String(prod.id),
                        })),
                    ]}
                    onChange={(value) => {
                        const pid = Number(value);
                        onChange('productId', pid);
                        if (pid > 0 && (!p.target || p.target.trim() === '')) {
                            onChange('target', '#cod-checkout');
                        }
                    }}
                />

                <CtaDestinationControl value={p.target || ''} onChange={(value) => onChange('target', value)} />
                {Number(p.productId || 0) > 0 && <p className="text-[11px] text-amber-800">{bn ? 'পণ্য সংযুক্ত থাকলে যেকোনো গন্তব্যে ক্লিকেও পণ্য নির্বাচন হবে। শুধু checkout-এর জন্য চাইলে অন্য গন্তব্য দেওয়ার আগে পণ্য সংযোগ সরান।' : 'A linked product is selected regardless of the destination. Remove the product link before choosing another destination if selection is only intended for checkout.'}</p>}

                <ControlGrid>
                    <SelectControl
                        label={t("Size")}
                        value={p.size || 'md'}
                        options={[
                            { label: t("Small"), value: 'sm' },
                            { label: t("Medium"), value: 'md' },
                            { label: t("Large"), value: 'lg' },
                            { label: t("Extra Large"), value: 'xl' },
                        ]}
                        onChange={(value) => onChange('size', value)}
                    />
                    <SelectControl
                        label={t("Width")}
                        value={p.width || 'auto'}
                        options={[
                            { label: t("Auto (Fit)"), value: 'auto' },
                            { label: t("Full Width"), value: 'full' },
                        ]}
                        onChange={(value) => onChange('width', value)}
                    />
                </ControlGrid>

                <AlignmentControl
                    label={t("Alignment")}
                    value={p.align || 'center'}
                    onChange={(value) => onChange('align', value)}
                />
            </ControlSection>

            <ControlSection title={t("Button Appearance")} icon={Sparkles} defaultOpen>
                <SelectControl
                    label={t("Style Variant")}
                    value={p.variant || 'solid'}
                    options={[
                        { label: t("Solid Fill"), value: 'solid' },
                        { label: t("Gradient Fill"), value: 'gradient' },
                        { label: t("Outline Border"), value: 'outline' },
                    ]}
                    onChange={(value) => onChange('variant', value)}
                />

                <ControlGrid>
                    <ColorControl
                        label={t(p.variant === 'outline' ? 'Border / Accent' : 'Background')}
                        value={p.backgroundColor || ''}
                        fallback="#059669"
                        presets={BUTTON_BG_SWATCHES}
                        onChange={(value) => onChange('backgroundColor', value)}
                    />
                    <ColorControl
                        label={t("Text Color")}
                        value={p.textColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('textColor', value)}
                    />
                </ControlGrid>

                {p.variant === 'gradient' && (
                    <ColorControl
                        label={t("Gradient End Color")}
                        value={p.gradientEndColor || ''}
                        fallback="#059669"
                        presets={BUTTON_BG_SWATCHES}
                        onChange={(value) => onChange('gradientEndColor', value)}
                    />
                )}

                <SliderControl
                    label={t("Border Radius")}
                    value={p.borderRadius || ''}
                    unit="px"
                    min={0}
                    max={60}
                    placeholder="8px"
                    onChange={(value) => onChange('borderRadius', value)}
                />

                <ToggleControl
                    label={t("Pulse Animation")}
                    checked={p.pulseAnimation ?? true}
                    onChange={(checked) => onChange('pulseAnimation', checked)}
                    hint={t("Adds an attention-grabbing pulse effect to the CTA button.")}
                />
            </ControlSection>
        </div>
    );
}
