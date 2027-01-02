<?php

declare(strict_types=1);

namespace App\Modules\Settings\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Settings\Actions\ApplyIndustryThemePresetAction;
use App\Modules\Settings\Actions\UndoIndustryThemePresetAction;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\IndustryThemePresets;
use App\Modules\Settings\Support\ThemePresetSamples;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

final class ThemePresetController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(private readonly SettingsService $settings) {}

    public function index(): Response
    {
        Gate::authorize('manage-appearance');
        $active = $this->settings->get('storefront.active_theme_preset');

        return Inertia::render('Admin/Appearance/Presets', [
            'presets' => IndustryThemePresets::all(),
            'activePreset' => is_string($active) && in_array($active, IndustryThemePresets::ids(), true) ? $active : null,
            'canUndo' => $this->settings->has(ApplyIndustryThemePresetAction::SNAPSHOT_KEY),
            'currentStoreName' => (string) $this->settings->get('store.name', config('app.name', 'Landing Commerce')),
            'currentColors' => $this->settings->getStorefrontColors(),
            'samples' => ThemePresetSamples::get(),
            'currentLogoUrl' => (string) $this->settings->get('store.logo_url', ''),
        ]);
    }

    public function apply(Request $request, ApplyIndustryThemePresetAction $action): RedirectResponse
    {
        Gate::authorize('manage-appearance');
        $bn = $this->usesBengaliAdminLanguage($request);
        $validated = $request->validate(
            [
                'preset_id' => ['required', 'string', Rule::in(IndustryThemePresets::ids())],
                'scope' => ['sometimes', 'required', 'string', Rule::in(ApplyIndustryThemePresetAction::SCOPES)],
            ],
            $this->adminValidationMessages($request),
            $bn ? ['preset_id' => 'থিম প্রিসেট', 'scope' => 'কী প্রয়োগ হবে'] : ['preset_id' => 'theme preset', 'scope' => 'what to apply'],
        );
        $action->execute($validated['preset_id'], $validated['scope'] ?? 'all');

        return back()->with('success', $bn ? 'থিম প্রিসেট প্রয়োগ করা হয়েছে। চাইলে আগের থিমে ফিরে যেতে পারবেন।' : 'Theme preset applied. You can undo the last preset.');
    }

    public function undo(Request $request, UndoIndustryThemePresetAction $action): RedirectResponse
    {
        Gate::authorize('manage-appearance');
        $restored = $action->execute();
        $bn = $this->usesBengaliAdminLanguage($request);

        return back()->with('success', $restored
            ? ($bn ? 'আগের থিম ফিরিয়ে আনা হয়েছে।' : 'Previous theme restored.')
            : ($bn ? 'ফিরিয়ে আনার মতো আগের থিম নেই।' : 'There is no previous theme to restore.'));
    }
}
