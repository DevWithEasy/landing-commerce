<?php

declare(strict_types=1);

namespace App\Modules\Promotions\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Promotions\Models\Coupon;
use App\Modules\Promotions\Requests\SaveCouponRequest;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CouponController extends Controller
{
    use AdminValidationLanguage;

    public function index(): Response
    {
        Gate::authorize('manage-catalog');

        return Inertia::render('Admin/Coupons/Index', [
            'coupons' => Coupon::query()->with('landingPage:id,title')->latest('id')->paginate(30),
            'landingPages' => LandingPage::query()->orderBy('title')->get(['id', 'title']),
        ]);
    }

    public function store(SaveCouponRequest $request): RedirectResponse
    {
        Gate::authorize('manage-catalog');
        $coupon = Coupon::create($request->couponData());

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? "কুপন {$coupon->code} তৈরি হয়েছে।" : "Coupon {$coupon->code} created.");
    }

    public function update(SaveCouponRequest $request, Coupon $coupon): RedirectResponse
    {
        Gate::authorize('manage-catalog');
        $coupon->update($request->couponData());

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? "কুপন {$coupon->code} আপডেট হয়েছে।" : "Coupon {$coupon->code} updated.");
    }

    public function destroy(Request $request, Coupon $coupon): RedirectResponse
    {
        Gate::authorize('manage-catalog');
        $coupon->delete();

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? "কুপন {$coupon->code} মুছে ফেলা হয়েছে।" : "Coupon {$coupon->code} deleted.");
    }
}
