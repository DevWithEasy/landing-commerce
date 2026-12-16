<?php

declare(strict_types=1);

namespace App\Modules\Sms\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Orders\Models\Order;
use App\Modules\Sms\Requests\SendOrderSmsRequest;
use App\Modules\Sms\Services\SmsManager;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class OrderSmsController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(
        protected SmsManager $smsManager
    ) {}

    /**
     * Dispatch an on-demand or templated SMS notification for an order.
     */
    public function sendOrderSms(Order $order, SendOrderSmsRequest $request): JsonResponse|RedirectResponse
    {
        Gate::authorize('update', $order);

        $bengali = $this->usesBengaliAdminLanguage($request);
        $driver = (string) ($request->validated('driver') ?: config('sms.default', 'mock'));

        if (! $this->smsManager->isConfigured($driver)) {
            $msg = $bengali
                ? "SMS গেটওয়ে [{$driver}]-এর প্রয়োজনীয় API তথ্য সেট করা নেই।"
                : "SMS driver [{$driver}] is not configured with required API credentials.";
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }

            return back()->with('error', $msg);
        }

        $template = $request->validated('template');
        $customMessage = $request->validated('message');

        if (! empty($template) && $template !== 'custom') {
            $templateService = $this->smsManager->getTemplateService();
            if ($templateService->getTemplate($template) === null) {
                $msg = $bengali
                    ? "অনুরোধ করা SMS টেমপ্লেট [{$template}] পাওয়া যায়নি।"
                    : "Requested SMS template [{$template}] is not defined.";
                if ($request->wantsJson() || $request->ajax()) {
                    return response()->json(['success' => false, 'message' => $msg], 422);
                }

                return back()->with('error', $msg);
            }

            $messageText = $templateService->renderOrder($order, $template);
        } else {
            $messageText = (string) $customMessage;
        }

        try {
            $result = $this->smsManager->send($order->customer_phone, $messageText, $driver);
        } catch (\Throwable $e) {
            $msg = $bengali ? "SMS পাঠাতে সমস্যা: {$e->getMessage()}" : "SMS dispatch failed: {$e->getMessage()}";
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }

            return back()->with('error', $msg);
        }

        if (! $result->success) {
            $msg = $result->message ?: ($bengali ? 'SMS পাঠানো যায়নি।' : 'SMS dispatch failed.');
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }

            return back()->with('error', $msg);
        }

        // Audit the dispatched SMS in order histories
        $order->histories()->create([
            'from_status' => $order->status,
            'to_status' => $order->status,
            'comment' => "SMS dispatched via {$result->provider}: {$messageText}",
            'user_id' => $request->user()?->id,
        ]);

        $order->refresh();
        $order->load(['histories.user']);

        $successMsg = $bengali
            ? "{$result->provider} দিয়ে {$order->customer_phone} নম্বরে SMS সফলভাবে পাঠানো হয়েছে।"
            : "SMS successfully dispatched to {$order->customer_phone} via {$result->provider}.";

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => $successMsg,
                'result' => $result->toArray(),
                'timeline' => $order->getTimeline(),
            ]);
        }

        return back()->with('success', $successMsg);
    }
}
