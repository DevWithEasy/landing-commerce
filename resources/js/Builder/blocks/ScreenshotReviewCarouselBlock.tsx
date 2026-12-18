import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { safeStorefrontImage } from '@/Shared/Storefront/safeLinks';
import type { BlockStyles, ScreenshotReviewCarouselBlockProps } from '@/types/builder';

const color = (v: unknown, fallback: string) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v) ? v : fallback;
const length = (v: unknown, fallback: string, max: number) => {
    if (typeof v !== 'string' || !/^\d+(?:\.\d+)?px$/.test(v)) return fallback;
    return `${Math.min(max, Math.max(0, parseFloat(v)))}px`;
};

export function ScreenshotReviewCarouselBlock({ props, styles = {}, isEditor = false }: { props: ScreenshotReviewCarouselBlockProps; styles?: BlockStyles; isEditor?: boolean }) {
    const items = Array.isArray(props.items) ? props.items.slice(0, 20) : [];
    const [active, setActive] = useState(0);
    const [open, setOpen] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const openerRef = useRef<HTMLButtonElement | null>(null);
    const touchStart = useRef<number | null>(null);
    const [paused, setPaused] = useState(false);
    const index = Math.min(active, Math.max(0, items.length - 1));
    const currentUrl = safeStorefrontImage(items[index]?.imageUrl);
    const move = (step: number) => setActive((index + step + items.length) % items.length);
    useEffect(() => {
        if (isEditor || !props.autoplay || paused || open || items.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const timer = window.setInterval(() => setActive(i => (i + 1) % items.length), Math.min(15000, Math.max(2000, Number(props.autoplayInterval) || 5000)));
        return () => window.clearInterval(timer);
    }, [isEditor, props.autoplay, props.autoplayInterval, paused, open, items.length]);
    useEffect(() => { if (open && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [open]);
    const palette = { '--sr-card': color(props.cardColor, '#ffffff'), '--sr-text': color(props.textColor, '#302019'), '--sr-accent': color(props.accentColor, '#b94026'), '--sr-label': color(props.labelColor, '#f4e8a8'), '--sr-radius': length(props.cardRadius, '14px', 60) } as CSSProperties;
    return <section className="lc-block-root lc-screenshot-reviews" style={{ backgroundColor: styles.backgroundColor, background: styles.background, color: styles.color,
            padding: styles.padding, paddingTop: styles.paddingTop, paddingBottom: styles.paddingBottom, paddingLeft: styles.paddingLeft, paddingRight: styles.paddingRight,
            margin: styles.margin, marginTop: styles.marginTop, marginBottom: styles.marginBottom, marginLeft: styles.marginLeft, marginRight: styles.marginRight,
            width: styles.width, maxWidth: styles.maxWidth, minHeight: styles.minHeight, borderRadius: styles.borderRadius, boxShadow: styles.boxShadow,
            ...palette }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
        {(props.showTitle !== false || props.showSubtitle !== false) && <div className="lc-sr-heading">{props.showTitle !== false && <h2 data-lc-el="title" style={{ color: color(props.titleColor, '#b94026'), fontSize: length(props.titleSize, '48px', 96) }}>{props.title}</h2>}{props.showSubtitle !== false && <p data-lc-el="subtitle" style={{ color: color(props.subtitleColor, '#6b625d') }}>{props.subtitle}</p>}</div>}
        {items.length === 0 && isEditor && (
            <div className="mx-auto my-6 max-w-md rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
                কোনো রিভিউ স্ক্রিনশট যোগ করা হয়নি — ডান পাশের প্যানেল থেকে রিভিউ যোগ করুন।
            </div>
        )}
        {items.length > 0 && <><div className="lc-sr-stage" aria-label="Customer review screenshots" onTouchStart={e => { touchStart.current = e.touches[0]?.clientX ?? null; }} onTouchEnd={e => { const end = e.changedTouches[0]?.clientX; if (touchStart.current !== null && end !== undefined && Math.abs(end - touchStart.current) > 50 && items.length > 1) move(end < touchStart.current ? 1 : -1); touchStart.current = null; }}>
            {items.map((item, i) => { let offset = i - index; if (offset > items.length / 2) offset -= items.length; if (offset < -items.length / 2) offset += items.length;
                const url = safeStorefrontImage(item.imageUrl); return <button type="button" key={item.id || i} className="lc-sr-card" data-lc-el="card" data-position={offset} hidden={Math.abs(offset) > 3} style={{ zIndex: 10 - Math.abs(offset) }} aria-label={i === index ? `Open review ${i + 1}` : `Select review ${i + 1}`} onClick={(e) => { if (i !== index) setActive(i); else if (url) { openerRef.current = e.currentTarget; setOpen(true); } }}>
                    <div className="lc-sr-image">{url ? <img src={url} alt={item.authorName ? `Review by ${item.authorName}` : 'Customer review screenshot'} loading="lazy" /> : <span>Add a review screenshot</span>}</div>
                    <div className="lc-sr-meta"><div><strong>{item.authorName}</strong><small>{item.source}</small></div>{item.label && <span>{item.label}</span>}</div>
                </button>; })}
        </div>{items.length > 1 && <nav className="lc-sr-nav" aria-label="Review carousel"><button type="button" aria-label="Previous review" onClick={() => move(-1)}>‹</button><span aria-live="polite">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span><div className="lc-sr-dots">{items.map((item, i) => <button key={item.id || i} type="button" aria-label={`Go to review ${i + 1}`} aria-current={index === i ? 'true' : undefined} onClick={() => setActive(i)} />)}</div><button type="button" aria-label="Next review" onClick={() => move(1)}>›</button></nav>}</>}
        {open && currentUrl && <dialog ref={dialog} className="lc-sr-overlay" aria-label="Review image" onClose={() => { setOpen(false); openerRef.current?.focus(); }} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><button type="button" aria-label="Close review image" autoFocus onClick={() => dialog.current?.close()}>×</button><img src={currentUrl} alt={items[index]?.authorName ? `Review by ${items[index].authorName}` : 'Customer review screenshot'} /></dialog>}
    </section>;
}
