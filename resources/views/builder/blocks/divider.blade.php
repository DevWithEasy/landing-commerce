@php
    $lineStyle = in_array($props['lineStyle'] ?? '', ['solid', 'dashed', 'dotted', 'gradient', 'none'], true)
        ? $props['lineStyle']
        : 'solid';
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $color = $cleanCss($props['color'] ?? null, '#e2e8f0');
    $thickness = min(8, max(1, (int) ($props['thickness'] ?? 1)));
    $widthPercent = min(100, max(10, (int) ($props['widthPercent'] ?? 100)));
    $spacingY = min(120, max(4, (int) ($props['spacingY'] ?? 24)));
    $mobileSpacingY = min(80, max(4, (int) ($props['mobileSpacingY'] ?? 16)));
    $align = in_array($props['align'] ?? '', ['left', 'center', 'right'], true) ? $props['align'] : 'center';
    $label = trim((string) ($props['label'] ?? ''));
    $labelColor = $cleanCss($props['labelColor'] ?? null, '#64748b');

    $justifyClass = match ($align) {
        'left' => 'justify-start',
        'right' => 'justify-end',
        default => 'justify-center',
    };

    $lineHtml = $lineStyle === 'gradient'
        ? '<div data-lc-el="line" style="height: ' . $thickness . 'px; background-image: linear-gradient(90deg, transparent, ' . e($color) . ', transparent);" class="flex-1 w-full rounded-full"></div>'
        : '<div data-lc-el="line" style="border-top: ' . $thickness . 'px ' . e($lineStyle) . ' ' . e($color) . ';" class="flex-1 w-full"></div>';
@endphp

<div
    {!! $styleAttribute !!}
    style="padding-top: {{ $spacingY }}px; padding-bottom: {{ $spacingY }}px;"
    data-mobile-spacing="{{ $mobileSpacingY }}"
    class="lc-block-root w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0"
>
    @if($lineStyle !== 'none')
        <div class="w-full flex items-center {{ $justifyClass }}">
            <div style="width: {{ $widthPercent }}%;" class="flex items-center gap-3">
                {!! $lineHtml !!}
                @if($label !== '')
                    <span data-lc-el="label" style="color: {{ e($labelColor) }};" class="text-xs font-semibold uppercase tracking-wider shrink-0 px-1">
                        {{ $label }}
                    </span>
                    {!! $lineHtml !!}
                @endif
            </div>
        </div>
    @endif
</div>
