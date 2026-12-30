<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\LandingPageExperiment;
use App\Modules\PageBuilder\Services\LandingPageReport;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageReportController extends Controller
{
    private const RANGES = [7, 30, 90];

    public function show(LandingPage $landingPage, Request $request, LandingPageReport $report, LandingPageExperiment $experiment): Response
    {
        Gate::authorize('manage-landing-pages');
        $days = (int) $request->query('days', '30');

        return Inertia::render('Admin/LandingPages/Report', [
            'landingPage' => $landingPage->only(['id', 'title', 'slug', 'status']),
            'experiment' => $experiment->report($landingPage),
            'testPages' => LandingPage::query()->where('status', 'published')->whereNotNull('published_revision_id')
                ->whereKeyNot($landingPage->id)->orderBy('title')->get(['id', 'title', 'slug']),
            'report' => $report->build($landingPage, in_array($days, self::RANGES, true) ? $days : 30),
        ]);
    }
}
