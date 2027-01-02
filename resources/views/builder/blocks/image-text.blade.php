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
    $showMedia = $imageUrl !== '' || ($context['isPreview'] ?? true);
    $desktopPosition = ($props['imagePosition'] ?? 'left') === 'right' ? 'right' : 'left';
    $mobileLast = ($props['mobileImagePosition'] ?? 'first') === 'last';
    $buttonBg = $color($props['buttonBgColor'] ?? null, 'var(--lc-primary, #16a34a)');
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
    <div class="lc-image-text-container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        <div class="{{ $showMedia ? 'lc-image-text-layout' : '' }} lc-image-text-desktop-{{ $desktopPosition }} {{ $mobileLast ? 'lc-image-text-mobile-last' : '' }}">
            @if($showMedia)
            <div class="lc-image-text-media relative">
                @if($imageUrl !== '')
                    <img src="{{ $imageUrl }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($imageUrl, 'auto, (min-width: 768px) 50vw, 100vw') !!} alt="{{ $props['altText'] ?? '' }}" data-lc-el="image" loading="lazy" class="w-full h-auto rounded-2xl object-cover" />
                @else
                    <div data-lc-el="image" class="flex min-h-64 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-slate-100 text-slate-500">
                        <span class="flex flex-col items-center gap-2 text-sm">
                            <svg class="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                            <span>{{ __('Add image') }}</span>
                        </span>
                    </div>
                @endif
                    @if(!empty($props['badgeText']))
                        <span data-lc-el="badge" class="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/92 px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-md backdrop-blur-sm">
                            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                            <span>{{ $props['badgeText'] }}</span>
                        </span>
                    @endif
            </div>
            @endif
            <div class="lc-image-text-content space-y-4">
                @if(!empty($props['title']))<h2 data-lc-el="title" class="text-3xl font-bold leading-tight text-slate-900">{{ $props['title'] }}</h2>@endif
                @if(!empty($props['description']))<p data-lc-el="description" class="whitespace-pre-line text-base leading-relaxed text-slate-600">{{ $props['description'] }}</p>@endif
                @php($itMetrics = array_values(array_filter(is_array($props['metrics'] ?? null) ? $props['metrics'] : [], fn ($m) => is_array($m) && trim((string) ($m['value'] ?? '')) . trim((string) ($m['label'] ?? '')) !== '')))
                @if(count($itMetrics) > 0)
                    <div data-lc-el="metrics" class="flex flex-wrap items-stretch gap-2.5">
                        @foreach($itMetrics as $metric)
                            <div class="min-w-24 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                                @if(trim((string) ($metric['value'] ?? '')) !== '')<div class="text-lg font-extrabold leading-tight text-slate-900">{{ $metric['value'] }}</div>@endif
                                @if(trim((string) ($metric['label'] ?? '')) !== '')<div class="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{{ $metric['label'] }}</div>@endif
                            </div>
                        @endforeach
                    </div>
                @endif
                @if(($props['showButton'] ?? true) && !empty($props['buttonText']))
                    @if($target !== '')<a data-lc-el="button" href="{{ $target }}" style="background-color: {{ $buttonBg }}; color: {{ $buttonTextColor }}" class="inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90">{{ $props['buttonText'] }}</a>
                    @else<span data-lc-el="button" aria-disabled="true" style="background-color: {{ $buttonBg }}; color: {{ $buttonTextColor }}" class="inline-flex items-center justify-center rounded-xl px-6 py-3 font-bold transition hover:opacity-90">{{ $props['buttonText'] }}</span>@endif
                @endif
            </div>
        </div>
    </div>
</section>
