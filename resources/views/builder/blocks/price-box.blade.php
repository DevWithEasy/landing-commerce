@php
    $salePrice = trim((string) ($props['salePrice'] ?? ''));
    $regularPrice = trim((string) ($props['regularPrice'] ?? ''));
    $discountBadge = trim((string) ($props['discountBadge'] ?? ''));
    $offerNote = trim((string) ($props['offerNote'] ?? ''));
    $layout = in_array($props['layout'] ?? 'inline', ['inline', 'card', 'stacked'], true) ? $props['layout'] : 'inline';
    $align = in_array($props['align'] ?? 'left', ['left', 'center', 'right'], true) ? $props['align'] : 'left';

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isCardVariant = $designVariant === 'card';
    $isTicket = $designVariant === 'ticket';
    $isBanner = $designVariant === 'banner';
    $framed = $layout === 'card' || $isCardVariant || $isTicket || $isBanner;

    $safeColor = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^#[0-9a-fA-F]{3,8}$/', trim($val)) ? trim($val) : $fallback;
    $safeSize = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^\d+(?:\.\d+)?(?:px|rem|em)$/', trim($val)) ? trim($val) : $fallback;

    $saleColor = $safeColor($props['salePriceColor'] ?? null, '#dc2626');
    $saleSize = $safeSize($props['salePriceFontSize'] ?? null, '36px');
    $regColor = $safeColor($props['regularPriceColor'] ?? null, '#64748b');
    $badgeBg = $safeColor($props['badgeBgColor'] ?? null, 'var(--lc-primary, #16a34a)');
    $badgeText = $safeColor($props['badgeTextColor'] ?? null, '#ffffff');
    $cardBg = $safeColor($props['cardBgColor'] ?? null, '#f8fafc');
    $cardBorder = $safeColor($props['cardBorderColor'] ?? null, '#e2e8f0');
    $radius = $safeSize($props['borderRadius'] ?? null, $isTicket ? '18px' : ($isBanner ? '12px' : '14px'));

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

    $tabularClass = $designVariant !== '' ? ' tabular-nums' : '';
    $badgePillClass = $designVariant !== '' ? 'rounded-full px-3.5 py-1.5 shadow-sm' : 'rounded-md px-3 py-1';

    $framedStyle = 'background-color: ' . e($cardBg) . '; border-color: ' . e($cardBorder) . '; border-radius: ' . e($radius) . ';';
    if ($isBanner) {
        $framedStyle .= ' background: linear-gradient(135deg, ' . e($cardBg) . ' 0%, color-mix(in srgb, ' . e($badgeBg) . ' 7%, ' . e($cardBg) . ') 100%);';
    }
    if ($isTicket) {
        $framedStyle .= ' -webkit-mask-image: radial-gradient(circle 9px at 50% 0%, transparent 9px, black 9.5px), radial-gradient(circle 9px at 50% 100%, transparent 9px, black 9.5px); mask-image: radial-gradient(circle 9px at 50% 0%, transparent 9px, black 9.5px), radial-gradient(circle 9px at 50% 100%, transparent 9px, black 9.5px); -webkit-mask-composite: source-in; mask-composite: intersect;';
    }
@endphp

<div id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-price-box w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
    <div
        class="flex flex-col {{ $justify }} {{ $framed ? 'border p-4 sm:p-5 shadow-xs' : '' }} {{ $isTicket ? 'border-2 border-dashed shadow-sm' : '' }} {{ $isBanner ? 'border-l-4 shadow-sm md:flex-row md:items-center md:justify-between md:gap-6' : '' }}"
        @if($framed)
            style="{{ $framedStyle }}"
        @endif
    >
        @if($isTicket)
            <div class="flex flex-col md:flex-row md:items-center gap-4">
                <div class="flex flex-row flex-wrap items-center gap-3 {{ $rowJustify }}">
                    @if($salePrice !== '')
                        <span data-lc-el="sale-price" class="font-extrabold leading-none tracking-tight{{ $tabularClass }}" style="color: {{ $saleColor }}; font-size: {{ $saleSize }};">
                            {{ $salePrice }}
                        </span>
                    @endif
                    @if($regularPrice !== '')
                        <span data-lc-el="regular-price" class="text-lg font-medium line-through opacity-85{{ $tabularClass }}" style="color: {{ $regColor }};">
                            {{ $regularPrice }}
                        </span>
                    @endif
                    @if($discountBadge !== '')
                        <span data-lc-el="badge" class="inline-flex items-center text-xs font-bold leading-snug shadow-xs {{ $badgePillClass }}" style="background-color: {{ $badgeBg }}; color: {{ $badgeText }};">
                            {{ $discountBadge }}
                        </span>
                    @endif
                </div>
                @if($offerNote !== '')
                    <div aria-hidden="true" class="hidden md:block self-stretch border-l-2 border-dashed border-slate-300"></div>
                    <div class="md:flex-1">
                        <p data-lc-el="note" class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-medium leading-relaxed" style="border-color: {{ $cardBorder }}; background-color: #ffffff; color: #475569;">
                            <svg class="w-3.5 h-3.5 shrink-0" style="color: {{ $badgeBg }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h14v11H1zM15 11h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z" /></svg>
                            <span>{{ $offerNote }}</span>
                        </p>
                    </div>
                @endif
            </div>
        @elseif($isBanner)
            <div class="{{ $align === 'center' ? 'text-center' : ($align === 'right' ? 'text-right' : '') }}">
                <div class="flex {{ $layout === 'stacked' ? 'flex-col gap-1.5' : 'flex-row flex-wrap items-center gap-3' }} {{ $rowJustify }}">
                    @if($salePrice !== '')
                        <span data-lc-el="sale-price" class="font-extrabold leading-none tracking-tight{{ $tabularClass }}" style="color: {{ $saleColor }}; font-size: {{ $saleSize }};">
                            {{ $salePrice }}
                        </span>
                    @endif
                    @if($regularPrice !== '')
                        <span data-lc-el="regular-price" class="text-lg font-medium line-through opacity-85{{ $tabularClass }}" style="color: {{ $regColor }};">
                            {{ $regularPrice }}
                        </span>
                    @endif
                    @if($discountBadge !== '')
                        <span data-lc-el="badge" class="inline-flex items-center text-xs font-bold leading-snug shadow-xs {{ $badgePillClass }}" style="background-color: {{ $badgeBg }}; color: {{ $badgeText }};">
                            {{ $discountBadge }}
                        </span>
                    @endif
                </div>
            </div>
            @if($offerNote !== '')
                <div class="mt-2 md:mt-0 shrink-0">
                    <p data-lc-el="note" class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-medium leading-relaxed" style="border-color: {{ $cardBorder }}; background-color: #ffffff; color: #475569;">
                        <svg class="w-3.5 h-3.5 shrink-0" style="color: {{ $badgeBg }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h14v11H1zM15 11h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z" /></svg>
                        <span>{{ $offerNote }}</span>
                    </p>
                </div>
            @endif
        @else
            <div class="flex {{ $layout === 'stacked' ? 'flex-col gap-1.5' : 'flex-row flex-wrap items-center gap-3' }} {{ $rowJustify }}">
                @if($salePrice !== '')
                    <span data-lc-el="sale-price" class="font-extrabold leading-none tracking-tight{{ $tabularClass }}" style="color: {{ $saleColor }}; font-size: {{ $saleSize }};">
                        {{ $salePrice }}
                    </span>
                @endif
                @if($regularPrice !== '')
                    <span data-lc-el="regular-price" class="text-lg font-medium line-through opacity-85{{ $tabularClass }}" style="color: {{ $regColor }};">
                        {{ $regularPrice }}
                    </span>
                @endif
                @if($discountBadge !== '')
                    <span data-lc-el="badge" class="inline-flex items-center text-xs font-bold leading-snug shadow-xs {{ $badgePillClass }}" style="background-color: {{ $badgeBg }}; color: {{ $badgeText }};">
                        {{ $discountBadge }}
                    </span>
                @endif
            </div>
            @if($offerNote !== '')
                @if($designVariant !== '')
                    <p data-lc-el="note" class="mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-medium leading-relaxed" style="border-color: {{ $cardBorder }}; background-color: #ffffff; color: #475569;">
                        <svg class="w-3.5 h-3.5 shrink-0" style="color: {{ $badgeBg }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h14v11H1zM15 11h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z" /></svg>
                        <span>{{ $offerNote }}</span>
                    </p>
                @else
                    <p data-lc-el="note" class="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {{ $offerNote }}
                    </p>
                @endif
            @endif
        @endif
    </div>
</div>
