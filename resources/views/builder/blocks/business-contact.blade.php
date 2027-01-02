@php
    use App\Modules\PageBuilder\Services\BusinessContactLinks;
    $title = is_string($props['title'] ?? null) ? $props['title'] : '';
    $cards = ($props['displayLayout'] ?? 'cards') !== 'list';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : 'var(--lc-primary, #16a34a)';
    $phone = BusinessContactLinks::phone($props['phone'] ?? null);
    $email = BusinessContactLinks::email($props['email'] ?? null);
    $website = BusinessContactLinks::web($props['websiteUrl'] ?? null);
    $candidates = [
        ['label' => 'ব্যবসার নাম', 'value' => $props['businessName'] ?? '', 'show' => $props['showBusinessName'] ?? true],
        ['label' => 'ঠিকানা', 'value' => $props['address'] ?? '', 'show' => $props['showAddress'] ?? true],
        ['label' => 'ফোন', 'value' => $props['phone'] ?? '', 'show' => $props['showPhone'] ?? true, 'href' => $phone !== '' ? 'tel:'.$phone : ''],
        ['label' => 'ইমেইল', 'value' => $props['email'] ?? '', 'show' => $props['showEmail'] ?? true, 'href' => $email !== '' ? 'mailto:'.rawurlencode($email) : ''],
        ['label' => 'যোগাযোগের সময়', 'value' => $props['businessHours'] ?? '', 'show' => $props['showBusinessHours'] ?? true],
        ['label' => 'ওয়েবসাইট', 'value' => $props['websiteUrl'] ?? '', 'show' => $props['showWebsite'] ?? true, 'href' => $website, 'external' => true],
    ];
    $fields = array_filter($candidates, static fn ($field) => $field['show'] !== false && is_string($field['value']) && trim($field['value']) !== '');
    $rawLinks = is_array($props['contactLinks'] ?? null) ? array_slice($props['contactLinks'], 0, 12) : [];
    $links = [];
    foreach ($rawLinks as $link) {
        if (! is_array($link) || ($link['visible'] ?? true) === false || ! is_string($link['label'] ?? null) || trim($link['label']) === '') continue;
        $url = BusinessContactLinks::web($link['url'] ?? null);
        if ($url !== '') $links[] = ['label' => $link['label'], 'url' => $url];
    }
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-business-contact-root w-full">
    <style>
        .lc-business-contact-root { container-type: inline-size; }
        .lc-business-contact-items { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
        @@container (min-width: 640px) {
            .lc-business-contact-items.lc-business-contact-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }
    </style>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mb-3 block h-1 w-12 rounded-full"></span>
        @if($title !== '')<h2 data-lc-el="title" class="mb-6 text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if(count($fields) > 0)
            <dl class="lc-business-contact-items {{ $cards ? 'lc-business-contact-cards' : 'lc-business-contact-list' }}">
                @foreach($fields as $field)
                    <div data-lc-el="item" class="{{ $cards ? 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4' : 'min-w-0 border-b border-slate-200 py-3' }}">
                        <dt data-lc-el="label" class="text-sm font-semibold text-slate-700">{{ $field['label'] }}</dt>
                        <dd data-lc-el="value" class="mt-1 whitespace-pre-line break-words text-sm text-slate-900">
                            @if(!empty($field['href']))<a data-lc-el="link" href="{{ $field['href'] }}" @if(!empty($field['external'])) target="_blank" rel="noopener noreferrer" @endif class="underline underline-offset-2">{{ $field['value'] }}</a>@else{{ $field['value'] }}@endif
                        </dd>
                    </div>
                @endforeach
            </dl>
        @endif
        @if(count($links) > 0)
            <nav aria-label="Social and contact links" class="mt-5 flex flex-wrap gap-3">
                @foreach($links as $link)<a data-lc-el="link" href="{{ $link['url'] }}" target="_blank" rel="noopener noreferrer" class="break-words rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 underline-offset-2 hover:underline">{{ $link['label'] }}</a>@endforeach
            </nav>
        @endif
    </div>
</section>
