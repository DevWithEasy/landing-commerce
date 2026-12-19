import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { Box, Image as ImageIcon, Link2, Paintbrush, Palette, RotateCcw, Type } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { safeCtaTarget } from '../../blocks/ctaLinks';
import { useBuilderStore } from '../../stores/useBuilderStore';
import { collectPageAnchors, sanitizeBackgroundImageUrl } from '../../styleSystem';
import {
    AlignmentControl,
    ColorControl,
    ControlSection,
    NumberUnitControl,
    SelectControl,
    SettingsNotice,
    TextControl,
    TextareaControl,
    ToggleControl,
} from '../controls';
import { MediaField } from '../MediaPickerModal';
import {
    applyHtmlElementStyleChange,
    applyHtmlImageChange,
    applyHtmlLinkChange,
    applyHtmlTextChange,
    clearHtmlElementStyles,
    extractCssColorOccurrences,
    extractCssFontFamily,
    getCssBaseWithoutOverrides,
    getHtmlElementStyles,
    parseHtmlForVisualEditor,
    replaceCssBasePreservingOverrides,
    replaceCssColorOccurrence,
    updateCssFontFamily,
    type CssColorOccurrence,
    type HtmlElementStyleValues,
    type HtmlEditableImage,
    type HtmlEditableLink,
} from './htmlVisualParser';

export interface HtmlVisualProductOption {
    id: number;
    title: string;
    slug?: string;
    regular_price?: string | number;
    sale_price?: string | number | null;
}

export interface HtmlVisualEditorProps {
    html: string;
    css: string;
    products?: HtmlVisualProductOption[];
    onChangeHtml: (html: string) => void;
    onChangeCss: (css: string) => void;
    onChangeBoth?: (patch: { html?: string; css?: string }) => void;
}

const FONT_CHOICES = [
    { label: 'Default / Inherit', value: '' },
    { label: 'Hind Siliguri (Bangla Sans)', value: "'Hind Siliguri', sans-serif" },
    { label: 'Tiro Bangla (Bangla Serif)', value: "'Tiro Bangla', serif" },
    { label: 'Inter (Modern Sans)', value: "'Inter', sans-serif" },
];

function HtmlAnchorQuickPicks({
    currentHref,
    bn,
    onSelect,
}: {
    currentHref: string;
    bn: boolean;
    onSelect: (href: string) => void;
}) {
    const pageBlocks = useBuilderStore((state) => state.ast.blocks);
    const anchors = collectPageAnchors(pageBlocks);
    if (anchors.length === 0) {
        return null;
    }

    return (
        <div className="space-y-1 pt-0.5">
            <span className="block text-[10px] font-medium text-slate-600">
                {bn ? 'পেজের কাস্টম সেকশন অ্যাঙ্কর (১-ক্লিক):' : 'Page section anchors (1-click):'}
            </span>
            <div className="flex flex-wrap gap-1">
                {anchors.map((anchor) => {
                    const href = `#${anchor.id}`;
                    const active = currentHref.trim() === href;
                    return (
                        <button
                            key={`${anchor.blockId}-${anchor.id}`}
                            type="button"
                            onClick={() => onSelect(href)}
                            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                                active
                                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                            }`}
                        >
                            {href}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function ElementStyleDrawer({
    values,
    mode,
    presets,
    bn,
    onChange,
    onReset,
}: {
    values: HtmlElementStyleValues;
    mode: 'text' | 'box' | 'link' | 'image';
    presets?: string[];
    bn: boolean;
    onChange: (patch: Partial<HtmlElementStyleValues>) => void;
    onReset: () => void;
}) {
    const hasCustomStyles = Object.values(values).some((v) => Boolean(v && v.trim() !== ''));

    return (
        <div className="mt-2 space-y-2 border-t border-slate-200 pt-2">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-primary-700">
                    {bn ? 'শুধু এই এলিমেন্টের আলাদা স্টাইল' : 'Style for this element only'}
                </span>
                {hasCustomStyles && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                        <RotateCcw className="h-2.5 w-2.5" />
                        <span>{bn ? 'রিসেট' : 'Reset'}</span>
                    </button>
                )}
            </div>

            {mode !== 'image' && (
                <div className="grid grid-cols-1 gap-1.5">
                    {mode !== 'box' && (
                        <ColorControl
                            label={bn ? 'লেখার রং (Text Color)' : 'Text Color'}
                            value={values.color || ''}
                            fallback="#0f172a"
                            presets={presets}
                            onChange={(val) => onChange({ color: val })}
                        />
                    )}
                    <ColorControl
                        label={bn ? 'ব্যাকগ্রাউন্ড রং (Background)' : 'Background Color'}
                        value={values.backgroundColor || ''}
                        fallback="#ffffff"
                        presets={presets}
                        onChange={(val) => onChange({ backgroundColor: val })}
                    />
                </div>
            )}

            {(mode === 'text' || mode === 'link') && (
                <>
                    <div className="grid grid-cols-2 gap-1.5">
                        <NumberUnitControl
                            label={bn ? 'ফন্ট সাইজ' : 'Font Size'}
                            value={values.fontSize || ''}
                            units={['px', 'rem', 'em']}
                            min={10}
                            max={96}
                            placeholder={bn ? 'ডিফল্ট' : 'Default'}
                            onChange={(val) => onChange({ fontSize: val })}
                        />
                        <SelectControl
                            label={bn ? 'ওজন (Weight)' : 'Weight'}
                            value={values.fontWeight || ''}
                            options={[
                                { label: bn ? 'ডিফল্ট' : 'Default', value: '' },
                                { label: '400', value: '400' },
                                { label: '500', value: '500' },
                                { label: '600', value: '600' },
                                { label: '700', value: '700' },
                                { label: '800', value: '800' },
                            ]}
                            onChange={(val) => onChange({ fontWeight: val })}
                        />
                    </div>
                    <SelectControl
                        label={bn ? 'ফন্ট (Font Family)' : 'Font Family'}
                        value={values.fontFamily || ''}
                        options={FONT_CHOICES}
                        onChange={(val) => onChange({ fontFamily: val })}
                    />
                </>
            )}

            {mode === 'text' && (
                <AlignmentControl
                    label={bn ? 'অ্যালাইনমেন্ট' : 'Alignment'}
                    value={values.textAlign || 'left'}
                    onChange={(val) => onChange({ textAlign: val })}
                />
            )}

            {(mode === 'box' || mode === 'link' || mode === 'image') && (
                <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                        <NumberUnitControl
                            label={bn ? 'রাউন্ড কর্নার (Radius)' : 'Border Radius'}
                            value={values.borderRadius || ''}
                            units={['px', '%']}
                            min={0}
                            max={200}
                            placeholder="12"
                            onChange={(val) => onChange({ borderRadius: val })}
                        />
                        {mode === 'image' ? (
                            <NumberUnitControl
                                label={bn ? 'প্রস্থ (Width)' : 'Width'}
                                value={values.width || ''}
                                units={['%', 'px']}
                                min={10}
                                max={1200}
                                placeholder="100%"
                                onChange={(val) => onChange({ width: val })}
                            />
                        ) : (
                            <TextControl
                                label={bn ? 'প্যাডিং (Padding)' : 'Padding'}
                                value={values.padding || ''}
                                placeholder="16px"
                                onChange={(val) => onChange({ padding: val })}
                            />
                        )}
                    </div>
                    {mode === 'box' && (
                        <div className="flex flex-wrap items-center gap-1">
                            {['0px', '8px', '16px', '24px', '32px'].map((radiusPreset) => (
                                <button
                                    key={radiusPreset}
                                    type="button"
                                    onClick={() => onChange({ borderRadius: radiusPreset })}
                                    className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold transition ${
                                        values.borderRadius === radiusPreset
                                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    {radiusPreset}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {mode === 'box' && (
                <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                        <SelectControl
                            label={bn ? 'বর্ডার ধরন' : 'Border Style'}
                            value={values.borderStyle || ''}
                            options={[
                                { label: bn ? 'ডিফল্ট' : 'Default', value: '' },
                                { label: bn ? 'সলিড (Solid)' : 'Solid', value: 'solid' },
                                { label: bn ? 'ড্যাশড (Dashed)' : 'Dashed', value: 'dashed' },
                                { label: bn ? 'ডটেড (Dotted)' : 'Dotted', value: 'dotted' },
                                { label: bn ? 'বর্ডার নেই' : 'None', value: 'none' },
                            ]}
                            onChange={(val) =>
                                onChange(
                                    val === 'none'
                                        ? { borderStyle: 'none', borderWidth: '0px' }
                                        : val && !values.borderWidth
                                          ? { borderStyle: val, borderWidth: '1px' }
                                          : { borderStyle: val }
                                )
                            }
                        />
                        <NumberUnitControl
                            label={bn ? 'বর্ডার পুরুত্ব' : 'Border Width'}
                            value={values.borderWidth || ''}
                            units={['px']}
                            min={0}
                            max={20}
                            placeholder="1"
                            onChange={(val) =>
                                onChange(
                                    val && !values.borderStyle
                                        ? { borderWidth: val, borderStyle: 'solid' }
                                        : { borderWidth: val }
                                )
                            }
                        />
                    </div>
                    <ColorControl
                        label={bn ? 'বর্ডারের রং (Border)' : 'Border Color'}
                        value={values.borderColor || ''}
                        fallback="#e2e8f0"
                        presets={presets}
                        onChange={(val) =>
                            onChange(
                                val && !values.borderStyle && !values.borderWidth
                                    ? { borderColor: val, borderStyle: 'solid', borderWidth: '1px' }
                                    : val && !values.borderStyle
                                      ? { borderColor: val, borderStyle: 'solid' }
                                      : { borderColor: val }
                            )
                        }
                    />
                    <SelectControl
                        label={bn ? 'বক্স শ্যাডো (Shadow)' : 'Box Shadow'}
                        value={values.boxShadow || ''}
                        options={[
                            { label: bn ? 'ডিফল্ট' : 'Default', value: '' },
                            { label: bn ? 'শ্যাডো নেই' : 'None', value: 'none' },
                            { label: bn ? 'হালকা শ্যাডো' : 'Soft', value: '0 4px 14px rgba(15, 23, 42, 0.08)' },
                            { label: bn ? 'মিডিয়াম কার্ড' : 'Card', value: '0 12px 28px -6px rgba(15, 23, 42, 0.14)' },
                            { label: bn ? 'গভীর শ্যাডো' : 'Elevated', value: '0 22px 45px -12px rgba(15, 23, 42, 0.22)' },
                        ]}
                        onChange={(val) => onChange({ boxShadow: val })}
                    />
                </div>
            )}
        </div>
    );
}

function StyleToggleButton({
    active,
    hasOverride,
    bn,
    onClick,
}: {
    active: boolean;
    hasOverride: boolean;
    bn: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-expanded={active}
            onClick={onClick}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-bold transition ${
                active
                    ? 'bg-primary-600 text-white'
                    : hasOverride
                      ? 'bg-primary-50 text-primary-700 ring-1 ring-primary-300 hover:bg-primary-100'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
        >
            <Paintbrush className="h-2.5 w-2.5" />
            <span>{bn ? 'স্টাইল' : 'Style'}</span>
        </button>
    );
}

function HtmlLinkRow({
    link,
    index,
    html,
    css,
    products,
    presets,
    bn,
    onCommit,
}: {
    link: HtmlEditableLink;
    index: number;
    html: string;
    css: string;
    products: HtmlVisualProductOption[];
    presets?: string[];
    bn: boolean;
    onCommit: (patch: { html?: string; css?: string }) => void;
}) {
    const [hrefDraft, setHrefDraft] = useState(link.href);
    const [styleOpen, setStyleOpen] = useState(false);

    useEffect(() => {
        setHrefDraft(link.href);
    }, [link.href]);

    const trimmedHref = hrefDraft.trim();
    const isHrefInvalid = trimmedHref !== '' && safeCtaTarget(trimmedHref) === '';
    const elStyles = getHtmlElementStyles(css, link.nodeId);
    const hasOverride = Object.keys(elStyles).length > 0;
    const productOptions = [
        { label: bn ? '-- কোনো পণ্য নয় (সাধারণ লিংক) --' : '-- None (Normal Link) --', value: '0' },
        ...(link.productId > 0 && !products.some((prod) => prod.id === link.productId)
            ? [{ label: `Product #${link.productId}`, value: String(link.productId) }]
            : []),
        ...products.map((prod) => ({
            label: `${prod.title} (#${prod.id})`,
            value: String(prod.id),
        })),
    ];

    return (
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
            <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-slate-600">
                    {link.tag === 'a'
                        ? `${bn ? 'লিংক / CTA' : 'Link / CTA'} #${index + 1}`
                        : `${bn ? 'বাটন' : 'Button'} #${index + 1}`}
                </span>
                <div className="flex items-center gap-1">
                    {link.tag === 'a' && (
                        <button
                            type="button"
                            onClick={() => {
                                setHrefDraft('#cod-checkout');
                                onCommit({
                                    html: applyHtmlLinkChange(html, link.path, { href: '#cod-checkout' }),
                                });
                            }}
                            className="rounded bg-primary-50 px-1.5 py-0.5 text-[9.5px] font-bold text-primary-700 hover:bg-primary-100"
                        >
                            {bn ? '#cod-checkout দিন' : 'Link to Checkout'}
                        </button>
                    )}
                    <StyleToggleButton
                        active={styleOpen}
                        hasOverride={hasOverride}
                        bn={bn}
                        onClick={() => setStyleOpen((prev) => !prev)}
                    />
                </div>
            </div>
            <TextControl
                label={bn ? 'বাটনের লেখা' : 'Button / Link Text'}
                value={link.text}
                onChange={(nextText) =>
                    onCommit({ html: applyHtmlLinkChange(html, link.path, { text: nextText }) })
                }
            />
            {link.tag === 'a' && (
                <div className="space-y-1">
                    <TextControl
                        label={bn ? 'লিংক গন্তব্য (URL / #anchor)' : 'Target URL (#cod-checkout, https://...)'}
                        value={hrefDraft}
                        placeholder="#cod-checkout"
                        onChange={(nextHref) => {
                            setHrefDraft(nextHref);
                            if (nextHref.trim() === '' || safeCtaTarget(nextHref.trim()) !== '') {
                                onCommit({
                                    html: applyHtmlLinkChange(html, link.path, { href: nextHref }),
                                });
                            }
                        }}
                    />
                    <HtmlAnchorQuickPicks
                        currentHref={hrefDraft}
                        bn={bn}
                        onSelect={(href) => {
                            setHrefDraft(href);
                            onCommit({
                                html: applyHtmlLinkChange(html, link.path, { href }),
                            });
                        }}
                    />
                    {isHrefInvalid && (
                        <p className="text-[9.5px] text-amber-700">
                            {bn
                                ? 'শুধু নিরাপদ লিংক (#anchor, /path, https://, tel:, mailto:) ব্যবহার করুন।'
                                : 'Use a safe link (#anchor, /path, https://, tel:, mailto:).'}
                        </p>
                    )}
                </div>
            )}
            <SelectControl
                label={bn ? 'পণ্যের সাথে যুক্ত করুন (চেকআউটে অটো-অ্যাড)' : 'Link to Product (Auto-select in Checkout)'}
                value={String(link.productId || 0)}
                hint={
                    bn
                        ? 'বাটনে ক্লিক করলে এই পণ্যটি সরাসরি চেকআউট লিস্টে অ্যাড/সিলেক্ট হয়ে যাবে।'
                        : 'When clicked on the live page, adds/selects this product in the Checkout block.'
                }
                options={productOptions}
                onChange={(value) => {
                    const pid = Number.parseInt(value, 10) || 0;
                    const nextHtml = applyHtmlLinkChange(html, link.path, { productId: pid });
                    if (link.tag === 'a' && pid > 0 && (trimmedHref === '' || trimmedHref === '#')) {
                        setHrefDraft('#cod-checkout');
                    }
                    onCommit({ html: nextHtml });
                }}
            />
            {link.productId > 0 && (
                <div className="space-y-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/60 p-2">
                    <ToggleControl
                        label={bn ? 'এই বাটনে অর্ডারে ফ্রি ডেলিভারি' : 'Free shipping via this order button'}
                        checked={link.isFreeShipping}
                        onChange={(checked) =>
                            onCommit({
                                html: applyHtmlLinkChange(html, link.path, { isFreeShipping: checked }),
                            })
                        }
                    />
                    <p className="text-[10px] leading-snug text-emerald-800">
                        {bn
                            ? `লাইভ পেজে ক্লিক করলে পণ্য #${link.productId} স্বয়ংক্রিয়ভাবে চেকআউটে যোগ হবে।`
                            : `Clicking this button on the live page adds product #${link.productId} to Checkout.`}
                    </p>
                </div>
            )}
            {styleOpen && (
                <ElementStyleDrawer
                    values={elStyles}
                    mode="link"
                    presets={presets}
                    bn={bn}
                    onChange={(patch) => onCommit(applyHtmlElementStyleChange(html, css, link.path, patch))}
                    onReset={() => onCommit(clearHtmlElementStyles(html, css, link.path))}
                />
            )}
        </div>
    );
}

function HtmlImageRow({
    img,
    index,
    html,
    css,
    bn,
    onCommit,
}: {
    img: HtmlEditableImage;
    index: number;
    html: string;
    css: string;
    bn: boolean;
    onCommit: (patch: { html?: string; css?: string }) => void;
}) {
    const [srcDraft, setSrcDraft] = useState(img.src);
    const [styleOpen, setStyleOpen] = useState(false);

    useEffect(() => {
        setSrcDraft(img.src);
    }, [img.src]);

    const trimmedSrc = srcDraft.trim();
    const isSrcInvalid = trimmedSrc !== '' && !sanitizeBackgroundImageUrl(trimmedSrc);
    const elStyles = getHtmlElementStyles(css, img.nodeId);
    const hasOverride = Object.keys(elStyles).length > 0;

    return (
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-600">
                    {`${bn ? 'ছবি' : 'Image'} #${index + 1}`}
                </span>
                <StyleToggleButton
                    active={styleOpen}
                    hasOverride={hasOverride}
                    bn={bn}
                    onClick={() => setStyleOpen((prev) => !prev)}
                />
            </div>
            <MediaField
                label=""
                value={srcDraft}
                compact
                onChange={(nextSrc) => {
                    setSrcDraft(nextSrc);
                    if (nextSrc.trim() === '' || sanitizeBackgroundImageUrl(nextSrc)) {
                        onCommit({ html: applyHtmlImageChange(html, img.path, { src: nextSrc }) });
                    }
                }}
            />
            {isSrcInvalid && (
                <p className="text-[9.5px] text-amber-700">
                    {bn
                        ? 'শুধু /storage/... বা https:// ছবির URL অনুমোদিত।'
                        : 'Only relative /storage/... or https:// image URLs are allowed.'}
                </p>
            )}
            <TextControl
                label={bn ? 'ছবির বিবরণ (Alt text)' : 'Alt Text'}
                value={img.alt}
                placeholder={bn ? 'পণ্যের ছবি' : 'Image description'}
                onChange={(nextAlt) =>
                    onCommit({ html: applyHtmlImageChange(html, img.path, { alt: nextAlt }) })
                }
            />
            {styleOpen && (
                <ElementStyleDrawer
                    values={elStyles}
                    mode="image"
                    bn={bn}
                    onChange={(patch) => onCommit(applyHtmlElementStyleChange(html, css, img.path, patch))}
                    onReset={() => onCommit(clearHtmlElementStyles(html, css, img.path))}
                />
            )}
        </div>
    );
}

const COMPLETE_HEX_REGEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function formatOccurrenceRoleLabel(occ: CssColorOccurrence, bn: boolean): string {
    switch (occ.role) {
        case 'background':
            return bn ? 'ব্যাকগ্রাউন্ড' : 'Background';
        case 'text':
            return bn ? 'টেক্সটের রং' : 'Text Color';
        case 'border':
            return bn ? 'বর্ডার' : 'Border';
        case 'shadow':
            return bn ? 'শ্যাডো' : 'Shadow';
        default:
            return occ.property;
    }
}

function GlobalCssColorRow({
    occurrence,
    label,
    originalColor,
    presets,
    bn,
    onApplyColor,
}: {
    occurrence: CssColorOccurrence;
    label: string;
    originalColor: string;
    presets?: string[];
    bn: boolean;
    onApplyColor: (occurrenceIndex: number, newColor: string) => void;
}) {
    const [draft, setDraft] = useState(occurrence.color.slice(0, 7));

    useEffect(() => {
        setDraft(occurrence.color.slice(0, 7));
    }, [occurrence.color]);

    const normalizedCurrent = occurrence.color.toLowerCase();
    const normalizedOriginal = originalColor.toLowerCase();
    const isModified = normalizedCurrent !== normalizedOriginal;
    const isDirty = isModified || draft.trim().toLowerCase() !== normalizedCurrent.slice(0, 7);

    const handleReset = () => {
        setDraft(originalColor.slice(0, 7));
        if (isModified) {
            onApplyColor(occurrence.index, originalColor);
        }
    };

    return (
        <div className="space-y-1 rounded-md border border-slate-200/80 bg-slate-50/50 p-2">
            <ColorControl
                label={label}
                value={draft}
                fallback={originalColor.slice(0, 7)}
                presets={presets}
                disableReset={!isDirty}
                onReset={handleReset}
                onChange={(nextColor) => {
                    setDraft(nextColor);
                    const trimmed = nextColor.trim();
                    if (COMPLETE_HEX_REGEX.test(trimmed) && trimmed.toLowerCase() !== normalizedCurrent) {
                        onApplyColor(occurrence.index, trimmed);
                    }
                }}
            />
            {isModified && (
                <div className="flex items-center justify-between text-[9.5px] text-slate-500">
                    <span>
                        {bn ? 'আগের রং:' : 'Original:'}{' '}
                        <code className="font-mono text-slate-700">{originalColor}</code>
                    </span>
                </div>
            )}
        </div>
    );
}

export function HtmlVisualEditor({
    html,
    css,
    products = [],
    onChangeHtml,
    onChangeCss,
    onChangeBoth,
}: HtmlVisualEditorProps) {
    const bn = useAdminLanguage() === 'bn';
    const themePrimaryColor = useBuilderStore((state) => state.themePrimaryColor);
    const [openTextStyleId, setOpenTextStyleId] = useState<string | null>(null);
    const [openBoxStyleId, setOpenBoxStyleId] = useState<string | null>(null);

    const parsedHtml = useMemo(() => parseHtmlForVisualEditor(html), [html]);
    const cssOccurrences = useMemo(() => extractCssColorOccurrences(css), [css]);
    const currentFont = useMemo(() => extractCssFontFamily(css), [css]);

    const baselineBaseCssRef = useRef<string | null>(null);
    const baselineColorByIndexRef = useRef<Map<number, string> | null>(null);

    if (baselineBaseCssRef.current === null) {
        baselineBaseCssRef.current = getCssBaseWithoutOverrides(css);
    }
    if (baselineColorByIndexRef.current === null) {
        const initOrigins = new Map<number, string>();
        cssOccurrences.forEach((occ) => {
            initOrigins.set(occ.index, occ.color);
        });
        baselineColorByIndexRef.current = initOrigins;
    }

    const occurrenceLabels = useMemo(() => {
        const totals = new Map<string, number>();
        const bases = cssOccurrences.map((occ) => {
            const base = `${occ.selector} — ${formatOccurrenceRoleLabel(occ, bn)}`;
            totals.set(base, (totals.get(base) || 0) + 1);
            return base;
        });

        const seen = new Map<string, number>();
        return bases.map((base) => {
            const total = totals.get(base) || 1;
            if (total <= 1) return base;
            const n = (seen.get(base) || 0) + 1;
            seen.set(base, n);
            return `${base} #${n}`;
        });
    }, [cssOccurrences, bn]);

    const currentBaseCss = useMemo(() => getCssBaseWithoutOverrides(css), [css]);
    const isGlobalDirty = currentBaseCss !== baselineBaseCssRef.current;

    const colorPresets = themePrimaryColor
        ? [themePrimaryColor, '#0f172a', '#ffffff', '#f8fafc', '#16a34a', '#e11d48']
        : undefined;

    const commit = (patch: { html?: string; css?: string }) => {
        if (onChangeBoth) {
            onChangeBoth(patch);
            return;
        }
        if (patch.html !== undefined) onChangeHtml(patch.html);
        if (patch.css !== undefined) onChangeCss(patch.css);
    };

    const handleOccurrenceColorChange = (occurrenceIndex: number, newColor: string) => {
        commit({ css: replaceCssColorOccurrence(css, occurrenceIndex, newColor) });
    };

    const handleResetAllGlobal = () => {
        if (baselineBaseCssRef.current === null) return;
        commit({ css: replaceCssBasePreservingOverrides(css, baselineBaseCssRef.current) });
    };

    const hasAnyVisualFields =
        parsedHtml.texts.length > 0
        || parsedHtml.links.length > 0
        || parsedHtml.images.length > 0
        || parsedHtml.boxes.length > 0
        || cssOccurrences.length > 0;

    if (!html.trim() && !css.trim()) {
        return (
            <SettingsNotice>
                {bn
                    ? 'এই ব্লকে এখনো কোনো কাস্টম HTML/CSS নেই। "Code" ট্যাবে কোড লিখুন অথবা "Generate with AI" দিয়ে যেকোনো ছবি থেকে ডিজাইন বানান।'
                    : 'No custom HTML/CSS yet. Switch to the "Code" tab to write markup or use "Generate with AI" with a reference image.'}
            </SettingsNotice>
        );
    }

    if (!hasAnyVisualFields) {
        return (
            <SettingsNotice>
                {bn
                    ? 'এডিট করার মতো কোনো টেক্সট, লিংক বা ছবি খুঁজে পাওয়া যায়নি। কোড দেখার জন্য "Code" ট্যাব ব্যবহার করুন।'
                    : 'No editable texts, links, images, or hex colors detected. Use the "Code" tab to inspect markup.'}
            </SettingsNotice>
        );
    }

    return (
        <div className="space-y-2">
            {parsedHtml.texts.length > 0 && (
                <ControlSection
                    title={`${bn ? 'লেখা ও আলাদা স্টাইল' : 'Texts & Individual Style'} (${parsedHtml.texts.length})`}
                    icon={Type}
                    defaultOpen
                >
                    <div className="space-y-2.5">
                        {parsedHtml.texts.map((item) => {
                            const elStyles = getHtmlElementStyles(css, item.nodeId);
                            const isOpen = openTextStyleId === item.id;
                            const hasOverride = Object.keys(elStyles).length > 0;

                            return (
                                <div
                                    key={item.id}
                                    className="space-y-1 rounded-lg border border-slate-200 bg-slate-50/60 p-2"
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-700">
                                            {item.tag}
                                        </span>
                                        <StyleToggleButton
                                            active={isOpen}
                                            hasOverride={hasOverride}
                                            bn={bn}
                                            onClick={() =>
                                                setOpenTextStyleId((prev) => (prev === item.id ? null : item.id))
                                            }
                                        />
                                    </div>
                                    {item.multiline ? (
                                        <TextareaControl
                                            value={item.text}
                                            rows={2}
                                            onChange={(nextText) =>
                                                commit({ html: applyHtmlTextChange(html, item, nextText) })
                                            }
                                        />
                                    ) : (
                                        <TextControl
                                            value={item.text}
                                            onChange={(nextText) =>
                                                commit({ html: applyHtmlTextChange(html, item, nextText) })
                                            }
                                        />
                                    )}
                                    {isOpen && (
                                        <ElementStyleDrawer
                                            values={elStyles}
                                            mode="text"
                                            presets={colorPresets}
                                            bn={bn}
                                            onChange={(patch) =>
                                                commit(applyHtmlElementStyleChange(html, css, item.path, patch))
                                            }
                                            onReset={() => commit(clearHtmlElementStyles(html, css, item.path))}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </ControlSection>
            )}

            {parsedHtml.boxes.length > 0 && (
                <ControlSection
                    title={`${bn ? 'সেকশন, কার্ড ও মেইন ডিভ স্টাইল' : 'Sections & Card Boxes'} (${parsedHtml.boxes.length})`}
                    icon={Box}
                    defaultOpen={parsedHtml.boxes.length <= 6}
                >
                    <div className="space-y-2">
                        {parsedHtml.boxes.map((box) => {
                            const elStyles = getHtmlElementStyles(css, box.nodeId);
                            const isOpen = openBoxStyleId === box.id;
                            const hasOverride = Object.keys(elStyles).length > 0;

                            return (
                                <div
                                    key={box.id}
                                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-2"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="min-w-0 truncate text-[10.5px] font-semibold text-slate-700" title={box.label}>
                                            {box.label}
                                        </span>
                                        <StyleToggleButton
                                            active={isOpen}
                                            hasOverride={hasOverride}
                                            bn={bn}
                                            onClick={() =>
                                                setOpenBoxStyleId((prev) => (prev === box.id ? null : box.id))
                                            }
                                        />
                                    </div>
                                    {isOpen && (
                                        <ElementStyleDrawer
                                            values={elStyles}
                                            mode="box"
                                            presets={colorPresets}
                                            bn={bn}
                                            onChange={(patch) =>
                                                commit(applyHtmlElementStyleChange(html, css, box.path, patch))
                                            }
                                            onReset={() => commit(clearHtmlElementStyles(html, css, box.path))}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </ControlSection>
            )}

            {parsedHtml.links.length > 0 && (
                <ControlSection
                    title={`${bn ? 'বাটন ও লিংক' : 'Buttons & Links'} (${parsedHtml.links.length})`}
                    icon={Link2}
                    defaultOpen
                >
                    <div className="space-y-2.5">
                        {parsedHtml.links.map((link, idx) => (
                            <HtmlLinkRow
                                key={link.id}
                                link={link}
                                index={idx}
                                html={html}
                                css={css}
                                products={products}
                                presets={colorPresets}
                                bn={bn}
                                onCommit={commit}
                            />
                        ))}
                    </div>
                </ControlSection>
            )}

            {parsedHtml.images.length > 0 && (
                <ControlSection
                    title={`${bn ? 'ছবি (Images)' : 'Images'} (${parsedHtml.images.length})`}
                    icon={ImageIcon}
                    defaultOpen
                >
                    <div className="space-y-3">
                        {parsedHtml.images.map((img, idx) => (
                            <HtmlImageRow
                                key={img.id}
                                img={img}
                                index={idx}
                                html={html}
                                css={css}
                                bn={bn}
                                onCommit={commit}
                            />
                        ))}
                    </div>
                </ControlSection>
            )}

            {(cssOccurrences.length > 0 || currentFont !== '' || isGlobalDirty) && (
                <ControlSection
                    title={bn ? 'ডিজাইনের আলাদা রং ও ফন্ট' : 'Global Theme Colors & Font'}
                    icon={Palette}
                >
                    <div className="space-y-2.5">
                        {cssOccurrences.length > 0 && (
                            <div className="space-y-2">
                                <span className="block text-[10px] leading-snug text-slate-500">
                                    {bn
                                        ? 'CSS-এর প্রতিটি অংশের রং এখন আলাদা আলাদাভাবে বদলানো যাবে—অন্য কোনো জায়গায় প্রভাব পড়বে না।'
                                        : 'Edit each CSS rule color independently without affecting other rules or occurrences.'}
                                </span>
                                {cssOccurrences.map((occ, idx) => {
                                    const originalColor =
                                        baselineColorByIndexRef.current?.get(occ.index) ?? occ.color;

                                    return (
                                        <GlobalCssColorRow
                                            key={`css_occ_${occ.index}`}
                                            occurrence={occ}
                                            label={occurrenceLabels[idx]}
                                            originalColor={originalColor}
                                            presets={colorPresets}
                                            bn={bn}
                                            onApplyColor={handleOccurrenceColorChange}
                                        />
                                    );
                                })}
                            </div>
                        )}

                        <SelectControl
                            label={bn ? 'কাস্টম ফন্ট (Font Family)' : 'Font Family'}
                            value={
                                FONT_CHOICES.some((f) => f.value === currentFont)
                                    ? currentFont
                                    : ''
                            }
                            options={FONT_CHOICES}
                            onChange={(nextFont) => commit({ css: updateCssFontFamily(css, nextFont) })}
                        />

                        {isGlobalDirty && (
                            <button
                                type="button"
                                onClick={handleResetAllGlobal}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-slate-700 transition hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>
                                    {bn
                                        ? 'সব গ্লোবাল রং ও ফন্ট আগের অবস্থায় ফেরান'
                                        : 'Reset Global Colors & Font'}
                                </span>
                            </button>
                        )}
                    </div>
                </ControlSection>
            )}
        </div>
    );
}
