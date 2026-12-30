@php
    $pageTitle = $metaSeo['title'] ?? $landingPage->title;
    $metaDescription = $metaSeo['description'] ?? ($metaSeo['og_description'] ?? 'Exclusive deals and nationwide cash on delivery across Bangladesh.');
    $ogImage = $metaSeo['og_image'] ?? ($landingPage->product?->primaryImage?->url ?? '');
    $primaryColor = $settings['primaryColor'] ?? '#16a34a';
    $backgroundColor = $settings['backgroundColor'] ?? '#ffffff';
    $rawPageFont = is_string($settings['fontFamily'] ?? null) ? trim($settings['fontFamily']) : '';
    $hasExplicitPageFont = $rawPageFont !== '' && $rawPageFont !== 'Inter';
    $themeBodyFont = is_string($themeTokens['bodyFont'] ?? null) && trim($themeTokens['bodyFont']) !== ''
        ? trim($themeTokens['bodyFont'])
        : 'Inter, sans-serif';
    $fontFamily = $hasExplicitPageFont ? $rawPageFont : $themeBodyFont;
    if (preg_match('/[<>{};\\\\]/', $fontFamily) === 1) {
        $fontFamily = 'Hind Siliguri, Inter, sans-serif';
    }

    $astHasFooter = function (array $blocks) use (&$astHasFooter): bool {
        foreach ($blocks as $block) {
            if (($block['type'] ?? '') === 'FooterBlock' || $astHasFooter($block['children'] ?? [])) {
                return true;
            }
        }

        return false;
    };
    $hasFooterBlock = $astHasFooter($revision->ast_content['blocks'] ?? []);

    // Universal `--lc-*` theme tokens (printed on both the Builder Canvas and this
    // shell). Safe fallbacks keep older render callers working when the controller
    // did not pass `$themeTokens`.
    $lcTokens = array_merge([
        'primaryColor' => is_string($primaryColor) ? $primaryColor : '#16a34a',
        'primarySoft' => '#ffffff',
        'surfaceColor' => '#ffffff',
        'pageBgColor' => is_string($backgroundColor) ? $backgroundColor : '#ffffff',
        'inkColor' => '#1c1917',
        'mutedColor' => '#78716c',
        'headingFont' => is_string($fontFamily) ? $fontFamily : 'Inter, sans-serif',
        'bodyFont' => is_string($fontFamily) ? $fontFamily : 'Inter, sans-serif',
    ], is_array($themeTokens ?? null) ? $themeTokens : []);
@endphp
<!DOCTYPE html>
<html lang="bn" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @include('partials.store-favicon')
    <meta name="csrf-token" content="{{ csrf_token() }}">

    {{-- SEO Meta Tags --}}
    <title>{{ $pageTitle }}</title>
    <meta name="description" content="{{ e($metaDescription) }}">
    <link rel="canonical" href="{{ url()->current() }}">
    @if(!empty($metaSeo['keywords']))
        <meta name="keywords" content="{{ e($metaSeo['keywords']) }}">
    @endif

    @if($landingPage->product)
        @php
            $schemaVariants = $landingPage->product->variants;
            $schemaInStock = $schemaVariants->isEmpty()
                || $schemaVariants->contains(fn ($variant) => ! $variant->manage_stock || $variant->stock_quantity > 0);
            $productSchema = [
                '@context' => 'https://schema.org',
                '@type' => 'Product',
                'name' => $landingPage->product->title,
                'description' => $landingPage->product->short_description ?? ($landingPage->product->description ?? $pageTitle),
                'image' => array_values(array_filter([$ogImage, $landingPage->product->primaryImage?->url])),
                'offers' => [
                    '@type' => 'Offer',
                    'priceCurrency' => 'BDT',
                    'price' => (float) ($landingPage->product->sale_price ?? $landingPage->product->regular_price),
                    'availability' => $schemaInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                    'url' => url()->current(),
                ],
            ];
        @endphp
        <script type="application/ld+json">
        {!! json_encode($productSchema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}
        </script>
    @endif

    {{-- Open Graph / Facebook --}}
    <meta property="og:type" content="website">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta property="og:title" content="{{ e($pageTitle) }}">
    <meta property="og:description" content="{{ e($metaDescription) }}">
    @if(!empty($ogImage))
        <meta property="og:image" content="{{ e($ogImage) }}">
    @endif

    {{-- Twitter --}}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="{{ url()->current() }}">
    <meta name="twitter:title" content="{{ e($pageTitle) }}">
    <meta name="twitter:description" content="{{ e($metaDescription) }}">
    @if(!empty($ogImage))
        <meta name="twitter:image" content="{{ e($ogImage) }}">
    @endif

    {{-- Google Fonts Typography (Hind Siliguri, Tiro Bangla, Inter) --}}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700&family=Tiro+Bangla:ital@0;1&family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">

    {{-- Pre-compiled CSS & Fonts --}}
    @vite(['resources/css/app.css'])

    {{-- Dynamic Theme & Typography Tokens --}}
    <style>
        :root {
            --primary-color: {{ e($lcTokens['primaryColor']) }};
            --lc-primary: {{ e($lcTokens['primaryColor']) }};
            --lc-primary-soft: {{ e($lcTokens['primarySoft']) }};
            --lc-surface: {{ e($lcTokens['surfaceColor']) }};
            --lc-page-bg: {{ e($lcTokens['pageBgColor']) }};
            --lc-ink: {{ e($lcTokens['inkColor']) }};
            --lc-muted: {{ e($lcTokens['mutedColor']) }};
            --lc-heading-font: {{ e($hasExplicitPageFont ? $fontFamily : $lcTokens['headingFont']) }};
            --lc-body-font: {{ e($fontFamily) }};
            --font-sans: {!! $fontFamily !!};
            --font-serif: {!! $fontFamily !!};
        }
        body {
            background-color: {{ e($backgroundColor) }} !important;
            font-family: {!! $fontFamily !!} !important;
        }
    </style>

    {{-- Marketing Pixels & Analytics (Head) --}}
    {!! $trackingHead ?? '' !!}
</head>
<body class="lc-theme-scope font-sans antialiased text-slate-800">
    {{-- Marketing Pixels & Analytics (Body Noscript) --}}
    {!! $trackingBody ?? '' !!}

    @if(!empty($isPreview))
        <div class="bg-amber-500 text-slate-950 text-xs font-bold py-1.5 px-4 text-center sticky top-0 z-50 flex items-center justify-center gap-2 shadow-sm select-none">
            <span class="inline-block w-2 h-2 rounded-full bg-slate-900 animate-ping"></span>
            <span>প্রিভিউ মোড (Preview Mode) — বিল্ডার থেকে "Save Revision" করলে এই পেজটি স্বয়ংক্রিয়ভাবে রিলোড হবে।</span>
        </div>
    @endif

    <div class="min-h-screen flex flex-col justify-between">
        {{-- `container-type` matches the Builder Canvas surface so container-query
             responsive classes (`@min-[640px]:` etc.) resolve identically on the
             published page and inside nested Grid/Container blocks. --}}
        <main style="container-type: inline-size;">
            {!! $renderedBlocksHtml !!}
        </main>

        @unless($hasFooterBlock)
        <footer class="py-6 text-center text-xs text-slate-400 bg-slate-900 border-t border-slate-800">
            <div class="max-w-7xl mx-auto px-4 sm:px-6">
                <p>&copy; {{ date('Y') }} {{ $storeName ?? config('app.name', 'Landing Commerce') }}. All rights reserved.</p>
            </div>
        </footer>
        @endunless
    </div>

    @if(str_contains($renderedBlocksHtml, 'data-sr-carousel'))
        @include('partials.screenshot-review-scripts')
    @endif

    {{-- Page builder image carousel interactions --}}
    @if(str_contains($renderedBlocksHtml, 'data-lc-carousel'))
        @include('partials.image-carousel-scripts')
    @endif

    {{-- Progressive vanilla JS for countdown timers if present --}}
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            var timers = document.querySelectorAll('[data-target]');
            timers.forEach(function (el) {
                var targetStr = el.getAttribute('data-target');
                if (!targetStr) return;
                var target = new Date(targetStr).getTime();
                if (isNaN(target)) return;

                var boxes = el.querySelectorAll('.font-mono');
                if (boxes.length < 4) return;

                var interval = setInterval(function () {
                    var now = new Date().getTime();
                    var diff = Math.max(0, target - now);

                    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
                    var hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
                    var minutes = Math.floor((diff / (1000 * 60)) % 60);
                    var seconds = Math.floor((diff / 1000) % 60);

                    boxes[0].innerText = String(days).padStart(2, '0');
                    boxes[1].innerText = String(hours).padStart(2, '0');
                    boxes[2].innerText = String(minutes).padStart(2, '0');
                    boxes[3].innerText = String(seconds).padStart(2, '0');

                    if (diff <= 0) {
                        clearInterval(interval);
                    }
                }, 1000);
            });
        });
    </script>
    {{-- Cross-tab auto-reload listener for live builder preview --}}
    <script>
        (function () {
            var pageId = {{ $landingPage->id }};
            try {
                if (window.BroadcastChannel) {
                    var ch = new BroadcastChannel('lc_preview_' + pageId);
                    ch.onmessage = function (ev) {
                        if (ev && ev.data && ev.data.type === 'RELOAD_PREVIEW') {
                            window.location.reload();
                        }
                    };
                }
            } catch (e) {}

            window.addEventListener('storage', function (e) {
                if (e.key === 'lc_preview_reload_' + pageId) {
                    window.location.reload();
                }
            });
        })();
    </script>
</body>
</html>
