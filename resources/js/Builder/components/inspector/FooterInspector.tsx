import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';
import { ChevronDown, ChevronUp, LayoutGrid, Plus, Trash2 } from 'lucide-react';
import type { FooterBlockProps, FooterLinkGroup, FooterLink } from '@/types/builder';
import { safeContactEmail, safeContactPhone } from '../../blocks/businessContactLinks';
import { safeFooterLink } from '../../blocks/footerLinks';
import { ColorControl, ControlSection, SelectControl, TextareaControl, TextControl, ToggleControl } from '../controls';

const id = () => `item_${typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
function swapped<T>(items: T[], index: number, delta: number): T[] {
    const next = [...items]; const target = index + delta;
    if (target >= 0 && target < next.length) [next[index], next[target]] = [next[target], next[index]];
    return next;
}

export function FooterInspector({ props, onChange }: { props: FooterBlockProps; onChange: (key: string, value: unknown) => void }) {
    const bn = useAdminLanguage() === 'bn';
    const groups = Array.isArray(props.groups) ? props.groups : [];
    const setGroups = (next: FooterLinkGroup[]) => onChange('groups', next);
    const groupChange = (index: number, patch: Partial<FooterLinkGroup>) => setGroups(groups.map((group, i) => i === index ? { ...group, ...patch } : group));
    const linkChange = (groupIndex: number, linkIndex: number, patch: Partial<FooterLink>) => groupChange(groupIndex, { links: groups[groupIndex].links.map((link, i) => i === linkIndex ? { ...link, ...patch } : link) });
    return <div className="space-y-2">
        <ControlSection title={bn ? 'ব্র্যান্ড' : 'Brand'} icon={LayoutGrid} defaultOpen>
            <TextControl label={bn ? 'ব্র্যান্ডের নাম' : 'Brand name'} value={props.brandName || ''} onChange={v => onChange('brandName', v.slice(0, 120))} />
            <TextareaControl label={bn ? 'ব্র্যান্ডের বিবরণ' : 'Brand description'} value={props.brandDescription || ''} rows={3} onChange={v => onChange('brandDescription', v.slice(0, 1000))} />
            <TextareaControl label={bn ? 'কপিরাইট লেখা' : 'Copyright text'} value={props.copyright || ''} rows={2} onChange={v => onChange('copyright', v.slice(0, 500))} />
        </ControlSection>
        <ControlSection title={bn ? 'যোগাযোগ' : 'Contact'} icon={LayoutGrid}>
            <TextControl label={bn ? 'যোগাযোগের শিরোনাম' : 'Contact heading'} value={props.contactHeading || ''} onChange={v => onChange('contactHeading', v.slice(0, 120))} />
            <TextareaControl label={bn ? 'ঠিকানা' : 'Address'} value={props.address || ''} rows={2} onChange={v => onChange('address', v.slice(0, 500))} />
            <TextControl label={bn ? 'ফোন' : 'Phone'} value={props.phone || ''} onChange={v => onChange('phone', v.slice(0, 32))} />
            {!!props.phone?.trim() && !safeContactPhone(props.phone) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সঠিক ফোন নম্বর লিখুন।' : 'Enter a valid phone number.'}</p>}
            <TextControl label={bn ? 'ইমেইল' : 'Email'} value={props.email || ''} onChange={v => onChange('email', v.slice(0, 254))} />
            {!!props.email?.trim() && !safeContactEmail(props.email) && <p role="alert" className="text-xs text-rose-700">{bn ? 'সঠিক ইমেইল লিখুন।' : 'Enter a valid email address.'}</p>}
        </ControlSection>
        <ControlSection title={bn ? `লিংক ও নীতি (${groups.length})` : `Links & policies (${groups.length})`} icon={LayoutGrid}>
            <p className="text-xs text-slate-600">{bn ? 'Policy এবং navigation-এর জন্য আলাদা group যোগ করুন। পূর্ণ http(s) URL, /path বা #anchor ব্যবহার করুন। খালি বা ভুল লিংক প্রকাশিত হবে না।' : 'Add separate groups for policies and navigation. Use a full http(s) URL, /path or #anchor. Empty or invalid links will not be published.'}</p>
            {groups.map((group, gi) => <div key={group.id} className="space-y-2 rounded border border-slate-300 bg-slate-50 p-2">
                <div className="flex items-center justify-between"><span className="text-xs font-bold">{bn ? `গ্রুপ ${gi + 1}` : `Group ${gi + 1}`}</span><div className="flex">
                    <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1} ওপরে নিন` : `Move group ${gi + 1} up`} disabled={gi === 0} onClick={() => setGroups(swapped(groups, gi, -1))} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                    <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1} নিচে নিন` : `Move group ${gi + 1} down`} disabled={gi === groups.length - 1} onClick={() => setGroups(swapped(groups, gi, 1))} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                    <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1} সরান` : `Remove group ${gi + 1}`} onClick={() => setGroups(groups.filter((_, i) => i !== gi))} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                </div></div>
                <ToggleControl label={bn ? `গ্রুপ ${gi + 1} দেখান` : `Show group ${gi + 1}`} checked={group.visible !== false} onChange={v => groupChange(gi, { visible: v })} />
                <TextControl label={bn ? `গ্রুপ ${gi + 1}-এর শিরোনাম` : `Group ${gi + 1} title`} value={group.title} onChange={v => groupChange(gi, { title: v.slice(0, 120) })} />
                {group.links.map((link, li) => <div key={link.id} className="space-y-2 rounded border border-slate-200 bg-white p-2">
                    <div className="flex items-center justify-between"><span className="text-xs font-semibold">{bn ? `লিংক ${li + 1}` : `Link ${li + 1}`}</span><div className="flex">
                        <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1} ওপরে নিন` : `Move group ${gi + 1} link ${li + 1} up`} disabled={li === 0} onClick={() => groupChange(gi, { links: swapped(group.links, li, -1) })} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                        <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1} নিচে নিন` : `Move group ${gi + 1} link ${li + 1} down`} disabled={li === group.links.length - 1} onClick={() => groupChange(gi, { links: swapped(group.links, li, 1) })} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                        <button type="button" aria-label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1} সরান` : `Remove group ${gi + 1} link ${li + 1}`} onClick={() => groupChange(gi, { links: group.links.filter((_, i) => i !== li) })} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                    </div></div>
                    <ToggleControl label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1} দেখান` : `Show group ${gi + 1} link ${li + 1}`} checked={link.visible !== false} onChange={v => linkChange(gi, li, { visible: v })} />
                    <TextControl label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1}-এর নাম` : `Group ${gi + 1} link ${li + 1} label`} value={link.label} onChange={v => linkChange(gi, li, { label: v.slice(0, 120) })} />
                    <TextControl label={bn ? `গ্রুপ ${gi + 1}-এর লিংক ${li + 1}-এর গন্তব্য` : `Group ${gi + 1} link ${li + 1} destination`} value={link.url} placeholder="/privacy or https://example.com" onChange={v => linkChange(gi, li, { url: v.slice(0, 2048) })} />
                    {!!link.url.trim() && !safeFooterLink(link.url) && <p role="alert" className="text-xs text-rose-700">{bn ? 'নিরাপদ URL, /path বা #anchor দিন।' : 'Enter a safe URL, /path or #anchor.'}</p>}
                </div>)}
                <button type="button" disabled={group.links.length >= 12} onClick={() => groupChange(gi, { links: [...group.links, { id: id(), label: '', url: '', visible: true }] })} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />{bn ? 'লিংক যোগ করুন' : 'Add link'}</button>
            </div>)}
            <button type="button" disabled={groups.length >= 6} onClick={() => setGroups([...groups, { id: id(), title: '', visible: true, links: [] }])} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />{bn ? 'গ্রুপ যোগ করুন' : 'Add group'}</button>
            <p className="text-xs text-slate-500">{bn ? 'সর্বোচ্চ ৬টি group, প্রতি group-এ ১২টি link।' : 'Up to 6 groups and 12 links per group.'}</p>
        </ControlSection>
        <ControlSection title={bn ? 'লেআউট ও রং' : 'Layout & colors'} icon={LayoutGrid}>
            <SelectControl label={bn ? 'ডেস্কটপ কলাম' : 'Desktop columns'} value={props.desktopColumns || '3'} options={['2', '3', '4'].map(value => ({ label: value, value }))} onChange={v => onChange('desktopColumns', v)} />
            <SelectControl label={bn ? 'মোবাইল কলাম' : 'Mobile columns'} value={props.mobileColumns || '1'} options={['1', '2'].map(value => ({ label: value, value }))} onChange={v => onChange('mobileColumns', v)} />
            <ColorControl label={bn ? 'ব্যাকগ্রাউন্ডের রং' : 'Background color'} value={props.backgroundColor || ''} fallback="#0f172a" onChange={v => onChange('backgroundColor', v)} />
            <ColorControl label={bn ? 'লেখার রং' : 'Text color'} value={props.textColor || ''} fallback="#f8fafc" onChange={v => onChange('textColor', v)} />
            <ColorControl label={bn ? 'লিংকের রং' : 'Link color'} value={props.linkColor || ''} fallback="#cbd5e1" onChange={v => onChange('linkColor', v)} />
        </ControlSection>
    </div>;
}
