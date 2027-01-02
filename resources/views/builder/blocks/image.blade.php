@php
    $rawImageUrl = (string) ($props['imageUrl'] ?? '');
    $imageUrl = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawImageUrl);

    $rawLinkUrl = (string) ($props['linkUrl'] ?? '');
    $linkUrl = !empty($rawLinkUrl) ? \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawLinkUrl) : '';

    $altText = (string) ($props['altText'] ?? '');
    $caption = (string) ($props['caption'] ?? '');
    $align = in_array($props['align'] ?? '', ['left', 'center', 'right'], true) ? $props['align'] : 'center';

    $containerAlign = match($align) {
        'left' => 'items-start',
        'right' => 'items-end',
        default => 'items-center',
    };

    // The saved width and corners belong to the picture, so alignment has room to work.
    $length = static fn (string $key): string => preg_match('/^\d+(?:\.\d+)?(?:px|%|rem|em|vw)$/', trim((string) ($styles[$key] ?? ''))) === 1 ? trim((string) $styles[$key]) : '';
    $ratio = in_array($props['aspectRatio'] ?? '', ['1/1', '4/3', '16/9'], true) ? $props['aspectRatio'] : '';
    $frameStyle = 'max-width: '.($length('maxWidth') ?: '100%').';'.($ratio !== '' ? ' width: 100%;' : '');
    $imageStyle = 'border-radius: '.($length('borderRadius') ?: '8px').';'.($ratio !== '' ? " width: 100%; aspect-ratio: {$ratio}; object-fit: cover;" : '');
    $imageAttributes = \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($rawImageUrl, 'auto, (min-width: 1200px) 1200px, 100vw');
@endphp

<figure id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-image flex flex-col {{ $containerAlign }} my-2 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
    @if(!empty($imageUrl))
        <div class="lc-image-frame" style="{{ $frameStyle }}">
        @if(!empty($linkUrl))
            <a href="{!! $linkUrl !!}" class="block transition-opacity hover:opacity-95" target="{{ str_starts_with($linkUrl, 'http') ? '_blank' : '_self' }}" rel="noopener noreferrer">
                <img src="{!! $imageUrl !!}"{!! $imageAttributes !!} alt="{{ $altText }}" loading="lazy" data-lc-el="image" style="{{ $imageStyle }}" class="max-w-full h-auto object-contain shadow-xs" />
            </a>
        @else
            <img src="{!! $imageUrl !!}"{!! $imageAttributes !!} alt="{{ $altText }}" loading="lazy" data-lc-el="image" style="{{ $imageStyle }}" class="max-w-full h-auto object-contain shadow-xs" />
        @endif
        @if(!empty($caption))
            <figcaption data-lc-el="caption" class="mt-2 text-xs text-gray-500 text-center">{{ $caption }}</figcaption>
        @endif
        </div>
    @else
        <div class="w-full rounded-2xl bg-slate-200/80 border border-slate-300/60 flex items-center justify-center p-6 text-slate-500 text-xs font-medium" style="min-height: {{ e((string) ($styles['minHeight'] ?? '320px')) }}; border-radius: {{ e((string) ($styles['borderRadius'] ?? '16px')) }}; background-color: {{ e((string) ($styles['backgroundColor'] ?? '#e2e8f0')) }};">
            <span>{{ $altText !== '' ? $altText : 'এখানে ছবি যোগ করুন' }}</span>
        </div>
    @endif
</figure>
