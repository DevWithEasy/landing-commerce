<?php

declare(strict_types=1);

namespace App\Modules\Orders\Support;

use App\Modules\Orders\Exceptions\InvalidOrderStateTransitionException;
use App\Modules\Orders\Models\OrderStatus;

/** Presentation-only translations; state identifiers and audit data remain unchanged. */
final class AdminOrderTransitionLanguage
{
    public static function status(string $status, bool $bengali): string
    {
        if (! $bengali) {
            return strtoupper(str_replace('_', ' ', $status));
        }

        return match ($status) {
            OrderStatus::PENDING => 'অপেক্ষমাণ',
            OrderStatus::CONFIRMED => 'নিশ্চিত',
            OrderStatus::PROCESSING => 'প্রক্রিয়াধীন',
            OrderStatus::HANDED_TO_COURIER => 'কুরিয়ারে হস্তান্তর',
            OrderStatus::IN_TRANSIT => 'পথে আছে',
            OrderStatus::DELIVERED => 'ডেলিভারি সম্পন্ন',
            OrderStatus::RETURNED => 'ফেরত',
            OrderStatus::CANCELLED => 'বাতিল',
            OrderStatus::SPAM => 'স্প্যাম',
            default => $status,
        };
    }

    public static function failure(InvalidOrderStateTransitionException $exception, bool $bengali): string
    {
        if (! $bengali) {
            return $exception->getMessage();
        }

        $identifier = $exception->orderNumber !== '' ? "order #{$exception->orderNumber}" : 'order';
        $default = "Cannot transition {$identifier} from status '{$exception->fromStatus}' to '{$exception->toStatus}'.";
        if ($exception->getMessage() !== $default) {
            return $exception->getMessage();
        }

        $order = $exception->orderNumber !== '' ? "অর্ডার #{$exception->orderNumber}" : 'অর্ডার';
        $from = self::status($exception->fromStatus, true);
        $to = self::status($exception->toStatus, true);

        return "{$order}-এর অবস্থা '{$from}' থেকে '{$to}' করা যায় না।";
    }
}
