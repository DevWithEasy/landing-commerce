@php
    // Uploads use unique filenames, so changing the image also changes the browser cache key.
    $storeFavicon = '';
    try {
        $faviconValue = (string) app(\App\Modules\Settings\Services\SettingsService::class)->get('store.favicon_url', '');
        $safeFavicon = \App\Modules\Settings\Support\HeaderFooterConfig::sanitizeSafeUrl($faviconValue);
        if (str_starts_with($safeFavicon, '/') || preg_match('~^https?://~i', $safeFavicon)) {
            $storeFavicon = $safeFavicon;
        }
    } catch (\Throwable) {
        // Installer and error pages must remain usable before settings are available.
    }
@endphp
@if($storeFavicon !== '')
    <link rel="icon" href="{{ $storeFavicon }}">
@endif
