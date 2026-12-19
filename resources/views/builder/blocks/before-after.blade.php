@php
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $beforeImg = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($props['beforeImageUrl'] ?? '');
    if ($beforeImg === '#') $beforeImg = '';
    $afterImg = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($props['afterImageUrl'] ?? '');
    if ($afterImg === '#') $afterImg = '';

    $beforeLabel = trim((string) ($props['beforeLabel'] ?? 'আগে')) ?: 'আগে';
    $afterLabel = trim((string) ($props['afterLabel'] ?? 'পরে')) ?: 'পরে';
    $initialPos = min(90, max(10, (int) ($props['initialPosition'] ?? 50)));
    $accentColor = $cleanCss($props['accentColor'] ?? null, 'var(--lc-primary, #16a34a)');

    $aspectRatio = $props['aspectRatio'] ?? '16:9';
    $aspectClass = match ($aspectRatio) {
        '4:3' => 'aspect-[4/3]',
        '1:1' => 'aspect-square',
        default => 'aspect-video',
    };
    $sliderId = 'lc-ba-' . preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($block['id'] ?? uniqid()));
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-10">
    <div class="max-w-5xl mx-auto px-4 sm:px-6">
        @if(!empty($props['title']) || !empty($props['subtitle']))
            <div class="text-center max-w-2xl mx-auto mb-8">
                @if(!empty($props['title']))
                    <h2 data-lc-el="title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {{ $props['title'] }}
                    </h2>
                @endif
                @if(!empty($props['subtitle']))
                    <p data-lc-el="subtitle" class="mt-2 text-sm sm:text-base text-slate-600">
                        {{ $props['subtitle'] }}
                    </p>
                @endif
            </div>
        @endif

        <div id="{{ e($sliderId) }}" data-lc-el="slider" class="relative w-full rounded-2xl overflow-hidden shadow-xl border border-slate-200 select-none bg-slate-900 {{ $aspectClass }}">
            @if($afterImg !== '')
                <img src="{{ $afterImg }}" alt="{{ $afterLabel }}" loading="lazy" draggable="false" class="absolute inset-0 w-full h-full object-cover" />
            @else
                <div class="absolute inset-0 flex items-center justify-end pr-6 sm:pr-14 bg-gradient-to-br from-primary-50 to-primary-100 text-primary-900 font-bold text-sm sm:text-base">
                    <span class="rounded-lg bg-white/80 px-3 py-1.5 shadow-xs">{{ $afterLabel }}</span>
                </div>
            @endif

            <div data-lc-ba-overlay style="clip-path: inset(0 {{ 100 - $initialPos }}% 0 0);" class="absolute inset-0">
                @if($beforeImg !== '')
                    <img src="{{ $beforeImg }}" alt="{{ $beforeLabel }}" loading="lazy" draggable="false" class="w-full h-full object-cover" />
                @else
                    <div class="w-full h-full flex items-center justify-start pl-6 sm:pl-14 bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700 font-bold text-sm sm:text-base">
                        <span class="rounded-lg bg-white/80 px-3 py-1.5 shadow-xs">{{ $beforeLabel }}</span>
                    </div>
                @endif
            </div>

            <span data-lc-el="before-label" class="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-slate-900/75 text-white text-xs font-bold backdrop-blur-xs pointer-events-none">
                {{ $beforeLabel }}
            </span>
            <span data-lc-el="after-label" style="background-color: {{ e($accentColor) }};" class="absolute top-3 right-3 z-10 px-3 py-1 rounded-full text-white text-xs font-bold shadow-sm pointer-events-none">
                {{ $afterLabel }}
            </span>

            <div data-lc-ba-divider aria-hidden="true" style="left: {{ $initialPos }}%;" class="absolute inset-y-0 z-10 w-0.5 bg-white shadow-md pointer-events-none -translate-x-1/2">
                <div style="background-color: {{ e($accentColor) }};" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full text-white shadow-lg ring-4 ring-white/80 flex items-center justify-center">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l-4 3 4 3m8-6l4 3-4 3M4 12h16" /></svg>
                </div>
            </div>

            <input
                type="range"
                min="0"
                max="100"
                value="{{ $initialPos }}"
                data-lc-ba-input
                aria-label="{{ $beforeLabel }} / {{ $afterLabel }} comparison slider"
                class="absolute inset-0 z-20 w-full h-full opacity-0 cursor-ew-resize m-0"
            />
        </div>
    </div>
</section>
<script>
(function () {
    var root = document.getElementById(@json($sliderId));
    if (!root || root.dataset.lcBaInit === '1') return;
    root.dataset.lcBaInit = '1';
    var input = root.querySelector('[data-lc-ba-input]');
    var overlay = root.querySelector('[data-lc-ba-overlay]');
    var divider = root.querySelector('[data-lc-ba-divider]');
    if (!input || !overlay || !divider) return;
    var sync = function () {
        var val = Math.min(100, Math.max(0, Number(input.value) || 50));
        overlay.style.clipPath = 'inset(0 ' + (100 - val) + '% 0 0)';
        divider.style.left = val + '%';
    };
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
})();
</script>
