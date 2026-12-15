@php
    // Keep the URL allowlist in sync with the editor; Blade escapes attribute values.
    $safeUrl = static function (mixed $value, bool $image = false): string {
        $url = trim(is_string($value) ? $value : '');
        if ($url === '' || preg_match('/[\s\x00-\x1f\x7f\\\\]/', $url)) return '';
        if (preg_match('~^/(?!/)~', $url) || preg_match('~^https?://[^/]+~i', $url)) return $url;
        if (! $image && (preg_match('/^#[\w-]+$/', $url) || preg_match('/^tel:\+?[0-9()-]+$/i', $url) || preg_match('/^mailto:[^@\s]+@[^@\s]+$/i', $url))) return $url;
        return '';
    };
    $color = static fn (mixed $value, string $fallback): string => is_string($value) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $value) ? $value : $fallback;
    $imageUrl = $safeUrl($props['imageUrl'] ?? '', true);
    $target = \App\Modules\PageBuilder\Services\CtaLinks::target($props['buttonTarget'] ?? '');
    $desktopPosition = ($props['imagePosition'] ?? 'left') === 'right' ? 'right' : 'left';
    $mobileLast = ($props['mobileImagePosition'] ?? 'first') === 'last';
    $buttonBg = $color($props['buttonBgColor'] ?? null, '#16a34a');
    $buttonTextColor = $color($props['buttonTextColor'] ?? null, '#ffffff');
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-image-text-root w-full">
    <style>
        .lc-image-text-root { container-type: inline-size; }
        .lc-image-text-layout { display: grid; grid-template-columns: minmax(0,1fr); gap: 2rem; align-items: center; }
        .lc-image-text-media { order: 0; min-width: 0; }
        .lc-image-text-content { order: 1; min-width: 0; }
        .lc-image-text-mobile-last .lc-image-text-media { order: 2; }
        @@container (min-width: 768px) {
            .lc-image-text-layout { grid-template-columns: repeat(2,minmax(0,1fr)); }
            .lc-image-text-layout.lc-image-text-desktop-left .lc-image-text-media { order: 0; }
            .lc-image-text-layout.lc-image-text-desktop-right .lc-image-text-media { order: 2; }
        }
    </style>
    <div class="lc-image-text-container mx-auto max-w-7xl px-4 py-8">
        <div class="lc-image-text-layout lc-image-text-desktop-{{ $desktopPosition }} {{ $mobileLast ? 'lc-image-text-mobile-last' : '' }}">
            <div class="lc-image-text-media">
                @if($imageUrl !== '')
                    <img src="{{ $imageUrl }}" alt="{{ $props['altText'] ?? '' }}" data-lc-el="image" loading="lazy" class="w-full h-auto rounded-2xl object-cover" />
                @else
                    <div data-lc-el="image" class="flex min-h-64 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><span>{{ __('Add image') }}</span></div>
                @endif
            </div>
            <div class="lc-image-text-content space-y-4">
                @if(!empty($props['title']))<h2 data-lc-el="title" class="text-3xl font-bold leading-tight text-slate-900">{{ $props['title'] }}</h2>@endif
                @if(!empty($props['description']))<p data-lc-el="description" class="whitespace-pre-line text-base leading-relaxed text-slate-600">{{ $props['description'] }}</p>@endif
                @if(($props['showButton'] ?? true) && !empty($props['buttonText']))
                    @if($target !== '')<a data-lc-el="button" href="{{ $target }}" style="background-color: {{ $buttonBg }}; color: {{ $buttonTextColor }}" class="inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90">{{ $props['buttonText'] }}</a>
                    @else<span data-lc-el="button" aria-disabled="true" style="background-color: {{ $buttonBg }}; color: {{ $buttonTextColor }}" class="inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90">{{ $props['buttonText'] }}</span>@endif
                @endif
            </div>
        </div>
    </div>
</section>
