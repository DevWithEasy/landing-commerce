import type { Block, PageAst } from '@/types/builder';
import { safeCtaTarget, whatsappNumber } from './blocks/ctaLinks';
import { safeContactPhone, safeContactEmail } from './blocks/businessContactLinks';
import { safeGalleryImageUrl } from './blocks/galleryImageUrl';

export interface ChecklistIssue { id: string; message: string; blockId?: string }
type Product = { id: number; regular_price: string | number; sale_price: string | number | null };

/** Advisory checks only: a contact page need not have a checkout or product. */
export function buildPublishChecklist(ast: PageAst, products: Product[], mobileReviewed: boolean, language: 'bn' | 'en' = 'bn'): ChecklistIssue[] {
    const issues: ChecklistIssue[] = [];
    const blocks: Block[] = [];
    const visit = (items: Block[]) => { for (const block of items) { blocks.push(block); visit(block.children || []); } };
    visit(ast.blocks || []);
    const hasCheckout = blocks.some(block => block.type === 'CodCheckoutBlock');
    const add = (block: Block, code: string, message: string) => issues.push({ id: `${block.id}-${code}`, blockId: block.id, message });
    if (!blocks.length) issues.push({ id: 'empty', message: (language === 'bn' ? 'পেজ খালি। প্রকাশের আগে প্রয়োজনীয় content যোগ করুন।' : 'The page is empty. Add the necessary content before publishing.') });
    for (const block of blocks) {
        const props = block.props as unknown as Record<string, unknown>;
        const str = (key: string) => typeof props[key] === 'string' ? (props[key] as string).trim() : '';
        const checkTarget = (target: string, key: string) => {
            if (!safeCtaTarget(target) || target === '#') add(block, key, (language === 'bn' ? 'CTA-এর নিরাপদ গন্তব্য নির্ধারণ করুন।' : 'Set a safe destination for the CTA.'));
            else if (target === '#cod-checkout' && !hasCheckout) add(block, key, (language === 'bn' ? 'এই CTA checkout-এ যায়, কিন্তু পেজে checkout block নেই।' : 'This CTA points to checkout, but the page has no checkout block.'));
        };
        if (block.type === 'HeroBlock' && props.showImagePlaceholder === true && !str('imageUrl')) add(block, 'image', (language === 'bn' ? 'Hero-তে আপনার পণ্যের ছবি যোগ করুন বা placeholder বন্ধ করুন।' : 'Add a product image to the hero or disable its placeholder.'));
        if (block.type === 'ImageTextBlock' && !str('imageUrl')) add(block, 'image', (language === 'bn' ? 'Image + Text block-এ ছবি যোগ করুন।' : 'Add an image to the Image + Text block.'));
        const rows = (value: unknown, filled: (row: Record<string, unknown>) => boolean) => Array.isArray(value) && value.some(row => row && typeof row === 'object' && (row as Record<string, unknown>).visible !== false && filled(row as Record<string, unknown>));
        const text = (value: unknown) => typeof value === 'string' && value.trim() !== '';
        const unfinished = (block.type === 'ImageBlock' && !str('imageUrl'))
            || (block.type === 'VideoBlock' && !str('videoUrl'))
            || (block.type === 'BeforeAfterBlock' && (!str('beforeImageUrl') || !str('afterImageUrl')))
            || (block.type === 'ImageCarouselBlock' && !rows(props.images, row => text(row.imageUrl)))
            || (block.type === 'ScreenshotReviewCarouselBlock' && !rows(props.items, row => text(row.imageUrl)))
            || (block.type === 'ProductSpecificationsBlock' && !rows(props.specRows, row => text(row.label) && text(row.value)))
            || (block.type === 'SizeGuideBlock' && !str('imageUrl') && !rows((props.sizeChart as { rows?: unknown } | undefined)?.rows, row => Array.isArray(row.cells) && text(row.cells[0])));
        if (unfinished) add(block, 'unfinished', (language === 'bn' ? 'এই block-এ ছবি বা তথ্য দেওয়া হয়নি, তাই ক্রেতা এটি দেখবেন না। তথ্য দিন অথবা block সরান।' : 'This block has no image or information yet, so customers will not see it. Fill it in or remove it.'));
        if (block.type === 'ImageGalleryBlock' && (!Array.isArray(props.galleryImages) || !props.galleryImages.some(image => image && typeof image === 'object' && (image as Record<string, unknown>).visible !== false && safeGalleryImageUrl(typeof (image as Record<string, unknown>).imageUrl === 'string' ? (image as Record<string, string>).imageUrl : '')))) add(block, 'image', (language === 'bn' ? 'Gallery-তে প্রয়োজনীয় ছবি বা লোগো যোগ করুন, নাহলে block সরান।' : 'Add the necessary images or logos to the gallery, or remove the block.'));
        if (block.type === 'IconListBlock' && (!Array.isArray(props.items) || !props.items.some(item => item && typeof item === 'object' && typeof (item as Record<string, unknown>).text === 'string' && String((item as Record<string, unknown>).text).trim()))) add(block, 'items', (language === 'bn' ? 'তালিকায় তথ্য যোগ করুন অথবা প্রয়োজন না হলে block সরান।' : 'Add information to the list or remove the block if it is not needed.'));
        if (block.type === 'HeroBlock' && ['আপনার পণ্যের নাম এখানে লিখুন', 'পোশাকের নাম ও কালেকশন লিখুন', 'কসমেটিক পণ্যের নাম লিখুন', 'ইলেকট্রনিক পণ্যের নাম লিখুন', 'খাদ্যপণ্যের নাম লিখুন', 'আসবাব বা ঘরের পণ্যের নাম লিখুন'].includes(str('headline'))) add(block, 'placeholder', (language === 'bn' ? 'Hero-এর placeholder বদলে পণ্যের নাম লিখুন।' : 'Replace the hero placeholder with the product name.'));
        if (['FaqBlock', 'StepsTimelineBlock', 'TestimonialBlock'].includes(block.type) && /ক্রেতারা যা জানতে চান তা লিখুন|ধাপের নাম লিখুন|মতামত এখানে লিখুন|মতামত লিখুন।|আসল মতামত যোগ করুন/.test(JSON.stringify(props))) add(block, 'placeholder', (language === 'bn' ? 'নমুনা লেখা বদলে নিজের তথ্য লিখুন।' : 'Replace the sample text with your own information.'));
        if (block.type === 'HeroBlock') checkTarget(str('ctaTarget') || '#cod-checkout', 'cta');
        if (block.type === 'HeroBlock' && str('secondaryCtaText')) checkTarget(str('secondaryCtaTarget') || '#', 'secondary');
        if (block.type === 'ButtonBlock') checkTarget(str('target') || '#cod-checkout', 'cta');
        if (block.type === 'StickyBarBlock') checkTarget(str('buttonTarget') || '#cod-checkout', 'cta');
        if (block.type === 'StickyBarBlock' && ['call', 'whatsapp'].includes(str('secondaryActionType'))) checkTarget(str('secondaryActionTarget'), 'secondary');
        if (block.type === 'ImageTextBlock' && props.showButton !== false && str('buttonText')) checkTarget(str('buttonTarget'), 'cta');
        if (block.type === 'OfferBundleBlock' && Array.isArray(props.bundles)) props.bundles.forEach((bundle, index) => {
            if (bundle && typeof bundle === 'object') {
                const item = bundle as Record<string, unknown>;
                if (!String(item.salePrice || '').trim()) add(block, `bundle-price-${index}`, (language === 'bn' ? 'Bundle-এর মূল্য যাচাই করুন।' : 'Check the bundle price.'));
                checkTarget(typeof item.ctaTarget === 'string' && item.ctaTarget.trim() ? item.ctaTarget.trim() : '#cod-checkout', `bundle-${index}`);
            }
        });
        if (block.type === 'ProductSelectorBlock' || (block.type === 'CodCheckoutBlock' && props.usePredefinedProducts !== false)) {
            const ids = Array.isArray(props.productIds) && props.productIds.length ? props.productIds.map(Number).filter(id => id > 0) : Number(props.productId) > 0 ? [Number(props.productId)] : [];
            // Checkout can receive a product from another block dynamically.
            const dynamicSource = blocks.some(other => ['ProductsBlock', 'ProductSelectorBlock', 'ButtonBlock'].includes(other.type));
            if (!ids.length && (block.type !== 'CodCheckoutBlock' || !dynamicSource)) add(block, 'products', (language === 'bn' ? 'পণ্য নির্ধারণ করুন অথবা checkout-এ পণ্য আসার পথ যাচাই করুন।' : 'Select a product or check how a product reaches checkout.'));
            for (const id of ids) {
                const product = products.find(item => item.id === id);
                if (!product) add(block, `product-${id}`, (language === 'bn' ? `পণ্য #${id} সক্রিয় পণ্যের তালিকায় নেই; পণ্য নির্বাচন যাচাই করুন।` : `Product #${id} is not in the active product list; check your selection.`));
                else if (!(Number(product.sale_price ?? product.regular_price) > 0)) add(block, `price-${id}`, (language === 'bn' ? `পণ্য #${id}-এর মূল্য যাচাই করুন।` : `Check the price of product #${id}.`));
            }
        }
        if (block.type === 'ProductsBlock' && props.source === 'manual' && (!Array.isArray(props.productIds) || props.productIds.length === 0)) add(block, 'products', (language === 'bn' ? 'Manual product list-এর জন্য পণ্য নির্বাচন করুন।' : 'Select products for the manual product list.'));
        if (block.type === 'ButtonBlock' && Number(props.productId) > 0 && !products.some(product => product.id === Number(props.productId))) add(block, 'product', (language === 'bn' ? 'Button-এর নির্বাচিত পণ্যটি সক্রিয় তালিকায় নেই।' : 'The product selected by the button is not in the active list.'));
        if (block.type === 'PriceBoxBlock' && !str('salePrice')) add(block, 'price', (language === 'bn' ? 'এই Price Box-এর মূল্য লিখুন বা যাচাই করুন।' : 'Enter or check the price in this Price Box.'));
        if (block.type === 'WhatsAppCallCtaBlock') {
            if (str('phoneNumber') && !safeContactPhone(str('phoneNumber'))) add(block, 'phone', (language === 'bn' ? 'ফোন নম্বর যাচাই করুন।' : 'Check the phone number.'));
            if (str('whatsappNumber') && !whatsappNumber(str('whatsappNumber'))) add(block, 'whatsapp', (language === 'bn' ? 'WhatsApp নম্বর country code সহ যাচাই করুন।' : 'Check the WhatsApp number including its country code.'));
            if (!str('phoneNumber') && !str('whatsappNumber')) add(block, 'contact', (language === 'bn' ? 'এই যোগাযোগ block-এ ফোন বা WhatsApp নম্বর দিন।' : 'Enter a phone or WhatsApp number in this contact block.'));
        }
        if (block.type === 'FloatingChatBlock') {
            if (props.showCall !== false && str('phoneNumber') && !safeContactPhone(str('phoneNumber'))) add(block, 'phone', (language === 'bn' ? 'Floating chat-এর ফোন নম্বর যাচাই করুন।' : 'Check the floating chat phone number.'));
            if (props.showWhatsApp !== false && str('whatsappNumber') && !whatsappNumber(str('whatsappNumber'))) add(block, 'whatsapp', (language === 'bn' ? 'Floating chat-এর WhatsApp নম্বর যাচাই করুন।' : 'Check the floating chat WhatsApp number.'));
            if (props.showEmail !== false && str('emailAddress') && !safeContactEmail(str('emailAddress'))) add(block, 'email', (language === 'bn' ? 'Floating chat-এর ইমেইল যাচাই করুন।' : 'Check the floating chat email address.'));
        }
        if (block.type === 'BusinessContactBlock') {
            if (props.showPhone !== false && str('phone') && !safeContactPhone(str('phone'))) add(block, 'phone', (language === 'bn' ? 'যোগাযোগের ফোন নম্বর যাচাই করুন।' : 'Check the contact phone number.'));
            if (props.showEmail !== false && str('email') && !safeContactEmail(str('email'))) add(block, 'email', (language === 'bn' ? 'যোগাযোগের ইমেইল যাচাই করুন।' : 'Check the contact email address.'));
            const visibleValue = [['businessName', 'showBusinessName'], ['address', 'showAddress'], ['phone', 'showPhone'], ['email', 'showEmail'], ['businessHours', 'showBusinessHours'], ['websiteUrl', 'showWebsite']].some(([key, visible]) => props[visible] !== false && str(key));
            const hasLinks = Array.isArray(props.contactLinks) && props.contactLinks.some(link => link && typeof link === 'object' && (link as Record<string, unknown>).visible !== false && String((link as Record<string, unknown>).url || '').trim());
            if (!visibleValue && !hasLinks) add(block, 'contact', (language === 'bn' ? 'যোগাযোগ block-এ দৃশ্যমান ব্যবসার তথ্য যোগ করুন।' : 'Add visible business information to the contact block.'));
        }
        if (block.type === 'FooterBlock') {
            if (str('phone') && !safeContactPhone(str('phone'))) add(block, 'phone', (language === 'bn' ? 'Footer-এর ফোন নম্বর যাচাই করুন।' : 'Check the footer phone number.'));
            if (str('email') && !safeContactEmail(str('email'))) add(block, 'email', (language === 'bn' ? 'Footer-এর ইমেইল যাচাই করুন।' : 'Check the footer email address.'));
        }
        if (block.type === 'DeliveryPaymentBlock' && (!Array.isArray(props.items) || !props.items.some(item => item && typeof item === 'object' && (item as Record<string, unknown>).visible !== false && String((item as Record<string, unknown>).description || '').trim()))) add(block, 'delivery', (language === 'bn' ? 'Delivery ও payment block-এ নিজের ব্যবসার তথ্য যাচাই করুন।' : 'Check your business information in the delivery and payment block.'));
        if (block.type === 'DeliveryReturnPolicyBlock' && ((props.showDelivery !== false && !str('deliveryText') && !str('deliveryLink')) || (props.showReturn !== false && !str('returnText') && !str('returnLink')))) add(block, 'policy', (language === 'bn' ? 'দেখানো delivery ও return শর্ত পূরণ বা বন্ধ করুন।' : 'Complete or hide the displayed delivery and return terms.'));
    }
    if (!mobileReviewed) issues.push({ id: 'mobile', message: (language === 'bn' ? 'এই সেশনে Mobile preview দেখে নিন।' : 'Review the mobile preview during this session.') });
    return issues;
}
