@php
    use App\Modules\PageBuilder\Services\BusinessContactLinks;
    $string = static fn ($key) => is_string($props[$key] ?? null) ? $props[$key] : '';
    $title = $string('title'); $full = ($props['policyLayout'] ?? 'full') !== 'compact';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : 'var(--lc-primary, #16a34a)';
    $items = [];
    foreach (['delivery' => 'showDelivery', 'return' => 'showReturn'] as $prefix => $visibleKey) {
        $text = $string($prefix.'Text'); $url = BusinessContactLinks::navigation($props[$prefix.'Link'] ?? null);
        if (($props[$visibleKey] ?? true) === false || (trim($text) === '' && $url === '')) continue;
        $heading = $string($prefix.'Title'); $label = trim($string($prefix.'LinkLabel')) ?: 'বিস্তারিত দেখুন';
        $items[] = ['title' => $heading, 'text' => $text, 'url' => $url, 'label' => $label, 'aria' => trim($heading) !== '' ? $heading.': '.$label : $label];
    }

    $policyPictograms = [
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1" />',
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />',
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />',
        '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />',
    ];
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-policy-root w-full">
    <style>.lc-policy-root{container-type:inline-size}.lc-policy-items{display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}@@container (min-width:640px){.lc-policy-items.lc-policy-full{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        @if($title !== '')<h2 data-lc-el="title" class="mb-6 text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if(count($items) > 0)<div class="lc-policy-items {{ $full ? 'lc-policy-full' : 'lc-policy-compact' }}">
            @foreach($items as $index => $item)<article data-lc-el="item" class="{{ $full ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5' : 'min-w-0 border-b border-slate-200 py-3' }}">
                <div class="flex items-start gap-3">
                    <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}; color: #ffffff;" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs"><svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">{!! $policyPictograms[$index % count($policyPictograms)] !!}</svg></span>
                    <div class="min-w-0">
                        @if($item['title'] !== '')<h3 data-lc-el="item-title" class="break-words font-semibold text-slate-900">{{ $item['title'] }}</h3>@endif
                        @if(trim($item['text']) !== '')<p data-lc-el="description" class="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{{ $item['text'] }}</p>@endif
                        @if($item['url'] !== '')<a data-lc-el="link" href="{{ $item['url'] }}" aria-label="{{ $item['aria'] }}" class="mt-2 inline-block break-words text-sm font-semibold text-slate-800 underline underline-offset-2">{{ $item['label'] }}</a>@endif
                    </div>
                </div>
            </article>@endforeach
        </div>@endif
    </div>
</section>
