<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\PageBuilder\Models\LandingPage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

final class CheckoutFieldSettingsController extends Controller
{
    public function index(Request $request, CheckoutFields $fields)
    {
        Gate::authorize('manage-settings');
        return Inertia::render('Admin/CheckoutFields/Index', [
            'globalFields' => $fields->global(),
            'initialPageId' => $request->integer('page') ?: null,
            'landingPages' => LandingPage::query()->orderBy('title')->get(['id', 'title', 'checkout_fields_mode', 'checkout_fields']),
        ]);
    }

    public function update(Request $request, CheckoutFields $fields)
    {
        Gate::authorize('manage-settings');
        $input = $request->validate([
            'scope' => ['required', 'in:global,page'],
            'landing_page_id' => ['nullable', 'integer', 'exists:landing_pages,id'],
            'mode' => ['nullable', 'in:global,custom'],
            'fields' => ['nullable', 'array'],
        ]);
        if ($input['scope'] === 'global') {
            $fields->saveGlobal($input['fields'] ?? null);
        } else {
            $request->validate(['landing_page_id' => ['required', 'integer', 'exists:landing_pages,id'], 'mode' => ['required', 'in:global,custom']]);
            $page = LandingPage::query()->findOrFail($input['landing_page_id']);
            $page->checkout_fields_mode = $input['mode'];
            // Retain a previously customised configuration while temporarily using global settings.
            if ($input['mode'] === 'custom') $page->checkout_fields = CheckoutFieldDefinitions::validate($input['fields'] ?? null);
            $page->save();
        }
        return back()->with('success', 'Checkout fields saved successfully.');
    }
}
