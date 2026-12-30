<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\LandingPageExperiment;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LandingPageExperimentController extends Controller
{
    use AdminValidationLanguage;

    public function store(LandingPage $landingPage, Request $request, LandingPageExperiment $experiment): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');
        $bn = $this->usesBengaliAdminLanguage($request);
        $validated = $request->validate([
            'page_b_id' => ['required', 'integer', Rule::exists('landing_pages', 'id')->where('status', 'published')->whereNotNull('published_revision_id'), Rule::notIn([$landingPage->id])],
            'split' => ['required', 'integer', 'min:10', 'max:90'],
        ], $this->adminValidationMessages($request), $bn ? ['page_b_id' => 'দ্বিতীয় পেজ', 'split' => 'ভাগ'] : ['page_b_id' => 'second page']);

        $pageIds = [$landingPage->id, (int) $validated['page_b_id']];
        $busy = LandingPage::query()->whereNotNull('ab_page_id')->whereNull('ab_ended_at')
            ->where(fn ($q) => $q->whereIn('id', $pageIds)->orWhereIn('ab_page_id', $pageIds))->exists();
        if ($busy) {
            throw ValidationException::withMessages(['page_b_id' => $bn ? 'এই দুই পেজের একটি অন্য একটি চলমান A/B test-এ আছে। আগে সেটি বন্ধ করুন।' : 'One of these pages is already in a running A/B test. Stop that test first.']);
        }
        $experiment->start($landingPage, LandingPage::query()->findOrFail($validated['page_b_id']), (int) $validated['split']);

        return back()->with('success', $bn ? 'A/B test শুরু হয়েছে।' : 'A/B test started.');
    }

    public function destroy(LandingPage $landingPage, Request $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');
        if ($landingPage->ab_page_id !== null && $landingPage->ab_ended_at === null) {
            $landingPage->update(['ab_ended_at' => now()]);
        }

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? 'A/B test বন্ধ হয়েছে। সবাই এখন মূল পেজ দেখবেন।' : 'A/B test stopped. Everyone now sees the original page.');
    }
}
