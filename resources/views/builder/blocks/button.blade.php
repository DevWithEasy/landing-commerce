@php
    $rawTarget = trim((string) ($props['target'] ?? ''));
    $target = \App\Modules\PageBuilder\Services\CtaLinks::target($rawTarget !== '' ? $rawTarget : '#cod-checkout');
    $linkedProductId = (int) ($props['productId'] ?? 0);

    $text = (string) ($props['text'] ?? 'Order Now');
    $subText = trim((string) ($props['subText'] ?? ''));
    $size = $props['size'] ?? 'lg';
    $width = $props['width'] ?? 'auto';
    $align = in_array($props['align'] ?? '', ['left', 'center', 'right'], true) ? $props['align'] : 'center';
    $variant = in_array($props['variant'] ?? '', ['solid', 'outline', 'gradient'], true) ? $props['variant'] : 'solid';
    $icon = in_array($props['icon'] ?? '', ['none', 'arrow', 'cart', 'phone', 'whatsapp', 'sparkles'], true) ? $props['icon'] : 'none';
    $iconPosition = in_array($props['iconPosition'] ?? '', ['left', 'right'], true)
        ? $props['iconPosition']
        : ($icon === 'arrow' ? 'right' : 'left');
    $pulse = !empty($props['pulseAnimation']);

    $sizeClasses = match($size) {
        'sm' => 'px-4 py-2 text-sm',
        'md' => 'px-6 py-2.5 text-base',
        'xl' => 'px-10 py-4 text-xl font-bold',
        default => 'px-8 py-3 text-lg font-semibold',
    };

    $containerAlign = match($align) {
        'left' => 'justify-start',
        'right' => 'justify-end',
        default => 'justify-center',
    };

    $widthClass = $width === 'full' ? 'w-full' : 'inline-flex';

    $cleanCssVal = static fn (string $v): string => str_replace(['"', ';', '<', '>'], '', trim($v));
    $baseBg = $cleanCssVal((string) ($props['backgroundColor'] ?? '')) ?: 'var(--lc-primary, #16a34a)';
    $gradientEnd = $cleanCssVal((string) ($props['gradientEndColor'] ?? '')) ?: 'color-mix(in srgb, '.$baseBg.' 80%, #000000)';
    $rawTextColor = $cleanCssVal((string) ($props['textColor'] ?? '#ffffff')) ?: '#ffffff';
    $effectiveTextColor = ($variant === 'outline' && strtolower($rawTextColor) === '#ffffff') ? $baseBg : $rawTextColor;
    $borderRadius = $cleanCssVal((string) ($props['borderRadius'] ?? '12px')) ?: '12px';

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isPillGlow = $designVariant === 'pill-glow';
    $isSoftGlass = $designVariant === 'soft-glass';
    $hasSheen = $isPillGlow || $isSoftGlass;

    if ($isPillGlow) {
        $borderRadius = ($borderRadius === '' || $borderRadius === '12px') ? '9999px' : $borderRadius;
    } elseif ($isSoftGlass) {
        $borderRadius = ($borderRadius === '' || $borderRadius === '12px') ? '16px' : $borderRadius;
    }

    $btnStyle = '';
    if ($variant === 'solid') {
        $btnStyle .= 'background-color: ' . e($baseBg) . '; ';
    } elseif ($variant === 'gradient') {
        $btnStyle .= 'background-image: linear-gradient(135deg, ' . e($baseBg) . ', ' . e($gradientEnd) . '); ';
    } else {
        $btnStyle .= 'background-color: transparent; border: 2px solid ' . e($baseBg) . '; ';
    }
    $btnStyle .= 'color: ' . e($effectiveTextColor) . '; ';
    $btnStyle .= 'border-radius: ' . e($borderRadius) . '; ';
    if ($isPillGlow) {
        $btnStyle .= 'box-shadow: 0 0 22px color-mix(in srgb, ' . e($baseBg) . ' 45%, transparent); ';
    } elseif ($isSoftGlass) {
        $btnStyle .= 'box-shadow: 0 8px 24px -10px rgba(2, 6, 23, 0.35); border: 1px solid rgba(255, 255, 255, 0.28); ';
    }

    $iconSvg = match($icon) {
        'arrow' => '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>',
        'cart' => '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>',
        'phone' => '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>',
        'whatsapp' => '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>',
        'sparkles' => '<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>',
        default => '',
    };
@endphp

<div id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-button-wrapper flex {{ $containerAlign }} my-2 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
    <a @if($target !== '') href="{{ $target }}" @else aria-disabled="true" @endif data-lc-el="button"@if($target !== '' && $linkedProductId > 0) data-lc-order-product-id="{{ $linkedProductId }}"@endif style="{{ $btnStyle }}" class="lc-button {{ $sizeClasses }} {{ $widthClass }} items-center justify-center text-center font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-98 {{ $hasSheen ? 'group relative overflow-hidden' : '' }} {{ $pulse ? 'animate-pulse' : '' }}">
        @if($hasSheen)
            <span aria-hidden="true" class="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"></span>
        @endif
        <span class="inline-flex flex-col items-center justify-center leading-tight">
            <span class="inline-flex items-center justify-center gap-2">
                @if($iconSvg !== '' && $iconPosition === 'left')
                    {!! $iconSvg !!}
                @endif
                <span>{{ $text }}</span>
                @if($iconSvg !== '' && $iconPosition === 'right')
                    {!! $iconSvg !!}
                @endif
            </span>
            @if($subText !== '')
                <span class="mt-0.5 text-[11px] font-medium opacity-90">{{ $subText }}</span>
            @endif
        </span>
    </a>
</div>
