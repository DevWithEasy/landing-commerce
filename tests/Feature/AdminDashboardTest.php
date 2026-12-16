<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\PageBuilder\Models\LandingPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('guest visiting admin dashboard is redirected to login', function () {
    $this->get('/admin')->assertRedirect('/login');
});

test('authenticated admin receives accurate today and overall ecommerce summary on dashboard', function () {
    $admin = User::factory()->create(['role' => 'super_admin']);

    $product = Product::create([
        'title' => '20 Inch Jumbo Water Filter',
        'slug' => 'jumbo-water-filter',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'status' => 'active',
        'has_variants' => false,
    ]);

    $variant = ProductVariant::create([
        'product_id' => $product->id,
        'sku' => 'JWF-001',
        'name' => 'Standard',
        'regular_price' => 4500.00,
        'sale_price' => 3500.00,
        'stock_quantity' => 3,
        'manage_stock' => true,
    ]);

    LandingPage::create([
        'title' => 'Jumbo Filter Deal',
        'slug' => 'jumbo-filter-deal',
        'status' => 'published',
    ]);

    // 1. Delivered order today (counts in today sales, total sales, delivered revenue)
    $deliveredOrder = Order::create([
        'order_number' => 'ORD-20261214-000001',
        'idempotency_key' => 'idem-dash-1',
        'customer_name' => 'Rahim Uddin',
        'customer_phone' => '01711111111',
        'delivery_address' => 'Dhanmondi, Dhaka',
        'district' => 'Dhaka',
        'subtotal' => 3500.00,
        'shipping_fee' => 0.00,
        'discount' => 0.00,
        'total' => 3500.00,
        'payment_method' => 'cod',
        'payment_status' => 'paid',
        'status' => 'delivered',
    ]);

    OrderItem::create([
        'order_id' => $deliveredOrder->id,
        'product_id' => $product->id,
        'variant_id' => $variant->id,
        'product_title' => $product->title,
        'variant_name' => $variant->name,
        'unit_price' => 3500.00,
        'quantity' => 1,
        'total_price' => 3500.00,
    ]);

    // 2. Pending order today (counts in today & total sales, not delivered)
    $pendingOrder = Order::create([
        'order_number' => 'ORD-20261214-000002',
        'idempotency_key' => 'idem-dash-2',
        'customer_name' => 'Karim Hasan',
        'customer_phone' => '01722222222',
        'delivery_address' => 'Uttara, Dhaka',
        'district' => 'Dhaka',
        'subtotal' => 7000.00,
        'shipping_fee' => 0.00,
        'discount' => 0.00,
        'total' => 7000.00,
        'payment_method' => 'cod',
        'payment_status' => 'unpaid',
        'status' => 'pending',
    ]);

    OrderItem::create([
        'order_id' => $pendingOrder->id,
        'product_id' => $product->id,
        'variant_id' => $variant->id,
        'product_title' => $product->title,
        'variant_name' => $variant->name,
        'unit_price' => 3500.00,
        'quantity' => 2,
        'total_price' => 7000.00,
    ]);

    // 3. Cancelled order today (excluded from sales total)
    Order::create([
        'order_number' => 'ORD-20261214-000003',
        'idempotency_key' => 'idem-dash-3',
        'customer_name' => 'Cancelled Buyer',
        'customer_phone' => '01733333333',
        'delivery_address' => 'Mirpur, Dhaka',
        'district' => 'Dhaka',
        'subtotal' => 3500.00,
        'shipping_fee' => 0.00,
        'discount' => 0.00,
        'total' => 3500.00,
        'payment_method' => 'cod',
        'payment_status' => 'unpaid',
        'status' => 'cancelled',
    ]);

    $this->actingAs($admin)
        ->get('/admin')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
            ->where('summary.today.orders', 3)
            ->where('summary.today.sales', 10500)
            ->where('summary.today.pending_orders', 1)
            ->where('summary.overall.total_orders', 3)
            ->where('summary.overall.total_sales', 10500)
            ->where('summary.overall.delivered_revenue', 3500)
            ->where('summary.overall.active_products', 1)
            ->where('summary.overall.low_stock_variants', 1)
            ->where('summary.overall.published_landing_pages', 1)
            ->where('summary.pipeline.delivered', 1)
            ->where('summary.pipeline.pending', 1)
            ->where('summary.pipeline.cancelled', 1)
            ->has('summary.last7Days', 7)
            ->has('summary.topProducts', 1)
            ->where('summary.topProducts.0.units_sold', 3)
            ->has('summary.lowStockAlerts', 1)
            ->has('summary.recentOrders', 3)
            ->has('summary.recentOrders.0.created_at_local')
        );
});
