import { CheckCircle, MapPin, Star } from 'lucide-react';
import type { CSSProperties } from 'react';
import { safeCheckoutCss } from './codCheckoutDesign';
import type { BlockStyles, ReviewsBlockProps } from '@/types/builder';

export interface ReviewsBlockComponentProps {
    props: ReviewsBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

function RatingStars({
    rating,
    color,
    emptyColor,
    size,
    starStyle,
}: {
    rating: number;
    color: string;
    emptyColor: string;
    size: string;
    starStyle: 'filled' | 'outline';
}) {
    const safeRating = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));

    return (
        <div className="flex items-center gap-0.5" data-lc-el="stars" aria-label={`${safeRating} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, index) => {
                const isFilled = index < safeRating;

                return (
                    <Star
                        key={index}
                        style={{
                            width: size,
                            height: size,
                            color: isFilled ? color : emptyColor,
                            fill: isFilled && starStyle === 'filled' ? color : 'transparent',
                        }}
                    />
                );
            })}
        </div>
    );
}

function authorInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '✓';
    }
    return words
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join('')
        .toUpperCase();
}

export function ReviewsBlock({ props, styles = {} }: ReviewsBlockComponentProps) {
    const variant = (props.designVariant ?? '').trim();
    const isVerifiedCards = variant === 'verified-cards';
    const isQuoteWall = variant === 'quote-wall';
    const isCompactStrip = variant === 'compact-strip';

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        color: styles.color,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        minHeight: styles.minHeight,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
        textAlign: styles.textAlign,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
    };

    const starColor = safeCheckoutCss(props.starColor) || '#f59e0b';
    const starEmptyColor = safeCheckoutCss(props.starEmptyColor) || '#d1d5db';
    const starSize = safeCheckoutCss(props.starSize) || '16px';
    const starStyle = props.starStyle === 'outline' ? 'outline' : 'filled';
    const showStars = props.showStars !== false;
    const showRatingSummary = props.showRatingSummary !== false;
    const ratingSummaryText = props.ratingSummaryText || '4.9/5 from verified buyers';
    const ratingSummaryColor = safeCheckoutCss(props.ratingSummaryColor) || '#334155';

    const gridClass = isQuoteWall
        ? 'columns-1 @min-[768px]:columns-2 @min-[800px]:columns-3 gap-6'
        : isCompactStrip
          ? 'grid grid-cols-1 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-4 gap-3'
          : (props.items?.length ?? 0) === 2
            ? 'grid grid-cols-1 @min-[768px]:grid-cols-2 gap-6 max-w-4xl mx-auto'
            : 'grid grid-cols-1 @min-[768px]:grid-cols-2 @min-[800px]:grid-cols-3 gap-6';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-12">
            <div className="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
                {props.title && (
                    <div className="text-center max-w-2xl mx-auto mb-10">
                        <h2
                            data-lc-el="title"
                            className="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight"
                        >
                            {props.title}
                        </h2>
                        {(showStars || showRatingSummary) && (
                            <div className="mt-3 flex flex-col items-center justify-center gap-2">
                                {showStars && (
                                    <RatingStars
                                        rating={5}
                                        color={starColor}
                                        emptyColor={starEmptyColor}
                                        size={starSize}
                                        starStyle={starStyle}
                                    />
                                )}
                                {showRatingSummary && (
                                    <p
                                        data-lc-el="summary"
                                        className="text-sm font-semibold"
                                        style={{ color: ratingSummaryColor }}
                                    >
                                        {ratingSummaryText}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className={`${isQuoteWall ? '' : 'grid'} ${gridClass}`}>
                    {props.items?.map((review) => {
                        const cardClass = isVerifiedCards
                            ? 'relative overflow-hidden bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md flex flex-col justify-between'
                            : isQuoteWall
                              ? 'break-inside-avoid mb-6 bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-amber-400 shadow-sm flex flex-col justify-between'
                              : isCompactStrip
                                ? 'flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs'
                                : 'bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between';

                        return (
                            <div key={review.id} data-lc-el="card" className={cardClass}>
                                {isVerifiedCards && (
                                    <span
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -top-2 right-3 text-[72px] leading-none font-serif text-slate-900/[0.045] select-none"
                                    >
                                        &rdquo;
                                    </span>
                                )}

                                <div className={isCompactStrip ? 'min-w-0 flex-1' : ''}>
                                    {/* Rating Stars */}
                                    {showStars && (
                                        <div className={isCompactStrip ? 'mb-1.5' : 'mb-3'}>
                                            <RatingStars
                                                rating={review.rating || 5}
                                                color={starColor}
                                                emptyColor={starEmptyColor}
                                                size={isCompactStrip ? '13px' : starSize}
                                                starStyle={starStyle}
                                            />
                                        </div>
                                    )}

                                    {/* Review Body */}
                                    <p
                                        data-lc-el="comment"
                                        className={
                                            isQuoteWall
                                                ? 'text-[15px] text-slate-800 leading-relaxed italic mb-4'
                                                : isCompactStrip
                                                  ? 'text-xs text-slate-700 leading-relaxed line-clamp-2'
                                                  : 'text-sm text-slate-700 leading-relaxed italic mb-4'
                                        }
                                    >
                                        {isCompactStrip ? (
                                            review.comment
                                        ) : isQuoteWall || isVerifiedCards ? (
                                            <>“{review.comment}”</>
                                        ) : (
                                            <>&quot;{review.comment}&quot;</>
                                        )}
                                    </p>
                                </div>

                                {/* Author Info */}
                                <div
                                    className={
                                        isCompactStrip
                                            ? 'flex items-center gap-2 shrink-0'
                                            : 'pt-4 border-t border-slate-100 flex items-center justify-between'
                                    }
                                >
                                    <div className={isVerifiedCards || isCompactStrip ? `flex items-center gap-2.5 ${isCompactStrip ? 'min-w-0' : ''}` : ''}>
                                        {isVerifiedCards && (
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-extrabold text-primary-700 ring-1 ring-primary-200/60">
                                                {authorInitials(review.authorName || 'Verified Customer')}
                                            </span>
                                        )}
                                        <div className={isCompactStrip ? 'min-w-0' : ''}>
                                            <div data-lc-el="author" className={`font-bold text-sm text-slate-900 ${isCompactStrip ? 'truncate' : ''}`}>
                                                {review.authorName || 'Verified Customer'}
                                            </div>
                                            {review.location && (
                                                <div className="text-xs text-slate-500 flex items-center mt-0.5">
                                                    <MapPin className="w-3 h-3 mr-0.5" />
                                                    <span>{review.location}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {review.verifiedPurchase === true && (
                                        <div
                                            data-lc-el="verified"
                                            className={`inline-flex items-center space-x-1 rounded-full bg-primary-50 text-primary-700 text-[10px] font-semibold ${
                                                isCompactStrip ? 'px-2 py-0.5 shrink-0' : 'px-2 py-0.5'
                                            }`}
                                        >
                                            <CheckCircle className="w-3 h-3" />
                                            <span>Verified Buyer</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
