import type { ReactNode } from 'react';
import { ShoppingBag } from 'lucide-react';
import { SafeImage } from '@/Shared/SafeImage';
import { safeStorefrontImage } from '@/Shared/Storefront/safeLinks';
import type { Preset, PresetSamples, Translate } from './presetTypes';

import { PresetSketch } from './PresetSketch';

interface PresetPreviewProps { preset: Preset; storeName: string; logoUrl: string; samples: PresetSamples['products']; t: Translate }

const RADIUS: Record<string, number> = { none: 0, sm: 3, md: 5, xl: 8, '2xl': 12 };

/** Static illustration of a preset; the live preview shows the real storefront. */
export function PresetPreview({ preset, storeName, logoUrl, samples, t }: PresetPreviewProps) {
    const { header, footer, product_card: card, storefront_colors: c } = preset;
    const hero = preset.homepage.hero_layout;
    const category = preset.homepage.category_layout;
    const centered = header.layout_preset === 'centered_logo';
    const singleRow = header.layout_preset === 'clean_single_row';
    const cardRadius = RADIUS[card.border_radius] ?? 6;
    const photo = (index: number, className = 'h-full w-full object-cover'): ReactNode => {
        const image = safeStorefrontImage(samples[index % Math.max(1, samples.length)]?.image);
        return image
            ? <img src={image} alt="" loading="lazy" className={className} />
            : <span className="flex h-full w-full items-center justify-center" style={{ color: c.brand }}><ShoppingBag className="h-1/3 max-h-5 w-1/3 max-w-5 opacity-30" aria-hidden="true" /></span>;
    };
    const storeTitle = <span className="max-w-24 truncate text-[9px] font-extrabold tracking-tight">{storeName || t('Your store', 'আপনার স্টোর')}</span>;
    const logo = logoUrl ? <SafeImage src={logoUrl} alt="" className="max-h-4 max-w-16 object-contain" fallbackText="" fallbackIcon={storeTitle} /> : storeTitle;
    const arranged = Object.keys(preset.homepage_layouts ?? {}).length > 0;
    const full = hero === 'full_cover';
    const tileCount = category === 'icon_pills' ? 4 : category === 'mosaic_tiles' ? 5 : category === 'grid_cards' ? 6 : 5;

    return <div data-testid={`preview-${preset.id}`} aria-label={t('Illustrative storefront preview', 'স্টোরের নমুনা প্রিভিউ')} className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm">
        <div className="flex h-5 items-center gap-1 border-b border-slate-200 bg-slate-100 px-2" aria-hidden="true"><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /><span className="h-1.5 w-1.5 rounded-full bg-slate-300" /><span className="mx-auto h-2.5 w-1/2 rounded-full bg-white" /></div>
        <div style={{ backgroundColor: c.page, fontFamily: preset.theme.font_family }}>
            <div className="py-1 text-center text-[7px] font-semibold" style={{ backgroundColor: header.announcement.bg_color, color: header.announcement.text_color }}>{t('Cash on delivery all over Bangladesh', 'সারা দেশে ক্যাশ অন ডেলিভারি')}</div>
            <div className={`flex h-9 items-center gap-2 px-3 ${centered ? 'justify-between' : ''}`} style={{ backgroundColor: header.colors.bg_color, color: header.colors.text_color, borderBottom: `1px solid ${header.colors.border_color}` }}>
                {centered && <span className="h-2.5 w-12 rounded-full opacity-15" style={{ backgroundColor: header.colors.text_color }} />}{logo}
                {singleRow && <div className="mx-auto flex gap-2 opacity-60"><span className="h-1 w-6 rounded-full bg-current" /><span className="h-1 w-7 rounded-full bg-current" /><span className="h-1 w-5 rounded-full bg-current" /></div>}
                {!centered && !singleRow && <span className="ml-auto h-3 w-20 rounded-full opacity-15" style={{ backgroundColor: header.colors.text_color }} />}
                <span className="flex gap-1.5 opacity-80" aria-hidden="true"><span className="h-2 w-2 rounded-full border border-current" /><span className="h-2 w-2 rounded-sm border border-current" /></span>
            </div>
            {!singleRow && <div className="flex h-4 items-center gap-3 px-3" style={{ backgroundColor: header.colors.nav_bg_color, color: header.colors.nav_text_color }}><span className="h-1 w-7 rounded-full bg-current opacity-60" /><span className="h-1 w-9 rounded-full bg-current opacity-40" /><span className="h-1 w-6 rounded-full bg-current opacity-40" /></div>}

            {arranged ? <PresetSketch preset={preset} photo={photo} t={t} /> : <>
            <div data-preview-hero={hero} className={`flex gap-1 ${full ? '' : 'px-2.5 pt-2.5'} ${hero === 'compact_flash_hero' ? 'h-16' : full ? 'h-28' : 'h-24'}`}>
                {hero === 'sidebar_mega_hero' && <div data-preview-rail className="flex w-1/5 flex-col justify-center gap-1.5 rounded p-1.5" style={{ backgroundColor: c.surface, border: `1px solid ${c.line}` }}>{[0, 1, 2, 3, 4].map(i => <span key={i} className="h-1 rounded opacity-30" style={{ backgroundColor: c.ink }} />)}</div>}
                <div className={`sf-brand-panel flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden ${full ? 'px-4' : 'rounded-lg px-3'}`} style={{ backgroundColor: c.brand, color: card.colors.secondary_button_text ?? '#ffffff', ['--color-brand' as string]: c.brand }}>
                    <div className="min-w-0 space-y-1"><div className="text-[6px] font-semibold uppercase tracking-widest opacity-75">{t('New collection', 'নতুন কালেকশন')}</div><div className={`font-bold leading-tight ${full ? 'text-[15px]' : 'text-[12px]'}`}>{preset.best_for[t('en', 'bn') as 'en' | 'bn'][0]}</div><span className="inline-block rounded-full px-2 py-0.5 text-[6px] font-bold" style={{ backgroundColor: c.surface, color: c.heading }}>{t('Shop now', 'কিনুন')}</span></div>
                    <div className="flex h-4/5 shrink-0 gap-1"><span className={`overflow-hidden rounded-md ${full ? 'w-20' : 'w-14'}`} style={{ backgroundColor: c.soft }}>{photo(0)}</span>{hero !== 'compact_flash_hero' && hero !== 'bento_split' && <span className="w-9 overflow-hidden rounded-md" style={{ backgroundColor: c.soft }}>{photo(1)}</span>}</div>
                </div>
                {hero === 'bento_split' && <div data-preview-bento className="grid w-1/4 grid-rows-2 gap-1">{[c.soft, c.cta].map((color, i) => <span key={i} className="overflow-hidden rounded-md" style={{ backgroundColor: color }}>{i === 0 ? photo(1) : null}</span>)}</div>}
            </div>
            {hero === 'compact_flash_hero' && <div className="mx-2.5 mt-1 h-2 rounded opacity-85" style={{ backgroundColor: c.brand }} />}

            <div className="p-2.5">
                <div data-preview-category={category} className={category === 'mosaic_tiles' ? 'grid h-16 grid-cols-4 grid-rows-2 gap-1' : category === 'circle_story' ? 'flex justify-center gap-3' : 'flex gap-1'}>
                    {Array.from({ length: tileCount }, (_, i) => category === 'icon_pills'
                        ? <span key={i} className="flex h-4 flex-1 items-center gap-1 rounded-full px-0.5" style={{ backgroundColor: c.surface, border: `1px solid ${c.line}` }}><span className="h-3 w-3 overflow-hidden rounded-full" style={{ backgroundColor: c.soft }}>{photo(i)}</span><span className="h-1 flex-1 rounded-full opacity-30" style={{ backgroundColor: c.ink }} /></span>
                        : <span key={i} className={`overflow-hidden ${category === 'circle_story' ? 'h-8 w-8 rounded-full' : category === 'tall_lookbook' ? 'h-14 flex-1 rounded-md' : category === 'mosaic_tiles' ? `rounded-md ${i === 0 ? 'col-span-2 row-span-2' : ''}` : 'h-8 flex-1 rounded-md'}`} style={{ backgroundColor: c.soft, border: `1px solid ${c.line}` }}>{photo(i)}</span>)}
                </div>
                <div className={`mb-1.5 mt-2.5 flex text-[8px] font-bold ${preset.homepage.section_heading_style === 'centered' ? 'justify-center' : 'items-center justify-between'} ${preset.homepage.section_heading_style === 'accent_bar' ? 'border-l-2 pl-1' : ''}`} style={{ color: c.ink, borderColor: c.highlight }}><span>{t('New arrivals', 'নতুন পণ্য')}</span>{preset.homepage.section_heading_style !== 'centered' && <span className="text-[7px] font-normal opacity-70">{t('View all', 'সব দেখুন')} →</span>}</div>
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${card.desktop_columns}, minmax(0, 1fr))` }}>
                    {Array.from({ length: card.desktop_columns }, (_, i) => <div key={i} data-testid="mini-product" data-card-variant={card.card_variant} className={`min-w-0 overflow-hidden ${card.card_variant !== 'editorial_minimal' && card.card_style === 'shadow' ? 'shadow-md' : ''}`} style={{ backgroundColor: card.colors.card_bg, border: card.card_variant !== 'editorial_minimal' && card.card_style === 'bordered' ? `1px solid ${card.colors.card_border}` : '1px solid transparent', borderRadius: cardRadius, textAlign: card.text_align as 'left' | 'center' | 'right' }}>
                        <div className="relative w-full overflow-hidden" style={{ aspectRatio: card.image_aspect.replace('/', ' / '), backgroundColor: c.soft }}><div className="absolute inset-0">{photo(i)}</div>{i === 0 && <span className="absolute left-0.5 top-0.5 rounded-sm px-0.5 text-[5px] font-bold" style={{ backgroundColor: card.colors.badge_bg, color: card.colors.badge_text }}>-20%</span>}</div>
                        <div className="space-y-1 p-1"><div className="h-1 w-4/5 rounded-full opacity-40" style={{ backgroundColor: card.colors.title_color, marginInline: card.text_align === 'center' ? 'auto' : undefined }} /><div className="text-[7px] font-bold leading-none" style={{ color: card.colors.sale_price_color }}>৳{(i + 1) * 450}</div>{card.card_variant === 'tech_spec' && <div className="h-1 w-3/4 rounded bg-slate-300" />}{card.card_variant === 'grocery_quick_qty' && <div className="text-[6px] text-slate-500">− 1 +</div>}{card.button_mode !== 'none' && <div className={card.desktop_button_layout === 'two_rows' ? 'space-y-0.5' : 'flex gap-0.5'}><div className="h-2 flex-1 rounded-sm" style={{ backgroundColor: card.button_style === 'outline' ? 'transparent' : card.colors.button_bg, border: `1px solid ${card.colors.button_bg}` }} />{card.button_mode === 'both' && <div className="h-2 flex-1 rounded-sm" style={{ backgroundColor: card.colors.secondary_button_bg }} />}</div>}</div>
                    </div>)}
                </div>
            </div>
            </>}
            <div className="flex gap-3 px-3 py-2.5" style={{ backgroundColor: footer.colors.bg_color, color: footer.colors.text_color }}>{Array.from({ length: footer.columns_count }, (_, i) => <div key={i} className="flex-1 space-y-1"><div className="h-1 w-3/4 rounded-full" style={{ backgroundColor: footer.colors.heading_color }} /><div className="h-1 w-1/2 rounded-full bg-current opacity-40" /><div className="h-1 w-2/3 rounded-full bg-current opacity-30" /></div>)}</div>
        </div>
    </div>;
}
