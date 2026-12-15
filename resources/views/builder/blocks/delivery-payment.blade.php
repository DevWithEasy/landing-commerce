@php
    $items = is_array($props['items'] ?? null) ? $props['items'] : [];
    $sectionTitle = is_string($props['title'] ?? null) ? $props['title'] : '';
    $cards = ($props['displayLayout'] ?? 'cards') !== 'list';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : '#16a34a';
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-delivery-payment-root w-full">
    <style>
        .lc-delivery-payment-root { container-type: inline-size; }
        .lc-delivery-payment-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
        @@container (min-width: 640px) {
            .lc-delivery-payment-items.lc-delivery-payment-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }
    </style>
    <div class="mx-auto max-w-7xl px-4 py-8">
        @if($sectionTitle !== '')<h2 data-lc-el="title" class="mb-6 text-2xl font-bold text-slate-900">{{ $sectionTitle }}</h2>@endif
        <div class="lc-delivery-payment-items {{ $cards ? 'lc-delivery-payment-cards' : 'lc-delivery-payment-list' }}">
            @foreach($items as $item)
                @if(is_array($item) && ($item['visible'] ?? true) !== false && is_string($item['description'] ?? null) && trim($item['description']) !== '')
                    <div data-lc-el="item" class="{{ $cards ? 'rounded-2xl border border-slate-200 bg-white p-5' : 'border-b border-slate-200 py-4' }}">
                        <div class="flex items-start gap-3">
                            <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"></span>
                            <div class="min-w-0">
                                @if(is_string($item['title'] ?? null) && $item['title'] !== '')<h3 data-lc-el="item-title" class="font-semibold text-slate-900">{{ $item['title'] }}</h3>@endif
                                <p data-lc-el="description" class="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{{ $item['description'] }}</p>
                            </div>
                        </div>
                    </div>
                @endif
            @endforeach
        </div>
    </div>
</section>
