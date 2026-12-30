<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        @include('partials.store-favicon')
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'Landing Commerce') }}</title>

        {{-- Google Fonts for Velure Storefront & Page Builder Typography (Fraunces, Inter, Hind Siliguri, Tiro Bangla) --}}
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Hind+Siliguri:wght@300;400;500;600;700&family=Tiro+Bangla:ital@0;1&family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">

        @viteReactRefresh
        @vite(['resources/js/app.tsx', 'resources/css/app.css'])
        @inertiaHead

        {{-- Marketing Pixels & Analytics (Public Routes Only) --}}
        @php
            $isPublicRoute = ! request()->is('admin*') && ! request()->is('login*');
            $trackingService = app(\App\Modules\Tracking\Services\TrackingService::class);
            $isThemePreview = request()->attributes->has('theme_preview');
            $globalTracking = $isPublicRoute && ! $isThemePreview ? $trackingService->getResolvedSettings(request()->attributes->get('tracking_landing_page'), false) : null;
        @endphp
        @if($isPublicRoute && $globalTracking)
            {!! $trackingService->renderHeadScripts($globalTracking) !!}
        @endif

        {{-- Admin-customized storefront typography & colors (allowlisted keys, sanitized CSS values only) --}}
        @php
            $globalFontFamily = '';
            $storefrontColorCss = '';
            try {
                $settingsService = app(\App\Modules\Settings\Services\SettingsService::class);
                $globalFontFamily = $settingsService->resolveBuilderFontFamily();
                if ($isPublicRoute) {
                    $storefrontColorCss = $settingsService->renderStorefrontColorCss();
                }
            } catch (\Throwable) {
                $globalFontFamily = '';
                $storefrontColorCss = '';
            }
        @endphp
        @if($globalFontFamily !== '')
            <style id="theme-typography">:root{--font-sans:{!! $globalFontFamily !!};--font-serif:{!! $globalFontFamily !!};}</style>
        @endif
        @if($storefrontColorCss !== '')
            <style id="storefront-colors">{!! $storefrontColorCss !!}</style>
        @endif
    </head>
    <body class="font-sans antialiased">
        @if($isPublicRoute && $globalTracking)
            {!! $trackingService->renderBodyScripts($globalTracking) !!}
        @endif
        @inertia
    </body>
</html>
