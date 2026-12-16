@php
    $layout = in_array($props['layout'] ?? '', ['cards', 'strip', 'minimal'], true) ? $props['layout'] : 'cards';
    $columns = (int) ($props['columns'] ?? 3);
    $gridColsClass = match ($columns) {
        2 => 'grid-cols-1 sm:grid-cols-2',
        4 => 'grid-cols-2 lg:grid-cols-4',
        default => 'grid-cols-1 sm:grid-cols-3',
    };
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $accentColor = $cleanCss($props['accentColor'] ?? null, '#16a34a');
    $cardBgColor = $cleanCss($props['cardBgColor'] ?? null, '#ffffff');
    $cardBorderColor = $cleanCss($props['cardBorderColor'] ?? null, '#e2e8f0');
    $labelColor = $cleanCss($props['labelColor'] ?? null, '#0f172a');
    $sublabelColor = $cleanCss($props['sublabelColor'] ?? null, '#64748b');
    $stats = is_array($props['stats'] ?? null) ? $props['stats'] : [];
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
                        <span data-lc-el="value" style="color: {{ e($accentColor) }};" class="text-3xl sm:text-4xl font-black tracking-tight leading-none">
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
                        <span data-lc-el="value" style="color: {{ e($accentColor) }};" class="text-3xl sm:text-4xl font-black tracking-tight leading-none">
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
