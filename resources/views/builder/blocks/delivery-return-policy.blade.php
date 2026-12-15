@php
    use App\Modules\PageBuilder\Services\BusinessContactLinks;
    $string = static fn ($key) => is_string($props[$key] ?? null) ? $props[$key] : '';
    $title = $string('title'); $full = ($props['policyLayout'] ?? 'full') !== 'compact';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : '#16a34a';
    $items = [];
    foreach (['delivery' => 'showDelivery', 'return' => 'showReturn'] as $prefix => $visibleKey) {
        $text = $string($prefix.'Text'); $url = BusinessContactLinks::navigation($props[$prefix.'Link'] ?? null);
        if (($props[$visibleKey] ?? true) === false || (trim($text) === '' && $url === '')) continue;
        $heading = $string($prefix.'Title'); $label = trim($string($prefix.'LinkLabel')) ?: 'বিস্তারিত দেখুন';
        $items[] = ['title' => $heading, 'text' => $text, 'url' => $url, 'label' => $label, 'aria' => trim($heading) !== '' ? $heading.': '.$label : $label];
    }
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-policy-root w-full">
    <style>.lc-policy-root{container-type:inline-size}.lc-policy-items{display:grid;grid-template-columns:minmax(0,1fr);gap:1rem}@@container (min-width:640px){.lc-policy-items.lc-policy-full{grid-template-columns:repeat(2,minmax(0,1fr))}}</style>
    <div class="mx-auto max-w-7xl px-4 py-8">
        @if($title !== '')<h2 data-lc-el="title" class="mb-6 text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if(count($items) > 0)<div class="lc-policy-items {{ $full ? 'lc-policy-full' : 'lc-policy-compact' }}">
            @foreach($items as $item)<article data-lc-el="item" class="{{ $full ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-5' : 'min-w-0 border-b border-slate-200 py-3' }}">
                <div class="flex items-start gap-3">
                    <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"></span>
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
