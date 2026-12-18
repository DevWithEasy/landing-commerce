<?php

declare(strict_types=1);

namespace App\Modules\Orders\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Services\BlacklistService;
use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Orders\Models\Order;
use App\Modules\Settings\Services\SettingsService;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class OrderFraudController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(
        protected BlacklistService $blacklistService,
        protected FraudShieldService $fraudShield,
        protected SettingsService $settings
    ) {}

    /**
     * Block or unblock an order's customer phone number in the blacklist.
     */
    public function togglePhone(Order $order, Request $request): JsonResponse|RedirectResponse
    {
        Gate::authorize('update', $order);

        $phone = trim((string) $order->customer_phone);
        $bn = $this->usesBengaliAdminLanguage($request);

        if ($phone === '') {
            $msg = $bn ? 'এই অর্ডারে কোনো ফোন নম্বর পাওয়া যায়নি।' : 'No phone number recorded on this order.';

            return $request->wantsJson()
                ? response()->json(['success' => false, 'message' => $msg], 422)
                : back()->withErrors(['phone' => $msg]);
        }

        $currentlyBlocked = $this->blacklistService->isBlacklisted($phone);
        $requestedAction = $request->input('action');
        $shouldBlock = match ($requestedAction) {
            'block' => true,
            'unblock' => false,
            default => ! $currentlyBlocked,
        };

        if ($shouldBlock) {
            $this->settings->set('fraud.block_phones_enabled', '1', 'fraud');
            $this->blacklistService->blacklist($phone, "Blocked from order {$order->order_number}");
            $message = $bn
                ? "ফোন নম্বর ({$phone}) ব্লক করা হয়েছে।"
                : "Phone number ({$phone}) has been blocked.";
        } else {
            $this->blacklistService->remove($phone);
            $message = $bn
                ? "ফোন নম্বর ({$phone}) আনব্লক করা হয়েছে।"
                : "Phone number ({$phone}) has been unblocked.";
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'is_phone_blocked' => $shouldBlock,
                'message' => $message,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Block or unblock an order's customer IP address in Fraud Shield.
     */
    public function toggleIp(Order $order, Request $request): JsonResponse|RedirectResponse
    {
        Gate::authorize('update', $order);

        $ip = trim((string) $order->ip_address);
        $bn = $this->usesBengaliAdminLanguage($request);

        if ($ip === '') {
            $msg = $bn ? 'এই অর্ডারে কোনো IP ঠিকানা সংরক্ষিত নেই।' : 'No IP address recorded for this order.';

            return $request->wantsJson()
                ? response()->json(['success' => false, 'message' => $msg], 422)
                : back()->withErrors(['ip_address' => $msg]);
        }

        $currentlyBlocked = $this->fraudShield->isIpBlocked($ip);
        $requestedAction = $request->input('action');
        $shouldBlock = match ($requestedAction) {
            'block' => true,
            'unblock' => false,
            default => ! $currentlyBlocked,
        };

        if ($shouldBlock) {
            $this->fraudShield->blockIp($ip);
            $message = $bn
                ? "IP ঠিকানা ({$ip}) ব্লক করা হয়েছে।"
                : "IP address ({$ip}) has been blocked.";
        } else {
            $this->fraudShield->unblockIp($ip);
            $message = $bn
                ? "IP ঠিকানা ({$ip}) আনব্লক করা হয়েছে।"
                : "IP address ({$ip}) has been unblocked.";
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'is_ip_blocked' => $shouldBlock,
                'message' => $message,
            ]);
        }

        return back()->with('success', $message);
    }
}
