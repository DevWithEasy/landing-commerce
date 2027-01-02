<?php

declare(strict_types=1);

namespace App\Modules\Settings\Middleware;

use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\IndustryThemePresets;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/** Lets appearance managers see the real storefront in a preset for one request; nothing is saved. */
final class PreviewThemePresetMiddleware
{
    public const QUERY_KEY = 'theme_preview';

    public function __construct(
        private readonly SettingsService $settings,
        private readonly ApplyIndustryThemePresetAction $presets,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $presetId = $request->query(self::QUERY_KEY);
        $user = $request->user('web');
        if (! is_string($presetId) || ! $request->isMethod('GET') || $request->is('admin*') || $user === null || Gate::forUser($user)->denies('manage-appearance')) {
            return $next($request);
        }
        $preset = IndustryThemePresets::find($presetId);
        if ($preset === null) {
            return $next($request);
        }

        $request->attributes->set(self::QUERY_KEY, $presetId);
        $this->settings->usePreviewValues($this->presets->resolve($preset));
        try {
            $response = $next($request);
        } finally {
            $this->settings->usePreviewValues([]);
        }
        $response->headers->set('Cache-Control', 'no-store, private');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}
