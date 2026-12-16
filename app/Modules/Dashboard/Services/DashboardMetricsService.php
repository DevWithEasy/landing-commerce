<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Services;

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Customer\Models\Customer;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardMetricsService
{
    /** @var list<string> */
    private const EXCLUDED_SALES_STATUSES = ['cancelled', 'returned', 'spam'];

    /** @var list<string> */
    private const PIPELINE_STATUSES = [
        'pending',
        'confirmed',
        'processing',
        'handed_to_courier',
        'in_transit',
        'delivered',
        'returned',
        'cancelled',
        'spam',
    ];

    /**
     * Build complete dashboard summary payload for admin overview.
     *
     * @return array<string, mixed>
     */
    public function getSummary(): array
    {
        $now = Carbon::now();
        $todayStart = $now->copy()->startOfDay();
        $todayEnd = $now->copy()->endOfDay();
        $yesterdayStart = $now->copy()->subDay()->startOfDay();
        $yesterdayEnd = $now->copy()->subDay()->endOfDay();

        // Today vs Yesterday metrics
        $todayOrdersCount = Order::query()
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->count();

        $todaySales = (float) Order::query()
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->whereNotIn('status', self::EXCLUDED_SALES_STATUSES)
            ->sum('total');

        $todayDeliveredRevenue = (float) Order::query()
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'delivered')
            ->sum('total');

        $todayPendingCount = Order::query()
            ->whereBetween('created_at', [$todayStart, $todayEnd])
            ->where('status', 'pending')
            ->count();

        $yesterdayOrdersCount = Order::query()
            ->whereBetween('created_at', [$yesterdayStart, $yesterdayEnd])
            ->count();

        $yesterdaySales = (float) Order::query()
            ->whereBetween('created_at', [$yesterdayStart, $yesterdayEnd])
            ->whereNotIn('status', self::EXCLUDED_SALES_STATUSES)
            ->sum('total');

        // Overall metrics
        $totalOrders = Order::query()->count();
        $validOrdersQuery = Order::query()->whereNotIn('status', self::EXCLUDED_SALES_STATUSES);
        $validOrdersCount = (clone $validOrdersQuery)->count();
        $totalSales = (float) (clone $validOrdersQuery)->sum('total');
        $deliveredRevenue = (float) Order::query()->where('status', 'delivered')->sum('total');
        $averageOrderValue = $validOrdersCount > 0 ? round($totalSales / $validOrdersCount, 2) : 0.0;

        // Pipeline counts
        $rawCounts = Order::query()
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status')
            ->all();

        $pipeline = [];
        foreach (self::PIPELINE_STATUSES as $status) {
            $pipeline[$status] = (int) ($rawCounts[$status] ?? 0);
        }

        $finalizedOrders = $pipeline['delivered'] + $pipeline['returned'] + $pipeline['cancelled'];
        $deliveryRate = $finalizedOrders > 0
            ? round(($pipeline['delivered'] / $finalizedOrders) * 100, 1)
            : 0.0;

        // Catalog & Storefront counts
        $totalProducts = Product::query()->count();
        $activeProducts = Product::query()->where('status', 'active')->count();
        $outOfStockProducts = Product::query()->outOfStock()->count();
        $lowStockVariantsCount = ProductVariant::query()
            ->where('manage_stock', true)
            ->where('stock_quantity', '<=', 5)
            ->count();

        $totalCustomers = Customer::query()->count();
        $totalLandingPages = LandingPage::query()->count();
        $publishedLandingPages = LandingPage::query()->where('status', 'published')->count();

        // Last 7 Days trend (PHP-bucketed for SQLite + MySQL portability)
        $sevenDaysStart = $now->copy()->subDays(6)->startOfDay();
        $recentWeekOrders = Order::query()
            ->select(['created_at', 'total', 'status'])
            ->where('created_at', '>=', $sevenDaysStart)
            ->get();

        $dailyBuckets = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i);
            $key = $day->format('Y-m-d');
            $dailyBuckets[$key] = [
                'date' => $key,
                'label' => $day->format('D, d M'),
                'short_label' => $day->format('d M'),
                'orders' => 0,
                'sales' => 0.0,
            ];
        }

        foreach ($recentWeekOrders as $order) {
            $key = Carbon::parse($order->created_at)->format('Y-m-d');
            if (! isset($dailyBuckets[$key])) {
                continue;
            }
            $dailyBuckets[$key]['orders']++;
            if (! in_array($order->status, self::EXCLUDED_SALES_STATUSES, true)) {
                $dailyBuckets[$key]['sales'] = round($dailyBuckets[$key]['sales'] + (float) $order->total, 2);
            }
        }

        // Top Selling Products (valid orders)
        $topProducts = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereNotIn('orders.status', self::EXCLUDED_SALES_STATUSES)
            ->select(
                'order_items.product_id',
                'order_items.product_title as title',
                DB::raw('SUM(order_items.quantity) as units_sold'),
                DB::raw('SUM(order_items.total_price) as revenue')
            )
            ->groupBy('order_items.product_id', 'order_items.product_title')
            ->orderByDesc('units_sold')
            ->limit(5)
            ->get()
            ->map(static fn ($row): array => [
                'product_id' => $row->product_id ? (int) $row->product_id : null,
                'title' => (string) $row->title,
                'units_sold' => (int) $row->units_sold,
                'revenue' => round((float) $row->revenue, 2),
            ])
            ->values()
            ->all();

        // Low stock variants list
        $lowStockAlerts = ProductVariant::query()
            ->with('product:id,title,status')
            ->where('manage_stock', true)
            ->where('stock_quantity', '<=', 5)
            ->whereHas('product', fn ($q) => $q->where('status', 'active'))
            ->orderBy('stock_quantity')
            ->limit(6)
            ->get()
            ->map(static fn (ProductVariant $variant): array => [
                'id' => $variant->id,
                'product_id' => $variant->product_id,
                'product_title' => $variant->product?->title ?? 'Unknown Product',
                'variant_name' => $variant->name,
                'sku' => $variant->sku,
                'stock_quantity' => (int) $variant->stock_quantity,
            ])
            ->values()
            ->all();

        // Recent Orders
        $recentOrders = Order::query()
            ->withCount('items')
            ->latest('id')
            ->limit(8)
            ->get()
            ->map(static fn (Order $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'district' => $order->district,
                'total' => round((float) $order->total, 2),
                'status' => $order->status,
                'payment_method' => $order->payment_method,
                'items_count' => (int) ($order->items_count ?? 0),
                'created_at_human' => $order->created_at?->diffForHumans() ?? '',
                'created_at_local' => $order->created_at?->format('Y-m-d H:i:s'),
            ])
            ->values()
            ->all();

        return [
            'today' => [
                'orders' => $todayOrdersCount,
                'sales' => round($todaySales, 2),
                'delivered_revenue' => round($todayDeliveredRevenue, 2),
                'pending_orders' => $todayPendingCount,
                'yesterday_orders' => $yesterdayOrdersCount,
                'yesterday_sales' => round($yesterdaySales, 2),
            ],
            'overall' => [
                'total_sales' => round($totalSales, 2),
                'delivered_revenue' => round($deliveredRevenue, 2),
                'total_orders' => $totalOrders,
                'average_order_value' => $averageOrderValue,
                'delivery_rate' => $deliveryRate,
                'total_products' => $totalProducts,
                'active_products' => $activeProducts,
                'out_of_stock_products' => $outOfStockProducts,
                'low_stock_variants' => $lowStockVariantsCount,
                'total_customers' => $totalCustomers,
                'total_landing_pages' => $totalLandingPages,
                'published_landing_pages' => $publishedLandingPages,
            ],
            'pipeline' => $pipeline,
            'last7Days' => array_values($dailyBuckets),
            'topProducts' => $topProducts,
            'lowStockAlerts' => $lowStockAlerts,
            'recentOrders' => $recentOrders,
        ];
    }
}
