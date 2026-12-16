<?php

declare(strict_types=1);

namespace App\Modules\Orders\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Product;
use App\Modules\Checkout\Exceptions\InsufficientStockException;
use App\Modules\Checkout\Rules\BdPhoneRule;
use App\Modules\Orders\Actions\ConvertIncompleteOrderAction;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class IncompleteOrderController extends Controller
{
    use AdminValidationLanguage;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', IncompleteOrder::class);

        $search = trim((string) $request->string('search'));
        $status = (string) $request->string('status', 'all');
        $source = (string) $request->string('source', 'all');

        $query = IncompleteOrder::query()
            ->with([
                'landingPage:id,title,slug',
                'shippingMethod:id,name,rate',
                'convertedOrder:id,order_number,status',
            ]);

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhere('delivery_address', 'like', "%{$search}%")
                    ->orWhere('items_snapshot', 'like', "%{$search}%");
            });
        }

        if ($status !== '' && $status !== 'all' && in_array($status, IncompleteOrderStatus::all(), true)) {
            $query->where('status', $status);
        }

        if (in_array($source, [IncompleteOrder::SOURCE_LANDING_PAGE, IncompleteOrder::SOURCE_STOREFRONT_CHECKOUT], true)) {
            $query->where('source', $source);
        }

        $incompleteOrders = $query
            ->orderByDesc('last_activity_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $rawCounts = IncompleteOrder::query()
            ->selectRaw('status, count(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $statusCounts = [
            'all' => (int) $rawCounts->sum(),
            IncompleteOrderStatus::NEW => (int) ($rawCounts[IncompleteOrderStatus::NEW] ?? 0),
            IncompleteOrderStatus::CONTACTED => (int) ($rawCounts[IncompleteOrderStatus::CONTACTED] ?? 0),
            IncompleteOrderStatus::CONVERTED => (int) ($rawCounts[IncompleteOrderStatus::CONVERTED] ?? 0),
            IncompleteOrderStatus::DISCARDED => (int) ($rawCounts[IncompleteOrderStatus::DISCARDED] ?? 0),
        ];

        $shippingMethods = ShippingMethod::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'name', 'rate', 'delivery_time']);

        $products = Product::query()
            ->where('status', 'active')
            ->with('variants:id,product_id,name,sku,regular_price,sale_price,stock_quantity')
            ->orderBy('title')
            ->get(['id', 'title', 'regular_price', 'sale_price']);

        return Inertia::render('Admin/IncompleteOrders/Index', [
            'incompleteOrders' => $incompleteOrders,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'source' => $source,
            ],
            'statusCounts' => $statusCounts,
            'shippingMethods' => $shippingMethods,
            'products' => $products,
        ]);
    }

    public function update(Request $request, IncompleteOrder $incompleteOrder): JsonResponse|RedirectResponse
    {
        Gate::authorize('update', $incompleteOrder);
        $bn = $this->usesBengaliAdminLanguage($request);

        $validated = $request->validate(
            [
                'status' => ['sometimes', 'required', Rule::in(IncompleteOrderStatus::all())],
                'admin_notes' => ['nullable', 'string', 'max:2000'],
            ],
            $bn ? [
                'status.required' => 'অবস্থা নির্বাচন করা আবশ্যক।',
                'status.in' => 'নির্বাচিত অবস্থা বৈধ নয়।',
                'admin_notes.max' => 'নোট সর্বোচ্চ ২০০০ অক্ষরের হতে পারে।',
            ] : []
        );

        if ($incompleteOrder->isConverted() && isset($validated['status']) && $validated['status'] !== IncompleteOrderStatus::CONVERTED) {
            $message = $bn
                ? 'অর্ডারে রূপান্তরিত লিডের অবস্থা পরিবর্তন করা যাবে না।'
                : 'Converted incomplete orders cannot change status.';

            return $request->expectsJson()
                ? response()->json(['message' => $message], 422)
                : back()->with('error', $message);
        }

        $incompleteOrder->fill($validated);
        $incompleteOrder->save();
        $incompleteOrder->load(['landingPage:id,title,slug', 'shippingMethod:id,name,rate', 'convertedOrder:id,order_number,status']);

        $message = $bn
            ? 'অসম্পূর্ণ অর্ডার সফলভাবে আপডেট হয়েছে।'
            : 'Incomplete order updated successfully.';

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'incomplete_order' => $incompleteOrder,
            ]);
        }

        return back()->with('success', $message);
    }

    public function convert(
        Request $request,
        IncompleteOrder $incompleteOrder,
        ConvertIncompleteOrderAction $action
    ): JsonResponse|RedirectResponse {
        Gate::authorize('convert', $incompleteOrder);
        $bn = $this->usesBengaliAdminLanguage($request);

        $validated = $request->validate(
            [
                'customer_name' => ['required', 'string', 'max:255'],
                'customer_phone' => ['required', new BdPhoneRule],
                'delivery_address' => ['required', 'string', 'max:2000'],
                'district' => ['nullable', 'string', 'max:100'],
                'shipping_method_id' => ['nullable', 'integer', 'exists:shipping_methods,id'],
                'notes' => ['nullable', 'string', 'max:2000'],
                'items' => ['nullable', 'array', 'min:1'],
                'items.*.variant_id' => ['required_with:items', 'integer', 'exists:product_variants,id'],
                'items.*.quantity' => ['required_with:items', 'integer', 'min:1', 'max:100'],
                'items.*.combo_summary' => ['nullable', 'string', 'max:500'],
            ],
            $bn ? [
                'customer_name.required' => 'গ্রাহকের নাম দেওয়া আবশ্যক।',
                'customer_phone.required' => 'গ্রাহকের মোবাইল নম্বর দেওয়া আবশ্যক।',
                'delivery_address.required' => 'ডেলিভারি ঠিকানা দেওয়া আবশ্যক।',
                'shipping_method_id.exists' => 'নির্বাচিত শিপিং পদ্ধতি পাওয়া যায়নি।',
                'items.*.variant_id.exists' => 'নির্বাচিত পণ্য ভ্যারিয়েন্ট পাওয়া যায়নি।',
            ] : []
        );

        try {
            $order = $action->execute($incompleteOrder, $validated, $request->ip());
            $incompleteOrder->refresh()->load(['landingPage:id,title,slug', 'shippingMethod:id,name,rate', 'convertedOrder:id,order_number,status']);

            $message = $bn
                ? "সফলভাবে অর্ডার #{$order->order_number} তৈরি হয়েছে।"
                : "Order #{$order->order_number} created successfully.";

            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $message,
                    'order' => $order,
                    'incomplete_order' => $incompleteOrder,
                ], 201);
            }

            return back()->with('success', $message);
        } catch (InsufficientStockException $e) {
            $message = $bn
                ? 'পর্যাপ্ত স্টক নেই: '.$e->getMessage()
                : $e->getMessage();

            return $request->expectsJson()
                ? response()->json(['message' => $message], 422)
                : back()->with('error', $message);
        } catch (InvalidArgumentException $e) {
            $message = $bn && str_contains($e->getMessage(), 'At least one valid product item')
                ? 'অর্ডারে রূপান্তরের জন্য অন্তত একটি বৈধ পণ্য নির্বাচন করুন।'
                : $e->getMessage();

            return $request->expectsJson()
                ? response()->json(['message' => $message], 422)
                : back()->with('error', $message);
        }
    }

    public function destroy(Request $request, IncompleteOrder $incompleteOrder): JsonResponse|RedirectResponse
    {
        Gate::authorize('delete', $incompleteOrder);
        $bn = $this->usesBengaliAdminLanguage($request);

        $incompleteOrder->delete();

        $message = $bn
            ? 'অসম্পূর্ণ অর্ডার সফলভাবে মুছে ফেলা হয়েছে।'
            : 'Incomplete order deleted successfully.';

        if ($request->expectsJson()) {
            return response()->json(['message' => $message]);
        }

        return back()->with('success', $message);
    }

    public function bulkDestroy(Request $request): JsonResponse|RedirectResponse
    {
        Gate::authorize('viewAny', IncompleteOrder::class);
        $bn = $this->usesBengaliAdminLanguage($request);

        $validated = $request->validate(
            [
                'ids' => ['required', 'array', 'min:1'],
                'ids.*' => ['integer', 'exists:incomplete_orders,id'],
            ],
            $bn ? [
                'ids.required' => 'অন্তত একটি অসম্পূর্ণ অর্ডার নির্বাচন করুন।',
                'ids.*.exists' => 'নির্বাচিত অসম্পূর্ণ অর্ডার পাওয়া যায়নি।',
            ] : []
        );

        $deletedCount = IncompleteOrder::whereIn('id', $validated['ids'])->delete();

        $message = $bn
            ? "সফলভাবে {$deletedCount}টি অসম্পূর্ণ অর্ডার মুছে ফেলা হয়েছে।"
            : "Successfully deleted {$deletedCount} incomplete order(s).";

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'deleted_count' => $deletedCount,
            ]);
        }

        return back()->with('success', $message);
    }
}
