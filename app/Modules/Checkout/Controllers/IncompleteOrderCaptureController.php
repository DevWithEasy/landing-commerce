<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Actions\CaptureIncompleteOrderAction;
use App\Modules\Checkout\Requests\CaptureIncompleteOrderRequest;
use Illuminate\Http\JsonResponse;

class IncompleteOrderCaptureController extends Controller
{
    public function store(
        CaptureIncompleteOrderRequest $request,
        CaptureIncompleteOrderAction $action
    ): JsonResponse {
        if ($request->hasHoneypotTriggered()) {
            return response()->json(['captured' => false], 200);
        }

        $payload = $request->validated();
        $payload['landing_page_id'] = $request->resolvedLandingPageId();
        $payload['source'] = $request->resolvedSource();

        $incomplete = $action->execute(
            $payload,
            $request->ip(),
            $request->userAgent()
        );

        return response()->json([
            'captured' => $incomplete !== null,
        ], 200);
    }
}
