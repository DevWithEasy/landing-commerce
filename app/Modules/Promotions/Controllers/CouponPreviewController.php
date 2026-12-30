<?php

declare(strict_types=1);

namespace App\Modules\Promotions\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Promotions\Exceptions\CouponException;
use App\Modules\Promotions\Services\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CouponPreviewController extends Controller
{
    /** Returns the coupon's terms so checkout can show the new total. The order recalculates everything. */
    public function __invoke(Request $request, CouponService $coupons): JsonResponse
    {
        $validated = $request->validate([
            'coupon_code' => ['required', 'string', 'max:40'],
            'checkout_form' => ['required', 'string', 'max:65536'],
        ]);
        $pageId = CheckoutFormToken::verify($validated['checkout_form'])['landing_page_id'];

        try {
            $coupon = $coupons->find($validated['coupon_code'], $pageId);
        } catch (CouponException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        return response()->json(['coupon' => $coupon->only(['code', 'type', 'value', 'max_discount', 'min_subtotal'])]);
    }
}
