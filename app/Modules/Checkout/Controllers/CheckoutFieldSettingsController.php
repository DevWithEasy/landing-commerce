<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

final class CheckoutFieldSettingsController extends Controller
{
    use AdminValidationLanguage;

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
        $messages = $this->adminValidationMessages($request);
        $attributes = $this->adminValidationAttributes($request);
        $bengali = $this->usesBengaliAdminLanguage($request);
        $input = $request->validate([
            'scope' => ['required', 'in:global,page'],
            'landing_page_id' => ['nullable', 'integer', 'exists:landing_pages,id'],
            'mode' => ['nullable', 'in:global,custom'],
            'fields' => ['nullable', 'array'],
        ], $messages, $attributes);
        if ($input['scope'] === 'global') {
            $fields->saveGlobal($input['fields'] ?? null, $messages, $attributes, $bengali);
        } else {
            $request->validate(['landing_page_id' => ['required', 'integer', 'exists:landing_pages,id'], 'mode' => ['required', 'in:global,custom']], $messages, $attributes);
            $page = LandingPage::query()->findOrFail($input['landing_page_id']);
            $page->checkout_fields_mode = $input['mode'];
            // Retain a previously customised configuration while temporarily using global settings.
            if ($input['mode'] === 'custom') {
                $page->checkout_fields = CheckoutFieldDefinitions::validate($input['fields'] ?? null, $messages, $attributes, $bengali);
            }
            $page->save();
        }

        return back()->with('success', $bengali ? 'চেকআউট ফিল্ড সফলভাবে সংরক্ষণ করা হয়েছে।' : 'Checkout fields saved successfully.');
    }
}
