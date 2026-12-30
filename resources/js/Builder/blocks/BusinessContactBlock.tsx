import type { BusinessContactBlockProps } from '@/types/builder';
import { safeContactEmail, safeContactPhone, safeContactWeb } from './businessContactLinks';

const layoutCss = `
.lc-business-contact-root { container-type: inline-size; }
.lc-business-contact-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
@container (min-width: 640px) {
 .lc-business-contact-items.lc-business-contact-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
}`;

export function BusinessContactBlock({ props, isEditor = false }: { props: BusinessContactBlockProps; isEditor?: boolean }) {
    const accent = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(props.accentColor || '') ? props.accentColor : 'var(--lc-primary, #16a34a)';
    const cards = props.displayLayout !== 'list';
    const phone = safeContactPhone(props.phone);
    const email = safeContactEmail(props.email);
    const website = safeContactWeb(props.websiteUrl);
    const fields = [
        { key: 'name', label: 'ব্যবসার নাম', value: props.businessName, show: props.showBusinessName },
        { key: 'address', label: 'ঠিকানা', value: props.address, show: props.showAddress },
        { key: 'phone', label: 'ফোন', value: props.phone, show: props.showPhone, href: phone ? `tel:${phone}` : '' },
        { key: 'email', label: 'ইমেইল', value: props.email, show: props.showEmail, href: email ? `mailto:${encodeURIComponent(email)}` : '' },
        { key: 'hours', label: 'যোগাযোগের সময়', value: props.businessHours, show: props.showBusinessHours },
        { key: 'website', label: 'ওয়েবসাইট', value: props.websiteUrl, show: props.showWebsite, href: website, external: true },
    ].filter(field => field.show !== false && typeof field.value === 'string' && field.value.trim() !== '');
    const links = (Array.isArray(props.contactLinks) ? props.contactLinks : []).filter(link => link && link.visible !== false && typeof link.label === 'string' && link.label.trim() !== '' && safeContactWeb(link.url));
    return (
        <section className="lc-block-root lc-business-contact-root w-full">
            <style>{layoutCss}</style>
            <div className="mx-auto max-w-7xl px-4 py-8 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
                <span data-lc-el="marker" aria-hidden="true" style={{ backgroundColor: accent }} className="mb-3 block h-1 w-12 rounded-full" />
                {props.title && <h2 data-lc-el="title" className="mb-6 text-2xl font-bold text-slate-900">{props.title}</h2>}
                {fields.length > 0 && <dl className={`lc-business-contact-items ${cards ? 'lc-business-contact-cards' : 'lc-business-contact-list'}`}>
                    {fields.map(field => <div key={field.key} data-lc-el="item" className={cards ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4' : 'min-w-0 border-b border-slate-200 py-3'}>
                        <dt data-lc-el="label" className="text-sm font-semibold text-slate-700">{field.label}</dt>
                        <dd data-lc-el="value" className="mt-1 whitespace-pre-line break-words text-sm text-slate-900">
                            {field.href ? <a data-lc-el="link" href={field.href} target={field.external ? '_blank' : undefined} rel={field.external ? 'noopener noreferrer' : undefined} onClick={isEditor ? event => event.preventDefault() : undefined} className="underline underline-offset-2">{field.value}</a> : field.value}
                        </dd>
                    </div>)}
                </dl>}
                {links.length > 0 && <nav aria-label="Social and contact links" className="mt-5 flex flex-wrap gap-3">
                    {links.map(link => <a key={link.id} data-lc-el="link" href={safeContactWeb(link.url)} target="_blank" rel="noopener noreferrer" onClick={isEditor ? event => event.preventDefault() : undefined} className="break-words rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 underline-offset-2 hover:underline">{link.label}</a>)}
                </nav>}
                {isEditor && fields.length === 0 && links.length === 0 && (
                    <div className="space-y-3">
                        <div className={`lc-business-contact-items ${cards ? 'lc-business-contact-cards' : 'lc-business-contact-list'}`}>
                            {[
                                { label: 'ফোন / হটলাইন', hint: 'Content থেকে আপনার প্রকৃত ফোন নম্বর যোগ করুন।' },
                                { label: 'অফিস / দোকানের ঠিকানা', hint: 'Content থেকে আপনার প্রকৃত ঠিকানা ও সময়সূচি যোগ করুন।' },
                            ].map((item) => (
                                <div key={item.label} className={cards ? 'min-w-0 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4' : 'min-w-0 border-b border-dashed border-slate-300 py-3'}>
                                    <div className="text-sm font-semibold text-slate-800">{item.label}</div>
                                    <div className="mt-1 text-xs text-slate-500">{item.hint}</div>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-slate-500">Content থেকে আপনার প্রকৃত যোগাযোগের তথ্য যোগ করুন।</p>
                    </div>
                )}
            </div>
        </section>
    );
}
