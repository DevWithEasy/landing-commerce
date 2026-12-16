import type { HomepageSectionKey, HomepageTrustBadge, StorefrontHomepageConfig, StorefrontProductCardConfig, StorefrontProductCheckoutConfig } from '@/types/storefront';
import { Button } from '@/Shared/Button';
import { CollapsibleItem, Field, moveItem, MoveButtons, Panel, Select, Toggle } from './HeaderFooterControls';

export type Translate = (en: string, bn: string) => string;
type Props<T> = { value: T; onChange: (value: T) => void; t: Translate; bn: boolean };
const swatch = (value: string) => /^#[0-9a-f]{3}$/i.test(value) ? `#${[...value.slice(1)].map(c => c + c).join('')}` : /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
const options = (items: readonly (readonly [string, string, string])[], t: Translate) => items.map(([value, en, bn]) => <option key={value} value={value}>{t(en, bn)}</option>);
export const sectionName = (key: HomepageSectionKey, t: Translate): string => ({
    hero_slider: t('Hero slider', 'হিরো স্লাইডার'), trust_badges: t('Trust badges', 'আস্থার ব্যাজ'), categories: t('Categories', 'ক্যাটাগরি'),
    new_arrivals: t('New arrivals', 'নতুন পণ্য'), promo_banners: t('Promo banners', 'প্রমো ব্যানার'), category_sections: t('Category sections', 'ক্যাটাগরি সেকশন'), other_products: t('Other products', 'অন্যান্য পণ্য'),
})[key];

export function ProductCardControls({ value: c, onChange, t }: Props<StorefrontProductCardConfig>) {
    const change = (patch: Partial<StorefrontProductCardConfig>) => onChange({ ...c, ...patch });
    return <>
        <Panel title={t('Card layout', 'কার্ডের বিন্যাস')} collapsible initiallyOpen><div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('Card Design Variant', 'Card Design Variant')} value={c.card_variant ?? 'classic'} onChange={v => change({card_variant:v as StorefrontProductCardConfig['card_variant']})}>{options([['classic','Classic','ক্লাসিক'],['editorial_minimal','Editorial minimal','এডিটোরিয়াল মিনিমাল'],['tech_spec','Tech & spec','টেক ও স্পেক'],['grocery_quick_qty','Grocery quick-add','গ্রোসারি কুইক-অ্যাড'],['bazaar_express','Express COD','এক্সপ্রেস সিওডি']], t)}</Select>
            <Select label={t('Card style', 'কার্ডের স্টাইল')} value={c.card_style} onChange={v => change({card_style:v as typeof c.card_style})}>{options([['bordered','Bordered','Border সহ'],['shadow','Shadow','Shadow সহ'],['minimal','Minimal','সাধারণ']], t)}</Select>
            <Select label={t('Image aspect ratio', 'ছবির Aspect Ratio')} value={c.image_aspect} onChange={v => change({image_aspect:v as typeof c.image_aspect})}>{['1/1','4/5','4/3'].map(v => <option key={v} value={v}>{v}</option>)}</Select>
            <Select label={t('Border Radius', 'কোনার গোলাকার ভাব')} value={c.border_radius} onChange={v => change({border_radius:v as typeof c.border_radius})}>{options([['none','None','নেই'],['md','Medium','মাঝারি'],['xl','Large','বড়'],['2xl','Extra large','আরও বড়']], t)}</Select>
            <Select label={t('Text alignment', 'লেখার Alignment')} value={c.text_align} onChange={v => change({text_align:v as typeof c.text_align})}>{options([['left','Left','বামে'],['center','Center','মাঝে']], t)}</Select>
            <Select label={t('Desktop columns', 'Desktop কলাম')} value={String(c.desktop_columns)} onChange={v => change({desktop_columns:Number(v) as 3|4|5})}>{[3,4,5].map(v => <option key={v}>{v}</option>)}</Select>
            <Select label={t('Mobile columns', 'Mobile কলাম')} value={String(c.mobile_columns)} onChange={v => change({mobile_columns:Number(v) as 1|2})}>{[1,2].map(v => <option key={v}>{v}</option>)}</Select>
        </div><Toggle label={t('Zoom image on hover', 'Hover করলে ছবি বড় হবে')} checked={c.hover_zoom} onChange={v => change({hover_zoom:v})} /></Panel>
        <Panel title={t('Card elements', 'কার্ডের উপাদান')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
            ['show_discount_badge','Discount badge','ডিসকাউন্ট ব্যাজ'], ['show_stock_badge','Stock badge','স্টক ব্যাজ'], ['show_category','Category label','ক্যাটাগরির নাম'], ['show_wishlist','Wishlist icon','উইশলিস্ট আইকন'],
        ] as const).map(([key,en,bn]) => <Toggle key={key} label={t(en,bn)} checked={c[key]} onChange={v => change({[key]:v})} />)}</div></Panel>
        <Panel title={t('Buttons and labels', 'বাটন ও লেখা')} collapsible><div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('Button mode', 'বাটনের ধরন')} value={c.button_mode} onChange={v => change({button_mode:v as typeof c.button_mode})}>{options([['icon_cart','Cart icon','কার্ট আইকন'],['add_to_cart','Add to cart','কার্টে যোগ'],['order_now','Order now','এখনই অর্ডার'],['both','Both buttons','দুই বাটন'],['none','None','নেই']],t)}</Select>
            <Select label={t('Button style', 'বাটনের স্টাইল')} value={c.button_style} onChange={v => change({button_style:v as typeof c.button_style})}>{options([['solid','Solid','Solid'],['outline','Outline','Outline']],t)}</Select>
            {([['add_to_cart_label','Add to cart label','কার্ট বাটনের লেখা'],['order_now_label','Order now label','অর্ডার বাটনের লেখা'],['out_of_stock_label','Out of stock label','স্টক শেষের লেখা']] as const).map(([key,en,bn]) => <Field key={key} label={t(en,bn)} maxLength={120} value={c[key]} onChange={v => change({[key]:v})} />)}
        </div></Panel>
        <Panel title={t('Card colors', 'কার্ডের রং')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
            ['card_bg','Card background','কার্ডের পটভূমি'],['card_border','Card border','কার্ডের Border'],['title_color','Title','শিরোনাম'],['sale_price_color','Sale price','বিক্রয় মূল্য'],['regular_price_color','Regular price','নিয়মিত মূল্য'],['badge_bg','Badge background','ব্যাজের পটভূমি'],['badge_text','Badge text','ব্যাজের লেখা'],['button_bg','Button background','বাটনের পটভূমি'],['button_text','Button text','বাটনের লেখা'],['secondary_button_bg','Secondary button background','দ্বিতীয় বাটনের পটভূমি'],['secondary_button_text','Secondary button text','দ্বিতীয় বাটনের লেখা'],
        ] as const).map(([key,en,bn]) => <Field key={key} type="color" label={t(en,bn)} value={swatch(c.colors[key])} onChange={v => change({colors:{...c.colors,[key]:v}})} />)}</div></Panel>
    </>;
}

export function HomepageControls({value: c, onChange, t, bn}: Props<StorefrontHomepageConfig>) {
    const changeSection = (index: number, patch: Partial<typeof c.sections[number]>) => onChange({...c,sections:c.sections.map((item,i) => i === index ? {...item,...patch} : item)});
    const changeBadge = (id: string, patch: Partial<HomepageTrustBadge>) => onChange({...c,trust_badges:c.trust_badges.map(item => item.id === id ? {...item,...patch} : item)});
    const add = () => { const id = `badge_${globalThis.crypto?.randomUUID?.().replaceAll('-', '') ?? `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`}`; onChange({...c,trust_badges:[...c.trust_badges,{id,icon:'truck',title:'',subtitle:'',visible:true}]}); };
    return <>
        <Panel title={t('Homepage layouts', 'হোমপেজ Layout')} collapsible initiallyOpen><div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('Hero Layout', 'Hero Layout')} value={c.hero_layout ?? 'boxed_slider'} onChange={v => onChange({...c,hero_layout:v as StorefrontHomepageConfig['hero_layout']})}>{options([['boxed_slider','Boxed slider','Boxed slider'],['bento_split','Bento split','Bento split'],['sidebar_mega_hero','Category sidebar','ক্যাটাগরি Sidebar'],['compact_flash_hero','Compact flash','Compact flash']],t)}</Select>
            <Select label={t('Category Strip Style', 'Category Strip Style')} value={c.category_layout ?? 'grid_cards'} onChange={v => onChange({...c,category_layout:v as StorefrontHomepageConfig['category_layout']})}>{options([['grid_cards','Grid cards','Grid cards'],['circle_story','Circle stories','Circle stories'],['icon_pills','Icon pills','Icon pills'],['tall_lookbook','Tall lookbook','Tall lookbook']],t)}</Select>
            <Select label={t('Promo Banner Layout', 'Promo Banner Layout')} value={c.promo_layout ?? 'dual_split'} onChange={v => onChange({...c,promo_layout:v as StorefrontHomepageConfig['promo_layout']})}>{options([['dual_split','Dual split','Dual split'],['full_strip','Full strip','Full strip'],['three_column_mini','Three columns','তিনটি Column'],['asymmetric_showcase','Asymmetric showcase','Asymmetric showcase']],t)}</Select>
            <Select label={t('Section Heading Style', 'Section Heading Style')} value={c.section_heading_style ?? 'classic'} onChange={v => onChange({...c,section_heading_style:v as StorefrontHomepageConfig['section_heading_style']})}>{options([['classic','Classic','Classic'],['centered','Centered','মাঝখানে'],['accent_bar','Accent bar','Accent bar']],t)}</Select>
        </div></Panel>
        <Panel title={t('Homepage sections', 'হোমপেজ সেকশন')} collapsible><p className="text-xs text-slate-500">{t('Change order or hide sections. Entered storefront text is not translated.', 'সেকশনের ক্রম বদলান বা লুকান। আপনার দেওয়া লেখা অনুবাদ করা হবে না।')}</p>
            {c.sections.map((item,index) => <CollapsibleItem key={item.key} initiallyOpen={index===0} title={sectionName(item.key,t)}>
                <MoveButtons index={index} length={c.sections.length} bn={bn} move={delta => onChange({...c,sections:moveItem(c.sections,index,delta)})} />
                <Toggle label={t('Show section','সেকশন দেখান')} checked={item.enabled} onChange={v => changeSection(index,{enabled:v})} />
                <Field label={t('Section title','সেকশনের শিরোনাম')} maxLength={160} value={item.title} onChange={v => changeSection(index,{title:v})} />
                <Field label={t('Section subtitle','সেকশনের সাবটাইটেল')} maxLength={300} value={item.subtitle} onChange={v => changeSection(index,{subtitle:v})} />
                <Field label={t('View all label','সব দেখার বাটনের লেখা')} maxLength={120} value={item.view_all_label} onChange={v => changeSection(index,{view_all_label:v})} />
            </CollapsibleItem>)}
        </Panel>
        <Panel title={t('Trust badge items', 'আস্থার ব্যাজের তথ্য')} collapsible><p className="text-xs text-slate-500">{t('Up to four items. Show the Trust badges section to display them.', 'সর্বোচ্চ চারটি ব্যাজ। দেখাতে Trust badges সেকশন চালু রাখুন।')}</p>
            {c.trust_badges.map((item,index) => <CollapsibleItem key={item.id} initiallyOpen={index===0 || !item.title} title={`${t('Badge','ব্যাজ')} ${index+1}${item.title ? ` — ${item.title}` : ''}`}>
                <MoveButtons index={index} length={c.trust_badges.length} bn={bn} move={delta => onChange({...c,trust_badges:moveItem(c.trust_badges,index,delta)})} remove={() => onChange({...c,trust_badges:c.trust_badges.filter(b => b.id!==item.id)})} />
                <Select label={t('Badge icon','ব্যাজের আইকন')} value={item.icon} onChange={v => changeBadge(item.id,{icon:v as HomepageTrustBadge['icon']})}>{options([['truck','Delivery','ডেলিভারি'],['shield','Shield','নিরাপত্তা'],['refresh','Return','রিটার্ন'],['headphones','Support','সাপোর্ট']],t)}</Select>
                <Field label={t('Badge title','ব্যাজের শিরোনাম')} maxLength={120} value={item.title} onChange={v => changeBadge(item.id,{title:v})} />
                <Field label={t('Badge subtitle','ব্যাজের সাবটাইটেল')} maxLength={200} value={item.subtitle} onChange={v => changeBadge(item.id,{subtitle:v})} />
                <Toggle label={t('Show badge','ব্যাজ দেখান')} checked={item.visible} onChange={v => changeBadge(item.id,{visible:v})} />
            </CollapsibleItem>)}
            <Button variant="outline" size="sm" disabled={c.trust_badges.length>=4} onClick={add}>{t('Add badge','ব্যাজ যোগ করুন')}</Button>
        </Panel>
    </>;
}

export function ProductCheckoutControls({value: c, onChange, t}: Props<StorefrontProductCheckoutConfig>) {
    const detail = c.product_detail, checkout = c.checkout;
    const d = (patch: Partial<typeof detail>) => onChange({...c,product_detail:{...detail,...patch}});
    const q = (patch: Partial<typeof checkout>) => onChange({...c,checkout:{...checkout,...patch}});
    const shop = c.shop ?? {shop_layout:'left_sidebar',shop_hero_style:'brand_banner',default_view:'grid'};
    const updateShop = (patch: Partial<StorefrontProductCheckoutConfig['shop']>) => onChange({...c,shop:{...shop,...patch}});
    return <>
        <Panel title={t('Shop Page Layout','Shop Page Layout')} collapsible initiallyOpen><div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('Shop Layout','Shop Layout')} value={shop.shop_layout} onChange={v => updateShop({shop_layout:v as StorefrontProductCheckoutConfig['shop']['shop_layout']})}>{options([['left_sidebar','Left sidebar','Left sidebar'],['top_filter_bar','Top filter bar','Top filter bar'],['compact_catalog','Compact catalog','Compact catalog']],t)}</Select>
            <Select label={t('Shop Header Style','Shop Header Style')} value={shop.shop_hero_style} onChange={v => updateShop({shop_hero_style:v as StorefrontProductCheckoutConfig['shop']['shop_hero_style']})}>{options([['brand_banner','Brand banner','Brand banner'],['clean_minimal_header','Clean minimal header','Clean minimal header'],['compact_breadcrumb','Compact breadcrumb','Compact breadcrumb']],t)}</Select>
            <Select label={t('Default View Mode','Default View Mode')} value={shop.default_view} onChange={v => updateShop({default_view:v as StorefrontProductCheckoutConfig['shop']['default_view']})}>{options([['grid','Grid','Grid'],['list','List','List']],t)}</Select>
        </div><p className="mt-2 text-xs text-slate-500">{t('Default View Mode applies to Compact catalog.', 'Default View Mode শুধু Compact catalog-এ প্রযোজ্য।')}</p></Panel>
        <Panel title={t('Product detail layouts','Product Detail Layout')} collapsible><div className="grid gap-3 sm:grid-cols-2">
            <Select label={t('Product Detail Layout','Product Detail Layout')} value={detail.detail_layout ?? 'split_gallery'} onChange={v => d({detail_layout:v as typeof detail.detail_layout})}>{options([['split_gallery','Split gallery','Split gallery'],['editorial_stacked','Editorial stacked','Editorial stacked'],['spec_first_wide','Spec first wide','Spec first wide']],t)}</Select>
            <Select label={t('Product Info Display','Product Info Display')} value={detail.tabs_style ?? 'accordion'} onChange={v => d({tabs_style:v as typeof detail.tabs_style})}>{options([['accordion','Classic / accordion','Classic / accordion'],['tabs','Tabs','Tabs'],['stacked_cards','Stacked cards','Stacked cards']],t)}</Select>
        </div></Panel>
        <Panel title={t('Product page elements','পণ্য পেজের উপাদান')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
            ['show_delivery_box','Delivery charge box','ডেলিভারি চার্জের বক্স'],['show_return_policy','Return policy badge','রিটার্ন নীতিমালার ব্যাজ'],['show_wishlist_button','Wishlist button','উইশলিস্ট বাটন'],['show_whatsapp_order','WhatsApp order','WhatsApp অর্ডার'],['show_related_products','Related products','সম্পর্কিত পণ্য'],
        ] as const).map(([key,en,bn]) => <Toggle key={key} label={t(en,bn)} checked={detail[key]} onChange={v => d({[key]:v})} />)}</div></Panel>
        <Panel title={t('Product button labels','পণ্যের বাটনের লেখা')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
            ['add_to_cart_label','Add to cart label','কার্ট বাটনের লেখা',120],['order_now_label','Order now label','অর্ডার বাটনের লেখা',120],['whatsapp_order_label','WhatsApp label','WhatsApp বাটনের লেখা',120],['related_title','Related products title','সম্পর্কিত পণ্যের শিরোনাম',160],
        ] as const).map(([key,en,bn,max]) => <Field key={key} label={t(en,bn)} maxLength={max} value={detail[key]} onChange={v => d({[key]:v})} />)}</div></Panel>
        <Panel title={t('Product button colors','পণ্যের বাটনের রং')} collapsible><div className="grid gap-3 sm:grid-cols-2">{([
            ['primary_btn_bg','Primary background','প্রধান বাটনের পটভূমি'],['primary_btn_text','Primary text','প্রধান বাটনের লেখা'],['secondary_btn_bg','Secondary background','দ্বিতীয় বাটনের পটভূমি'],['secondary_btn_text','Secondary text','দ্বিতীয় বাটনের লেখা'],['whatsapp_btn_bg','WhatsApp background','WhatsApp পটভূমি'],['whatsapp_btn_text','WhatsApp text','WhatsApp লেখা'],
        ] as const).map(([key,en,bn]) => <Field key={key} type="color" label={t(en,bn)} value={swatch(detail.colors[key])} onChange={v => d({colors:{...detail.colors,[key]:v}})} />)}</div></Panel>
        <Panel title={t('Checkout page','চেকআউট পেজ')} collapsible><div className="grid gap-3 sm:grid-cols-2">
        <Select label={t('Checkout Page Layout','Checkout Page Layout')} value={checkout.checkout_layout ?? 'two_column_classic'} onChange={v => q({checkout_layout:v as typeof checkout.checkout_layout})}>{options([['two_column_classic','Two-column classic','Two-column classic'],['express_single_column','Express single-column','Express single-column'],['compact_boxed','Compact boxed','Compact boxed']],t)}</Select>{([
            ['page_title','Page title','পেজের শিরোনাম',160],['page_subtitle','Page subtitle','পেজের সাবটাইটেল',300],['submit_button_label','Submit button label','অর্ডার বাটনের লেখা',120],['trust_note_text','Trust note text','আস্থার নোটের লেখা',300],
        ] as const).map(([key,en,bn,max]) => <Field key={key} label={t(en,bn)} maxLength={max} value={checkout[key]} onChange={v => q({[key]:v})} />)}
        <Field type="color" label={t('Submit background','বাটনের পটভূমি')} value={swatch(checkout.submit_button_bg)} onChange={v => q({submit_button_bg:v})} /><Field type="color" label={t('Submit text color','বাটনের লেখার রং')} value={swatch(checkout.submit_button_text)} onChange={v => q({submit_button_text:v})} /></div>
        <Toggle label={t('Show trust note','আস্থার নোট দেখান')} checked={checkout.show_trust_note} onChange={v => q({show_trust_note:v})} /></Panel>
    </>;
}
