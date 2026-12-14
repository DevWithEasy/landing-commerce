@php
    $placement = $props['placement'] ?? 'bottom';
    $isTop = $placement === 'top';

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

    $buttonTarget = $sanitizeHref($props['buttonTarget'] ?? '#cod-checkout', '#cod-checkout');
    $priceText = trim((string) ($props['priceText'] ?? ''));
    $oldPriceText = trim((string) ($props['oldPriceText'] ?? ''));
    $discountBadge = trim((string) ($props['discountBadge'] ?? ''));
    $secondaryType = in_array($props['secondaryActionType'] ?? '', ['call', 'whatsapp'], true)
        ? $props['secondaryActionType']
        : 'none';
    $secondaryLabel = trim((string) ($props['secondaryActionLabel'] ?? ''));
    $secondaryTarget = $sanitizeHref($props['secondaryActionTarget'] ?? '#', '#');

    $buttonBg = $styles['buttonBgColor'] ?? null;
    $buttonTextColor = $styles['buttonTextColor'] ?? null;
    $buttonPulse = !empty($styles['buttonPulseAnimation']);
    $btnCustomStyle = '';
    if ($buttonBg) $btnCustomStyle .= 'background-color: ' . e($buttonBg) . ';';
    if ($buttonTextColor) $btnCustomStyle .= 'color: ' . e($buttonTextColor) . ';';
@endphp

<div {!! $styleAttribute !!} class="lc-block-root fixed {{ $isTop ? 'top-0' : 'bottom-0' }} left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md text-white py-2.5 sm:py-3 px-3 sm:px-4 border-{{ $isTop ? 'b' : 't' }} border-slate-700 shadow-2xl transition-all">
    <div class="max-w-6xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4">
        <div class="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            @if($priceText !== '')
                <div data-lc-el="price" class="inline-flex items-baseline gap-1.5 shrink-0">
                    <span class="text-base sm:text-lg font-extrabold text-emerald-400 leading-none">{{ $priceText }}</span>
                    @if($oldPriceText !== '')
                        <span class="text-xs text-slate-400 line-through">{{ $oldPriceText }}</span>
                    @endif
                    @if($discountBadge !== '')
                        <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">{{ $discountBadge }}</span>
                    @endif
                </div>
            @endif

            <div class="flex items-center space-x-2 min-w-0">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0 hidden sm:inline-block"></span>
                <span data-lc-el="message" class="text-xs sm:text-sm font-semibold text-slate-100 line-clamp-2 sm:truncate">
                    {{ $props['message'] ?? 'Special Offer: Free Delivery across Bangladesh today!' }}
                </span>
            </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
            @if($secondaryType !== 'none')
                <a
                    href="{{ e($secondaryTarget) }}"
                    @if($secondaryType === 'whatsapp') target="_blank" rel="noopener noreferrer" @endif
                    data-lc-el="secondary-button"
                    aria-label="{{ e($secondaryLabel !== '' ? $secondaryLabel : ($secondaryType === 'whatsapp' ? 'WhatsApp' : 'Call')) }}"
                    class="inline-flex items-center justify-center px-3 py-2.5 rounded-lg font-bold text-xs sm:text-sm transition {{ $secondaryType === 'whatsapp' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30' : 'bg-white/10 text-white border border-white/20 hover:bg-white/20' }}"
                >
                    @if($secondaryType === 'whatsapp')
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                    @else
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                    @endif
                    @if($secondaryLabel !== '')
                        <span class="hidden sm:inline ml-1.5">{{ $secondaryLabel }}</span>
                    @endif
                </a>
            @endif

            <a href="{{ e($buttonTarget) }}" data-lc-el="button" style="{{ $btnCustomStyle }}" class="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-extrabold rounded-lg text-white bg-primary-600 hover:bg-primary-500 shadow-md shadow-primary-600/40 transition {{ $buttonPulse ? 'animate-pulse' : '' }}">
                <span>{{ $props['buttonText'] ?? 'Order Now' }}</span>
                <svg class="w-4 h-4 ml-1.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
            </a>
        </div>
    </div>
</div>
