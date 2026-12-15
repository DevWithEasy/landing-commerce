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
    const groups = Array.isArray(props.groups) ? props.groups : [];
    const setGroups = (next: FooterLinkGroup[]) => onChange('groups', next);
    const groupChange = (index: number, patch: Partial<FooterLinkGroup>) => setGroups(groups.map((group, i) => i === index ? { ...group, ...patch } : group));
    const linkChange = (groupIndex: number, linkIndex: number, patch: Partial<FooterLink>) => groupChange(groupIndex, { links: groups[groupIndex].links.map((link, i) => i === linkIndex ? { ...link, ...patch } : link) });
    return <div className="space-y-2">
        <ControlSection title="Brand · ব্র্যান্ড" icon={LayoutGrid} defaultOpen>
            <TextControl label="Brand name" value={props.brandName || ''} onChange={v => onChange('brandName', v.slice(0, 120))} />
            <TextareaControl label="Brand description" value={props.brandDescription || ''} rows={3} onChange={v => onChange('brandDescription', v.slice(0, 1000))} />
            <TextareaControl label="Copyright text" value={props.copyright || ''} rows={2} onChange={v => onChange('copyright', v.slice(0, 500))} />
        </ControlSection>
        <ControlSection title="Contact · যোগাযোগ" icon={LayoutGrid}>
            <TextControl label="Contact heading" value={props.contactHeading || ''} onChange={v => onChange('contactHeading', v.slice(0, 120))} />
            <TextareaControl label="Address" value={props.address || ''} rows={2} onChange={v => onChange('address', v.slice(0, 500))} />
            <TextControl label="Phone" value={props.phone || ''} onChange={v => onChange('phone', v.slice(0, 32))} />
            {!!props.phone?.trim() && !safeContactPhone(props.phone) && <p role="alert" className="text-xs text-rose-700">সঠিক ফোন নম্বর লিখুন।</p>}
            <TextControl label="Email" value={props.email || ''} onChange={v => onChange('email', v.slice(0, 254))} />
            {!!props.email?.trim() && !safeContactEmail(props.email) && <p role="alert" className="text-xs text-rose-700">সঠিক ইমেইল লিখুন।</p>}
        </ControlSection>
        <ControlSection title={`Links & policies · লিংক (${groups.length})`} icon={LayoutGrid}>
            <p className="text-xs text-slate-600">Policy এবং navigation-এর জন্য আলাদা group যোগ করুন। পূর্ণ http(s) URL, /path বা #anchor ব্যবহার করুন। খালি বা ভুল লিংক প্রকাশিত হবে না।</p>
            {groups.map((group, gi) => <div key={group.id} className="space-y-2 rounded border border-slate-300 bg-slate-50 p-2">
                <div className="flex items-center justify-between"><span className="text-xs font-bold">Group {gi + 1}</span><div className="flex">
                    <button type="button" aria-label={`Move group ${gi + 1} up`} disabled={gi === 0} onClick={() => setGroups(swapped(groups, gi, -1))} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                    <button type="button" aria-label={`Move group ${gi + 1} down`} disabled={gi === groups.length - 1} onClick={() => setGroups(swapped(groups, gi, 1))} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                    <button type="button" aria-label={`Remove group ${gi + 1}`} onClick={() => setGroups(groups.filter((_, i) => i !== gi))} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                </div></div>
                <ToggleControl label={`Show group ${gi + 1}`} checked={group.visible !== false} onChange={v => groupChange(gi, { visible: v })} />
                <TextControl label={`Group ${gi + 1} title`} value={group.title} onChange={v => groupChange(gi, { title: v.slice(0, 120) })} />
                {group.links.map((link, li) => <div key={link.id} className="space-y-2 rounded border border-slate-200 bg-white p-2">
                    <div className="flex items-center justify-between"><span className="text-xs font-semibold">Link {li + 1}</span><div className="flex">
                        <button type="button" aria-label={`Move group ${gi + 1} link ${li + 1} up`} disabled={li === 0} onClick={() => groupChange(gi, { links: swapped(group.links, li, -1) })} className="p-1 disabled:opacity-30"><ChevronUp size={16} /></button>
                        <button type="button" aria-label={`Move group ${gi + 1} link ${li + 1} down`} disabled={li === group.links.length - 1} onClick={() => groupChange(gi, { links: swapped(group.links, li, 1) })} className="p-1 disabled:opacity-30"><ChevronDown size={16} /></button>
                        <button type="button" aria-label={`Remove group ${gi + 1} link ${li + 1}`} onClick={() => groupChange(gi, { links: group.links.filter((_, i) => i !== li) })} className="p-1 text-rose-700"><Trash2 size={16} /></button>
                    </div></div>
                    <ToggleControl label={`Show group ${gi + 1} link ${li + 1}`} checked={link.visible !== false} onChange={v => linkChange(gi, li, { visible: v })} />
                    <TextControl label={`Group ${gi + 1} link ${li + 1} label`} value={link.label} onChange={v => linkChange(gi, li, { label: v.slice(0, 120) })} />
                    <TextControl label={`Group ${gi + 1} link ${li + 1} destination`} value={link.url} placeholder="/privacy or https://example.com" onChange={v => linkChange(gi, li, { url: v.slice(0, 2048) })} />
                    {!!link.url.trim() && !safeFooterLink(link.url) && <p role="alert" className="text-xs text-rose-700">নিরাপদ URL, /path বা #anchor দিন।</p>}
                </div>)}
                <button type="button" disabled={group.links.length >= 12} onClick={() => groupChange(gi, { links: [...group.links, { id: id(), label: '', url: '', visible: true }] })} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />Add link</button>
            </div>)}
            <button type="button" disabled={groups.length >= 6} onClick={() => setGroups([...groups, { id: id(), title: '', visible: true, links: [] }])} className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-xs disabled:opacity-40"><Plus size={14} />Add group</button>
            <p className="text-xs text-slate-500">সর্বোচ্চ ৬টি group, প্রতি group-এ ১২টি link।</p>
        </ControlSection>
        <ControlSection title="Layout & colors · ডিজাইন" icon={LayoutGrid}>
            <SelectControl label="Desktop columns" value={props.desktopColumns || '3'} options={['2', '3', '4'].map(value => ({ label: value, value }))} onChange={v => onChange('desktopColumns', v)} />
            <SelectControl label="Mobile columns" value={props.mobileColumns || '1'} options={['1', '2'].map(value => ({ label: value, value }))} onChange={v => onChange('mobileColumns', v)} />
            <ColorControl label="Background color" value={props.backgroundColor || ''} fallback="#0f172a" onChange={v => onChange('backgroundColor', v)} />
            <ColorControl label="Text color" value={props.textColor || ''} fallback="#f8fafc" onChange={v => onChange('textColor', v)} />
            <ColorControl label="Link color" value={props.linkColor || ''} fallback="#cbd5e1" onChange={v => onChange('linkColor', v)} />
        </ControlSection>
    </div>;
}
