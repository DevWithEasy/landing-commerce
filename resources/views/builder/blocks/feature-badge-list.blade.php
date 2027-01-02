@php
    $items = is_array($props['items'] ?? null) ? $props['items'] : [];
    $layout = in_array($props['layout'] ?? 'vertical', ['vertical', 'horizontal', 'grid-2'], true) ? $props['layout'] : 'vertical';
    $iconType = in_array($props['iconType'] ?? 'check', ['check', 'shield', 'truck', 'star', 'sparkles'], true) ? $props['iconType'] : 'check';
    $pillStyle = in_array($props['pillStyle'] ?? 'none', ['none', 'soft', 'bordered'], true) ? $props['pillStyle'] : 'none';

    $safeColor = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^#[0-9a-fA-F]{3,8}$/', trim($val)) ? trim($val) : $fallback;
    $safeSize = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^\d+(?:\.\d+)?(?:px|rem|em)$/', trim($val)) ? trim($val) : $fallback;

    $iconColor = $safeColor($props['iconColor'] ?? null, 'var(--lc-primary, #16a34a)');
    $textColor = $safeColor($props['textColor'] ?? null, '#1e293b');
    $pillBg = $safeColor($props['pillBgColor'] ?? null, 'var(--lc-primary-soft, #f0fdf4)');
    $fontSize = $safeSize($props['fontSize'] ?? null, '15px');
    $gap = $safeSize($props['gap'] ?? null, '10px');

    $listClass = match ($layout) {
        'horizontal' => 'flex flex-row flex-wrap items-center',
        'grid-2' => 'grid grid-cols-1 sm:grid-cols-2',
        default => 'flex flex-col',
    };

    $iconSymbol = match ($iconType) {
        'shield' => '🛡',
        'truck' => '🚚',
        'star' => '★',
        'sparkles' => '✦',
        default => '✓',
    };
@endphp

<div id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-feature-badges relative isolate overflow-hidden w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
    <ul class="list-none p-0 m-0 {{ $listClass }}" style="gap: {{ $gap }};">
        @foreach($items as $item)
            @php $text = trim((string) ($item['text'] ?? '')); @endphp
            @if($text !== '')
                <li
                    data-lc-el="item"
                    class="inline-flex items-center gap-2 {{ $pillStyle === 'soft' ? 'px-3 py-1.5 rounded-full' : ($pillStyle === 'bordered' ? 'px-3 py-1.5 rounded-xl border border-slate-200' : '') }}"
                    style="color: {{ $textColor }}; font-size: {{ $fontSize }}; {{ $pillStyle !== 'none' ? 'background-color: '.$pillBg.';' : '' }}"
                >
                    <span class="font-bold shrink-0 leading-none" style="color: {{ $iconColor }};" aria-hidden="true">{{ $iconSymbol }}</span>
                    <span class="font-medium leading-snug">{{ $text }}</span>
                </li>
            @endif
        @endforeach
    </ul>
</div>
