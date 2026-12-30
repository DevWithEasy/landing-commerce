<?php

declare(strict_types=1);

namespace App\Modules\Promotions\Services;

use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\Promotions\Exceptions\CouponException;
use App\Modules\Promotions\Models\Coupon;
use App\Support\Money;

final class CouponService
{
    /** A coupon the customer can try at this checkout; its limits are checked again when they order. */
    public function find(string $code, ?int $landingPageId): Coupon
    {
        return Coupon::query()->usable($landingPageId)->where('code', Coupon::normalizeCode($code))->first()
            ?? throw new CouponException('এই কুপন কোডটি সঠিক নয় বা এর মেয়াদ শেষ।');
    }

    /**
     * Uses the coupon for one order. Call inside the order's transaction: the row
     * lock keeps two orders from both taking the last use.
     *
     * @return array{coupon: Coupon, discount_cents: int}
     */
    public function redeem(string $code, ?int $landingPageId, string $phone, int $subtotalCents): array
    {
        $coupon = Coupon::query()->where('code', Coupon::normalizeCode($code))->lockForUpdate()->first();
        if ($coupon === null || ! $this->isUsable($coupon, $landingPageId)) {
            throw new CouponException('এই কুপন কোডটি সঠিক নয় বা এর মেয়াদ শেষ।');
        }
        if ($coupon->min_subtotal !== null && $subtotalCents < Money::cents($coupon->min_subtotal)) {
            throw new CouponException("এই কুপন ব্যবহার করতে কমপক্ষে ৳{$coupon->min_subtotal} টাকার পণ্য অর্ডার করতে হবে।");
        }
        if ($coupon->per_customer_limit !== null) {
            $used = Order::query()->where('coupon_id', $coupon->id)->where('customer_phone', $phone)
                ->whereNotIn('status', OrderStateMachine::RESTOCK_STATUSES)->sharedLock()->pluck('id')->count();
            if ($used >= $coupon->per_customer_limit) {
                throw new CouponException('এই ফোন নম্বর দিয়ে কুপনটি আগেই ব্যবহার করা হয়েছে।');
            }
        }
        $coupon->increment('used_count');

        return ['coupon' => $coupon, 'discount_cents' => self::discountCents($coupon, $subtotalCents)];
    }

    /** Gives a use back when its order is cancelled, returned or marked as spam. */
    public function release(int $couponId): void
    {
        Coupon::query()->whereKey($couponId)->where('used_count', '>', 0)->decrement('used_count');
    }

    /** Delivery is never discounted, and a discount never exceeds the products' price. */
    public static function discountCents(Coupon $coupon, int $subtotalCents): int
    {
        $value = Money::cents($coupon->value);
        $discount = $coupon->type === 'percent' ? intdiv($subtotalCents * $value, 10000) : $value;
        if ($coupon->max_discount !== null) {
            $discount = min($discount, Money::cents($coupon->max_discount));
        }

        return min($discount, $subtotalCents);
    }

    private function isUsable(Coupon $coupon, ?int $landingPageId): bool
    {
        return $coupon->is_active
            && ($coupon->starts_at === null || $coupon->starts_at->lte(now()))
            && ($coupon->ends_at === null || $coupon->ends_at->gt(now()))
            && ($coupon->usage_limit === null || $coupon->used_count < $coupon->usage_limit)
            && ($coupon->landing_page_id === null || (int) $coupon->landing_page_id === $landingPageId);
    }
}
