import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { ChevronDown, ChevronUp, ListChecks, Plus, Trash2 } from 'lucide-react';
import type { BusinessContactBlockProps, BusinessContactLink } from '@/types/builder';
import { safeContactEmail, safeContactPhone, safeContactWeb } from '../../blocks/businessContactLinks';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

export function BusinessContactInspector({ props, onChange }: { props: BusinessContactBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const links = Array.isArray(props.contactLinks) ? props.contactLinks : [];
    const update = (index: number, patch: Partial<BusinessContactLink>) => onChange('contactLinks', links.map((link, i) => i === index ? { ...link, ...patch } : link));
    const move = (index: number, delta: number) => {
        const target = index + delta;
        if (target < 0 || target >= links.length) return;
        const next = [...links];
        [next[index], next[target]] = [next[target], next[index]];
        onChange('contactLinks', next);
    };
    const add = () => {
        if (links.length >= 12) return;
        const token = typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
        onChange('contactLinks', [...links, { id: `link_${token}`, label: '', url: '', visible: true }]);
    };
    return (
        <div className="space-y-2">
            <ControlSection title={bn ? 'সেকশন' : 'Section'} icon={ListChecks} defaultOpen>
                <TextControl label={bn ? 'সেকশনের শিরোনাম' : 'Section heading'} value={props.title || ''} onChange={(value) => onChange('title', value.slice(0, 120))} />
                <SelectControl label={bn ? 'লেআউট' : 'Layout'} value={props.displayLayout || 'cards'} options={[{ label: bn ? 'কার্ড' : 'Cards', value: 'cards' }, { label: bn ? 'তালিকা' : 'List', value: 'list' }]} onChange={(value) => onChange('displayLayout', value)} />
                <ColorControl label={bn ? 'অ্যাকসেন্ট রং' : 'Accent color'} value={props.accentColor || ''} fallback="#16a34a" onChange={(value) => onChange('accentColor', value)} />
            </ControlSection>
            <ControlSection title={bn ? 'ব্যবসার তথ্য' : 'Business details'} icon={ListChecks}>
                <ToggleControl label={bn ? 'ব্যবসার নাম দেখান' : 'Show business name'} checked={props.showBusinessName !== false} onChange={(value) => onChange('showBusinessName', value)} />
                <TextControl label={bn ? 'ব্যবসার নাম' : 'Business name'} value={props.businessName || ''} onChange={(value) => onChange('businessName', value.slice(0, 120))} />
                <ToggleControl label={bn ? 'ঠিকানা দেখান' : 'Show address'} checked={props.showAddress !== false} onChange={(value) => onChange('showAddress', value)} />
                <TextareaControl label={bn ? 'ঠিকানা' : 'Address'} value={props.address || ''} rows={2} onChange={(value) => onChange('address', value.slice(0, 500))} />
                <ToggleControl label={bn ? 'ব্যবসার সময় দেখান' : 'Show business hours'} checked={props.showBusinessHours !== false} onChange={(value) => onChange('showBusinessHours', value)} />
                <TextareaControl label={bn ? 'ব্যবসার সময়' : 'Business hours'} value={props.businessHours || ''} rows={2} onChange={(value) => onChange('businessHours', value.slice(0, 500))} />
            </ControlSection>
            <ControlSection title={bn ? 'যোগাযোগ' : 'Contact details'} icon={ListChecks}>
                <ToggleControl label={bn ? 'ফোন দেখান' : 'Show phone'} checked={props.showPhone !== false} onChange={(value) => onChange('showPhone', value)} />
                <TextControl label={bn ? 'ফোন নম্বর' : 'Phone number'} value={props.phone || ''} onChange={(value) => onChange('phone', value.slice(0, 32))} hint={bn ? 'সংখ্যা, ফাঁক, বন্ধনী, হাইফেন এবং শুরুতে ঐচ্ছিক + ব্যবহার করুন।' : 'Digits, spaces, parentheses, hyphens and an optional leading +.'} />
                {!!props.phone?.trim() && !safeContactPhone(props.phone) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সঠিক ফোন নম্বর লিখুন।' : 'Enter a valid phone number.'}</p>}
                <ToggleControl label={bn ? 'ইমেইল দেখান' : 'Show email'} checked={props.showEmail !== false} onChange={(value) => onChange('showEmail', value)} />
                <TextControl label={bn ? 'ইমেইল ঠিকানা' : 'Email address'} value={props.email || ''} onChange={(value) => onChange('email', value.slice(0, 254))} />
                {!!props.email?.trim() && !safeContactEmail(props.email) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Enter a valid email address.'}</p>}
                <ToggleControl label={bn ? 'ওয়েবসাইট দেখান' : 'Show website'} checked={props.showWebsite !== false} onChange={(value) => onChange('showWebsite', value)} />
                <TextControl label={bn ? 'ওয়েবসাইট URL' : 'Website URL'} value={props.websiteUrl || ''} onChange={(value) => onChange('websiteUrl', value.slice(0, 2048))} placeholder="https://example.com" />
                {!!props.websiteUrl?.trim() && !safeContactWeb(props.websiteUrl) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সম্পূর্ণ http:// বা https:// লিংক দিন।' : 'Enter a complete http:// or https:// link.'}</p>}
                <p className="text-[11px] text-slate-600">{bn ? 'প্রকাশের আগে বাস্তব তথ্য ও লিংক যাচাই করুন। ভুল contact value save করা যাবে না।' : 'Verify contact information and links before publishing. Invalid contact values cannot be saved.'}</p>
            </ControlSection>
            <ControlSection title={bn ? `সোশ্যাল লিংক (${links.length})` : `Social links (${links.length})`} icon={ListChecks}>
                <p className="text-[11px] text-slate-600">{bn ? 'শুধু নিরাপদ পূর্ণ http:// বা https:// লিংক দিন। নাম বা লিংক খালি থাকলে প্রকাশিত পেজে দেখাবে না।' : 'Use complete, safe http:// or https:// links. Items without a name or link do not appear on the published page.'}</p>
                {links.map((link, index) => (
                    <div key={link.id} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-1">
                            <span className="min-w-0 truncate text-xs font-semibold">{link.label || (bn ? `লিংক ${index + 1}` : `Link ${index + 1}`)}</span>
                            <div className="flex shrink-0 gap-1">
                                <button type="button" aria-label={bn ? `লিংক ${index + 1} ওপরে নিন` : `Move link ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `লিংক ${index + 1} নিচে নিন` : `Move link ${index + 1} down`} disabled={index === links.length - 1} onClick={() => move(index, 1)} className="rounded p-1 hover:bg-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                                <button type="button" aria-label={bn ? `লিংক ${index + 1} সরান` : `Remove link ${index + 1}`} onClick={() => onChange('contactLinks', links.filter((_, i) => i !== index))} className="rounded p-1 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                        <ToggleControl label={bn ? `লিংক ${index + 1} দেখান` : `Show link ${index + 1}`} checked={link.visible !== false} onChange={(value) => update(index, { visible: value })} />
                        <TextControl label={bn ? `লিংক ${index + 1}-এর নাম` : `Link ${index + 1} name`} value={link.label || ''} onChange={(value) => update(index, { label: value.slice(0, 120) })} />
                        <TextControl label={bn ? `লিংক ${index + 1}-এর URL` : `Link ${index + 1} URL`} value={link.url || ''} onChange={(value) => update(index, { url: value.slice(0, 2048) })} placeholder="https://example.com" />
                        {!!link.url?.trim() && !safeContactWeb(link.url) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সম্পূর্ণ http:// বা https:// লিংক দিন।' : 'Enter a complete http:// or https:// link.'}</p>}
                    </div>
                ))}
                <button type="button" onClick={add} disabled={links.length >= 12} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-40"><Plus className="h-4 w-4" />{bn ? 'লিংক যোগ করুন' : 'Add link'}</button>
                {links.length >= 12 && <p className="text-[10px] text-slate-500">{bn ? 'সর্বোচ্চ ১২টি লিংক রাখা যাবে।' : 'A maximum of 12 links is allowed.'}</p>}
            </ControlSection>
        </div>
    );
}
