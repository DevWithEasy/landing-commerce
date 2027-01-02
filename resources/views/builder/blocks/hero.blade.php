@php
    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isEditorial = $designVariant === 'editorial-split';
    $isSpotlight = $designVariant === 'spotlight-dark';
    $isCenteredVariant = $designVariant === 'centered-minimal';
    $isImmersive = $designVariant === 'immersive-banner';

    $imagePosition = $props['imagePosition'] ?? 'right';
    $isBackground = $imagePosition === 'background' || $isImmersive;
    $isLeft = $imagePosition === 'left';
    $imageUrl = trim((string) ($props['imageUrl'] ?? ''));
    $hasImage = $imageUrl !== '';
    $isPreviewMode = (bool) ($isPreview ?? ($context['isPreview'] ?? false));
    $showPlaceholder = $isPreviewMode && !empty($props['showImagePlaceholder']);
    $showSplitMedia = !$isBackground && !$isCenteredVariant && ($hasImage || $showPlaceholder);
    $showMediaBelow = !$isBackground && $isCenteredVariant && ($hasImage || $showPlaceholder);
    $overlayOpacity = min(95, max(20, (int) ($props['overlayOpacity'] ?? 75))) / 100;
    $forceWhiteText = $isBackground || $isSpotlight;
    $eyebrowText = trim((string) ($props['eyebrowText'] ?? ''));

    $rawCtaTarget = trim((string) ($props['ctaTarget'] ?? ''));
    $ctaTarget = \App\Modules\PageBuilder\Services\CtaLinks::target($rawCtaTarget !== '' ? $rawCtaTarget : '#cod-checkout');
    $secondaryCtaText = trim((string) ($props['secondaryCtaText'] ?? ''));
    $rawSecondaryTarget = trim((string) ($props['secondaryCtaTarget'] ?? ''));
    $secondaryCtaTarget = \App\Modules\PageBuilder\Services\CtaLinks::target($rawSecondaryTarget !== '' ? $rawSecondaryTarget : '#');
    $secondaryCtaStyle = $props['secondaryCtaStyle'] ?? 'outline';
    $trustNote = trim((string) ($props['trustNote'] ?? ''));

    // Headline styling (auto-contrast in background mode when default light color is unchanged)
    $rawHeadlineColor = $props['headlineColor'] ?? '';
    $effectiveHeadlineColor = ($forceWhiteText && ($rawHeadlineColor === '' || strtolower($rawHeadlineColor) === '#0f172a'))
        ? '#ffffff'
        : $rawHeadlineColor;

    $headlineStyle = '';
    if ($effectiveHeadlineColor !== '') $headlineStyle .= 'color: ' . e($effectiveHeadlineColor) . ';';
    if (!empty($props['headlineFontSize'])) $headlineStyle .= 'font-size: ' . e($props['headlineFontSize']) . ';';
    if (!empty($props['headlineFontWeight'])) $headlineStyle .= 'font-weight: ' . e($props['headlineFontWeight']) . ';';
    if (!empty($props['headlineLineHeight'])) $headlineStyle .= 'line-height: ' . e($props['headlineLineHeight']) . ';';
    // Centered designs keep everything on one axis; alignment belongs to the split layout.
    if ($showSplitMedia && !empty($props['headlineAlign'])) $headlineStyle .= 'text-align: ' . e($props['headlineAlign']) . ';';

    // Subheadline styling
    $rawSubheadlineColor = $props['subheadlineColor'] ?? '';
    $effectiveSubheadlineColor = ($forceWhiteText && ($rawSubheadlineColor === '' || strtolower($rawSubheadlineColor) === '#475569'))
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

    $ctaGlowClass = $isSpotlight ? 'shadow-[0_0_28px_color-mix(in_srgb,var(--lc-primary,#16a34a)_45%,transparent)]' : '';

    $secondaryRadiusStyle = 'border-radius: ' . e($buttonBorderRadius ?: '12px') . ';';
    $secondaryClasses = match($secondaryCtaStyle) {
        'ghost' => $forceWhiteText
            ? 'text-white/90 hover:text-white hover:bg-white/10'
            : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100',
        'soft' => $forceWhiteText
            ? 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
            : 'bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200',
        default => $forceWhiteText
            ? 'border-2 border-white/60 text-white hover:bg-white/10'
            : 'border-2 border-slate-300 text-slate-800 hover:border-slate-400 hover:bg-slate-50',
    };

    $headlineAlign = $props['headlineAlign'] ?? 'left';
    $ctaJustify = ($showSplitMedia && !$isCenteredVariant)
        ? ($headlineAlign === 'center' ? 'justify-center' : ($headlineAlign === 'right' ? 'justify-end' : 'justify-start'))
        : 'justify-center';

    $sectionClasses = 'lc-block-root relative w-full py-12 md:py-20 overflow-hidden';
    if ($isSpotlight) {
        $sectionClasses .= ' text-white';
    } elseif ($isImmersive) {
        $sectionClasses .= ' text-white';
    } elseif ($isBackground) {
        $sectionClasses .= ' bg-slate-900 text-white';
    } else {
        $sectionClasses .= ' bg-gradient-to-b from-slate-50 to-white text-slate-900';
    }
@endphp

<section {!! $styleAttribute !!} class="{{ $sectionClasses }}">
    @if($isBackground)
        <div @if($isImmersive) data-lc-el="image" @endif class="absolute inset-0 z-0 pointer-events-none">
            @if($hasImage)
                <img src="{{ e($imageUrl) }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($imageUrl, '100vw') !!} alt="" fetchpriority="high" class="w-full h-full object-cover object-center" />
            @endif
            @if($isImmersive)
                <div class="absolute inset-0" style="background: linear-gradient(180deg, rgba(2,6,23,0.86) 0%, rgba(2,6,23,0.55) 45%, rgba(2,6,23,0.9) 100%);"></div>
            @else
                <div class="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" style="opacity: {{ $overlayOpacity }};"></div>
            @endif
        </div>
    @endif

    @if($isSpotlight)
        <div class="absolute inset-0 z-0 pointer-events-none" style="background: radial-gradient(60% 70% at 75% 15%, color-mix(in srgb, var(--lc-primary, #16a34a) 20%, transparent), transparent), linear-gradient(135deg, #0f172a 0%, #091e1a 100%);"></div>
    @endif

    <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 {{ $showSplitMedia ? 'lg:grid-cols-12 gap-12' : ($showMediaBelow ? 'gap-10' : '') }} items-center">
            <div class="{{ $showSplitMedia ? 'lg:col-span-6 ' . ($isLeft ? 'lg:order-2' : 'lg:order-1') : 'max-w-3xl mx-auto text-center' }}">
                @if($eyebrowText !== '')
                    <div data-lc-el="eyebrow" class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] mb-4 {{ $isSpotlight ? 'bg-white/10 text-white border border-white/20 backdrop-blur' : '' }}" @if(!$isSpotlight) style="background-color: color-mix(in srgb, var(--lc-primary, #16a34a) 12%, transparent); color: var(--lc-primary, #16a34a);" @endif>
                        <span>{{ $eyebrowText }}</span>
                    </div>
                @endif

                @if(!empty($props['badgeText']))
                    <div data-lc-el="badge" style="{{ $badgeStyle }}" class="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase mb-4 {{ empty($badgeStyle) ? ($forceWhiteText ? 'bg-white/15 text-white border border-white/20' : 'bg-primary-50 text-primary-700 border border-primary-200') : 'shadow-xs' }} {{ $isSpotlight ? 'backdrop-blur' : '' }}">
                        <span>{{ $props['badgeText'] }}</span>
                    </div>
                @endif

                <h1 data-lc-el="title" style="{{ $headlineStyle }}" class="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4 {{ $isEditorial ? 'font-serif leading-[1.1]' : '' }} {{ $forceWhiteText ? 'text-white' : 'text-slate-900' }}">
                    {{ $props['headline'] ?? '' }}
                </h1>

                @if(!empty($props['subheadline']))
                    <p data-lc-el="subtitle" style="{{ $subheadlineStyle }}" class="text-base sm:text-lg md:text-xl font-normal leading-relaxed mb-8 {{ !$showSplitMedia ? 'mx-auto max-w-2xl' : '' }} {{ empty($subheadlineStyle) ? ($forceWhiteText ? 'text-slate-200' : 'text-slate-600') : '' }}">
                        {{ $props['subheadline'] }}
                    </p>
                @endif

                <div class="flex flex-wrap gap-3 items-center {{ $ctaJustify }} {{ $buttonWidth === 'full' ? 'w-full' : '' }}">
                    <a @if($ctaTarget !== '') href="{{ $ctaTarget }}" @else aria-disabled="true" @endif data-lc-el="cta" style="{{ $btnCustomStyle }}" class="inline-flex items-center justify-center rounded-xl text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 {{ $sizeClasses }} {{ $widthClass }} {{ $buttonPulse ? 'animate-pulse' : '' }} {{ $ctaGlowClass }}">
                        <span>{{ $props['ctaText'] ?? 'Order Now - Cash on Delivery' }}</span>
                        <svg class="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </a>

                    @if($secondaryCtaText !== '')
                        <a @if($secondaryCtaTarget !== '') href="{{ $secondaryCtaTarget }}" @else aria-disabled="true" @endif data-lc-el="secondary-cta" style="{{ $secondaryRadiusStyle }}" class="inline-flex items-center justify-center font-semibold transition-all {{ $sizeClasses }} {{ $widthClass }} {{ $secondaryClasses }}">
                            <span>{{ $secondaryCtaText }}</span>
                        </a>
                    @endif
                </div>

                @if($trustNote !== '' && !$isImmersive)
                    <p data-lc-el="trust-note" class="mt-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium {{ $isCenteredVariant ? ($forceWhiteText ? 'rounded-full border border-white/20 bg-white/10 text-slate-200 px-4 py-1.5' : 'rounded-full border border-slate-200 bg-white text-slate-600 px-4 py-1.5') : ($forceWhiteText ? 'text-slate-300' : 'text-slate-500') }}">
                        <svg class="w-4 h-4 shrink-0 {{ $forceWhiteText ? 'text-primary-400' : 'text-primary-600' }}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <span>{{ $trustNote }}</span>
                    </p>
                @endif
            </div>

            @if($showSplitMedia)
                <div data-lc-el="image" class="lg:col-span-6 {{ $isLeft ? 'lg:order-1' : 'lg:order-2' }}">
                    <div class="relative {{ $isEditorial ? 'p-4' : '' }}">
                        @if($isEditorial)
                            <div aria-hidden="true" class="absolute -inset-2 rounded-3xl blur-2xl opacity-60 pointer-events-none" style="background: radial-gradient(closest-side, color-mix(in srgb, var(--lc-primary, #16a34a) 22%, transparent), transparent);"></div>
                        @endif
                        <div class="relative mx-auto max-w-md lg:max-w-none">
                            @if($hasImage)
                                <div class="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white aspect-4/3 {{ $isEditorial ? 'ring-1 ring-slate-200/80' : '' }}">
                                    <img src="{{ e($imageUrl) }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($imageUrl, '(min-width: 1024px) 50vw, 100vw') !!} alt="{{ e($props['headline'] ?? 'Product Showcase') }}" fetchpriority="high" class="w-full h-full object-cover" />
                                    @if($isEditorial)
                                        <div data-lc-el="verified-badge" class="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800 shadow-lg border border-slate-200/80">
                                            <svg class="w-3.5 h-3.5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                            <span>Verified</span>
                                        </div>
                                    @endif
                                </div>
                            @else
                                <div class="relative rounded-2xl overflow-hidden border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-slate-100 aspect-4/3 flex flex-col items-center justify-center text-slate-400 p-6 text-center shadow-sm">
                                    <div class="absolute inset-4 rounded-xl border border-slate-200/70 pointer-events-none"></div>
                                    <div class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-500 shadow-xs">
                                        <span class="h-1.5 w-1.5 rounded-full bg-primary-500"></span>
                                        <span>Preview</span>
                                    </div>
                                    <svg class="w-10 h-10 mb-2 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span class="text-sm font-semibold text-slate-500">Product Showcase Image</span>
                                    <span class="text-xs text-slate-400 mt-1">Add an image in Showcase Image settings</span>
                                </div>
                            @endif
                        </div>
                    </div>
                </div>
            @endif

            @if($showMediaBelow)
                <div data-lc-el="image" class="w-full max-w-2xl mx-auto">
                    <div class="relative {{ $isEditorial ? 'p-4' : '' }}">
                        @if($isEditorial)
                            <div aria-hidden="true" class="absolute -inset-2 rounded-3xl blur-2xl opacity-60 pointer-events-none" style="background: radial-gradient(closest-side, color-mix(in srgb, var(--lc-primary, #16a34a) 22%, transparent), transparent);"></div>
                        @endif
                        <div class="relative">
                            @if($hasImage)
                                <div class="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white aspect-4/3 {{ $isEditorial ? 'ring-1 ring-slate-200/80' : '' }}">
                                    <img src="{{ e($imageUrl) }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($imageUrl, '(min-width: 1024px) 50vw, 100vw') !!} alt="{{ e($props['headline'] ?? 'Product Showcase') }}" fetchpriority="high" class="w-full h-full object-cover" />
                                    @if($isEditorial)
                                        <div data-lc-el="verified-badge" class="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800 shadow-lg border border-slate-200/80">
                                            <svg class="w-3.5 h-3.5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                            </svg>
                                            <span>Verified</span>
                                        </div>
                                    @endif
                                </div>
                            @else
                                <div class="relative rounded-2xl overflow-hidden border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-slate-100 aspect-4/3 flex flex-col items-center justify-center text-slate-400 p-6 text-center shadow-sm">
                                    <div class="absolute inset-4 rounded-xl border border-slate-200/70 pointer-events-none"></div>
                                    <div class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-500 shadow-xs">
                                        <span class="h-1.5 w-1.5 rounded-full bg-primary-500"></span>
                                        <span>Preview</span>
                                    </div>
                                    <svg class="w-10 h-10 mb-2 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span class="text-sm font-semibold text-slate-500">Product Showcase Image</span>
                                    <span class="text-xs text-slate-400 mt-1">Add an image in Showcase Image settings</span>
                                </div>
                            @endif
                        </div>
                    </div>
                </div>
            @endif
        </div>
    </div>

    @if($isImmersive && $trustNote !== '')
        <div class="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-2">
            <span data-lc-el="trust-note" class="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs sm:text-sm font-medium text-white backdrop-blur">
                <svg class="w-4 h-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h14v11H1zM15 11h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z" />
                </svg>
                <span>{{ $trustNote }}</span>
            </span>
        </div>
    @endif
</section>
