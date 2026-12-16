@php
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $accentColor = $cleanCss($props['accentColor'] ?? null, '#16a34a');
    $cardBgColor = $cleanCss($props['cardBgColor'] ?? null, '#ffffff');
    $borderColor = $cleanCss($props['borderColor'] ?? null, '#e2e8f0');
    $bundles = is_array($props['bundles'] ?? null) ? $props['bundles'] : [];

    $gridColsClass = count($bundles) <= 2
        ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
        : 'grid-cols-1 lg:grid-cols-3';
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-12">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        @if(!empty($props['title']) || !empty($props['subtitle']))
            <div class="text-center max-w-2xl mx-auto mb-10">
                @if(!empty($props['title']))
                    <h2 data-lc-el="title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {{ $props['title'] }}
                    </h2>
                @endif
                @if(!empty($props['subtitle']))
                    <p data-lc-el="subtitle" class="mt-2.5 text-sm sm:text-base text-slate-600">
                        {{ $props['subtitle'] }}
                    </p>
                @endif
            </div>
        @endif

        <div class="grid gap-6 items-stretch {{ $gridColsClass }}">
            @foreach($bundles as $bundle)
                @php
                    $isHighlighted = !empty($bundle['highlighted']);
                    $features = array_values(array_filter(array_map('trim', explode("\n", (string) ($bundle['featuresText'] ?? '')))));
                    $rawTarget = trim((string) ($bundle['ctaTarget'] ?? ''));
                    $ctaTarget = \App\Modules\PageBuilder\Services\CtaLinks::target($rawTarget !== '' ? $rawTarget : '#cod-checkout');
                    $ctaText = trim((string) ($bundle['ctaText'] ?? '')) ?: 'এখনই অর্ডার করুন';
                @endphp
                <div
                    data-lc-el="card"
                    style="background-color: {{ e($cardBgColor) }}; border-color: {{ e($isHighlighted ? $accentColor : $borderColor) }};"
                    class="relative rounded-2xl p-6 flex flex-col transition-all {{ $isHighlighted ? 'border-2 shadow-xl lg:-translate-y-1.5' : 'border shadow-sm hover:shadow-md' }}"
                >
                    @if(!empty($bundle['badge']))
                        <div class="mb-3">
                            <span
                                data-lc-el="badge"
                                style="{{ $isHighlighted ? 'background-color: ' . e($accentColor) . '; color: #ffffff;' : 'color: ' . e($accentColor) . '; background-color: color-mix(in srgb, ' . e($accentColor) . ' 12%, transparent);' }}"
                                class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider"
                            >
                                <span>{{ $bundle['badge'] }}</span>
                            </span>
                        </div>
                    @endif

                    <h3 class="text-lg font-extrabold text-slate-900">
                        {{ $bundle['name'] ?? '' }}
                    </h3>

                    <div class="mt-4 flex flex-wrap items-baseline gap-2">
                        <span data-lc-el="price" style="color: {{ e($isHighlighted ? $accentColor : '#0f172a') }};" class="text-3xl font-black tracking-tight">
                            {{ $bundle['salePrice'] ?? '' }}
                        </span>
                        @if(!empty($bundle['regularPrice']))
                            <span class="text-base text-slate-400 line-through font-semibold">
                                {{ $bundle['regularPrice'] }}
                            </span>
                        @endif
                    </div>

                    @if(!empty($bundle['savingsText']))
                        <div class="mt-1.5">
                            <span style="color: {{ e($accentColor) }}; background-color: color-mix(in srgb, {{ e($accentColor) }} 10%, transparent);" class="inline-block px-2 py-0.5 rounded text-xs font-bold">
                                {{ $bundle['savingsText'] }}
                            </span>
                        </div>
                    @endif

                    @if(count($features) > 0)
                        <ul class="mt-5 mb-6 space-y-2.5 flex-1 border-t border-slate-100 pt-4">
                            @foreach($features as $feat)
                                <li class="flex items-start gap-2 text-sm text-slate-700">
                                    <svg class="w-4 h-4 shrink-0 mt-0.5" style="color: {{ e($accentColor) }};" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" /></svg>
                                    <span>{{ $feat }}</span>
                                </li>
                            @endforeach
                        </ul>
                    @endif

                    <div class="mt-auto pt-2">
                        <a
                            @if($ctaTarget !== '') href="{{ $ctaTarget }}" @else aria-disabled="true" @endif
                            data-lc-el="button"
                            style="{{ $isHighlighted ? 'background-color: ' . e($accentColor) . '; color: #ffffff;' : 'border-color: ' . e($accentColor) . '; color: ' . e($accentColor) . ';' }}"
                            class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition {{ $isHighlighted ? 'shadow-md hover:opacity-95 hover:-translate-y-0.5' : 'border-2 bg-transparent hover:bg-slate-50' }}"
                        >
                            <span>{{ $ctaText }}</span>
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                        </a>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>
