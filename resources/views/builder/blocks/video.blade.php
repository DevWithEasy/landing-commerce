@php
    $rawUrl = (string) ($props['videoUrl'] ?? '');
    $embedUrl = \App\Modules\PageBuilder\Services\BlockRendererService::formatVideoEmbedUrl($rawUrl);
    $ytId = \App\Modules\PageBuilder\Services\BlockRendererService::extractYoutubeId($rawUrl);
    $aspectRatio = $props['aspectRatio'] ?? '16:9';
    $isVertical = $aspectRatio === '9:16';
    $aspectClass = match ($aspectRatio) {
        '9:16' => 'aspect-[9/16]',
        '4:3' => 'aspect-[4/3]',
        '1:1' => 'aspect-square',
        default => 'aspect-video',
    };

    $rawPoster = trim((string) ($props['posterUrl'] ?? ''));
    $posterUrl = $rawPoster !== ''
        ? \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawPoster)
        : ($ytId ? "https://i.ytimg.com/vi/{$ytId}/hqdefault.jpg" : '');

    $useFacade = !empty($props['useFacade']) || $rawPoster !== '';
    $playButtonColor = str_replace(['"', ';', '<', '>'], '', trim((string) ($props['playButtonColor'] ?? '#dc2626'))) ?: '#dc2626';
    $caption = trim((string) ($props['caption'] ?? ''));
    $autoplayEmbedUrl = $embedUrl !== ''
        ? $embedUrl . (str_contains($embedUrl, '?') ? '&' : '?') . 'autoplay=1'
        : '';
    $videoDomId = 'lc-video-' . preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($block['id'] ?? uniqid()));
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-10">
    <div class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
        <div class="{{ $isVertical ? 'max-w-[380px] mx-auto w-full' : 'w-full' }}">
            <div id="{{ e($videoDomId) }}" data-lc-el="video" class="relative w-full rounded-2xl overflow-hidden shadow-2xl bg-slate-950 border border-slate-800 {{ $aspectClass }}">
                @if($embedUrl !== '')
                    @if($useFacade)
                        <button
                            type="button"
                            data-lc-video-facade="1"
                            data-embed-src="{{ $autoplayEmbedUrl }}"
                            data-embed-title="{{ $caption !== '' ? $caption : 'Product Video Showcase' }}"
                            aria-label="{{ $caption !== '' ? $caption : 'Play video' }}"
                            class="group relative w-full h-full flex items-center justify-center bg-slate-950 cursor-pointer border-0 p-0"
                        >
                            @if($posterUrl !== '')
                                <img
                                    src="{{ $posterUrl }}"
                                    alt="{{ $caption !== '' ? $caption : 'Video thumbnail' }}"
                                    loading="lazy"
                                    class="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-85"
                                />
                            @endif
                            <span class="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors"></span>
                            <span style="background-color: {{ e($playButtonColor) }};" class="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30 transition-transform duration-200 group-hover:scale-110">
                                <svg class="w-8 h-8 fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </span>
                        </button>
                    @else
                        <iframe
                            src="{{ $embedUrl }}"
                            title="{{ $caption !== '' ? $caption : 'Product Video Showcase' }}"
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowfullscreen
                            class="w-full h-full border-0"
                        ></iframe>
                    @endif
                @else
                    <div class="w-full h-full flex items-center justify-center text-slate-500">
                        <span class="text-sm">No video configured</span>
                    </div>
                @endif
            </div>

            @if($caption !== '')
                <p data-lc-el="caption" class="mt-3 text-center text-sm text-slate-600 font-medium">
                    {{ $caption }}
                </p>
            @endif
        </div>
    </div>
</section>
@if($embedUrl !== '' && $useFacade)
<script>
(function () {
    var box = document.getElementById(@json($videoDomId));
    if (!box) return;
    var btn = box.querySelector('[data-lc-video-facade]');
    if (!btn || btn.dataset.lcInit === '1') return;
    btn.dataset.lcInit = '1';
    btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-embed-src');
        if (!src) return;
        var iframe = document.createElement('iframe');
        iframe.src = src;
        iframe.title = btn.getAttribute('data-embed-title') || 'Product Video Showcase';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.className = 'w-full h-full border-0';
        box.innerHTML = '';
        box.appendChild(iframe);
    });
})();
</script>
@endif
