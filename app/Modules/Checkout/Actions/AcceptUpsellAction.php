<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Actions;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Support\ProductPricing;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderHistory;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\Models\OrderStatus;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Support\Money;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/** Adds the page's one-time offer to an order that was just placed with cash on delivery. */
final class AcceptUpsellAction
{
    /** After this the order may already be packed. */
    public const MINUTES = 30;

    private const GONE = 'দুঃখিত, এই অফারটি এখন আর নেওয়া যাচ্ছে না।';

    public static function available(Order $order): bool
    {
        return $order->upsell_accepted_at === null
            && $order->landing_page_id !== null
            && $order->status === OrderStatus::PENDING
            && $order->payment_method === 'cod'
            && $order->payment_status === 'unpaid'
            && $order->created_at->gt(now()->subMinutes(self::MINUTES));
    }

    public function execute(string $orderNumber): Order
    {
        return DB::transaction(function () use ($orderNumber): Order {
            $order = Order::query()->where('order_number', $orderNumber)->lockForUpdate()->firstOrFail();
            if ($order->upsell_accepted_at !== null) {
                return $order; // A second click must not add it twice.
            }
            $page = $order->landingPage;
            $upsell = LandingPageFunnelConfig::sanitize(is_array($page?->funnel_settings) ? $page->funnel_settings : [])['upsell'];
            if (! self::available($order) || ! $upsell['enabled'] || $upsell['variant_id'] === null) {
                throw new InvalidArgumentException(self::GONE);
            }

            $variant = ProductVariant::query()->whereKey($upsell['variant_id'])->lockForUpdate()->first();
            if (! $variant || (int) $variant->product_id !== $upsell['product_id'] || $variant->product?->status !== 'active'
                || ($variant->manage_stock && $variant->stock_quantity < 1)) {
                throw new InvalidArgumentException(self::GONE);
            }
            if ($variant->manage_stock) {
                $variant->decrement('stock_quantity');
            }

            $cents = Money::cents((string) ProductPricing::resolve($variant->product, $variant)['effective']);
            if ($upsell['offer_price'] !== null) {
                $cents = min($cents, Money::cents($upsell['offer_price']));
            }
            $price = Money::format($cents);
            OrderItem::create([
                'order_id' => $order->id, 'product_id' => $variant->product_id, 'variant_id' => $variant->id,
                'product_title' => $variant->product->title, 'variant_name' => $variant->name,
                'unit_price' => $price, 'quantity' => 1, 'total_price' => $price, 'is_restocked' => false,
            ]);
            $order->update([
                'subtotal' => Money::format(Money::cents((string) $order->subtotal) + $cents),
                'total' => Money::format(Money::cents((string) $order->total) + $cents),
                'upsell_accepted_at' => now(),
            ]);
            OrderHistory::create([
                'order_id' => $order->id, 'from_status' => $order->status, 'to_status' => $order->status,
                'comment' => "Customer added '{$variant->product->title}' from the thank-you page offer.", 'user_id' => null,
            ]);

            return $order;
        });
    }
}
