<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Actions\AcceptUpsellAction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class UpsellController extends Controller
{
    /** The order this browser just placed. An order number alone must not let anyone change the order. */
    public const SESSION_KEY = 'recent_order_number';

    public function store(Request $request, AcceptUpsellAction $action): RedirectResponse
    {
        $orderNumber = $request->session()->get(self::SESSION_KEY);
        abort_unless(is_string($orderNumber), 403);

        try {
            $action->execute($orderNumber);
        } catch (InvalidArgumentException $exception) {
            return redirect()->route('checkout.thank-you', $orderNumber)->withErrors(['upsell' => $exception->getMessage()]);
        }

        return redirect()->route('checkout.thank-you', $orderNumber);
    }
}
