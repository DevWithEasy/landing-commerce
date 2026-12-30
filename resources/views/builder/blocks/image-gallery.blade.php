@php
    use App\Modules\PageBuilder\Services\BusinessContactLinks;
    $allowed = static fn ($value, $options, $fallback) => in_array($value, $options, true) ? $value : $fallback;
    $title = is_string($props['title'] ?? null) ? $props['title'] : '';
    $description = is_string($props['description'] ?? null) ? $props['description'] : '';
    $desktop = $allowed($props['desktopColumns'] ?? null, ['1', '2', '3', '4', '5', '6'], '3');
    $tablet = $allowed($props['tabletColumns'] ?? null, ['1', '2', '3', '4'], '2');
    $mobile = $allowed($props['mobileColumns'] ?? null, ['1', '2'], '1');
    $gap = $allowed($props['galleryGap'] ?? null, ['0', '8', '16', '24', '32'], '16');
    $ratios = ['square' => '1 / 1', 'landscape' => '4 / 3', 'portrait' => '3 / 4', 'wide' => '16 / 9'];
    $ratio = $ratios[$allowed($props['imageRatio'] ?? null, array_keys($ratios), 'square')];
    $fit = $allowed($props['imageFit'] ?? null, ['cover', 'contain'], 'cover');
    $images = [];
    foreach (array_slice(is_array($props['galleryImages'] ?? null) ? $props['galleryImages'] : [], 0, 24) as $item) {
        if (! is_array($item) || ($item['visible'] ?? true) === false) continue;
        $url = BusinessContactLinks::galleryImage($item['imageUrl'] ?? null);
        if ($url !== '') $images[] = ['url' => $url, 'alt' => is_string($item['altText'] ?? null) ? $item['altText'] : '', 'caption' => is_string($item['caption'] ?? null) ? $item['caption'] : ''];
    }
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-gallery-root w-full">
    <style>.lc-gallery-root{container-type:inline-size}.lc-gallery-grid{display:grid;grid-template-columns:repeat(var(--gallery-mobile),minmax(0,1fr));gap:var(--gallery-gap)}@@container (min-width:480px){.lc-gallery-grid{grid-template-columns:repeat(var(--gallery-tablet),minmax(0,1fr))}}@@container (min-width:900px){.lc-gallery-grid{grid-template-columns:repeat(var(--gallery-desktop),minmax(0,1fr))}}</style>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        @if($title !== '')<h2 data-lc-el="title" class="text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if($description !== '')<p data-lc-el="description" class="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{{ $description }}</p>@endif
        @if(count($images) > 0)<div class="lc-gallery-grid mt-5" style="--gallery-mobile: {{ $mobile }}; --gallery-tablet: {{ $tablet }}; --gallery-desktop: {{ $desktop }}; --gallery-gap: {{ $gap }}px">
            @foreach($images as $image)<figure data-lc-el="item" class="min-w-0 overflow-hidden rounded-xl">
                <img data-lc-el="image" src="{{ $image['url'] }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($image['url'], 'auto, (min-width: 768px) 33vw, 100vw') !!} alt="{{ $image['alt'] }}" loading="lazy" decoding="async" class="block w-full bg-slate-100" style="aspect-ratio: {{ $ratio }}; object-fit: {{ $fit }}" />
                @if($image['caption'] !== '')<figcaption data-lc-el="caption" class="break-words pt-2 text-sm text-slate-600">{{ $image['caption'] }}</figcaption>@endif
            </figure>@endforeach
        </div>@endif
    </div>
</section>
