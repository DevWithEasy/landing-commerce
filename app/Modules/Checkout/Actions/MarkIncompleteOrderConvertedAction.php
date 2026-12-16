<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Actions;

use App\Modules\Checkout\Rules\BdPhoneRule;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\Orders\Models\Order;

class MarkIncompleteOrderConvertedAction
{
    /**
     * Mark matching open incomplete order(s) as converted when a real order succeeds.
     */
    public function execute(Order $order, ?string $draftToken = null): int
    {
        $updated = 0;
        $token = is_string($draftToken) ? trim($draftToken) : '';

        if ($token !== '') {
            $updated += IncompleteOrder::query()
                ->where('draft_token', $token)
                ->open()
                ->update([
                    'status' => IncompleteOrderStatus::CONVERTED,
                    'converted_order_id' => $order->id,
                    'last_activity_at' => now(),
                ]);
        }

        $normalizedPhone = BdPhoneRule::normalize((string) $order->customer_phone);
        if ($normalizedPhone !== '') {
            $updated += IncompleteOrder::query()
                ->where('customer_phone', $normalizedPhone)
                ->open()
                ->where('created_at', '>=', now()->subHours(24))
                ->update([
                    'status' => IncompleteOrderStatus::CONVERTED,
                    'converted_order_id' => $order->id,
                    'last_activity_at' => now(),
                ]);
        }

        return $updated;
    }
}
