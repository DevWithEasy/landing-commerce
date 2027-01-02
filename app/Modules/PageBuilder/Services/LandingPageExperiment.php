<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageVisit;
use App\Support\Money;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\DB;

/** Shows page B to part of page A's visitors, at page A's address, and compares their orders. */
final class LandingPageExperiment
{
    /** Fewer visitors than this per version say nothing about which one sells better. */
    private const MIN_VISITORS = 100;

    /** @return array{0: LandingPage, 1: string} the page to show and its test version ('' outside a test) */
    public function choose(LandingPage $page, Request $request): array
    {
        if (! $this->running($page)) {
            return [$page, ''];
        }
        $pageB = LandingPage::query()->live()->whereKey($page->ab_page_id)->whereNotNull('published_revision_id')
            ->with(['product.variants.images', 'product.images', 'product.primaryImage', 'publishedRevision'])->first();
        if ($pageB === null) {
            return [$page, ''];
        }
        $variant = $this->remembered($page, $request);
        if ($variant === null) {
            $variant = random_int(1, 100) <= $page->ab_split ? 'b' : 'a';
            Cookie::queue($this->cookie($page), $page->ab_started_at->getTimestamp().':'.$variant, 30 * 24 * 60, null, null, null, true, false, 'lax');
        }

        return [$variant === 'b' ? $pageB : $page, $variant];
    }

    /** The version an order came from, read from the same cookie that chose the page. */
    public function variantOf(?int $landingPageId, Request $request): ?string
    {
        if ($landingPageId === null) {
            return null;
        }
        $tests = LandingPage::query()->whereNotNull('ab_page_id')->whereNull('ab_ended_at')
            ->where(fn ($q) => $q->whereKey($landingPageId)->orWhere('ab_page_id', $landingPageId))->get();
        foreach ($tests as $page) {
            $variant = $this->remembered($page, $request);
            if ($variant === ($page->id === $landingPageId ? 'a' : 'b')) {
                return $variant;
            }
        }

        return null;
    }

    public function start(LandingPage $page, LandingPage $pageB, int $split): void
    {
        DB::transaction(function () use ($page, $pageB, $split): void {
            // Today's rows from an earlier test would otherwise count towards this one.
            foreach (LandingPageVisit::query()->whereIn('landing_page_id', [$page->id, $pageB->id])->where('variant', '!=', '')
                ->where('visit_date', now(LandingPageReport::TIMEZONE)->toDateString())->get() as $row) {
                $plain = LandingPageVisit::query()->firstOrCreate(
                    ['landing_page_id' => $row->landing_page_id, 'visit_date' => $row->visit_date, 'variant' => '', 'source' => $row->source],
                    ['views' => 0, 'visitors' => 0],
                );
                $plain->increment('views', (int) $row->views, ['visitors' => $plain->visitors + $row->visitors]);
                $row->delete();
            }
            $page->update(['ab_page_id' => $pageB->id, 'ab_split' => $split, 'ab_started_at' => now(), 'ab_ended_at' => null]);
        });
    }

    /** @return array<string, mixed>|null */
    public function report(LandingPage $page): ?array
    {
        if ($page->ab_page_id === null || $page->ab_started_at === null) {
            return null;
        }
        $pageB = LandingPage::query()->find($page->ab_page_id);
        $a = $this->results($page->id, 'a', $page);
        $b = $this->results((int) $page->ab_page_id, 'b', $page);

        return [
            'running' => $this->running($page),
            'page_b' => $pageB?->only(['id', 'title', 'slug']),
            'split' => $page->ab_split,
            'started_at' => $page->ab_started_at->toIso8601String(),
            'ended_at' => $page->ab_ended_at?->toIso8601String(),
            'a' => LandingPageReport::present($a),
            'b' => LandingPageReport::present($b),
            'winner' => self::winner($a['visitors'], $a['orders'], $b['visitors'], $b['orders']),
        ];
    }

    /** 'a' or 'b' once the difference is unlikely to be chance (two-proportion test at 95%), otherwise null. */
    public static function winner(int $visitorsA, int $ordersA, int $visitorsB, int $ordersB): ?string
    {
        if (min($visitorsA, $visitorsB) < self::MIN_VISITORS || $ordersA + $ordersB < 10) {
            return null;
        }
        $rateA = min(1, $ordersA / $visitorsA);
        $rateB = min(1, $ordersB / $visitorsB);
        $pooled = min(1, ($ordersA + $ordersB) / ($visitorsA + $visitorsB));
        $error = sqrt($pooled * (1 - $pooled) * (1 / $visitorsA + 1 / $visitorsB));
        if ($error <= 0 || abs($rateA - $rateB) / $error < 1.96) {
            return null;
        }

        return $rateA > $rateB ? 'a' : 'b';
    }

    private function running(LandingPage $page): bool
    {
        return $page->ab_page_id !== null && $page->ab_started_at !== null && $page->ab_ended_at === null;
    }

    private function cookie(LandingPage $page): string
    {
        return "lc_ab_{$page->id}";
    }

    private function remembered(LandingPage $page, Request $request): ?string
    {
        $value = $request->cookie($this->cookie($page));
        [$test, $variant] = array_pad(explode(':', is_string($value) ? $value : '', 2), 2, '');

        return $page->ab_started_at !== null && $test === (string) $page->ab_started_at->getTimestamp() && in_array($variant, ['a', 'b'], true) ? $variant : null;
    }

    /** @return array{views: int, visitors: int, orders: int, counted_orders: int, revenue_cents: int} */
    private function results(int $pageId, string $variant, LandingPage $test): array
    {
        $visits = LandingPageVisit::query()->where('landing_page_id', $pageId)->where('variant', $variant)
            ->where('visit_date', '>=', $test->ab_started_at->copy()->setTimezone(LandingPageReport::TIMEZONE)->toDateString());
        $orders = Order::query()->where('landing_page_id', $pageId)->where('landing_variant', $variant)->where('created_at', '>=', $test->ab_started_at);
        foreach ([[$visits, 'visit_date'], [$orders, 'created_at']] as [$query, $column]) {
            if ($test->ab_ended_at !== null) {
                $query->where($column, '<=', $column === 'created_at' ? $test->ab_ended_at : $test->ab_ended_at->copy()->setTimezone(LandingPageReport::TIMEZONE)->toDateString());
            }
        }
        $count = (clone $orders)->count();
        $revenue = 0;
        foreach ($orders->whereNotIn('status', OrderStateMachine::RESTOCK_STATUSES)->pluck('total') as $total) {
            $revenue += Money::cents((string) $total);
        }

        return [
            'views' => (int) (clone $visits)->sum('views'), 'visitors' => (int) $visits->sum('visitors'),
            'orders' => $count, 'counted_orders' => $count, 'revenue_cents' => $revenue,
        ];
    }
}
