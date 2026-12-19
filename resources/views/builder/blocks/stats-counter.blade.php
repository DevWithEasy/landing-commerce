@php
    $layout = in_array($props['layout'] ?? '', ['cards', 'strip', 'minimal'], true) ? $props['layout'] : 'cards';
    $columns = (int) ($props['columns'] ?? 3);
    $gridColsClass = match ($columns) {
        2 => 'grid-cols-1 sm:grid-cols-2',
        4 => 'grid-cols-2 lg:grid-cols-4',
        default => 'grid-cols-1 sm:grid-cols-3',
    };
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['\"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $accentColor = $cleanCss($props['accentColor'] ?? null, 'var(--lc-primary, #16a34a)');
    $cardBgColor = $cleanCss($props['cardBgColor'] ?? null, '#ffffff');
    $cardBorderColor = $cleanCss($props['cardBorderColor'] ?? null, '#e2e8f0');
    $labelColor = $cleanCss($props['labelColor'] ?? null, '#0f172a');
    $sublabelColor = $cleanCss($props['sublabelColor'] ?? null, '#64748b');
    $stats = is_array($props['stats'] ?? null) ? $props['stats'] : [];

    // Phase 4 surface contrast presets (absence keeps the classic look).
    $surfaceBg = match (trim((string) ($props['surfaceStyle'] ?? ''))) {
        'light' => '#ffffff',
        'soft' => '#f8fafc',
        'tinted' => 'color-mix(in srgb, '.$accentColor.' 7%, #ffffff)',
        'dark' => '#0f172a',
        default => null,
    };
    if ($surfaceBg !== null && empty($styles['backgroundColor'] ?? null)) {
        if (str_starts_with($styleAttribute, 'style="')) {
            $styleAttribute = 'style="background-color: '.e($surfaceBg).'; '.substr($styleAttribute, 7);
        } elseif (trim($styleAttribute) === '') {
            $styleAttribute = 'style="background-color: '.e($surfaceBg).';"';
        }
    }

    $statIconSvg = static function ($icon, string $accent) {
        $paths = match ($icon) {
            'users' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6-4a3 4 0 11-3-3"/>',
            'truck' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M1 8h14v11H1zM15 11h4l3 3v5h-7zM5.5 21a2 2 0 100-4 2 2 0 000 4zM18.5 21a2 2 0 100-4 2 2 0 000 4z"/>',
            'shield-check' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4zm-2 10l2 2 4-4"/>',
            'star' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6L2.5 9l6.6-.8L12 2z"/>',
            'map-pin' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
            'package' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/>',
            'heart' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.8 5.6a5.5 5.5 0 00-7.8 0L12 6.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 22l7.8-7.6 1-1a5.5 5.5 0 000-7.8z"/>',
            'award' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2a5 5 0 100 10 5 5 0 000-10zm-3 12l-2 9 5-3 5 3-2-9"/>',
            default => null,
        };

        return $paths === null ? null : '<svg class="w-4 h-4" style="color: '.e($accent).';" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">'.$paths.'</svg>';
    };
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-10">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        @if(!empty($props['title']))
            <h2 data-lc-el="title" style="color: {{ e($labelColor) }};" class="text-center text-2xl sm:text-3xl font-extrabold tracking-tight mb-8">
                {{ $props['title'] }}
            </h2>
        @endif

        @if($layout === 'strip')
            <div data-lc-el="card" style="background-color: {{ e($cardBgColor) }}; border-color: {{ e($cardBorderColor) }};" class="rounded-2xl border shadow-xs grid {{ $gridColsClass }} divide-y sm:divide-y-0 sm:divide-x">
                @foreach($stats as $stat)
                    <div style="border-color: {{ e($cardBorderColor) }};" class="px-6 py-6 text-center flex flex-col items-center justify-center">
                        @if(!empty($stat['showAccentBar']))
                            <span aria-hidden="true" class="mb-3 h-1 w-12 rounded-full" style="background-color: {{ e($accentColor) }};"></span>
                        @endif
                        @if(!empty($stat['icon']) && $stat['icon'] !== 'none')
                            <span class="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 ring-1 ring-primary-200/60">
                                {!! $statIconSvg($stat['icon'], $accentColor) !!}
                            </span>
                        @endif
                        <span data-lc-el="value" style="color: {{ e($accentColor) }};" class="text-4xl sm:text-5xl font-black tracking-tight leading-none tabular-nums">
                            {{ $stat['value'] ?? '' }}
                        </span>
                        <span data-lc-el="label" style="color: {{ e($labelColor) }};" class="mt-2 text-sm sm:text-base font-bold">
                            {{ $stat['label'] ?? '' }}
                        </span>
                        @if(!empty($stat['sublabel']))
                            <span style="color: {{ e($sublabelColor) }};" class="mt-0.5 text-xs">
                                {{ $stat['sublabel'] }}
                            </span>
                        @endif
                    </div>
                @endforeach
            </div>
        @else
            <div class="grid gap-5 {{ $gridColsClass }}">
                @foreach($stats as $stat)
                    <div
                        data-lc-el="card"
                        @if($layout !== 'minimal') style="background-color: {{ e($cardBgColor) }}; border-color: {{ e($cardBorderColor) }};" @endif
                        class="{{ $layout === 'minimal' ? 'px-4 py-4 text-center flex flex-col items-center justify-center' : 'rounded-2xl border p-6 shadow-xs text-center flex flex-col items-center justify-center' }}"
                    >
                        @if(!empty($stat['showAccentBar']))
                            <span aria-hidden="true" class="mb-3 h-1 w-12 rounded-full" style="background-color: {{ e($accentColor) }};"></span>
                        @endif
                        @if(!empty($stat['icon']) && $stat['icon'] !== 'none')
                            <span class="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 ring-1 ring-primary-200/60">
                                {!! $statIconSvg($stat['icon'], $accentColor) !!}
                            </span>
                        @endif
                        <span data-lc-el="value" style="color: {{ e($accentColor) }};" class="text-4xl sm:text-5xl font-black tracking-tight leading-none tabular-nums">
                            {{ $stat['value'] ?? '' }}
                        </span>
                        <span data-lc-el="label" style="color: {{ e($labelColor) }};" class="mt-2 text-sm sm:text-base font-bold">
                            {{ $stat['label'] ?? '' }}
                        </span>
                        @if(!empty($stat['sublabel']))
                            <span style="color: {{ e($sublabelColor) }};" class="mt-1 text-xs leading-relaxed">
                                {{ $stat['sublabel'] }}
                            </span>
                        @endif
                    </div>
                @endforeach
            </div>
        @endif
    </div>
</section>
