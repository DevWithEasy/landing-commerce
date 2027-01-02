@php
    $safeCss = static function ($value): ?string {
        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }

        $value = trim((string) $value);

        if ($value === '') {
            return null;
        }

        if (preg_match('/(?:expression\s*\(|@import|url\s*\(|javascript\s*:|behavior\s*:|-moz-binding|[;{}<>\\\\])/i', $value)) {
            return null;
        }

        return $value;
    };

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isVerifiedCards = $designVariant === 'verified-cards';
    $isQuoteWall = $designVariant === 'quote-wall';
    $isCompactStrip = $designVariant === 'compact-strip';

    $items = is_array($props['items'] ?? null) ? $props['items'] : [];
    $starColor = $safeCss($props['starColor'] ?? '#f59e0b') ?: '#f59e0b';
    $starEmptyColor = $safeCss($props['starEmptyColor'] ?? '#d1d5db') ?: '#d1d5db';
    $starSize = $safeCss($props['starSize'] ?? '16px') ?: '16px';
    $starStyle = ($props['starStyle'] ?? 'filled') === 'outline' ? 'outline' : 'filled';
    $showStars = $props['showStars'] ?? true;
    $showRatingSummary = $props['showRatingSummary'] ?? true;
    $ratingSummaryText = (string) ($props['ratingSummaryText'] ?? '4.9/5 from verified buyers');
    $ratingSummaryColor = $safeCss($props['ratingSummaryColor'] ?? '#334155') ?: '#334155';

    $renderStars = static function (int $rating, ?string $sizeOverride = null) use ($starColor, $starEmptyColor, $starSize, $starStyle): string {
        $safeRating = max(0, min(5, $rating));
        $size = $sizeOverride ?? $starSize;
        $html = '<div data-lc-el="stars" class="flex items-center gap-0.5" aria-label="'.e($safeRating).' out of 5 stars">';

        for ($i = 1; $i <= 5; $i++) {
            $isFilled = $i <= $safeRating;
            $color = $isFilled ? $starColor : $starEmptyColor;
            $fill = $isFilled && $starStyle === 'filled' ? $starColor : 'transparent';

            $html .= '<svg viewBox="0 0 20 20" aria-hidden="true" style="width: '.e($size).'; height: '.e($size).'; color: '.e($color).'; fill: '.e($fill).';">'
                .'<path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>'
                .'</svg>';
        }

        return $html.'</div>';
    };

    $initials = static function (string $name): string {
        $words = array_values(array_filter(preg_split('/\s+/u', trim($name)) ?: []));
        if (count($words) === 0) {
            return '✓';
        }

        $out = '';
        foreach (array_slice($words, 0, 2) as $word) {
            $out .= mb_strtoupper(mb_substr($word, 0, 1));
        }

        return $out;
    };

    $gridClass = $isQuoteWall
        ? 'columns-1 @min-[768px]:columns-2 @min-[800px]:columns-3 gap-6'
        : ($isCompactStrip
            ? 'grid grid-cols-1 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-4 gap-3'
            : (count($items) === 2
                ? 'grid grid-cols-1 @min-[768px]:grid-cols-2 gap-6 max-w-4xl mx-auto'
                : 'grid grid-cols-1 @min-[768px]:grid-cols-2 @min-[800px]:grid-cols-3 gap-6'));
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-12">
    <div class="max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
        @if(!empty($props['title']))
            <div class="text-center max-w-2xl mx-auto mb-10">
                <h2 data-lc-el="title" class="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {{ $props['title'] }}
                </h2>
                @if ($showStars || $showRatingSummary)
                    <div class="mt-3 flex flex-col items-center justify-center gap-2">
                        @if ($showStars)
                            {!! $renderStars(5) !!}
                        @endif
                        @if ($showRatingSummary)
                            <p data-lc-el="summary" class="text-sm font-semibold" style="color: {{ e($ratingSummaryColor) }};">
                                {{ $ratingSummaryText }}
                            </p>
                        @endif
                    </div>
                @endif
            </div>
        @endif

        <div class="{{ $isQuoteWall ? '' : 'grid' }} {{ $gridClass }}">
            @foreach($items as $review)
                @php
                    $cardClass = $isVerifiedCards
                        ? 'relative overflow-hidden bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md flex flex-col justify-between'
                        : ($isQuoteWall
                            ? 'break-inside-avoid mb-6 bg-white rounded-xl p-5 border border-slate-200 border-l-4 border-l-amber-400 shadow-sm flex flex-col justify-between'
                            : ($isCompactStrip
                                ? 'flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs'
                                : 'bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between'));
                    $authorName = (string) ($review['authorName'] ?? 'Verified Customer');
                @endphp
                <div data-lc-el="card" class="{{ $cardClass }}">
                    @if($isVerifiedCards)
                        <span aria-hidden="true" class="pointer-events-none absolute -top-2 right-3 text-[72px] leading-none font-serif text-slate-900/[0.045] select-none">&rdquo;</span>
                    @endif

                    <div class="{{ $isCompactStrip ? 'min-w-0 flex-1' : '' }}">
                        @if ($showStars)
                            <div class="{{ $isCompactStrip ? 'mb-1.5' : 'mb-3' }}">
                                {!! $renderStars((int) ($review['rating'] ?? 5), $isCompactStrip ? '13px' : null) !!}
                            </div>
                        @endif

                        <p data-lc-el="comment" class="{{ $isQuoteWall ? 'text-[15px] text-slate-800 leading-relaxed italic mb-4' : ($isCompactStrip ? 'text-xs text-slate-700 leading-relaxed line-clamp-2' : 'text-sm text-slate-700 leading-relaxed italic mb-4') }}">
                            @if($isCompactStrip)
                                {{ $review['comment'] ?? '' }}
                            @elseif($isQuoteWall || $isVerifiedCards)
                                &ldquo;{{ $review['comment'] ?? '' }}&rdquo;
                            @else
                                &quot;{{ $review['comment'] ?? '' }}&quot;
                            @endif
                        </p>
                    </div>

                    <div class="{{ $isCompactStrip ? 'flex items-center gap-2 shrink-0' : 'pt-4 border-t border-slate-100 flex items-center justify-between' }}">
                        <div class="flex items-center gap-2.5 {{ $isCompactStrip ? 'min-w-0' : '' }}">
                            @if($isVerifiedCards)
                                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-extrabold text-primary-700 ring-1 ring-primary-200/60">
                                    {{ $initials($authorName) }}
                                </span>
                            @endif
                            <div class="{{ $isCompactStrip ? 'min-w-0' : '' }}">
                                <span data-lc-el="author" class="block font-bold text-sm text-slate-900{{ $isCompactStrip ? ' truncate' : '' }}">
                                    {{ $authorName }}
                                </span>
                                @if(!empty($review['location']))
                                    <div class="text-xs text-slate-500 flex items-center mt-0.5">
                                        <svg class="w-3 h-3 mr-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                                            <path stroke-linecap="round" stroke-linejoin="round" d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                                            <circle cx="12" cy="10" r="3"></circle>
                                        </svg>
                                        <span>{{ $review['location'] }}</span>
                                    </div>
                                @endif
                            </div>
                        </div>

                        @if(!empty($review['verifiedPurchase']))
                            <span data-lc-el="verified" class="inline-flex items-center space-x-1 rounded-full bg-primary-50 text-primary-700 text-[10px] font-semibold {{ $isCompactStrip ? 'px-2 py-0.5 shrink-0' : 'px-2 py-0.5' }}">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                                    <path stroke-linecap="round" stroke-linejoin="round" d="m9 11 3 3L22 4"></path>
                                </svg>
                                <span>Verified Buyer</span>
                            </span>
                        @endif
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>
