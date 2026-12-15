import { FileText } from 'lucide-react';
import type { DeliveryReturnPolicyBlockProps } from '@/types/builder';
import { safeFooterLink } from '../../blocks/footerLinks';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function DeliveryReturnPolicyInspector({ props, onChange }: { props: DeliveryReturnPolicyBlockProps; onChange: (key: string, value: unknown) => void }) {
    return <div className="space-y-2">
        <ControlSection title="Section · সেকশন" icon={FileText} defaultOpen>
            <TextControl label="Section heading (optional)" value={props.title || ''} onChange={value => onChange('title', value.slice(0, 120))} />
            <SelectControl label="Layout" value={props.policyLayout || 'full'} options={[{ label: 'Full cards', value: 'full' }, { label: 'Compact list', value: 'compact' }]} onChange={value => onChange('policyLayout', value)} />
            <ColorControl label="Accent color" value={props.accentColor || ''} fallback="#16a34a" onChange={value => onChange('accentColor', value)} />
            <p className="text-xs text-slate-600">নিজের বাস্তব শর্ত যোগ করুন। শুধু শিরোনাম থাকলে অংশটি প্রকাশিত হবে না।</p>
        </ControlSection>
        <ControlSection title="Delivery policy · ডেলিভারি" icon={FileText}>
            <ToggleControl label="Show delivery policy" checked={props.showDelivery !== false} onChange={value => onChange('showDelivery', value)} />
            <TextControl label="Delivery heading (optional)" value={props.deliveryTitle || ''} onChange={value => onChange('deliveryTitle', value.slice(0, 120))} />
            <TextareaControl label="Delivery terms" value={props.deliveryText || ''} rows={5} onChange={value => onChange('deliveryText', value.slice(0, 3000))} hint="আপনার প্রকৃত এলাকা, সময় ও চার্জ লিখুন।" />
            <TextControl label="Delivery policy page URL" value={props.deliveryLink || ''} onChange={value => onChange('deliveryLink', value.slice(0, 2048))} placeholder="/delivery-policy" hint="http(s) URL, /path অথবা #anchor" />
            {!!props.deliveryLink?.trim() && !safeFooterLink(props.deliveryLink) && <p role="alert" className="text-xs text-rose-700">নিরাপদ URL, /path অথবা #anchor দিন।</p>}
            <TextControl label="Delivery link label" value={props.deliveryLinkLabel || ''} onChange={value => onChange('deliveryLinkLabel', value.slice(0, 120))} />
        </ControlSection>
        <ControlSection title="Return policy · রিটার্ন" icon={FileText}>
            <ToggleControl label="Show return policy" checked={props.showReturn !== false} onChange={value => onChange('showReturn', value)} />
            <TextControl label="Return heading (optional)" value={props.returnTitle || ''} onChange={value => onChange('returnTitle', value.slice(0, 120))} />
            <TextareaControl label="Return terms" value={props.returnText || ''} rows={5} onChange={value => onChange('returnText', value.slice(0, 3000))} hint="আপনার বাস্তব রিটার্ন ও রিফান্ড শর্ত লিখুন।" />
            <TextControl label="Return policy page URL" value={props.returnLink || ''} onChange={value => onChange('returnLink', value.slice(0, 2048))} placeholder="/return-policy" hint="http(s) URL, /path অথবা #anchor" />
            {!!props.returnLink?.trim() && !safeFooterLink(props.returnLink) && <p role="alert" className="text-xs text-rose-700">নিরাপদ URL, /path অথবা #anchor দিন।</p>}
            <TextControl label="Return link label" value={props.returnLinkLabel || ''} onChange={value => onChange('returnLinkLabel', value.slice(0, 120))} />
        </ControlSection>
    </div>;
}
