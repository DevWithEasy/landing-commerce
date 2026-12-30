<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Actions;

use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageVisit;
use App\Modules\PageBuilder\Services\LandingPageReport;
use App\Modules\Tracking\Support\CampaignAttribution;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/** Adds one visit to the page's daily totals; bots, prefetches and staff are not counted. */
final class RecordLandingPageVisitAction
{
    /** A made-up utm_source on every request must not be able to grow the table without limit. */
    private const MAX_SOURCES_PER_DAY = 50;

    private const BOTS = '/(?<!cu)bot|crawl|spider|slurp|facebookexternalhit|meta-external|facebookcatalog|preview|headless|lighthouse|pingdom|uptime|curl|wget|python|java\/|go-http|okhttp|axios|node-fetch|postman/i';

    public function execute(LandingPage $page, Request $request, string $variant = ''): void
    {
        if (! $this->countable($request)) {
            return;
        }

        $date = now(LandingPageReport::TIMEZONE)->toDateString();
        $cookie = "lc_seen_{$page->id}";
        $seen = "{$date}{$variant}";
        $firstToday = $request->cookie($cookie) !== $seen;
        if ($firstToday) {
            Cookie::queue($cookie, $seen, 24 * 60, null, null, null, true, false, 'lax');
        }

        try {
            $key = [
                'landing_page_id' => $page->id, 'visit_date' => $date, 'variant' => $variant,
                'source' => (string) CampaignAttribution::current($request)['source'],
            ];
            $today = LandingPageVisit::query()->where('landing_page_id', $page->id)->where('visit_date', $date);
            if (! (clone $today)->where('source', $key['source'])->exists()
                && (clone $today)->distinct()->count('source') >= self::MAX_SOURCES_PER_DAY) {
                $key['source'] = 'other';
            }
            LandingPageVisit::query()->upsert(
                [[...$key, 'views' => 1, 'visitors' => $firstToday ? 1 : 0]],
                ['landing_page_id', 'visit_date', 'variant', 'source'],
                [
                    'views' => DB::raw('landing_page_visits.views + 1'),
                    'visitors' => DB::raw('landing_page_visits.visitors + '.($firstToday ? 1 : 0)),
                ],
            );
        } catch (\Throwable $exception) {
            // Counting must never stop a customer from seeing the page.
            Log::warning('Landing page visit was not counted.', ['landing_page_id' => $page->id, 'error' => $exception->getMessage()]);
        }
    }

    private function countable(Request $request): bool
    {
        $agent = (string) $request->userAgent();
        $purpose = $request->headers->get('Sec-Purpose', '').$request->headers->get('Purpose', '');

        return $request->isMethod('GET') && auth()->guest() && $agent !== ''
            && ! str_contains($purpose, 'prefetch') && preg_match(self::BOTS, $agent) !== 1;
    }
}
