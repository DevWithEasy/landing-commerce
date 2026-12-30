@php
    $hex = static fn ($v, $fallback) => is_string($v) && preg_match('/^#[0-9a-f]{6}$/i', $v) ? $v : $fallback;
    $px = static function ($v, $fallback, $max) {
        return is_string($v) && preg_match('/^\d+(?:\.\d+)?px$/', $v) ? min($max, max(0, (float) $v)).'px' : $fallback;
    };
    $image = static function ($value) {
        $url = \App\Modules\Settings\Support\HeaderFooterConfig::sanitizeSafeUrl(is_string($value) ? $value : '');
        if (! preg_match('~^(?:/(?!/)|https?://)~i', $url)) return '';
        $path = parse_url($url, PHP_URL_PATH);
        return is_string($path) && preg_match('/\.(png|jpe?g|webp)$/i', $path) ? $url : '';
    };
    $items = array_slice(is_array($props['items'] ?? null) ? array_values(array_filter($props['items'], 'is_array')) : [], 0, 20);
    if (! ($context['isPreview'] ?? true)) {
        $items = array_values(array_filter($items, static fn ($item) => $image($item['imageUrl'] ?? '') !== ''));
    }
    $count = count($items);
    $palette = '--sr-card:'.$hex($props['cardColor'] ?? null, '#ffffff').';--sr-text:'.$hex($props['textColor'] ?? null, '#302019').';--sr-accent:'.$hex($props['accentColor'] ?? null, '#b94026').';--sr-label:'.$hex($props['labelColor'] ?? null, '#f4e8a8').';--sr-radius:'.$px($props['cardRadius'] ?? null, '14px', 60);
@endphp
<section id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-screenshot-reviews" data-sr-carousel data-autoplay="{{ !empty($props['autoplay']) ? '1' : '0' }}" data-interval="{{ max(2000, min(15000, (int) ($props['autoplayInterval'] ?? 5000))) }}">
    <div style="{{ $palette }}">
        @if(($props['showTitle'] ?? true) !== false || ($props['showSubtitle'] ?? true) !== false)
            <div class="lc-sr-heading">@if(($props['showTitle'] ?? true) !== false)<h2 data-lc-el="title" style="color:{{ $hex($props['titleColor'] ?? null, '#b94026') }};font-size:{{ $px($props['titleSize'] ?? null, '48px', 96) }}">{{ $props['title'] ?? '' }}</h2>@endif @if(($props['showSubtitle'] ?? true) !== false)<p data-lc-el="subtitle" style="color:{{ $hex($props['subtitleColor'] ?? null, '#6b625d') }}">{{ $props['subtitle'] ?? '' }}</p>@endif</div>
        @endif
        @if($count > 0)
            <div class="lc-sr-stage" aria-label="Customer review screenshots">
                @foreach($items as $i => $item)
                    @php $offset = $i > $count / 2 ? $i - $count : $i; $url = $image($item['imageUrl'] ?? ''); @endphp
                    <button type="button" class="lc-sr-card" data-lc-el="card" data-sr-card data-position="{{ $offset }}" data-index="{{ $i }}" data-url="{{ $url }}" aria-label="{{ $i === 0 ? 'Open' : 'Select' }} review {{ $i + 1 }}" style="z-index:{{ 10 - abs($offset) }}" @if(abs($offset) > 3) hidden @endif>
                        <div class="lc-sr-image">@if($url !== '')<img src="{{ $url }}" alt="{{ !empty($item['authorName']) ? 'Review by '.$item['authorName'] : 'Customer review screenshot' }}" loading="lazy">@else<span>{{ $item['authorName'] ?? 'Verified Review' }}</span>@endif</div>
                        <div class="lc-sr-meta"><div><strong>{{ $item['authorName'] ?? '' }}</strong><small>{{ $item['source'] ?? '' }}</small></div>@if(!empty($item['label']))<span>{{ $item['label'] }}</span>@endif</div>
                    </button>
                @endforeach
            </div>
            @if($count > 1)
                <nav class="lc-sr-nav" aria-label="Review carousel"><button type="button" data-sr-prev aria-label="Previous review">‹</button><span data-sr-count aria-live="polite">01 / {{ str_pad((string) $count, 2, '0', STR_PAD_LEFT) }}</span><div class="lc-sr-dots">@foreach($items as $i => $item)<button type="button" data-sr-dot aria-label="Go to review {{ $i + 1 }}" @if($i === 0) aria-current="true" @endif></button>@endforeach</div><button type="button" data-sr-next aria-label="Next review">›</button></nav>
            @endif
            <dialog class="lc-sr-overlay" data-sr-dialog aria-label="Review image"><button type="button" data-sr-close aria-label="Close review image" autofocus>×</button><img alt="Customer review screenshot"></dialog>
        @endif
    </div>
</section>
