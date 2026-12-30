<?php

declare(strict_types=1);

namespace App\Modules\Orders\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Checkout\Services\BlacklistService;
use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Couriers\Services\CourierManager;
use App\Modules\Orders\Actions\UpdateOrderPaymentStatusAction;
use App\Modules\Orders\Exceptions\InvalidOrderStateTransitionException;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\Models\OrderStatus;
use App\Modules\Orders\Requests\BulkTransitionOrderRequest;
use App\Modules\Orders\Requests\TransitionOrderRequest;
use App\Modules\Orders\Requests\UpdateOrderPaymentStatusRequest;
use App\Modules\Orders\Services\BarcodeGeneratorService;
use App\Modules\Orders\Services\OrderStateMachine;
use App\Modules\Orders\Support\AdminOrderTransitionLanguage;
use App\Modules\Sms\Services\SmsManager;
use App\Support\AdminValidationLanguage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(
        protected OrderStateMachine $stateMachine,
        protected BarcodeGeneratorService $barcodeGenerator,
        protected CourierManager $courierManager,
        protected SmsManager $smsManager,
        protected ?BlacklistService $blacklistService = null,
        protected ?FraudShieldService $fraudShield = null
    ) {
        $this->blacklistService = $blacklistService ?? app(BlacklistService::class);
        $this->fraudShield = $fraudShield ?? app(FraudShieldService::class);
    }

    /**
     * Display a paginated listing of orders with multi-parameter filtering and status counts.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Order::class);

        $query = $this->buildFilteredQuery($request);

        // Calculate counts for all 9 states and overall total for tab pills
        $statusCounts = [
            'all' => Order::query()->count(),
        ];
        foreach (OrderStatus::all() as $status) {
            $statusCounts[$status] = Order::query()->where('status', $status)->count();
        }

        $orders = $query->with([
            'items',
            'latestHistory',
        ])
            ->latest('id')
            ->paginate(15)
            ->appends($request->except(['page', 'open']));

        $orders->getCollection()->transform(fn (Order $order): Order => $this->withBlockFlags($order));

        // Set by show(): the order whose details should open, which may not be on this page of the list.
        $openOrder = $request->integer('open') > 0
            ? Order::with(['items', 'latestHistory'])->find($request->integer('open'))
            : null;

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'openOrder' => $openOrder ? $this->withBlockFlags($openOrder) : null,
            'filters' => [
                'search' => $request->input('search'),
                'status' => $request->input('status'),
                'date_from' => $request->input('date_from'),
                'date_to' => $request->input('date_to'),
            ],
            'statusCounts' => $statusCounts,
            'allowedTransitions' => OrderStateMachine::ALLOWED_TRANSITIONS,
            'permissions' => [
                'delete' => $request->user()?->can('deleteAny', Order::class) ?? false,
                'updatePayment' => $request->user()?->can('updatePayment', Order::class) ?? false,
            ],
            'courierConfig' => [
                'default' => config('courier.default', 'mock'),
                'drivers' => $this->courierManager->getSupportedDrivers(),
                'configured' => [
                    'mock' => $this->courierManager->isConfigured('mock'),
                    'steadfast' => $this->courierManager->isConfigured('steadfast'),
                    'pathao' => $this->courierManager->isConfigured('pathao'),
                    'redx' => $this->courierManager->isConfigured('redx'),
                ],
            ],
            'smsConfig' => [
                'default' => config('sms.default', 'mock'),
                'drivers' => $this->smsManager->getSupportedDrivers(),
                'configured' => [
                    'mock' => $this->smsManager->isConfigured('mock'),
                    'greenweb' => $this->smsManager->isConfigured('greenweb'),
                    'ssl_wireless' => $this->smsManager->isConfigured('ssl_wireless'),
                    'smspoh' => $this->smsManager->isConfigured('smspoh'),
                ],
                'templates' => $this->smsManager->getTemplateService()->all(),
            ],
        ]);
    }

    /**
     * Return an order with its timeline for the detail drawer. A direct link opens the list with that drawer.
     */
    public function show(Order $order, Request $request): JsonResponse|RedirectResponse
    {
        Gate::authorize('view', $order);

        // Inertia visits (such as the redirect after login) are also AJAX, but need a page rather than JSON.
        if ($request->header('X-Inertia') || ! ($request->wantsJson() || $request->ajax())) {
            return redirect()->route('admin.orders.index', ['open' => $order->id]);
        }

        $order->load(['items', 'histories.user']);
        $order->makeVisible(['checkout_field_snapshot', 'traffic_source', 'attribution']);

        return response()->json([
            'order' => $this->withBlockFlags($order),
            'timeline' => $order->getTimeline(),
        ]);
    }

    private function withBlockFlags(Order $order): Order
    {
        $order->setAttribute(
            'is_phone_blocked',
            $this->blacklistService->isBlacklisted((string) $order->customer_phone)
        );
        $order->setAttribute(
            'is_ip_blocked',
            $this->fraudShield->isIpBlocked($order->ip_address)
        );

        return $order;
    }

    /**
     * Execute a single order status transition with strict state guards and audit trail.
     */
    public function transition(Order $order, TransitionOrderRequest $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('update', $order);

        $toStatus = (string) $request->input('status');
        $comment = $request->input('comment');

        try {
            $updatedOrder = $this->stateMachine->transition(
                $order,
                $toStatus,
                $comment ? (string) $comment : null,
                $request->user()
            );

            $bengali = $this->usesBengaliAdminLanguage($request);
            $statusLabel = AdminOrderTransitionLanguage::status($toStatus, $bengali);
            $message = $bengali
                ? "অর্ডার {$updatedOrder->order_number}-এর অবস্থা {$statusLabel} করা হয়েছে।"
                : "Order {$updatedOrder->order_number} status updated to {$statusLabel}.";

            if ($request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => $message,
                    'order' => $updatedOrder->load('items'),
                    'timeline' => $updatedOrder->getTimeline(),
                ]);
            }

            return back()->with('success', $message);
        } catch (InvalidOrderStateTransitionException $e) {
            $error = AdminOrderTransitionLanguage::failure($e, $this->usesBengaliAdminLanguage($request));
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $error,
                ], 422);
            }

            return back()->withErrors(['status' => $error]);
        }
    }

    /**
     * Record that an order's payment was received, or undo that.
     */
    public function updatePaymentStatus(
        Order $order,
        UpdateOrderPaymentStatusRequest $request,
        UpdateOrderPaymentStatusAction $action
    ): RedirectResponse {
        $status = (string) $request->validated('payment_status');
        $action->execute($order, $status, $request->user());

        $bengali = $this->usesBengaliAdminLanguage($request);
        $label = $bengali ? ($status === 'paid' ? 'পরিশোধিত' : 'অপরিশোধিত') : $status;

        return back()->with('success', $bengali
            ? "অর্ডার {$order->order_number}-এর পেমেন্ট {$label} করা হয়েছে।"
            : "Order {$order->order_number} marked as {$label}.");
    }

    /**
     * Execute bulk order status transitions with per-order safety and detailed failure reporting.
     */
    public function bulkTransition(BulkTransitionOrderRequest $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('viewAny', Order::class);

        /** @var list<int> $orderIds */
        $orderIds = $request->input('order_ids', []);
        $toStatus = (string) $request->input('status');
        $comment = $request->input('comment');

        $orders = Order::whereIn('id', $orderIds)->get();

        $successful = [];
        $failures = [];

        foreach ($orders as $order) {
            try {
                $this->stateMachine->transition(
                    $order,
                    $toStatus,
                    $comment ? (string) $comment : null,
                    $request->user()
                );
                $successful[] = $order->order_number;
            } catch (InvalidOrderStateTransitionException $e) {
                $failures[] = [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'from_status' => $order->status,
                    'reason' => AdminOrderTransitionLanguage::failure($e, $this->usesBengaliAdminLanguage($request)),
                ];
            }
        }

        $successCount = count($successful);
        $failureCount = count($failures);

        if ($failureCount === 0) {
            $bengali = $this->usesBengaliAdminLanguage($request);
            $statusLabel = AdminOrderTransitionLanguage::status($toStatus, $bengali);
            $msg = $bengali
                ? "সফলভাবে {$successCount}টি অর্ডারের অবস্থা {$statusLabel} করা হয়েছে।"
                : "Successfully updated {$successCount} order(s) to {$statusLabel}.";

            if ($request->wantsJson()) {
                return response()->json(['success' => true, 'message' => $msg, 'successful' => $successful]);
            }

            return back()->with('success', $msg);
        }

        $failureDetails = array_map(
            fn (array $f) => "{$f['order_number']} ({$f['reason']})",
            $failures
        );

        $msg = $this->usesBengaliAdminLanguage($request)
            ? "{$successCount}টি অর্ডার আপডেট হয়েছে। {$failureCount}টি ব্যর্থ: ".implode(', ', $failureDetails)
            : "Updated {$successCount} order(s). {$failureCount} failed: ".implode(', ', $failureDetails);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => $successCount > 0,
                'message' => $msg,
                'successful_count' => $successCount,
                'failure_count' => $failureCount,
                'failures' => $failures,
            ], 422);
        }

        if ($successCount > 0) {
            return back()->with('warning', $msg);
        }

        return back()->withErrors(['status' => $msg]);
    }

    /**
     * Delete a single order (restocking items for non-delivered orders when un-restocked).
     */
    public function destroy(Order $order, Request $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('delete', $order);

        $orderNumber = $order->order_number;

        DB::connection($order->getConnectionName())->transaction(function () use ($order): void {
            $lockedOrder = Order::on($order->getConnectionName())
                ->where($order->getKeyName(), $order->getKey())
                ->lockForUpdate()
                ->first();

            if (! $lockedOrder) {
                return;
            }

            if ($lockedOrder->status !== OrderStatus::DELIVERED) {
                $this->stateMachine->restockOrderItems($lockedOrder);
            }

            $lockedOrder->items()->delete();
            $lockedOrder->histories()->delete();
            $lockedOrder->delete();
        });

        $message = $this->usesBengaliAdminLanguage($request)
            ? "অর্ডার {$orderNumber} সফলভাবে মুছে ফেলা হয়েছে।"
            : "Order {$orderNumber} deleted successfully.";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $message,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Execute bulk deletion for selected orders with pessimistic locking and stock restoration.
     */
    public function bulkDestroy(Request $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('deleteAny', Order::class);

        $validated = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
        ], $this->adminValidationMessages($request), $this->adminValidationAttributes($request));

        /** @var list<int> $orderIds */
        $orderIds = array_values(array_unique(array_map('intval', $validated['order_ids'])));
        $deletedCount = 0;

        DB::transaction(function () use ($orderIds, &$deletedCount): void {
            $orders = Order::query()
                ->whereIn('id', $orderIds)
                ->lockForUpdate()
                ->get();

            foreach ($orders as $order) {
                if ($order->status !== OrderStatus::DELIVERED) {
                    $this->stateMachine->restockOrderItems($order);
                }

                $order->items()->delete();
                $order->histories()->delete();
                $order->delete();
                $deletedCount++;
            }
        });

        $message = $this->usesBengaliAdminLanguage($request)
            ? "সফলভাবে {$deletedCount}টি অর্ডার মুছে ফেলা হয়েছে।"
            : "Successfully deleted {$deletedCount} order(s).";

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => $message,
                'deleted_count' => $deletedCount,
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Export filtered orders to CSV with UTF-8 BOM encoding for Excel compatibility.
     */
    public function export(Request $request): StreamedResponse
    {
        Gate::authorize('export', Order::class);

        $query = $this->buildFilteredQuery($request)->with('items')->latest('id');

        $filename = 'orders-export-'.date('Ymd-His').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return response()->stream(function () use ($query) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for Microsoft Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            // CSV Column Headers
            fputcsv($handle, [
                'Order Number',
                'Date',
                'Status',
                'Customer Name',
                'Customer Phone',
                'Delivery Address',
                'District',
                'Upazila',
                'Items Count',
                'Items Summary',
                'Subtotal (BDT)',
                'Shipping Fee (BDT)',
                'Discount (BDT)',
                'Total Payable (BDT)',
                'Payment Method',
                'Customer Notes',
            ]);

            $query->chunk(200, function ($orders) use ($handle) {
                foreach ($orders as $order) {
                    $itemsSummary = $order->items->map(function (OrderItem $item) {
                        $desc = "{$item->quantity}x {$item->product_title}";
                        if ($item->variant_name) {
                            $desc .= " ({$item->variant_name})";
                        }

                        return $desc;
                    })->implode('; ');

                    fputcsv($handle, [
                        $order->order_number,
                        $order->created_at?->format('Y-m-d H:i:s'),
                        strtoupper($order->status),
                        $order->customer_name,
                        $order->customer_phone,
                        $order->delivery_address,
                        $order->district,
                        $order->upazila ?? '',
                        $order->items->sum('quantity'),
                        $itemsSummary,
                        number_format((float) $order->subtotal, 2, '.', ''),
                        number_format((float) $order->shipping_fee, 2, '.', ''),
                        number_format((float) $order->discount, 2, '.', ''),
                        number_format((float) $order->total, 2, '.', ''),
                        strtoupper($order->payment_method),
                        $order->notes ?? '',
                    ]);
                }
            });

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Render standalone printable 80mm thermal receipt or A4 packing slip.
     */
    public function invoice(Order $order, Request $request): HttpResponse
    {
        Gate::authorize('view', $order);

        $order->load('items');
        $type = $request->query('type') === 'a4' ? 'a4' : 'thermal';

        // Generate vector SVG barcode for order number
        $barcodeSvg = $this->barcodeGenerator->generateSvg(
            $order->order_number,
            $type === 'thermal' ? 44 : 54,
            2,
            true
        );

        return response()->view('admin.orders.invoice', [
            'order' => $order,
            'type' => $type,
            'barcodeSvg' => $barcodeSvg,
        ]);
    }

    /**
     * Build the filtered order query based on request parameters.
     *
     * @return Builder<Order>
     */
    protected function buildFilteredQuery(Request $request): Builder
    {
        $query = Order::query();

        // Search by order number, customer name, customer phone
        if ($search = $request->input('search')) {
            $term = trim((string) $search);
            $query->where(function (Builder $q) use ($term) {
                $q->where('order_number', 'like', "%{$term}%")
                    ->orWhere('customer_name', 'like', "%{$term}%")
                    ->orWhere('customer_phone', 'like', "%{$term}%");
            });
        }

        // Status tab filter
        if ($status = $request->input('status')) {
            if ($status !== 'all' && in_array($status, OrderStatus::all(), true)) {
                $query->where('status', $status);
            }
        }

        // Date-from filter
        if ($dateFrom = $request->input('date_from')) {
            $query->whereDate('created_at', '>=', (string) $dateFrom);
        }

        // Date-to filter
        if ($dateTo = $request->input('date_to')) {
            $query->whereDate('created_at', '<=', (string) $dateTo);
        }

        return $query;
    }
}
