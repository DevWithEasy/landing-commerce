<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageVisit;
use App\Modules\Tracking\Support\CampaignAttribution;
use App\Support\Money;
use Carbon\CarbonImmutable;

/** Visits, orders and conversion for one landing page, by day and by traffic source. */
final class LandingPageReport
{
    /** Days start and end at the store's midnight, not at UTC midnight. */
    public const TIMEZONE = 'Asia/Dhaka';

    /** @return array<string, mixed> */
    public function build(LandingPage $page, int $days): array
    {
        $today = CarbonImmutable::now(self::TIMEZONE)->startOfDay();
        $from = $today->subDays($days - 1);
        $empty = ['views' => 0, 'visitors' => 0, 'orders' => 0, 'counted_orders' => 0, 'revenue_cents' => 0];

        $daily = [];
        for ($day = $from; $day->lte($today); $day = $day->addDay()) {
            $daily[$day->toDateString()] = $empty;
        }
        $total = $empty;
        $sources = [];
        $campaigns = [];

        // Orders from before counting began have no visits to compare with, so they stay out of the rate.
        $countingSince = LandingPageVisit::query()->where('landing_page_id', $page->id)->min('visit_date');
        $countingSince = is_string($countingSince) ? substr($countingSince, 0, 10) : null;

        $visits = LandingPageVisit::query()->where('landing_page_id', $page->id)
            ->where('visit_date', '>=', $from->toDateString())->get();
        foreach ($visits as $visit) {
            $date = substr((string) $visit->visit_date, 0, 10);
            $sources[$visit->source] ??= $empty;
            foreach (['views', 'visitors'] as $field) {
                $total[$field] += (int) $visit->{$field};
                $sources[$visit->source][$field] += (int) $visit->{$field};
                if (isset($daily[$date])) {
                    $daily[$date][$field] += (int) $visit->{$field};
                }
            }
        }

        $orders = Order::query()->where('landing_page_id', $page->id)->where('created_at', '>=', $from->utc())
            ->select(['id', 'status', 'total', 'traffic_source', 'attribution', 'created_at'])->lazyById(1000);
        foreach ($orders as $order) {
            $date = $order->created_at->setTimezone(self::TIMEZONE)->toDateString();
            $source = $order->traffic_source ?? CampaignAttribution::DIRECT;
            $campaign = $order->attribution['utm_campaign'] ?? null;
            $add = [
                'orders' => 1,
                'counted_orders' => $countingSince !== null && $date >= $countingSince ? 1 : 0,
                'revenue_cents' => in_array($order->status, OrderStateMachine::RESTOCK_STATUSES, true) ? 0 : Money::cents((string) $order->total),
            ];
            $sources[$source] ??= $empty;
            if (is_string($campaign) && $campaign !== '') {
                $campaigns[$campaign] ??= $empty;
            }
            foreach ($add as $field => $amount) {
                $total[$field] += $amount;
                $sources[$source][$field] += $amount;
                if (isset($daily[$date])) {
                    $daily[$date][$field] += $amount;
                }
                if (is_string($campaign) && $campaign !== '') {
                    $campaigns[$campaign][$field] += $amount;
                }
            }
        }

        $rows = static function (array $groups, string $key): array {
            $rows = [];
            foreach ($groups as $name => $values) {
                $rows[] = [$key => (string) $name] + self::present($values);
            }

            return $rows;
        };
        $byResult = static fn (array $a, array $b): int => [$b['orders'], $b['visitors']] <=> [$a['orders'], $a['visitors']];
        uasort($sources, $byResult);
        uasort($campaigns, $byResult);

        return [
            'days' => $days,
            'counting_since' => $countingSince,
            'total' => self::present($total),
            'daily' => $rows($daily, 'date'),
            'sources' => $rows(array_slice($sources, 0, 30, true), 'source'),
            'campaigns' => $rows(array_slice($campaigns, 0, 30, true), 'campaign'),
        ];
    }

    /**
     * @param  array{views: int, visitors: int, orders: int, counted_orders: int, revenue_cents: int}  $values
     * @return array{views: int, visitors: int, orders: int, revenue: string, conversion: float|null}
     */
    public static function present(array $values): array
    {
        return [
            'views' => $values['views'],
            'visitors' => $values['visitors'],
            'orders' => $values['orders'],
            'revenue' => Money::format($values['revenue_cents']),
            'conversion' => $values['visitors'] > 0 ? round($values['counted_orders'] / $values['visitors'] * 100, 2) : null,
        ];
    }
}
