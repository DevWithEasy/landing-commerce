import type { Block, BlockDefinition, BlockType } from '@/types/builder';

/** A ready section is a composition of native blocks, not another block type. */
export const SECTION_PRESETS = [
    { id: 'image-text', name: 'Image + Text', label: 'ছবি ও বর্ণনা', description: 'ছবি, লেখা ও ঐচ্ছিক বাটন দিয়ে পণ্যের বৈশিষ্ট্য সাজান।', keywords: 'image photo feature picture ছবি পণ্য', blockType: 'ImageTextBlock', heading: 'পণ্যের বৈশিষ্ট্য' },
    { id: 'delivery-payment', name: 'Delivery & Payment', label: 'ডেলিভারি ও পেমেন্ট', description: 'বাস্তব ডেলিভারি এলাকা, সময়, চার্জ ও পেমেন্ট তথ্য লিখুন।', keywords: 'shipping cash cod delivery payment শিপিং পেমেন্ট', blockType: 'DeliveryPaymentBlock', heading: 'ডেলিভারি ও পেমেন্ট' },
    { id: 'specifications', name: 'Product Specifications', label: 'পণ্যের বিবরণ', description: 'পণ্যের উপাদান, সাইজ ও অন্য বৈশিষ্ট্য টেবিল বা কার্ডে লিখুন।', keywords: 'details specification attributes product detail উপাদান বৈশিষ্ট্য', blockType: 'ProductSpecificationsBlock', heading: 'পণ্যের বিস্তারিত' },
    { id: 'size-guide', name: 'Size Guide', label: 'সাইজ গাইড', description: 'নিজের মাপের টেবিল, নিয়ম ও ঐচ্ছিক ছবি যোগ করুন।', keywords: 'size chart measurement সাইজ মাপ চার্ট', blockType: 'SizeGuideBlock', heading: 'সাইজ গাইড' },
    { id: 'contact', name: 'Contact Information', label: 'যোগাযোগের তথ্য', description: 'বাস্তব নাম, ঠিকানা, ফোন, ইমেইল ও সোশ্যাল লিংক দিন।', keywords: 'business contact address phone email যোগাযোগ দোকান ঠিকানা', blockType: 'BusinessContactBlock', heading: 'যোগাযোগ করুন' },
    { id: 'footer', name: 'Footer', label: 'ফুটার', description: 'ব্র্যান্ড, কপিরাইট, যোগাযোগ ও policy link-এর ফুটার।', keywords: 'footer brand copyright policy ফুটার কপিরাইট', blockType: 'FooterBlock', heading: '' },
    { id: 'gallery', name: 'Image Gallery', label: 'ছবির গ্যালারি', description: 'একাধিক ছবি ও alt text সহ responsive গ্রিড তৈরি করুন।', keywords: 'gallery images photos pictures গ্যালারি ছবি', blockType: 'ImageGalleryBlock', heading: 'পণ্যের ছবি' },
    { id: 'policy', name: 'Delivery & Return Policy', label: 'ডেলিভারি ও রিটার্ন নীতি', description: 'নিজস্ব ডেলিভারি ও রিটার্ন শর্ত এবং নিরাপদ policy link দিন।', keywords: 'return refund exchange shipping policy ফেরত রিটার্ন রিফান্ড নীতি', blockType: 'DeliveryReturnPolicyBlock', heading: 'ডেলিভারি ও রিটার্ন নীতি' },
    { id: 'brand-strip', name: 'Brand Logo Strip', label: 'ব্র্যান্ড লোগো', description: 'নিজের অনুমোদিত লোগো ও alt text দিন; কোনো অংশীদারিত্বের দাবি স্বয়ংক্রিয়ভাবে যোগ হয় না।', keywords: 'brand logo strip logos ব্র্যান্ড লোগো পরিচিতি', blockType: 'ImageGalleryBlock', heading: 'ব্র্যান্ড লোগো' },
    { id: 'audience', name: 'Who Is It For', label: 'কাদের জন্য', description: 'পণ্যটি কাদের প্রয়োজনের উপযোগী, নিজের ভাষায় তালিকা করুন।', keywords: 'audience who for suitable customer কাদের জন্য উপযোগী ক্রেতা', blockType: 'IconListBlock', heading: 'কাদের জন্য' },
] as const satisfies ReadonlyArray<{ id: string; name: string; label: string; description: string; keywords: string; blockType: BlockType; heading: string }>;

export type SectionPresetId = (typeof SECTION_PRESETS)[number]['id'];
export type SectionPreset = (typeof SECTION_PRESETS)[number];

/** Search by either name, description, common synonyms, or the native block type. */
export function searchSectionPresets(query: string): SectionPreset[] {
    const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return SECTION_PRESETS.filter((preset) => {
        const haystack = `${preset.name} ${preset.label} ${preset.description} ${preset.keywords} ${preset.blockType}`.toLocaleLowerCase();
        return terms.every(term => haystack.includes(term));
    });
}

export function buildSectionPreset(id: SectionPresetId, definitions: Record<BlockType, BlockDefinition>): Block {
    const preset = SECTION_PRESETS.find((item) => item.id === id);
    if (!preset) throw new Error(`Unknown section preset: ${id}`);
    const uniqueId = () => typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replaceAll('-', '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    // Registry defaults contain nested arrays. Never share them between insertions.
    const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
    const make = (type: BlockType, props: Record<string, unknown> = {}, children?: Block[]): Block => {
        const definition = definitions[type];
        if (!definition) throw new Error(`Missing block definition for section: ${type}`);
        return {
            id: `blk_${uniqueId()}`, type,
            props: { ...copy(definition.defaultProps), ...copy(props) },
            styles: copy(definition.defaultStyles),
            ...(children ? { children } : {}),
        };
    };
    const contentProps = preset.id === 'footer' ? {} : { title: '' };
    // No made-up product details or active order destination are introduced by a preset.
    const content = make(preset.blockType, preset.id === 'image-text'
        ? { ...contentProps, description: '', imageUrl: '', altText: '', showButton: false, buttonText: '', buttonTarget: '' }
        : preset.id === 'brand-strip'
          ? { ...contentProps, description: '', galleryImages: [], desktopColumns: '5', tabletColumns: '3', mobileColumns: '2', imageRatio: 'wide', imageFit: 'contain', galleryGap: '16' }
          : preset.id === 'audience'
            ? { ...contentProps, items: [], listType: 'ul', showMarkers: true, showDividers: true }
            : contentProps);
    const lead = preset.id === 'footer'
        ? make('DividerBlock', { label: '', spacingY: 8, mobileSpacingY: 8 })
        : make('HeadingBlock', { text: preset.heading });
    const section = make('ContainerBlock', { direction: 'column', gap: '0px' }, [lead, content]);
    section.styles = { padding: '0px' };
    return section;
}
