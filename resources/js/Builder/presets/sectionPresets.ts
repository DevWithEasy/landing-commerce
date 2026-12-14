import type { Block, BlockDefinition, BlockType } from '@/types/builder';

// Presets are made entirely from existing editable, validated native blocks.
export const SECTION_PRESETS = [
    { id: 'image-text', name: 'Image + Text', label: 'ছবি ও বর্ণনা' },
    { id: 'delivery-payment', name: 'Delivery & Payment', label: 'ডেলিভারি ও পেমেন্ট' },
    { id: 'specifications', name: 'Product Specifications', label: 'পণ্যের বিবরণ' },
    { id: 'size-guide', name: 'Size Guide', label: 'সাইজ গাইড' },
    { id: 'contact', name: 'Contact Information', label: 'যোগাযোগের তথ্য' },
    { id: 'footer', name: 'Footer', label: 'ফুটার' },
    { id: 'gallery', name: 'Image Gallery', label: 'ছবির গ্যালারি' },
    { id: 'policy', name: 'Delivery & Return Policy', label: 'ডেলিভারি ও রিটার্ন নীতি' },
] as const;

export type SectionPresetId = (typeof SECTION_PRESETS)[number]['id'];

export function buildSectionPreset(id: SectionPresetId, definitions: Record<BlockType, BlockDefinition>): Block {
    const uniqueId = () => typeof globalThis.crypto?.randomUUID === 'function'
        ? globalThis.crypto.randomUUID().replaceAll('-', '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const make = (type: BlockType, props: Record<string, unknown> = {}, children?: Block[]): Block => ({
        id: `blk_${uniqueId()}`,
        type,
        props: { ...definitions[type].defaultProps, ...props },
        styles: { ...definitions[type].defaultStyles },
        ...(children ? { children } : {}),
    });
    const heading = (text: string) => make('HeadingBlock', { text });
    const text = (content: string) => make('TextBlock', { content });
    const image = (altText: string) => make('ImageBlock', { imageUrl: '', altText, caption: '', linkUrl: '' });
    const column = (children: Block[]) => make('ContainerBlock', { direction: 'column', gap: '12px' }, children);
    const section = (children: Block[]) => make('ContainerBlock', { direction: 'column', gap: '12px' }, children);
    const grid = (children: Block[], columns = 2) => make('GridBlock', { columns, tabletColumns: 2, mobileColumns: 1 }, children);
    switch (id) {
        case 'image-text':
            return section([grid([image('পণ্যের ছবি'), column([
                heading('পণ্যের বৈশিষ্ট্য লিখুন'),
                text('আপনার পণ্যের উপকারিতা ও গুরুত্বপূর্ণ তথ্য এখানে লিখুন।'),
                make('ButtonBlock', { text: 'অর্ডার করুন', target: '#cod-checkout', align: 'left' }),
            ])])]);
        case 'delivery-payment':
            return section([heading('ডেলিভারি ও পেমেন্ট'), grid([
                column([heading('ডেলিভারি তথ্য'), text('ডেলিভারি এলাকা, সময় ও চার্জ এখানে লিখুন।')]),
                column([heading('পেমেন্ট তথ্য'), text('গ্রহণযোগ্য পেমেন্ট পদ্ধতি এখানে লিখুন।')]),
            ])]);
        case 'specifications':
            return section([heading('পণ্যের বিবরণ'), text('উপাদান: এখানে লিখুন\nরং: এখানে লিখুন\nআকার / ওজন: এখানে লিখুন\nঅন্যান্য তথ্য: এখানে লিখুন')]);
        case 'size-guide':
            return section([heading('সাইজ গাইড'), text('আপনার পণ্যের সঠিক মাপ ও মাপ নেওয়ার নিয়ম এখানে লিখুন।'), image('সাইজ চার্ট')]);
        case 'contact':
            return section([heading('যোগাযোগ করুন'), text('দোকানের নাম: এখানে লিখুন\nফোন: এখানে লিখুন\nঠিকানা: এখানে লিখুন\nযোগাযোগের সময়: এখানে লিখুন')]);
        case 'footer':
            return section([heading('আপনার ব্যবসার নাম'), text('যোগাযোগ ও প্রয়োজনীয় তথ্য এখানে লিখুন।'), text('কপিরাইট তথ্য এখানে লিখুন।')]);
        case 'gallery':
            return section([heading('পণ্যের ছবি'), grid([image('পণ্যের ছবি ১'), image('পণ্যের ছবি ২'), image('পণ্যের ছবি ৩')], 3)]);
        case 'policy':
            return section([heading('ডেলিভারি ও রিটার্ন নীতি'), grid([
                column([heading('ডেলিভারি নীতি'), text('আপনার ডেলিভারি শর্ত এখানে লিখুন।')]),
                column([heading('রিটার্ন নীতি'), text('আপনার রিটার্ন ও পরিবর্তনের শর্ত এখানে লিখুন।')]),
            ])]);
    }
}
