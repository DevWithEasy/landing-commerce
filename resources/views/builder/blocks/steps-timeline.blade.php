@php
    $layout = in_array($props['layout'] ?? '', ['horizontal', 'vertical', 'cards'], true)
        ? $props['layout']
        : 'horizontal';
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $accentColor = $cleanCss($props['accentColor'] ?? null, 'var(--lc-primary, #16a34a)');
    $cardBgColor = $cleanCss($props['cardBgColor'] ?? null, '#ffffff');
    $cardBorderColor = $cleanCss($props['cardBorderColor'] ?? null, '#e2e8f0');
    $titleColor = $cleanCss($props['titleColor'] ?? null, '#0f172a');
    $textColor = $cleanCss($props['textColor'] ?? null, '#475569');
    $steps = is_array($props['steps'] ?? null) ? $props['steps'] : [];

    $count = count($steps);
    $gridColsClass = $count <= 2
        ? 'sm:grid-cols-2'
        : ($count === 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4');
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-12">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        @if(!empty($props['title']) || !empty($props['subtitle']))
            <div class="text-center max-w-2xl mx-auto mb-10">
                @if(!empty($props['title']))
                    <h2 data-lc-el="title" style="color: {{ e($titleColor) }};" class="text-2xl sm:text-3xl font-extrabold tracking-tight">
                        {{ $props['title'] }}
                    </h2>
                @endif
                @if(!empty($props['subtitle']))
                    <p data-lc-el="subtitle" style="color: {{ e($textColor) }};" class="mt-2.5 text-sm sm:text-base leading-relaxed">
                        {{ $props['subtitle'] }}
                    </p>
                @endif
            </div>
        @endif

        @if($layout === 'vertical')
            <div class="max-w-3xl mx-auto relative">
                <div aria-hidden="true" style="background-image: linear-gradient(180deg, {{ e($accentColor) }}44, {{ e($cardBorderColor) }});" class="absolute left-5 top-5 bottom-5 w-0.5 rounded-full"></div>
                <div class="space-y-5">
                    @foreach($steps as $index => $step)
                        <div class="relative flex items-start gap-4">
                            <div data-lc-el="step-number" style="background-color: {{ e($accentColor) }}; color: #ffffff;" class="relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm shadow-md shrink-0">
                                {{ $index + 1 }}
                            </div>
                            <div data-lc-el="card" style="background-color: {{ e($cardBgColor) }}; border-color: {{ e($cardBorderColor) }};" class="relative flex-1 rounded-2xl border p-5 shadow-xs overflow-hidden">
                                        <span aria-hidden="true" class="pointer-events-none absolute top-1.5 right-3 text-4xl font-black leading-none select-none" style="color: {{ e($accentColor) }}; opacity: 0.07;">{{ str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT) }}</span>
                                @if(!empty($step['badge']))
                                    <span style="color: {{ e($accentColor) }}; background-color: color-mix(in srgb, {{ e($accentColor) }} 12%, transparent);" class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2">
                                        {{ $step['badge'] }}
                                    </span>
                                @endif
                                <h3 style="color: {{ e($titleColor) }};" class="text-base font-bold leading-snug">
                                    {{ $step['title'] ?? '' }}
                                </h3>
                                @if(!empty($step['description']))
                                    <p style="color: {{ e($textColor) }};" class="mt-1.5 text-sm leading-relaxed">
                                        {{ $step['description'] }}
                                    </p>
                                @endif
                            </div>
                        </div>
                    @endforeach
                </div>
            </div>
        @elseif($layout === 'cards')
            <div class="grid grid-cols-1 {{ $gridColsClass }} gap-5">
                @foreach($steps as $index => $step)
                    <div data-lc-el="card" style="background-color: {{ e($cardBgColor) }}; border-color: {{ e($cardBorderColor) }}; border-top-color: {{ e($accentColor) }};" class="relative overflow-hidden rounded-2xl border border-t-4 p-6 shadow-sm flex flex-col">
                                <span aria-hidden="true" class="pointer-events-none absolute top-2 right-3 text-5xl font-black leading-none select-none" style="color: {{ e($accentColor) }}; opacity: 0.07;">{{ str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT) }}</span>
                        <div class="flex items-center justify-between gap-2 mb-3">
                            <span data-lc-el="step-number" style="color: {{ e($accentColor) }}; background-color: color-mix(in srgb, {{ e($accentColor) }} 12%, transparent);" class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold">
                                {{ !empty($step['badge']) ? $step['badge'] : 'Step ' . sprintf('%02d', $index + 1) }}
                            </span>
                            <span style="color: {{ e($accentColor) }};" class="text-xl font-black opacity-20 select-none">
                                {{ sprintf('%02d', $index + 1) }}
                            </span>
                        </div>
                        <h3 style="color: {{ e($titleColor) }};" class="text-base font-bold mb-1.5">
                            {{ $step['title'] ?? '' }}
                        </h3>
                        @if(!empty($step['description']))
                            <p style="color: {{ e($textColor) }};" class="text-sm leading-relaxed">
                                {{ $step['description'] }}
                            </p>
                        @endif
                    </div>
                @endforeach
            </div>
        @else
            <div class="grid grid-cols-1 {{ $gridColsClass }} gap-6">
                @foreach($steps as $index => $step)
                    <div data-lc-el="card" class="relative flex flex-col items-center text-center px-2">
                                <span aria-hidden="true" class="pointer-events-none absolute top-2 right-3 text-5xl font-black leading-none select-none" style="color: {{ e($accentColor) }}; opacity: 0.07;">{{ str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT) }}</span>
                        @if($index < $count - 1)
                            <div aria-hidden="true" style="background-image: linear-gradient(90deg, {{ e($accentColor) }}44, {{ e($cardBorderColor) }}, {{ e($accentColor) }}44);" class="hidden lg:block absolute top-6 left-[calc(50%+28px)] w-[calc(100%-32px)] h-0.5 rounded-full"></div>
                        @endif
                        <div data-lc-el="step-number" style="background-color: {{ e($accentColor) }}; color: #ffffff;" class="relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center font-extrabold text-lg shadow-md mb-4">
                            {{ $index + 1 }}
                        </div>
                        @if(!empty($step['badge']))
                            <span style="color: {{ e($accentColor) }}; background-color: color-mix(in srgb, {{ e($accentColor) }} 12%, transparent);" class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2">
                                {{ $step['badge'] }}
                            </span>
                        @endif
                        <h3 style="color: {{ e($titleColor) }};" class="text-base font-bold mb-1.5">
                            {{ $step['title'] ?? '' }}
                        </h3>
                        @if(!empty($step['description']))
                            <p style="color: {{ e($textColor) }};" class="text-sm leading-relaxed max-w-xs">
                                {{ $step['description'] }}
                            </p>
                        @endif
                    </div>
                @endforeach
            </div>
        @endif
    </div>
</section>
