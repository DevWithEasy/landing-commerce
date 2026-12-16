import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { FileText } from 'lucide-react';
import type { DeliveryReturnPolicyBlockProps } from '@/types/builder';
import { safeFooterLink } from '../../blocks/footerLinks';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function DeliveryReturnPolicyInspector({ props, onChange }: { props: DeliveryReturnPolicyBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    return <div className="space-y-2">
        <ControlSection title={bn ? 'সেকশন' : 'Section'} icon={FileText} defaultOpen>
            <TextControl label={bn ? 'সেকশনের শিরোনাম (ঐচ্ছিক)' : 'Section heading (optional)'} value={props.title || ''} onChange={value => onChange('title', value.slice(0, 120))} />
            <SelectControl label={bn ? 'লেআউট' : 'Layout'} value={props.policyLayout || 'full'} options={[{ label: bn ? 'পূর্ণ কার্ড' : 'Full cards', value: 'full' }, { label: bn ? 'সংক্ষিপ্ত তালিকা' : 'Compact list', value: 'compact' }]} onChange={value => onChange('policyLayout', value)} />
            <ColorControl label={bn ? 'অ্যাকসেন্ট রং' : 'Accent color'} value={props.accentColor || ''} fallback="#16a34a" onChange={value => onChange('accentColor', value)} />
            <p className="text-xs text-slate-600">{bn ? 'নিজের বাস্তব শর্ত যোগ করুন। শুধু শিরোনাম থাকলে অংশটি প্রকাশিত হবে না।' : 'Add your actual terms. A heading alone will not display this section.'}</p>
        </ControlSection>
        <ControlSection title={bn ? 'ডেলিভারি নীতি' : 'Delivery policy'} icon={FileText}>
            <ToggleControl label={bn ? 'ডেলিভারি নীতি দেখান' : 'Show delivery policy'} checked={props.showDelivery !== false} onChange={value => onChange('showDelivery', value)} />
            <TextControl label={bn ? 'ডেলিভারির শিরোনাম (ঐচ্ছিক)' : 'Delivery heading (optional)'} value={props.deliveryTitle || ''} onChange={value => onChange('deliveryTitle', value.slice(0, 120))} />
            <TextareaControl label={bn ? 'ডেলিভারির শর্ত' : 'Delivery terms'} value={props.deliveryText || ''} rows={5} onChange={value => onChange('deliveryText', value.slice(0, 3000))} hint={bn ? 'আপনার প্রকৃত এলাকা, সময় ও চার্জ লিখুন।' : 'Enter your actual delivery areas, times and charges.'} />
            <TextControl label={bn ? 'ডেলিভারি নীতির পেজ URL' : 'Delivery policy page URL'} value={props.deliveryLink || ''} onChange={value => onChange('deliveryLink', value.slice(0, 2048))} placeholder="/delivery-policy" hint={bn ? 'http(s) URL, /path অথবা #anchor' : 'http(s) URL, /path or #anchor'} />
            {!!props.deliveryLink?.trim() && !safeFooterLink(props.deliveryLink) && <p role="alert" className="text-xs text-rose-700">{bn ? 'নিরাপদ URL, /path অথবা #anchor দিন।' : 'Enter a safe URL, /path or #anchor.'}</p>}
            <TextControl label={bn ? 'ডেলিভারি লিংকের লেখা' : 'Delivery link label'} value={props.deliveryLinkLabel || ''} onChange={value => onChange('deliveryLinkLabel', value.slice(0, 120))} />
        </ControlSection>
        <ControlSection title={bn ? 'রিটার্ন নীতি' : 'Return policy'} icon={FileText}>
            <ToggleControl label={bn ? 'রিটার্ন নীতি দেখান' : 'Show return policy'} checked={props.showReturn !== false} onChange={value => onChange('showReturn', value)} />
            <TextControl label={bn ? 'রিটার্নের শিরোনাম (ঐচ্ছিক)' : 'Return heading (optional)'} value={props.returnTitle || ''} onChange={value => onChange('returnTitle', value.slice(0, 120))} />
            <TextareaControl label={bn ? 'রিটার্নের শর্ত' : 'Return terms'} value={props.returnText || ''} rows={5} onChange={value => onChange('returnText', value.slice(0, 3000))} hint={bn ? 'আপনার বাস্তব রিটার্ন ও রিফান্ড শর্ত লিখুন।' : 'Enter your actual return and refund terms.'} />
            <TextControl label={bn ? 'রিটার্ন নীতির পেজ URL' : 'Return policy page URL'} value={props.returnLink || ''} onChange={value => onChange('returnLink', value.slice(0, 2048))} placeholder="/return-policy" hint={bn ? 'http(s) URL, /path অথবা #anchor' : 'http(s) URL, /path or #anchor'} />
            {!!props.returnLink?.trim() && !safeFooterLink(props.returnLink) && <p role="alert" className="text-xs text-rose-700">{bn ? 'নিরাপদ URL, /path অথবা #anchor দিন।' : 'Enter a safe URL, /path or #anchor.'}</p>}
            <TextControl label={bn ? 'রিটার্ন লিংকের লেখা' : 'Return link label'} value={props.returnLinkLabel || ''} onChange={value => onChange('returnLinkLabel', value.slice(0, 120))} />
        </ControlSection>
    </div>;
}
