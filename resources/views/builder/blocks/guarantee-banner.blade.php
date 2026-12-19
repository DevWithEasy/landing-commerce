@php
    $layout = in_array($props['layout'] ?? '', ['card', 'banner', 'trust-strip'], true)
        ? $props['layout']
        : 'card';
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $accentColor = $cleanCss($props['accentColor'] ?? null, 'var(--lc-primary, #059669)');
    $bgColor = $cleanCss($props['bgColor'] ?? null, 'var(--lc-primary-soft, #ecfdf5)');
    $borderColor = $cleanCss($props['borderColor'] ?? null, 'color-mix(in srgb, ' . $accentColor . ' 26%, #ffffff)');
    $titleColor = $cleanCss($props['titleColor'] ?? null, 'color-mix(in srgb, ' . $accentColor . ' 35%, #0f172a)');
    $textColor = $cleanCss($props['textColor'] ?? null, 'color-mix(in srgb, ' . $accentColor . ' 65%, #0f172a)');
    $sealText = trim((string) ($props['sealText'] ?? ''));
    $headline = (string) ($props['headline'] ?? '১০০% অরিজিনাল প্রোডাক্ট ও সহজ রিপ্লেসমেন্ট গ্যারান্টি');
    $description = trim((string) ($props['description'] ?? ''));
    $highlights = is_array($props['highlights'] ?? null) ? $props['highlights'] : [];

    $icon = (string) ($props['icon'] ?? 'shield');
    $iconPath = match ($icon) {
        'award' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />',
        'check' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />',
        'refresh' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />',
        'truck' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" />',
        default => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />',
    };
@endphp

@if($layout === 'trust-strip')
<section {!! $styleAttribute !!} style="background-color: {{ e($bgColor) }}; border-color: {{ e($borderColor) }};" class="lc-block-root w-full py-5 border-y">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            @if($sealText !== '')
                <div data-lc-el="seal" style="background-color: {{ e($accentColor) }}; color: #ffffff;" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shadow-xs">
                    <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">{!! $iconPath !!}</svg>
                    <span>{{ $sealText }}</span>
                </div>
            @endif
            @foreach($highlights as $item)
                <div data-lc-el="highlight" style="color: {{ e($titleColor) }};" class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                    <svg class="w-4 h-4 shrink-0" style="color: {{ e($accentColor) }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>{{ $item['text'] ?? '' }}</span>
                </div>
            @endforeach
        </div>
    </div>
</section>
@else
@php $isBanner = $layout === 'banner'; @endphp
<section {!! $styleAttribute !!} class="lc-block-root w-full py-8">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
            data-lc-el="card"
            style="background-color: {{ e($bgColor) }}; background-image: radial-gradient(120% 140% at 85% 10%, color-mix(in srgb, {{ e($accentColor) }} 8%, {{ e($bgColor) }}), {{ e($bgColor) }}); border-color: {{ e($borderColor) }}; {{ $isBanner ? 'border-left-color: ' . e($accentColor) . ';' : '' }}"
            class="rounded-2xl border p-6 sm:p-8 shadow-sm {{ $isBanner ? 'border-l-4' : 'border-2' }}"
        >
            <div class="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
                <div class="flex flex-col items-center shrink-0">
                    <div data-lc-el="seal" style="background-color: {{ e($accentColor) }}; color: #ffffff; outline: 1.5px solid color-mix(in srgb, {{ e($accentColor) }} 45%, transparent); outline-offset: 3px;" class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center shadow-lg ring-4 ring-white/60">
                        <svg class="w-9 h-9 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">{!! $iconPath !!}</svg>
                    </div>
                    @if($sealText !== '')
                        <span style="color: {{ e($accentColor) }}; background-color: #ffffff; border-color: {{ e($borderColor) }};" class="-mt-2.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                            {{ $sealText }}
                        </span>
                    @endif
                </div>

                <div class="flex-1 min-w-0">
                    <h3 data-lc-el="title" style="color: {{ e($titleColor) }};" class="text-xl sm:text-2xl font-extrabold leading-snug tracking-tight">
                        {{ $headline }}
                    </h3>

                    @if($description !== '')
                        <p data-lc-el="description" style="color: {{ e($textColor) }};" class="mt-2 text-sm sm:text-base leading-relaxed">
                            {{ $description }}
                        </p>
                    @endif

                    @if(count($highlights) > 0)
                        <div aria-hidden="true" class="mt-4 border-t border-dashed" style="border-color: {{ e($borderColor) }};"></div>
                        <div class="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2">
                            @foreach($highlights as $item)
                                <span data-lc-el="highlight" style="background-color: #ffffff; border-color: {{ e($borderColor) }}; color: {{ e($titleColor) }};" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold shadow-2xs">
                                    <svg class="w-3.5 h-3.5 shrink-0" style="color: {{ e($accentColor) }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    <span>{{ $item['text'] ?? '' }}</span>
                                </span>
                            @endforeach
                        </div>
                    @endif
                </div>
            </div>
        </div>
    </div>
</section>
@endif
