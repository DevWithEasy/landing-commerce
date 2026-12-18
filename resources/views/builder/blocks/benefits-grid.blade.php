@php
    $columns = (int) ($props['columns'] ?? 3);
    $gridColsClass = match ($columns) {
        2 => 'sm:grid-cols-2',
        4 => 'sm:grid-cols-2 lg:grid-cols-4',
        default => 'sm:grid-cols-2 lg:grid-cols-3',
    };
    $layout = in_array($props['layout'] ?? '', ['centered', 'icon-left', 'minimal'], true)
        ? $props['layout']
        : 'centered';
    $isIconLeft = $layout === 'icon-left';
    $isMinimal = $layout === 'minimal';
    $items = is_array($props['items'] ?? null) ? $props['items'] : [];

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isBentoSoft = $designVariant === 'bento-soft';
    $isAccentTop = $designVariant === 'accent-top';
    $isGlass = $designVariant === 'glass';

    $cleanCss = static fn (?string $v): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v));
    $sectionTitleColor = $cleanCss($props['sectionTitleColor'] ?? '');
    $cardBgColor = $cleanCss($props['cardBgColor'] ?? '#ffffff') ?: '#ffffff';
    $cardBorderColor = $cleanCss($props['cardBorderColor'] ?? '#f1f5f9') ?: '#f1f5f9';
    $iconBgColor = $cleanCss($props['iconBgColor'] ?? '');
    $iconColor = $cleanCss($props['iconColor'] ?? '');
    $titleColor = $cleanCss($props['titleColor'] ?? '');
    $textColor = $cleanCss($props['textColor'] ?? '');

    $cardStyle = $isMinimal
        ? ''
        : 'background-color: ' . e($isGlass ? 'rgba(255, 255, 255, 0.7)' : $cardBgColor) . '; border-color: ' . e($isGlass ? 'rgba(255, 255, 255, 0.4)' : $cardBorderColor) . ';' . ($isAccentTop ? ' border-top: 3px solid var(--lc-primary, #16a34a);' : '');
    $iconStyle = '';
    if ($iconBgColor !== '') $iconStyle .= 'background-color: ' . e($iconBgColor) . '; ';
    if ($iconColor !== '') $iconStyle .= 'color: ' . e($iconColor) . '; ';

    $iconPaths = [
        'ShieldCheck' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />',
        'Truck' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />',
        'RotateCcw' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />',
        'Award' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />',
        'Clock' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />',
        'ThumbsUp' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />',
        'HeartHandshake' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />',
        'CheckCircle2' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />',
        'Zap' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />',
        'Star' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />',
        'Lock' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />',
        'Headphones' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 18v-6a9 9 0 0118 0v6M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />',
        'Package' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />',
        'Leaf' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />',
        'Flame' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />',
        'Sparkles' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />',
    ];
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-12">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        @if(!empty($props['title']))
            <div class="text-center max-w-3xl mx-auto mb-10">
                <h2 data-lc-el="title" @if($sectionTitleColor !== '') style="color: {{ e($sectionTitleColor) }};" @endif class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    {{ $props['title'] }}
                </h2>
            </div>
        @endif

        <div class="grid grid-cols-1 {{ $gridColsClass }} gap-6">
            @foreach($items as $item)
                @php
                    $iconName = (string) ($item['icon'] ?? 'Sparkles');
                    $svgPath = $iconPaths[$iconName] ?? $iconPaths['Sparkles'];
                @endphp
                <div
                    data-lc-el="card"
                    @if($cardStyle !== '') style="{{ $cardStyle }}" @endif
                    class="{{ $isMinimal ? 'p-4 flex flex-col items-center text-center' : ($isIconLeft ? 'rounded-2xl p-5 border shadow-sm transition flex items-start gap-4 text-left' : 'rounded-2xl p-6 border shadow-sm transition flex flex-col items-center text-center') }} {{ !$isMinimal && ($isGlass || $isBentoSoft) ? 'hover:-translate-y-1 duration-200 hover:shadow-lg' : (!$isMinimal ? 'hover:shadow-md' : '') }} {{ $isGlass ? 'bg-white/70 backdrop-blur-md border-white/40' : '' }}"
                >
                    <div
                        data-lc-el="icon"
                        @if($iconStyle !== '') style="{{ $iconStyle }}" @endif
                        class="{{ $isIconLeft ? 'p-3 shrink-0' : 'p-3.5 mb-4' }} {{ $isBentoSoft || $isGlass ? 'rounded-full ring-1' : 'rounded-2xl' }} flex items-center justify-center {{ $iconBgColor === '' ? ($isGlass ? 'bg-white/70 ring-white/60' : ($isBentoSoft ? 'bg-primary-50 ring-primary-200/60' : 'bg-primary-50')) : '' }} {{ $iconColor === '' ? 'text-primary-600' : '' }}"
                    >
                        <svg class="{{ $isIconLeft ? 'w-6 h-6' : 'w-8 h-8' }}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {!! $svgPath !!}
                        </svg>
                    </div>

                    <div class="min-w-0 flex-1">
                        <h3 data-lc-el="card-title" @if($titleColor !== '') style="color: {{ e($titleColor) }};" @endif class="text-lg font-bold text-slate-900 mb-1.5">
                            {{ $item['title'] ?? '' }}
                        </h3>

                        <p data-lc-el="card-text" @if($textColor !== '') style="color: {{ e($textColor) }};" @endif class="text-slate-600 text-sm leading-relaxed">
                            {{ $item['description'] ?? '' }}
                        </p>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>
