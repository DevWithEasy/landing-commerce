@php
    use App\Modules\PageBuilder\Services\BusinessContactLinks;
    $safeColor = static fn ($v, $fallback) => is_string($v) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $v) ? $v : $fallback;
    $bg = $safeColor($props['backgroundColor'] ?? null, '#0f172a');
    $textColor = $safeColor($props['textColor'] ?? null, '#f8fafc');
    $linkColor = $safeColor($props['linkColor'] ?? null, '#cbd5e1');
    $desktop = in_array($props['desktopColumns'] ?? null, ['2', '3', '4'], true) ? $props['desktopColumns'] : '3';
    $mobile = in_array($props['mobileColumns'] ?? null, ['1', '2'], true) ? $props['mobileColumns'] : '1';
    $str = static fn ($key) => is_string($props[$key] ?? null) ? $props[$key] : '';
    $brand = $str('brandName'); $description = $str('brandDescription'); $contactHeading = $str('contactHeading');
    $address = $str('address'); $phoneText = $str('phone'); $emailText = $str('email'); $copyright = $str('copyright');
    $phone = BusinessContactLinks::phone($phoneText); $email = BusinessContactLinks::email($emailText);
    $rootDeclarations = $styleAttribute !== '' ? substr($styleAttribute, 7, -1) : '';
    $groups = [];
    foreach (array_slice(is_array($props['groups'] ?? null) ? $props['groups'] : [], 0, 6) as $group) {
        if (! is_array($group) || ($group['visible'] ?? true) === false) continue;
        $links = [];
        foreach (array_slice(is_array($group['links'] ?? null) ? $group['links'] : [], 0, 12) as $link) {
            if (! is_array($link) || ($link['visible'] ?? true) === false || ! is_string($link['label'] ?? null) || trim($link['label']) === '') continue;
            $url = BusinessContactLinks::navigation($link['url'] ?? null);
            if ($url !== '') $links[] = ['label' => $link['label'], 'url' => $url];
        }
        if (count($links)) $groups[] = ['title' => is_string($group['title'] ?? null) ? $group['title'] : '', 'links' => $links];
    }
@endphp
<footer class="lc-block-root lc-footer-root w-full" style="background-color: {{ $bg }}; color: {{ $textColor }}; {!! $rootDeclarations !!}">
    <style>.lc-footer-root{container-type:inline-size}.lc-footer-grid{display:grid;gap:2rem;grid-template-columns:repeat(var(--footer-mobile),minmax(0,1fr))}@@container (min-width:640px){.lc-footer-grid{grid-template-columns:repeat(var(--footer-desktop),minmax(0,1fr))}}</style>
    <div class="mx-auto max-w-7xl px-4 py-10">
        <div class="lc-footer-grid" style="--footer-mobile: {{ $mobile }}; --footer-desktop: {{ $desktop }}">
            @if($brand !== '' || $description !== '')<div class="min-w-0">
                @if($brand !== '')<h2 data-lc-el="brand" class="break-words text-xl font-bold">{{ $brand }}</h2>@endif
                @if($description !== '')<p data-lc-el="description" class="mt-3 whitespace-pre-line break-words text-sm leading-relaxed">{{ $description }}</p>@endif
            </div>@endif
            @if($address !== '' || $phoneText !== '' || $emailText !== '')<div class="min-w-0">
                @if($contactHeading !== '')<h2 data-lc-el="heading" class="mb-3 relative pl-3 font-semibold before:absolute before:left-0 before:top-1 before:h-4 before:w-1 before:rounded-full before:bg-primary-400/80">{{ $contactHeading }}</h2>@endif
                <div data-lc-el="contact" class="space-y-2 whitespace-pre-line break-words text-sm">
                    @if($address !== '')<p>{{ $address }}</p>@endif
                    @if($phoneText !== '')<p>@if($phone !== '')<a data-lc-el="link" style="color: {{ $linkColor }}" href="tel:{{ $phone }}">{{ $phoneText }}</a>@else{{ $phoneText }}@endif</p>@endif
                    @if($emailText !== '')<p>@if($email !== '')<a data-lc-el="link" style="color: {{ $linkColor }}" href="mailto:{{ rawurlencode($email) }}">{{ $emailText }}</a>@else{{ $emailText }}@endif</p>@endif
                </div>
            </div>@endif
            @foreach($groups as $group)<nav aria-label="{{ $group['title'] ?: 'Footer links' }}" class="min-w-0">
                @if($group['title'] !== '')<h2 data-lc-el="heading" class="mb-3 relative pl-3 break-words font-semibold before:absolute before:left-0 before:top-1 before:h-4 before:w-1 before:rounded-full before:bg-primary-400/80">{{ $group['title'] }}</h2>@endif
                <ul class="space-y-2">@foreach($group['links'] as $link)<li><a data-lc-el="link" style="color: {{ $linkColor }}" href="{{ $link['url'] }}" class="break-words text-sm underline-offset-2 hover:underline">{{ $link['label'] }}</a></li>@endforeach</ul>
            </nav>@endforeach
        </div>
        @if($copyright !== '')<p data-lc-el="copyright" class="mt-8 border-t border-white/10 pt-5 text-xs text-white/70 whitespace-pre-line break-words">{{ $copyright }}</p>@endif
    </div>
</footer>
