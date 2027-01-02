import type { FooterBlockProps } from '@/types/builder';
import { safeContactEmail, safeContactPhone } from './businessContactLinks';
import { safeFooterLink } from './footerLinks';

const css = `.lc-footer-root{container-type:inline-size}.lc-footer-grid{display:grid;gap:2rem;grid-template-columns:repeat(var(--footer-mobile),minmax(0,1fr))}@container (min-width:640px){.lc-footer-grid{grid-template-columns:repeat(var(--footer-desktop),minmax(0,1fr))}}`;
const color = (value: string | undefined, fallback: string) => value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : fallback;

export function FooterBlock({ props, isEditor = false }: { props: FooterBlockProps; isEditor?: boolean }) {
    const phone = safeContactPhone(props.phone); const email = safeContactEmail(props.email);
    const desktop = ['2', '3', '4'].includes(props.desktopColumns || '') ? props.desktopColumns : '3';
    const mobile = ['1', '2'].includes(props.mobileColumns || '') ? props.mobileColumns : '1';
    const groups = (Array.isArray(props.groups) ? props.groups : []).filter(g => g && g.visible !== false).map(g => ({ ...g, links: (Array.isArray(g.links) ? g.links : []).filter(l => l && l.visible !== false && typeof l.label === 'string' && l.label.trim() && safeFooterLink(l.url)) })).filter(g => g.links.length > 0);
    const textColor = color(props.textColor, '#f8fafc'); const linkColor = color(props.linkColor, '#cbd5e1');
    const linkClick = isEditor ? (event: React.MouseEvent) => event.preventDefault() : undefined;
    return <footer className="lc-block-root lc-footer-root w-full" style={{ backgroundColor: color(props.backgroundColor, '#0f172a'), color: textColor }}>
        <style>{css}</style>
        <div className="mx-auto max-w-7xl px-4 py-10">
            <div className="lc-footer-grid" style={{ '--footer-mobile': mobile, '--footer-desktop': desktop } as React.CSSProperties}>
                {(props.brandName || props.brandDescription) && <div className="min-w-0">
                    {props.brandName && <h2 data-lc-el="brand" className="break-words text-xl font-bold">{props.brandName}</h2>}
                    {props.brandDescription && <p data-lc-el="description" className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed">{props.brandDescription}</p>}
                </div>}
                {(props.address || props.phone || props.email) && <div className="min-w-0">
                    {props.contactHeading && <h2 data-lc-el="heading" className="mb-3 relative pl-3 font-semibold before:absolute before:left-0 before:top-1 before:h-4 before:w-1 before:rounded-full before:bg-primary-400/80">{props.contactHeading}</h2>}
                    <div data-lc-el="contact" className="space-y-2 whitespace-pre-line break-words text-sm">
                        {props.address && <p>{props.address}</p>}
                        {props.phone && <p>{phone ? <a data-lc-el="link" style={{ color: linkColor }} href={`tel:${phone}`} onClick={linkClick}>{props.phone}</a> : props.phone}</p>}
                        {props.email && <p>{email ? <a data-lc-el="link" style={{ color: linkColor }} href={`mailto:${encodeURIComponent(email)}`} onClick={linkClick}>{props.email}</a> : props.email}</p>}
                    </div>
                </div>}
                {groups.map(group => <nav key={group.id} aria-label={group.title || 'Footer links'} className="min-w-0">
                    {group.title && <h2 data-lc-el="heading" className="mb-3 relative pl-3 break-words font-semibold before:absolute before:left-0 before:top-1 before:h-4 before:w-1 before:rounded-full before:bg-primary-400/80">{group.title}</h2>}
                    <ul className="space-y-2">{group.links.map(link => <li key={link.id}><a data-lc-el="link" style={{ color: linkColor }} href={safeFooterLink(link.url)} onClick={linkClick} className="break-words text-sm underline-offset-2 hover:underline">{link.label}</a></li>)}</ul>
                </nav>)}
            </div>
            {props.copyright && <p data-lc-el="copyright" className="mt-8 border-t border-white/10 pt-5 text-xs text-white/70 whitespace-pre-line break-words">{props.copyright}</p>}
            {isEditor && !props.brandName && !props.brandDescription && !props.address && !props.phone && !props.email && !props.copyright && groups.length === 0 && (
                <div className="space-y-6 rounded-2xl border border-dashed border-white/20 bg-white/5 p-6">
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 text-sm">
                        <div>
                            <div className="font-bold text-base">ব্র্যান্ড ও পরিচিতি</div>
                            <p className="mt-2 text-xs text-white/70">Content → Brand থেকে দোকানের নাম ও সংক্ষিপ্ত বিবরণ যোগ করুন।</p>
                        </div>
                        <div>
                            <div className="font-semibold">যোগাযোগ</div>
                            <p className="mt-2 text-xs text-white/70">ঠিকানা, ফোন নম্বর ও ইমেইল যোগ করুন।</p>
                        </div>
                        <div>
                            <div className="font-semibold">প্রয়োজনীয় লিংক</div>
                            <p className="mt-2 text-xs text-white/70">প্রাইভেসি পলিসি, শর্তাবলি বা অন্যান্য লিংক যোগ করুন।</p>
                        </div>
                    </div>
                    <p className="border-t border-white/10 pt-4 text-xs text-white/60">Content থেকে আপনার footer তথ্য এবং লিংক যোগ করুন।</p>
                </div>
            )}
        </div>
    </footer>;
}
