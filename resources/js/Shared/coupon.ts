export interface CouponTerms {
    code: string;
    type: 'percent' | 'fixed';
    value: string | number;
    max_discount: string | number | null;
    min_subtotal: string | number | null;
}

const cents = (amount: string | number): number => Math.round(Number(amount) * 100);

/** Same rule as CouponService::discountCents, for display only: the server works out the real discount. */
export function couponDiscount(coupon: CouponTerms | null, subtotal: number): number {
    if (!coupon) return 0;
    const total = cents(subtotal);
    if (coupon.min_subtotal !== null && total < cents(coupon.min_subtotal)) return 0;
    let discount = coupon.type === 'percent' ? Math.floor((total * cents(coupon.value)) / 10000) : cents(coupon.value);
    if (coupon.max_discount !== null) discount = Math.min(discount, cents(coupon.max_discount));
    return Math.min(discount, total) / 100;
}
