@php
    $items = is_array($props['items'] ?? null) ? $props['items'] : [];
    $sectionTitle = is_string($props['title'] ?? null) ? $props['title'] : '';
    $cards = ($props['displayLayout'] ?? 'cards') !== 'list';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : 'var(--lc-primary, #16a34a)';

    $deliveryIcons = [
        'truck' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" />',
        'shield-check' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />',
        'credit-card' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h.01M11 15h2m-8 4h12a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />',
        'package' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />',
        'map-pin' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />',
        'banknote' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0H7m10 0a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6a2 2 0 012-2m10 0V5m0 4H7m10 4h.01M7 13h.01" />',
        'clock' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />',
        'check-circle' => '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />',
    ];
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-delivery-payment-root w-full">
    <style>
        .lc-delivery-payment-root { container-type: inline-size; }
        .lc-delivery-payment-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
        @@container (min-width: 640px) {
            .lc-delivery-payment-items.lc-delivery-payment-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }
    </style>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        @if($sectionTitle !== '')<h2 data-lc-el="title" class="mb-6 text-2xl font-bold text-slate-900">{{ $sectionTitle }}</h2>@endif
        <div class="lc-delivery-payment-items {{ $cards ? 'lc-delivery-payment-cards' : 'lc-delivery-payment-list' }}">
            @foreach($items as $item)
                @if(is_array($item) && ($item['visible'] ?? true) !== false && is_string($item['description'] ?? null) && trim($item['description']) !== '')
                    <div data-lc-el="item" class="{{ $cards ? 'rounded-2xl border border-slate-200 bg-white p-5' : 'border-b border-slate-200 py-4' }}">
                        <div class="flex items-start gap-3">
                            @php($markerIcon = (string) ($item['icon'] ?? 'none'))
                            @if($markerIcon !== 'none' && isset($deliveryIcons[$markerIcon]))
                                <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}; color: #ffffff;" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs"><svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">{!! $deliveryIcons[$markerIcon] !!}</svg></span>
                            @else
                                <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"></span>
                            @endif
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
