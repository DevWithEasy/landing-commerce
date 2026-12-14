@php
    $salePrice = trim((string) ($props['salePrice'] ?? ''));
    $regularPrice = trim((string) ($props['regularPrice'] ?? ''));
    $discountBadge = trim((string) ($props['discountBadge'] ?? ''));
    $offerNote = trim((string) ($props['offerNote'] ?? ''));
    $layout = in_array($props['layout'] ?? 'inline', ['inline', 'card', 'stacked'], true) ? $props['layout'] : 'inline';
    $align = in_array($props['align'] ?? 'left', ['left', 'center', 'right'], true) ? $props['align'] : 'left';

    $safeColor = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^#[0-9a-fA-F]{3,8}$/', trim($val)) ? trim($val) : $fallback;
    $safeSize = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^\d+(?:\.\d+)?(?:px|rem|em)$/', trim($val)) ? trim($val) : $fallback;

    $saleColor = $safeColor($props['salePriceColor'] ?? null, '#dc2626');
    $saleSize = $safeSize($props['salePriceFontSize'] ?? null, '36px');
    $regColor = $safeColor($props['regularPriceColor'] ?? null, '#64748b');
    $badgeBg = $safeColor($props['badgeBgColor'] ?? null, '#16a34a');
    $badgeText = $safeColor($props['badgeTextColor'] ?? null, '#ffffff');
    $cardBg = $safeColor($props['cardBgColor'] ?? null, '#f8fafc');
    $cardBorder = $safeColor($props['cardBorderColor'] ?? null, '#e2e8f0');
    $radius = $safeSize($props['borderRadius'] ?? null, '14px');

    $justify = match ($align) {
        'center' => 'justify-center text-center items-center',
        'right' => 'justify-end text-right items-end',
        default => 'justify-start text-left items-start',
    };
    $rowJustify = match ($align) {
        'center' => 'justify-center',
        'right' => 'justify-end',
        default => 'justify-start',
    };
@endphp

<div id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-price-box w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
    <div
        class="flex flex-col {{ $justify }} {{ $layout === 'card' ? 'border p-4 sm:p-5 shadow-xs' : '' }}"
        @if($layout === 'card')
            style="background-color: {{ $cardBg }}; border-color: {{ $cardBorder }}; border-radius: {{ $radius }};"
        @endif
    >
        <div class="flex {{ $layout === 'stacked' ? 'flex-col gap-1.5' : 'flex-row flex-wrap items-center gap-3' }} {{ $rowJustify }}">
            @if($salePrice !== '')
                <span data-lc-el="sale-price" class="font-extrabold leading-none tracking-tight" style="color: {{ $saleColor }}; font-size: {{ $saleSize }};">
                    {{ $salePrice }}
                </span>
            @endif
            @if($regularPrice !== '')
                <span data-lc-el="regular-price" class="text-lg font-medium line-through opacity-85" style="color: {{ $regColor }};">
                    {{ $regularPrice }}
                </span>
            @endif
            @if($discountBadge !== '')
                <span data-lc-el="badge" class="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold leading-snug shadow-xs" style="background-color: {{ $badgeBg }}; color: {{ $badgeText }};">
                    {{ $discountBadge }}
                </span>
            @endif
        </div>
        @if($offerNote !== '')
            <p data-lc-el="note" class="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {{ $offerNote }}
            </p>
        @endif
    </div>
</div>
