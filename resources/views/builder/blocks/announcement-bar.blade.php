@php
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $bgColor = $cleanCss($props['backgroundColor'] ?? null, '#0f172a');
    $textColor = $cleanCss($props['textColor'] ?? null, '#ffffff');
    $badgeBg = $cleanCss($props['badgeBgColor'] ?? null, 'var(--lc-primary, #16a34a)');
    $badgeTextColor = $cleanCss($props['badgeTextColor'] ?? null, '#ffffff');
    $fontSize = $cleanCss($props['fontSize'] ?? null, '13px');

    $badgeText = trim((string) ($props['badgeText'] ?? ''));
    $message = (string) ($props['message'] ?? 'সারাদেশে ফ্রি ডেলিভারি • হাতে পেয়ে চেক করে মূল্য পরিশোধ করুন!');
    $linkText = trim((string) ($props['linkText'] ?? ''));
    $rawLinkUrl = (string) ($props['linkUrl'] ?? '#cod-checkout');
    $linkUrl = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawLinkUrl) ?: '#cod-checkout';

    $align = in_array($props['align'] ?? '', ['left', 'center', 'right'], true) ? $props['align'] : 'center';
    $alignClass = match ($align) {
        'left' => 'justify-start text-left',
        'right' => 'justify-end text-right',
        default => 'justify-center text-center',
    };

    $icon = (string) ($props['icon'] ?? 'sparkles');
    $iconSvg = match ($icon) {
        'sparkles' => '<svg class="w-5 h-5 shrink-0 opacity-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>',
        'truck' => '<svg class="w-5 h-5 shrink-0 opacity-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" /></svg>',
        'flame' => '<svg class="w-5 h-5 shrink-0 opacity-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /></svg>',
        'tag' => '<svg class="w-5 h-5 shrink-0 opacity-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>',
        'gift' => '<svg class="w-5 h-5 shrink-0 opacity-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>',
        default => '',
    };
    $baseStyle = 'background-color: ' . e($bgColor) . '; color: ' . e($textColor) . ';';
    $mergedStyleAttribute = $styleAttribute !== ''
        ? preg_replace('/^style="/', 'style="' . $baseStyle . ' ', $styleAttribute, 1)
        : 'style="' . $baseStyle . '"';
@endphp

<div {!! $mergedStyleAttribute !!} class="lc-block-root lc-ann-shine w-full py-2.5 px-4 transition-colors">
    <div class="max-w-7xl mx-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 {{ $alignClass }}" style="font-size: {{ e($fontSize) }};">
        @if($badgeText !== '')
            <span data-lc-el="badge" style="background-color: {{ e($badgeBg) }}; color: {{ e($badgeTextColor) }};" class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider shrink-0">
                {{ $badgeText }}
            </span>
        @endif

        <span data-lc-el="message" class="inline-flex items-center gap-1.5 font-semibold leading-snug">
            @if($iconSvg !== '')
                {!! $iconSvg !!}
            @endif
            <span>{{ $message }}</span>
        </span>

        @if($linkText !== '')
            <a href="{{ $linkUrl }}" data-lc-el="link" class="inline-flex items-center gap-1 font-bold underline decoration-2 underline-offset-4 opacity-95 hover:opacity-100 shrink-0">
                <span>{{ $linkText }}</span>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </a>
        @endif
    </div>
</div>
