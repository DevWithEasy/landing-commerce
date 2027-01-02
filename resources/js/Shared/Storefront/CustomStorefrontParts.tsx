import { Link } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import type { ReactNode, CSSProperties } from 'react';
import { useStorefrontLanguage } from '@/Shared/i18n/storefrontLanguage';
import { SafeImage } from '@/Shared/SafeImage';
import type { Category } from '@/types';
import type { StorefrontFooterConfig, StorefrontHeaderConfig, StorefrontTheme } from '@/types/storefront';
import { safeStorefrontColor as color, safeStorefrontImage, safeStorefrontUrl } from './safeLinks';

export function StorefrontLink({ href, newTab = false, children, className, onClick }: { href: string; newTab?: boolean; children: ReactNode; className?: string; onClick?: () => void }) {
    const safe = safeStorefrontUrl(href);
    if (!safe) return null;
    if (!newTab && (safe.startsWith('/') || safe.startsWith('#'))) return <Link href={safe} className={className} onClick={onClick}>{children}</Link>;
    return <a href={safe} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : undefined} className={className} onClick={onClick}>{children}</a>;
}

export function CustomNavigation({ config, categories, mobile = false, onNavigate, useNavBg = true }: { config: StorefrontHeaderConfig; categories: Category[]; mobile?: boolean; onNavigate?: () => void; useNavBg?: boolean }) {
    const { t } = useStorefrontLanguage();
    const colors = useNavBg ? { backgroundColor: color(config.colors.nav_bg_color, '#ffffff'), color: color(config.colors.nav_text_color, '#1c1917') } : undefined;
    return <nav aria-label={mobile ? 'Mobile navigation' : 'Store navigation'} style={mobile ? undefined : colors} className={mobile ? 'space-y-2' : 'flex flex-wrap items-center gap-x-7 gap-y-0 text-sm font-medium'}>
        {config.elements.show_categories_dropdown && categories.length > 0 && (mobile
            ? <div><p className="font-semibold text-sm mb-2">{t('Categories', 'ক্যাটাগরি সমূহ')}</p>{categories.map(cat => <div key={cat.id}><Link href={`/category/${encodeURIComponent(cat.slug)}`} onClick={onNavigate} className="block py-1.5 text-sm">{cat.name}</Link>{cat.children?.map(sub => <Link key={sub.id} href={`/category/${encodeURIComponent(sub.slug)}`} onClick={onNavigate} className="block py-1 pl-4 text-sm">{sub.name}</Link>)}</div>)}</div>
            : <div className="relative group"><button type="button" className="flex items-center gap-1 py-2" aria-label={t('Categories')}>{t('Categories')} <ChevronDown className="h-4 w-4" /></button><div className="invisible absolute left-0 top-full z-50 w-52 rounded-xl border border-slate-200 bg-white py-2 text-slate-800 opacity-0 shadow-lg group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">{categories.map(cat => <div key={cat.id}><Link href={`/category/${encodeURIComponent(cat.slug)}`} className="block px-4 py-2 hover:bg-slate-100">{cat.name}</Link>{cat.children?.map(sub => <Link key={sub.id} href={`/category/${encodeURIComponent(sub.slug)}`} className="block py-1.5 pl-7 pr-4 text-xs hover:bg-slate-100">{sub.name}</Link>)}</div>)}</div></div>)}
        {config.menu_items.filter(item => item.visible).map(item => <StorefrontLink key={item.id} href={item.url} newTab={item.open_in_new_tab} onClick={onNavigate} className={mobile ? 'block py-1.5 text-sm' : 'relative whitespace-nowrap py-2.5 after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-current after:transition-transform hover:after:scale-x-100'}>{item.label}</StorefrontLink>)}
    </nav>;
}

export function CustomStorefrontFooter({ config, theme, logoUrl }: { config: StorefrontFooterConfig; theme: StorefrontTheme; logoUrl: string }) {
    const { t } = useStorefrontLanguage();
    const c = config.colors;
    const style = { backgroundColor: color(c.bg_color, '#0b3b2e'), color: color(c.text_color, '#d1fae5'), borderColor: color(c.border_color, '#40675b'), '--footer-hover': color(c.link_hover_color, '#ffffff') } as CSSProperties;
    const headingStyle = { color: color(c.heading_color, '#d1fae5') };
    const visibleColumns = config.columns
        .filter((column) => column.visible)
        .slice(0, config.columns_count)
        .filter((column) => column.type !== 'links' || column.links.some((link) => Boolean(safeStorefrontUrl(link.url))));
    const effectiveCols = Math.max(1, visibleColumns.length);
    const grid = effectiveCols === 1 ? 'lg:grid-cols-1' : effectiveCols === 2 ? 'lg:grid-cols-2' : effectiveCols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
    const social = Object.entries(config.social_links).filter(([, url]) => safeStorefrontUrl(url));
    const logo = safeStorefrontImage(logoUrl);
    return <footer style={style} className="mt-8 border-t pt-12 pb-24 sm:pt-16 md:pb-10"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={`grid grid-cols-1 gap-10 border-b pb-10 sm:grid-cols-2 ${grid}`} style={{ borderColor: color(c.border_color, '#40675b') }}>
            {visibleColumns.map(column => <section key={column.id} className="min-w-0 break-words">
                {column.title && <h2 className="mb-4 text-base font-semibold" style={headingStyle}>{column.title}</h2>}
                {column.type === 'about' && <>{column.show_logo && (logo ? <div className="mb-3 inline-flex items-center rounded-lg bg-white/95 px-2.5 py-1.5 shadow-xs"><SafeImage src={logo} alt={theme.store_name} className="h-9 max-w-40 object-contain" fallbackText="" fallbackIcon={<span className="text-xl font-bold text-stone-900">{theme.store_name}</span>} /></div> : <p className="mb-3 font-bold" style={headingStyle}>{theme.store_name}</p>)}<p className="whitespace-pre-line text-sm leading-relaxed">{column.description}</p>{column.show_social_links && social.length > 0 && <div className="mt-4 flex flex-wrap gap-3">{social.map(([name, url]) => <StorefrontLink key={name} href={url} newTab className="text-xs capitalize hover:text-[var(--footer-hover)]">{name}</StorefrontLink>)}</div>}</>}
                {column.type === 'links' && <ul className="space-y-3 text-sm">{column.links.map(link => <li key={link.id}><StorefrontLink href={link.url} newTab={link.open_in_new_tab} className="hover:text-[var(--footer-hover)] hover:underline">{link.label}</StorefrontLink></li>)}</ul>}
                {column.type === 'contact' && <div className="space-y-2 whitespace-pre-line text-sm">{column.address && <p>{column.address}</p>}{column.phone && <p>{safeStorefrontUrl(`tel:${column.phone.replace(/[^+0-9]/g, '')}`) ? <StorefrontLink href={`tel:${column.phone.replace(/[^+0-9]/g, '')}`} className="hover:text-[var(--footer-hover)]">{column.phone}</StorefrontLink> : column.phone}</p>}{column.email && <p>{safeStorefrontUrl(`mailto:${column.email}`) ? <StorefrontLink href={`mailto:${column.email}`} className="hover:text-[var(--footer-hover)]">{column.email}</StorefrontLink> : column.email}</p>}{column.hours && <p>{column.hours}</p>}</div>}
                {column.type === 'image_banner' && <>{safeStorefrontImage(column.image_url) && (safeStorefrontUrl(column.image_link_url) ? <StorefrontLink href={column.image_link_url} className="inline-block"><SafeImage src={safeStorefrontImage(column.image_url)} alt={column.image_alt} className="max-h-32 w-auto max-w-full object-contain" /></StorefrontLink> : <SafeImage src={safeStorefrontImage(column.image_url)} alt={column.image_alt} className="max-h-32 w-auto max-w-full object-contain" />)}{column.caption && <p className="mt-2 text-sm">{column.caption}</p>}</>}
            </section>)}
        </div>
        <div className="flex flex-col justify-between gap-3 pt-5 text-xs sm:flex-row"><p>{config.bottom_bar.copyright_text || `© ${new Date().getFullYear()} ${theme.store_name}. All Rights Reserved.`}</p>{config.bottom_bar.show_policy_links && <nav aria-label="Policy links" className="flex flex-wrap gap-4"><Link href="/pages/privacy-policy" className="hover:text-[var(--footer-hover)]">{t('Privacy Policy')}</Link><Link href="/pages/terms" className="hover:text-[var(--footer-hover)]">{t('Terms & Conditions')}</Link><Link href="/pages/refund-policy" className="hover:text-[var(--footer-hover)]">{t('Return & Refund')}</Link></nav>}</div>
    </div></footer>;
}
