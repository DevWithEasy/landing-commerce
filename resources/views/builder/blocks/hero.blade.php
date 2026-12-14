@php
    $imagePosition = $props['imagePosition'] ?? 'right';
    $isBackground = $imagePosition === 'background';
    $isLeft = $imagePosition === 'left';
    $imageUrl = trim((string) ($props['imageUrl'] ?? ''));
    $hasImage = $imageUrl !== '';
    $showSplitMedia = !$isBackground && ($hasImage || !empty($props['showImagePlaceholder']));
    $overlayOpacity = min(95, max(20, (int) ($props['overlayOpacity'] ?? 75))) / 100;

    $sanitizeHref = static function (?string $raw, string $fallback): string {
        $value = trim((string) $raw);
        if ($value === '') {
            return $fallback;
        }
        if (
            str_starts_with($value, '#') ||
            str_starts_with($value, 'https://') ||
            str_starts_with($value, 'http://') ||
            str_starts_with($value, 'tel:') ||
            str_starts_with($value, '/')
        ) {
            return $value;
        }
        return $fallback;
    };

    $ctaTarget = $sanitizeHref($props['ctaTarget'] ?? '#cod-checkout', '#cod-checkout');
    $secondaryCtaText = trim((string) ($props['secondaryCtaText'] ?? ''));
    $secondaryCtaTarget = $sanitizeHref($props['secondaryCtaTarget'] ?? '#', '#');
    $secondaryCtaStyle = $props['secondaryCtaStyle'] ?? 'outline';
    $trustNote = trim((string) ($props['trustNote'] ?? ''));

    // Headline styling (auto-contrast in background mode when default light color is unchanged)
    $rawHeadlineColor = $props['headlineColor'] ?? '';
    $effectiveHeadlineColor = ($isBackground && ($rawHeadlineColor === '' || strtolower($rawHeadlineColor) === '#0f172a'))
        ? '#ffffff'
        : $rawHeadlineColor;

    $headlineStyle = '';
    if ($effectiveHeadlineColor !== '') $headlineStyle .= 'color: ' . e($effectiveHeadlineColor) . ';';
    if (!empty($props['headlineFontSize'])) $headlineStyle .= 'font-size: ' . e($props['headlineFontSize']) . ';';
    if (!empty($props['headlineFontWeight'])) $headlineStyle .= 'font-weight: ' . e($props['headlineFontWeight']) . ';';
    if (!empty($props['headlineLineHeight'])) $headlineStyle .= 'line-height: ' . e($props['headlineLineHeight']) . ';';
    if (!empty($props['headlineAlign'])) $headlineStyle .= 'text-align: ' . e($props['headlineAlign']) . ';';

    // Subheadline styling
    $rawSubheadlineColor = $props['subheadlineColor'] ?? '';
    $effectiveSubheadlineColor = ($isBackground && ($rawSubheadlineColor === '' || strtolower($rawSubheadlineColor) === '#475569'))
        ? '#e2e8f0'
        : $rawSubheadlineColor;

    $subheadlineStyle = '';
    if ($effectiveSubheadlineColor !== '') $subheadlineStyle .= 'color: ' . e($effectiveSubheadlineColor) . ';';
    if (!empty($props['subheadlineFontSize'])) $subheadlineStyle .= 'font-size: ' . e($props['subheadlineFontSize']) . ';';
    if (!empty($props['subheadlineFontWeight'])) $subheadlineStyle .= 'font-weight: ' . e($props['subheadlineFontWeight']) . ';';

    // Badge styling
    $badgeStyle = '';
    if (!empty($props['badgeTextColor'])) $badgeStyle .= 'color: ' . e($props['badgeTextColor']) . ';';
    if (!empty($props['badgeBgColor'])) $badgeStyle .= 'background-color: ' . e($props['badgeBgColor']) . ';';
    if (!empty($props['badgeBorderRadius'])) $badgeStyle .= 'border-radius: ' . e($props['badgeBorderRadius']) . ';';

    // Button styling
    $buttonBg = $props['buttonBgColor'] ?? $styles['buttonBgColor'] ?? null;
    $buttonTextColor = $props['buttonTextColor'] ?? $styles['buttonTextColor'] ?? null;
    $buttonBorderRadius = $props['buttonBorderRadius'] ?? $styles['buttonBorderRadius'] ?? null;
    $buttonPulse = !empty($props['buttonPulseAnimation']) || !empty($styles['buttonPulseAnimation']);
    $buttonSize = $props['buttonSize'] ?? 'lg';
    $buttonWidth = $props['buttonWidth'] ?? 'auto';

    $sizeClasses = match($buttonSize) {
        'sm' => 'px-5 py-2.5 text-sm',
        'md' => 'px-6 py-3 text-base',
        'xl' => 'px-10 py-5 text-xl font-black',
        default => 'px-8 py-3.5 text-base font-bold',
    };

    $widthClass = $buttonWidth === 'full' ? 'w-full justify-center' : '';

    $btnCustomStyle = '';
    if ($buttonBg) $btnCustomStyle .= 'background-color: ' . e($buttonBg) . ';';
    if ($buttonTextColor) $btnCustomStyle .= 'color: ' . e($buttonTextColor) . ';';
    if ($buttonBorderRadius) $btnCustomStyle .= 'border-radius: ' . e($buttonBorderRadius) . ';';

    $secondaryRadiusStyle = 'border-radius: ' . e($buttonBorderRadius ?: '12px') . ';';
    $secondaryClasses = match($secondaryCtaStyle) {
        'ghost' => $isBackground
            ? 'text-white/90 hover:text-white hover:bg-white/10'
            : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100',
        'soft' => $isBackground
            ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
            : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200',
        default => $isBackground
            ? 'border-2 border-white/60 text-white hover:bg-white/10'
            : 'border-2 border-slate-300 text-slate-800 hover:border-slate-400 hover:bg-slate-50',
    };

    $headlineAlign = $props['headlineAlign'] ?? 'left';
    $ctaJustify = !$showSplitMedia
        ? 'justify-center'
        : ($headlineAlign === 'center' ? 'justify-center' : ($headlineAlign === 'right' ? 'justify-end' : 'justify-start'));
@endphp

<section {!! $styleAttribute !!} class="lc-block-root relative w-full py-12 md:py-20 overflow-hidden {{ $isBackground ? 'bg-slate-900 text-white' : 'bg-gradient-to-b from-slate-50 to-white text-slate-900' }}">
    @if($isBackground)
        <div class="absolute inset-0 z-0 pointer-events-none">
            @if($hasImage)
                <img src="{{ e($imageUrl) }}" alt="" class="w-full h-full object-cover object-center" />
            @endif
            <div class="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" style="opacity: {{ $overlayOpacity }};"></div>
        </div>
    @endif

    <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 {{ $showSplitMedia ? 'lg:grid-cols-12 gap-12' : '' }} items-center">
            <div class="{{ $showSplitMedia ? 'lg:col-span-6 ' . ($isLeft ? 'lg:order-2' : 'lg:order-1') : 'max-w-3xl mx-auto text-center' }}">
                @if(!empty($props['badgeText']))
                    <div data-lc-el="badge" style="{{ $badgeStyle }}" class="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase mb-4 {{ empty($badgeStyle) ? ($isBackground ? 'bg-white/15 text-white border border-white/20' : 'bg-primary-50 text-primary-700 border border-primary-200') : 'shadow-xs' }}">
                        <span>{{ $props['badgeText'] }}</span>
                    </div>
                @endif

                <h1 data-lc-el="title" style="{{ $headlineStyle }}" class="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4 {{ $isBackground ? 'text-white' : 'text-slate-900' }}">
                    {{ $props['headline'] ?? '' }}
                </h1>

                @if(!empty($props['subheadline']))
                    <p data-lc-el="subtitle" style="{{ $subheadlineStyle }}" class="text-base sm:text-lg md:text-xl font-normal leading-relaxed mb-8 {{ !$showSplitMedia ? 'mx-auto max-w-2xl' : '' }} {{ empty($subheadlineStyle) ? ($isBackground ? 'text-slate-200' : 'text-slate-600') : '' }}">
                        {{ $props['subheadline'] }}
                    </p>
                @endif

                <div class="flex flex-wrap gap-3 items-center {{ $ctaJustify }} {{ $buttonWidth === 'full' ? 'w-full' : '' }}">
                    <a href="{{ e($ctaTarget) }}" data-lc-el="cta" style="{{ $btnCustomStyle }}" class="inline-flex items-center justify-center rounded-xl text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 {{ $sizeClasses }} {{ $widthClass }} {{ $buttonPulse ? 'animate-pulse' : '' }}">
                        <span>{{ $props['ctaText'] ?? 'Order Now - Cash on Delivery' }}</span>
                        <svg class="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </a>

                    @if($secondaryCtaText !== '')
                        <a href="{{ e($secondaryCtaTarget) }}" data-lc-el="secondary-cta" style="{{ $secondaryRadiusStyle }}" class="inline-flex items-center justify-center font-semibold transition-all {{ $sizeClasses }} {{ $widthClass }} {{ $secondaryClasses }}">
                            <span>{{ $secondaryCtaText }}</span>
                        </a>
                    @endif
                </div>

                @if($trustNote !== '')
                    <p data-lc-el="trust-note" class="mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium {{ $isBackground ? 'text-slate-300' : 'text-slate-500' }}">
                        <svg class="w-4 h-4 shrink-0 {{ $isBackground ? 'text-emerald-400' : 'text-emerald-600' }}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <span>{{ $trustNote }}</span>
                    </p>
                @endif
            </div>

            @if($showSplitMedia)
                <div data-lc-el="image" class="lg:col-span-6 {{ $isLeft ? 'lg:order-1' : 'lg:order-2' }}">
                    <div class="relative mx-auto max-w-md lg:max-w-none">
                        @if($hasImage)
                            <div class="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white aspect-4/3">
                                <img src="{{ e($imageUrl) }}" alt="{{ e($props['headline'] ?? 'Product Showcase') }}" class="w-full h-full object-cover" />
                            </div>
                        @else
                            <div class="relative rounded-2xl overflow-hidden border-2 border-dashed border-slate-300 bg-slate-100/80 aspect-4/3 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                                <span class="text-sm font-semibold text-slate-500">Product Showcase Image</span>
                            </div>
                        @endif
                    </div>
                </div>
            @endif
        </div>
    </div>
</section>
