<?php

declare(strict_types=1);

namespace App\Modules\Orders\Actions;

use App\Models\User;
use App\Modules\Orders\Models\Order;
use Illuminate\Support\Facades\DB;

class UpdateOrderPaymentStatusAction
{
    /**
     * Record whether an order has been paid, keeping an audit entry of who changed it.
     */
    public function execute(Order $order, string $paymentStatus, User $user): Order
    {
        return DB::transaction(function () use ($order, $paymentStatus, $user): Order {
            $locked = Order::query()->whereKey($order->getKey())->lockForUpdate()->firstOrFail();
            $previous = $locked->payment_status;

            if ($previous === $paymentStatus) {
                return $locked;
            }

            $locked->update(['payment_status' => $paymentStatus]);
            $locked->histories()->create([
                'from_status' => $locked->status,
                'to_status' => $locked->status,
                'comment' => "Payment status changed from {$previous} to {$paymentStatus}",
                'user_id' => $user->id,
            ]);

            return $locked;
        });
    }
}
