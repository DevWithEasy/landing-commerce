import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { styleLabel } from './styleLabels';
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Box,
    Code,
    LayoutGrid,
    Maximize2,
    Palette,
    SlidersHorizontal,
    Square,
    Type,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { BackgroundControls } from './BackgroundControls';
import { expandSpacingShorthand, spacingForViewport } from '../controls/spacing';
import type { BlockStyles, BlockType, ViewportMode } from '@/types';
import {
    BLOCK_ELEMENT_STYLE_OPTIONS,
    resolveElementStyles,
} from '../../styleSystem';
import {
    AlignmentControl,
    BorderRadiusControl,
    ColorControl,
    ControlSection,
    NumberUnitControl,
    SelectControl,
    SliderControl,
    SpacingControl,
    TextControl,
    ToggleControl,
} from '../controls';

export interface BlockStylesFormProps {
    styles: BlockStyles;
    onChange: (key: keyof BlockStyles, value: BlockStyles[keyof BlockStyles]) => void;
    onBatchChange?: (updates: Partial<BlockStyles>) => void;
    sourceStyles?: BlockStyles;
    viewport?: ViewportMode;
}

const TEXT_SWATCHES = ['#0f172a', '#475569', '#ffffff', '#059669', '#e11d48', '#d97706'];
const BUTTON_SWATCHES = ['#059669', '#16a34a', '#2563eb', '#4f46e5', '#dc2626', '#0f172a'];

const SHADOW_PRESETS = [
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
];

export function BlockStylesForm({ styles, onChange, onBatchChange }: BlockStylesFormProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (text: string) => styleLabel(text, bn);
    const batch = (updates: Partial<BlockStyles>) => {
        if (onBatchChange) {
            onBatchChange(updates);
            return;
        }

        (Object.keys(updates) as Array<keyof BlockStyles>).forEach((key) => {
            onChange(key, updates[key]);
        });
    };

    return (
        <div className="space-y-2">
            <ControlSection
                title={t('Background')}
                icon={Palette}
                description={t('Set a solid color or a two-color gradient for the selected device.')}
                defaultOpen
            >
                <BackgroundControls styles={styles} onChange={batch} />

                <ColorControl
                    label={t('Text Color')}
                    value={styles.color || ''}
                    fallback="#0f172a"
                    presets={TEXT_SWATCHES}
                    onChange={(value) => onChange('color', value)}
                />
            </ControlSection>

            <ControlSection
                title={t('Typography & Alignment')}
                icon={Type}
                description={t('Alignment, size, weight and spacing')}
                defaultOpen
            >
                <AlignmentControl
                    label={t('Content Alignment')}
                    value={styles.textAlign || 'left'}
                    onChange={(value) => onChange('textAlign', value as BlockStyles['textAlign'])}
                />

                <SliderControl
                    label={t('Font Size')}
                    value={styles.fontSize || ''}
                    unit="px"
                    min={10}
                    max={96}
                    placeholder={t('Default')}
                    onChange={(value) => onChange('fontSize', value)}
                />

                <div className="grid grid-cols-2 gap-1.5">
                    <SelectControl
                        label={t('Font Weight')}
                        value={styles.fontWeight || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Regular (400)'), value: '400' },
                            { label: t('Medium (500)'), value: '500' },
                            { label: t('Semibold (600)'), value: '600' },
                            { label: t('Bold (700)'), value: '700' },
                            { label: t('Extra Bold (800)'), value: '800' },
                        ]}
                        onChange={(value) => onChange('fontWeight', value)}
                    />
                    <NumberUnitControl
                        label={t('Line Height')}
                        value={styles.lineHeight || ''}
                        unit={null}
                        min={0.8}
                        max={3}
                        step={0.05}
                        placeholder={t('Default')}
                        onChange={(value) => onChange('lineHeight', value)}
                    />
                    <NumberUnitControl
                        label={t('Letter Spacing')}
                        value={styles.letterSpacing || ''}
                        units={['px', 'em']}
                        step={0.01}
                        placeholder="0"
                        onChange={(value) => onChange('letterSpacing', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection
                title={t('Borders & Corners')}
                icon={Square}
                description={t('Width, style, color and radius')}
            >
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberUnitControl
                        label={t('Border Width')}
                        value={styles.borderWidth || ''}
                        unit="px"
                        min={0}
                        max={40}
                        step={0.5}
                        placeholder="0"
                        onChange={(value) => onChange('borderWidth', value)}
                    />
                    <SelectControl
                        label={t('Border Style')}
                        value={styles.borderStyle || 'solid'}
                        options={[
                            { label: t('Solid'), value: 'solid' },
                            { label: t('Dashed'), value: 'dashed' },
                            { label: t('Dotted'), value: 'dotted' },
                            { label: t('None'), value: 'none' },
                        ]}
                        onChange={(value) =>
                            onChange('borderStyle', value as BlockStyles['borderStyle'])
                        }
                    />
                </div>

                <ColorControl
                    label={t('Border Color')}
                    value={styles.borderColor || ''}
                    fallback="#e2e8f0"
                    onChange={(value) => onChange('borderColor', value)}
                />

                <BorderRadiusControl
                    label={t('Border Radius')}
                    value={styles.borderRadius || ''}
                    onChange={(value) => onChange('borderRadius', value)}
                />
            </ControlSection>

            <ControlSection
                title={t('Box Shadow & Depth')}
                icon={Box}
                description={t('Elevation presets or a custom shadow')}
            >
                <div className="grid grid-cols-3 gap-1">
                    {SHADOW_PRESETS.map((shadow) => {
                        const active = (styles.boxShadow || 'none') === shadow.val;
                        return (
                            <button
                                key={shadow.id}
                                type="button"
                                onClick={() => onChange('boxShadow', shadow.val)}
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
                <TextControl
                    label={t('Custom Shadow')}
                    value={styles.boxShadow || ''}
                    placeholder="0 10px 25px -5px rgba(0, 0, 0, 0.1)"
                    onChange={(value) => onChange('boxShadow', value)}
                />
            </ControlSection>

            <ControlSection
                title={t('Action Button & CTA')}
                icon={Zap}
                description={t('Button colors, radius and pulse effect')}
                defaultOpen
            >
                <div className="grid grid-cols-2 gap-1.5">
                    <ColorControl
                        label={t('Button Background')}
                        value={styles.buttonBgColor || ''}
                        fallback="#059669"
                        presets={BUTTON_SWATCHES}
                        onChange={(value) => onChange('buttonBgColor', value)}
                    />
                    <ColorControl
                        label={t('Button Text Color')}
                        value={styles.buttonTextColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => onChange('buttonTextColor', value)}
                    />
                    <NumberUnitControl
                        label={t('Button Radius')}
                        value={styles.buttonBorderRadius || ''}
                        units={['px', '%']}
                        min={0}
                        max={9999}
                        placeholder="12"
                        onChange={(value) => onChange('buttonBorderRadius', value)}
                    />
                </div>
                <ToggleControl
                    label={t('Pulse Animation')}
                    checked={Boolean(styles.buttonPulseAnimation)}
                    onChange={(checked) => onChange('buttonPulseAnimation', checked)}
                    hint={t('Adds a subtle attention animation to the button.')}
                />
            </ControlSection>
        </div>
    );
}

export function BlockAdvancedForm({ styles, onChange, onBatchChange, sourceStyles = styles, viewport = 'desktop' }: BlockStylesFormProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (text: string) => styleLabel(text, bn);
    const batch = (updates: Partial<BlockStyles>) => {
        if (onBatchChange) {
            onBatchChange(updates);
            return;
        }

        (Object.keys(updates) as Array<keyof BlockStyles>).forEach((key) => {
            onChange(key, updates[key]);
        });
    };

    const padding = spacingForViewport(sourceStyles, 'padding', viewport);
    const margin = spacingForViewport(sourceStyles, 'margin', viewport);

    const WIDTH_PRESETS = [
        { label: t('Full'), val: '100%' },
        { label: t('1280'), val: '1280px' },
        { label: t('1024'), val: '1024px' },
        { label: t('768'), val: '768px' },
    ];

    return (
        <div className="space-y-2">
            <ControlSection
                title={t('Margin & Padding')}
                icon={Maximize2}
                description={bn ? 'বাইরের ফাঁক (Margin) ও ভেতরের ফাঁক (Padding) বদলান।' : 'Adjust the outer margin and inner padding.'}
                defaultOpen
            >
                {(expandSpacingShorthand(styles.padding) === null || expandSpacingShorthand(styles.margin) === null) && <p className="text-[10px] text-amber-800">{bn ? 'একটি custom shorthand অক্ষত রাখা হয়েছে; তার পৃথক মান জানা না গেলে ঘর ফাঁকা থাকে।' : 'A custom shorthand is preserved; fields remain blank when individual values cannot be determined.'}</p>}
                <SpacingControl
                    label={t('Margin')}
                    values={margin}
                    onChange={(values) =>
                        batch({
                            ...(expandSpacingShorthand(styles.margin) ? { margin: '' } : {}),
                            marginTop: values[0],
                            marginRight: values[1],
                            marginBottom: values[2],
                            marginLeft: values[3],
                        })
                    }
                />

                <SpacingControl
                    label={t('Padding')}
                    values={padding}
                    onChange={(values) =>
                        batch({
                            ...(expandSpacingShorthand(styles.padding) ? { padding: '' } : {}),
                            paddingTop: values[0],
                            paddingRight: values[1],
                            paddingBottom: values[2],
                            paddingLeft: values[3],
                        })
                    }
                />
            </ControlSection>

            <ControlSection
                title={t('Size & Alignment')}
                icon={Box}
                description={bn ? 'ব্লকের Width, Max Width ও Height নির্ধারণ করুন।' : 'Set block width, maximum width and height.'}
                defaultOpen
            >
                <div>
                    <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                        {bn ? 'Block Width' : 'Block Width'}
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                        {[
                            { label: t('Full'), val: '100%' },
                            { label: t('3/4'), val: '75%' },
                            { label: t('1/2'), val: '50%' },
                            { label: t('1/3'), val: '33.333%' },
                        ].map((preset) => (
                            <button
                                key={preset.val}
                                type="button"
                                onClick={() => onChange('width', preset.val)}
                                className={`h-6 rounded-md border text-[10px] font-medium transition ${
                                    (styles.width || '100%') === preset.val
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-950'
                                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                    <NumberUnitControl
                        label={t('Custom Width')}
                        value={styles.width || ''}
                        units={['px', '%']}
                        min={0}
                        max={2400}
                        placeholder="100%"
                        onChange={(value) => onChange('width', value)}
                    />
                    <div>
                        <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                            {bn ? 'Self Alignment' : 'Self Alignment'}
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                            {[
                                { mode: 'left', icon: AlignLeft, label: t('Left') },
                                { mode: 'center', icon: AlignCenter, label: t('Center') },
                                { mode: 'right', icon: AlignRight, label: t('Right') },
                            ].map((item) => {
                                const Icon = item.icon;
                                const selected = (styles.selfAlign || 'left') === item.mode;

                                return (
                                    <button
                                        key={item.mode}
                                        type="button"
                                        title={t(item.label)}
                                        onClick={() =>
                                            onChange(
                                                'selfAlign',
                                                item.mode as BlockStyles['selfAlign']
                                            )
                                        }
                                        className={`flex h-7 items-center justify-center rounded-md border transition ${
                                            selected
                                                ? 'border-primary-600 bg-primary-50 text-primary-700'
                                                : 'border-gray-200 text-gray-500 hover:border-gray-300'
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div>
                    <span className="mb-1 block text-[10px] font-semibold text-gray-600">
                        {bn ? 'Content Max Width' : 'Content Max Width'}
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                        {WIDTH_PRESETS.map((preset) => (
                            <button
                                key={preset.val}
                                type="button"
                                onClick={() => onChange('maxWidth', preset.val)}
                                className={`h-6 rounded-md border text-[10px] font-medium transition ${
                                    (styles.maxWidth || '100%') === preset.val
                                        ? 'border-primary-600 bg-primary-50 font-bold text-primary-950'
                                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                    <NumberUnitControl
                        label={t('Max Width')}
                        value={styles.maxWidth || ''}
                        units={['px', '%']}
                        min={0}
                        max={2400}
                        placeholder="100%"
                        onChange={(value) => onChange('maxWidth', value)}
                    />
                    <NumberUnitControl
                        label={t('Min Height')}
                        value={styles.minHeight || ''}
                        unit="px"
                        min={0}
                        max={2400}
                        placeholder={t('Optional')}
                        onChange={(value) => onChange('minHeight', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection
                title={t('Effects & Visibility')}
                icon={SlidersHorizontal}
                description={t('Opacity, overflow, layer order and device visibility')}
            >
                <SliderControl
                    label={t('Opacity')}
                    value={styles.opacity !== undefined ? String(styles.opacity) : ''}
                    unit={null}
                    min={0}
                    max={1}
                    step={0.05}
                    placeholder="1"
                    onChange={(value) => onChange('opacity', value)}
                />

                <div className="grid grid-cols-2 gap-1.5">
                    <SelectControl
                        label={t('Overflow')}
                        value={styles.overflow || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Visible'), value: 'visible' },
                            { label: t('Hidden'), value: 'hidden' },
                            { label: t('Auto'), value: 'auto' },
                        ]}
                        onChange={(value) => onChange('overflow', value)}
                    />
                    <NumberUnitControl
                        label={t('Z-Index (0–50)')}
                        value={styles.zIndex !== undefined ? String(styles.zIndex) : ''}
                        unit={null}
                        min={0}
                        max={50}
                        step={1}
                        placeholder="0"
                        onChange={(value) => {
                            const parsed = Number.parseInt(value, 10);
                            if (value === '' || !Number.isFinite(parsed)) {
                                onChange('zIndex', undefined);
                                return;
                            }
                            onChange('zIndex', Math.max(0, Math.min(50, parsed)));
                        }}
                    />
                </div>

                <ToggleControl
                    label={t('Hide on current device')}
                    checked={styles.display === 'none'}
                    onChange={(checked) => onChange('display', checked ? 'none' : '')}
                    hint={t('Use the device switcher above to hide on Mobile, Tablet, or Desktop.')}
                />
            </ControlSection>
        </div>
    );
}

export interface ElementStylesPanelProps {
    blockType: BlockType;
    styles: BlockStyles;
    viewport: ViewportMode;
    onChange: (element: string, key: keyof BlockStyles, value: BlockStyles[keyof BlockStyles]) => void;
    onBatchChange: (element: string, updates: Partial<BlockStyles>) => void;
}

const ADVANCED_CSS_PROPERTIES: Array<{ label: string; value: keyof BlockStyles }> = [
    { label: 'Width', value: 'width' },
    { label: 'Height', value: 'height' },
    { label: 'Min Width', value: 'minWidth' },
    { label: 'Max Width', value: 'maxWidth' },
    { label: 'Min Height', value: 'minHeight' },
    { label: 'Max Height', value: 'maxHeight' },
    { label: 'Display', value: 'display' },
    { label: 'Position', value: 'position' },
    { label: 'Overflow', value: 'overflow' },
    { label: 'Font Family', value: 'fontFamily' },
    { label: 'Font Size', value: 'fontSize' },
    { label: 'Font Weight', value: 'fontWeight' },
    { label: 'Font Style', value: 'fontStyle' },
    { label: 'Line Height', value: 'lineHeight' },
    { label: 'Letter Spacing', value: 'letterSpacing' },
    { label: 'Text Align', value: 'textAlign' },
    { label: 'Text Transform', value: 'textTransform' },
    { label: 'Text Decoration', value: 'textDecoration' },
    { label: 'Text Shadow', value: 'textShadow' },
    { label: 'Color', value: 'color' },
    { label: 'Background Color', value: 'backgroundColor' },
    { label: 'Background', value: 'background' },
    { label: 'Opacity', value: 'opacity' },
    { label: 'Box Shadow', value: 'boxShadow' },
    { label: 'Transform', value: 'transform' },
    { label: 'Filter', value: 'filter' },
    { label: 'Backdrop Filter', value: 'backdropFilter' },
    { label: 'Gap', value: 'gap' },
    { label: 'Row Gap', value: 'rowGap' },
    { label: 'Column Gap', value: 'columnGap' },
    { label: 'Flex Direction', value: 'flexDirection' },
    { label: 'Justify Content', value: 'justifyContent' },
    { label: 'Align Items', value: 'alignItems' },
    { label: 'Align Self', value: 'alignSelf' },
    { label: 'Justify Self', value: 'justifySelf' },
    { label: 'Border Width', value: 'borderWidth' },
    { label: 'Border Style', value: 'borderStyle' },
    { label: 'Border Color', value: 'borderColor' },
    { label: 'Border Radius', value: 'borderRadius' },
    { label: 'Padding Top', value: 'paddingTop' },
    { label: 'Padding Right', value: 'paddingRight' },
    { label: 'Padding Bottom', value: 'paddingBottom' },
    { label: 'Padding Left', value: 'paddingLeft' },
    { label: 'Margin Top', value: 'marginTop' },
    { label: 'Margin Right', value: 'marginRight' },
    { label: 'Margin Bottom', value: 'marginBottom' },
    { label: 'Margin Left', value: 'marginLeft' },
    { label: 'Object Fit', value: 'objectFit' },
    { label: 'Object Position', value: 'objectPosition' },
    { label: 'Aspect Ratio', value: 'aspectRatio' },
    { label: 'Cursor', value: 'cursor' },
    { label: 'List Style', value: 'listStyleType' },
];

export function ElementStylesPanel({
    blockType,
    styles,
    viewport,
    onChange,
    onBatchChange,
}: ElementStylesPanelProps) {
    const bn = useAdminLanguage() === 'bn';
    const t = (text: string) => styleLabel(text, bn);
    const options = BLOCK_ELEMENT_STYLE_OPTIONS[blockType] || [];
    const [selectedElement, setSelectedElement] = useState(options[0]?.key || '');
    const [customProperty, setCustomProperty] = useState<keyof BlockStyles>('fontSize');

    if (options.length === 0 || !selectedElement) {
        return null;
    }

    const elementStyles = resolveElementStyles(styles, selectedElement, viewport);
    const set = (key: keyof BlockStyles, value: BlockStyles[keyof BlockStyles]) =>
        onChange(selectedElement, key, value);
    const batch = (updates: Partial<BlockStyles>) => onBatchChange(selectedElement, updates);
    const padding = spacingForViewport(styles.elements?.[selectedElement], 'padding', viewport);
    const margin = spacingForViewport(styles.elements?.[selectedElement], 'margin', viewport);
    const customValue =
        customProperty === 'responsive' || customProperty === 'elements'
            ? ''
            : String(elementStyles[customProperty] ?? '');

    return (
        <ControlSection
            title={t('Inner Element Styles')}
            icon={Type}
            defaultOpen
        >
            <SelectControl
                label={t('Element')}
                value={selectedElement}
                options={options.map((option) => ({
                    label: t(option.label),
                    value: option.key,
                }))}
                onChange={setSelectedElement}
            />

            <ControlSection title={t('Typography')} icon={Type} defaultOpen>
                <div className="grid grid-cols-2 gap-1.5">
                    <ColorControl
                        label={t('Text Color')}
                        value={elementStyles.color || ''}
                        fallback="#0f172a"
                        onChange={(value) => set('color', value)}
                    />
                    <NumberUnitControl
                        label={t('Font Size')}
                        value={elementStyles.fontSize || ''}
                        units={['px', 'rem', 'em']}
                        placeholder="16"
                        onChange={(value) => set('fontSize', value)}
                    />
                    <SelectControl
                        label={t('Font Weight')}
                        value={elementStyles.fontWeight || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Thin (100)'), value: '100' },
                            { label: t('Extra Light (200)'), value: '200' },
                            { label: t('Light (300)'), value: '300' },
                            { label: t('Regular (400)'), value: '400' },
                            { label: t('Medium (500)'), value: '500' },
                            { label: t('Semibold (600)'), value: '600' },
                            { label: t('Bold (700)'), value: '700' },
                            { label: t('Extra Bold (800)'), value: '800' },
                            { label: t('Black (900)'), value: '900' },
                        ]}
                        onChange={(value) => set('fontWeight', value)}
                    />
                    <NumberUnitControl
                        label={t('Line Height')}
                        value={elementStyles.lineHeight || ''}
                        units={['', 'px', 'rem']}
                        step={0.05}
                        placeholder="1.5"
                        onChange={(value) => set('lineHeight', value)}
                    />
                    <NumberUnitControl
                        label={t('Letter Spacing')}
                        value={elementStyles.letterSpacing || ''}
                        units={['px', 'em']}
                        step={0.01}
                        placeholder="0"
                        onChange={(value) => set('letterSpacing', value)}
                    />
                    <TextControl
                        label={t('Font Family')}
                        value={elementStyles.fontFamily || ''}
                        placeholder={t('Inter, sans-serif')}
                        onChange={(value) => set('fontFamily', value)}
                    />
                </div>
                <AlignmentControl
                    label={t('Text Align')}
                    value={elementStyles.textAlign || 'left'}
                    onChange={(value) =>
                        set('textAlign', value as BlockStyles['textAlign'])
                    }
                />
                <div className="grid grid-cols-2 gap-1.5">
                    <SelectControl
                        label={t('Text Transform')}
                        value={elementStyles.textTransform || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('None'), value: 'none' },
                            { label: t('Uppercase'), value: 'uppercase' },
                            { label: t('Lowercase'), value: 'lowercase' },
                            { label: t('Capitalize'), value: 'capitalize' },
                        ]}
                        onChange={(value) => set('textTransform', value)}
                    />
                    <SelectControl
                        label={t('Font Style')}
                        value={elementStyles.fontStyle || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Normal'), value: 'normal' },
                            { label: t('Italic'), value: 'italic' },
                        ]}
                        onChange={(value) => set('fontStyle', value)}
                    />
                    <SelectControl
                        label={t('Decoration')}
                        value={elementStyles.textDecoration || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('None'), value: 'none' },
                            { label: t('Underline'), value: 'underline' },
                            { label: t('Line Through'), value: 'line-through' },
                        ]}
                        onChange={(value) => set('textDecoration', value)}
                    />
                    <ColorControl
                        label={t('Decoration Color')}
                        value={elementStyles.textDecorationColor || ''}
                        fallback="#0f172a"
                        onChange={(value) => set('textDecorationColor', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection title={t('Background & Effects')} icon={Palette}>
                <div className="grid grid-cols-2 gap-1.5">
                    <ColorControl
                        label={t('Background Color')}
                        value={elementStyles.backgroundColor || ''}
                        fallback="#ffffff"
                        onChange={(value) => set('backgroundColor', value)}
                    />
                    <TextControl
                        label={t('Background')}
                        value={elementStyles.background || ''}
                        placeholder={t('linear-gradient(...)')}
                        onChange={(value) => set('background', value)}
                    />
                    <NumberUnitControl
                        label={t('Opacity')}
                        value={elementStyles.opacity || ''}
                        unit={null}
                        min={0}
                        max={1}
                        step={0.05}
                        placeholder="1"
                        onChange={(value) => set('opacity', value)}
                    />
                </div>
                <BorderRadiusControl
                    label={t('Border Radius')}
                    value={elementStyles.borderRadius || ''}
                    onChange={(value) => set('borderRadius', value)}
                />
                <TextControl
                    label={t('Box Shadow')}
                    value={elementStyles.boxShadow || ''}
                    placeholder="0 10px 25px rgba(0,0,0,.15)"
                    onChange={(value) => set('boxShadow', value)}
                />
                <div className="grid grid-cols-2 gap-1.5">
                    <TextControl
                        label={t('Transform')}
                        value={elementStyles.transform || ''}
                        placeholder={t('translateY(-2px)')}
                        onChange={(value) => set('transform', value)}
                    />
                    <TextControl
                        label={t('Filter')}
                        value={elementStyles.filter || ''}
                        placeholder={t('blur(4px)')}
                        onChange={(value) => set('filter', value)}
                    />
                    <SelectControl
                        label={t('Object Fit')}
                        value={elementStyles.objectFit || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Cover'), value: 'cover' },
                            { label: t('Contain'), value: 'contain' },
                            { label: t('Fill'), value: 'fill' },
                            { label: t('None'), value: 'none' },
                        ]}
                        onChange={(value) => set('objectFit', value)}
                    />
                    <TextControl
                        label={t('Object Position')}
                        value={elementStyles.objectPosition || ''}
                        placeholder={t('center center')}
                        onChange={(value) => set('objectPosition', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection title={t('Spacing')} icon={Maximize2}>
                {(expandSpacingShorthand(elementStyles.padding) === null || expandSpacingShorthand(elementStyles.margin) === null) && <p className="text-[10px] text-amber-800">{bn ? 'একটি custom shorthand অক্ষত রাখা হয়েছে; তার পৃথক মান জানা না গেলে ঘর ফাঁকা থাকে।' : 'A custom shorthand is preserved; fields remain blank when individual values cannot be determined.'}</p>}
                <SpacingControl
                    label={t('Padding')}
                    values={padding}
                    onChange={(values) =>
                        batch({
                            ...(expandSpacingShorthand(elementStyles.padding) ? { padding: '' } : {}),
                            paddingTop: values[0],
                            paddingRight: values[1],
                            paddingBottom: values[2],
                            paddingLeft: values[3],
                        })
                    }
                />
                <SpacingControl
                    label={t('Margin')}
                    values={margin}
                    onChange={(values) =>
                        batch({
                            ...(expandSpacingShorthand(elementStyles.margin) ? { margin: '' } : {}),
                            marginTop: values[0],
                            marginRight: values[1],
                            marginBottom: values[2],
                            marginLeft: values[3],
                        })
                    }
                />
            </ControlSection>

            <ControlSection title={t('Size & Layout')} icon={LayoutGrid}>
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberUnitControl
                        label={t('Width')}
                        value={elementStyles.width || ''}
                        units={['px', '%']}
                        placeholder={t('auto')}
                        onChange={(value) => set('width', value)}
                    />
                    <NumberUnitControl
                        label={t('Height')}
                        value={elementStyles.height || ''}
                        units={['px', '%']}
                        placeholder={t('auto')}
                        onChange={(value) => set('height', value)}
                    />
                    <NumberUnitControl
                        label={t('Min Width')}
                        value={elementStyles.minWidth || ''}
                        units={['px', '%']}
                        placeholder="0"
                        onChange={(value) => set('minWidth', value)}
                    />
                    <NumberUnitControl
                        label={t('Max Width')}
                        value={elementStyles.maxWidth || ''}
                        units={['px', '%']}
                        placeholder={t('none')}
                        onChange={(value) => set('maxWidth', value)}
                    />
                    <NumberUnitControl
                        label={t('Min Height')}
                        value={elementStyles.minHeight || ''}
                        units={['px', '%']}
                        placeholder="0"
                        onChange={(value) => set('minHeight', value)}
                    />
                    <NumberUnitControl
                        label={t('Max Height')}
                        value={elementStyles.maxHeight || ''}
                        units={['px', '%']}
                        placeholder={t('none')}
                        onChange={(value) => set('maxHeight', value)}
                    />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                    <SelectControl
                        label={t('Display')}
                        value={elementStyles.display || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Block'), value: 'block' },
                            { label: t('Inline Block'), value: 'inline-block' },
                            { label: t('Flex'), value: 'flex' },
                            { label: t('Inline Flex'), value: 'inline-flex' },
                            { label: t('Grid'), value: 'grid' },
                            { label: t('None'), value: 'none' },
                        ]}
                        onChange={(value) => set('display', value)}
                    />
                    <SelectControl
                        label={t('Flex Direction')}
                        value={elementStyles.flexDirection || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Row'), value: 'row' },
                            { label: t('Column'), value: 'column' },
                        ]}
                        onChange={(value) => set('flexDirection', value)}
                    />
                    <SelectControl
                        label={t('Justify Content')}
                        value={elementStyles.justifyContent || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Start'), value: 'flex-start' },
                            { label: t('Center'), value: 'center' },
                            { label: t('End'), value: 'flex-end' },
                            { label: t('Space Between'), value: 'space-between' },
                        ]}
                        onChange={(value) => set('justifyContent', value)}
                    />
                    <SelectControl
                        label={t('Align Items')}
                        value={elementStyles.alignItems || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Stretch'), value: 'stretch' },
                            { label: t('Start'), value: 'flex-start' },
                            { label: t('Center'), value: 'center' },
                            { label: t('End'), value: 'flex-end' },
                        ]}
                        onChange={(value) => set('alignItems', value)}
                    />
                    <SelectControl
                        label={t('Align Self')}
                        value={elementStyles.alignSelf || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Auto'), value: 'auto' },
                            { label: t('Start'), value: 'flex-start' },
                            { label: t('Center'), value: 'center' },
                            { label: t('End'), value: 'flex-end' },
                            { label: t('Stretch'), value: 'stretch' },
                        ]}
                        onChange={(value) => set('alignSelf', value)}
                    />
                    <SelectControl
                        label={t('Overflow')}
                        value={elementStyles.overflow || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Visible'), value: 'visible' },
                            { label: t('Hidden'), value: 'hidden' },
                            { label: t('Auto'), value: 'auto' },
                            { label: t('Scroll'), value: 'scroll' },
                        ]}
                        onChange={(value) => set('overflow', value)}
                    />
                    <TextControl
                        label={t('Gap')}
                        value={elementStyles.gap || ''}
                        placeholder="16px"
                        onChange={(value) => set('gap', value)}
                    />
                    <TextControl
                        label={t('Grid Column')}
                        value={elementStyles.gridColumn || ''}
                        placeholder={t('span 2')}
                        onChange={(value) => set('gridColumn', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection title={t('Borders')} icon={Square}>
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberUnitControl
                        label={t('Border Width')}
                        value={elementStyles.borderWidth || ''}
                        unit="px"
                        min={0}
                        max={40}
                        step={0.5}
                        placeholder="0"
                        onChange={(value) => set('borderWidth', value)}
                    />
                    <SelectControl
                        label={t('Border Style')}
                        value={elementStyles.borderStyle || ''}
                        options={[
                            { label: t('Default'), value: '' },
                            { label: t('Solid'), value: 'solid' },
                            { label: t('Dashed'), value: 'dashed' },
                            { label: t('Dotted'), value: 'dotted' },
                            { label: t('None'), value: 'none' },
                        ]}
                        onChange={(value) =>
                            set('borderStyle', value as BlockStyles['borderStyle'])
                        }
                    />
                    <ColorControl
                        label={t('Border Color')}
                        value={elementStyles.borderColor || ''}
                        fallback="#e5e7eb"
                        onChange={(value) => set('borderColor', value)}
                    />
                </div>
            </ControlSection>

            <ControlSection
                title={t('Any CSS Property')}
                icon={Code}
                description={t('Every allowlisted property for this element')}
            >
                <SelectControl
                    label={t('Property')}
                    value={String(customProperty)}
                    options={ADVANCED_CSS_PROPERTIES.map((property) => ({
                        label: t(property.label),
                        value: property.value,
                    }))}
                    onChange={(value) => setCustomProperty(value as keyof BlockStyles)}
                />
                <TextControl
                    label={t('Value')}
                    value={customValue}
                    placeholder={t('e.g. 18px, #16a34a, 0 8px 24px rgba(0,0,0,.12)')}
                    onChange={(value) => set(customProperty, value)}
                />
                <p className="text-[9px] leading-relaxed text-gray-400">
                    {bn ? 'অনিরাপদ মান (url(), @import, expression(), JavaScript URL) গ্রহণ করা হয় না।' : 'Unsafe values (url(), @import, expression(), JavaScript URLs) are rejected.'}
                </p>
            </ControlSection>
        </ControlSection>
    );
}
