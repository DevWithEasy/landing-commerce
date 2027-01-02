<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Actions;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Support\ProductPricing;
use App\Modules\Checkout\Exceptions\InsufficientStockException;
use App\Modules\Checkout\Services\BlacklistService;
use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Orders\Models\Order;
use App\Modules\Orders\Models\OrderHistory;
use App\Modules\Orders\Models\OrderItem;
use App\Modules\Orders\Models\OrderStatus;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Promotions\Services\CouponService;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Shipping\Services\ShippingCalculatorService;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class ProcessCodOrderAction
{
    public function __construct(
        protected ShippingCalculatorService $shippingCalculator,
        protected ?BlacklistService $blacklistService = null,
        protected ?FraudShieldService $fraudShield = null
    ) {
        $this->blacklistService = $blacklistService ?? app(BlacklistService::class);
        $this->fraudShield = $fraudShield ?? app(FraudShieldService::class);
    }

    /**
     * @param array{
     *     customer_name: string,
     *     customer_phone: string,
     *     delivery_address: string,
     *     district: string,
     *     upazila?: string|null,
     *     idempotency_key: string,
     *     landing_page_id?: int|null,
     *     customer_id?: int|null,
     *     notes?: string|null,
     *     accept_order_bump?: bool,
     *     attribution?: array<string, string|int>|null,
     *     landing_variant?: string|null,
     *     coupon_code?: string|null,
     *     items: array<int, array{
     *         variant_id: int,
     *         quantity: int
     *     }>
     * } $data
     */
    public function execute(array $data, ?string $ipAddress = null): Order
    {
        // 1. Customer validation
        if (empty(trim($data['customer_name'] ?? ''))) {
            throw new InvalidArgumentException('Customer name is required.');
        }

        $rawPhone = (string) ($data['customer_phone'] ?? '');
        if (! $this->fraudShield->isValidPhone($rawPhone)) {
            $message = $this->fraudShield->phoneValidationMode() === FraudShieldService::PHONE_MODE_INTERNATIONAL
                ? 'A valid international phone number is required.'
                : 'A valid 11-digit Bangladeshi mobile number is required.';
            throw new InvalidArgumentException($message);
        }
        $normalizedPhone = $this->fraudShield->normalizePhone($rawPhone);

        if ($this->blacklistService->isBlacklisted($normalizedPhone)) {
            throw new InvalidArgumentException($this->fraudShield->appendContactHelp('This phone number is blocked from placing orders.'));
        }

        if ($ipAddress !== null && $this->fraudShield->isIpBlocked($ipAddress)) {
            throw new InvalidArgumentException($this->fraudShield->appendContactHelp('Orders from this IP address are currently blocked.'));
        }

        $candidateEmail = isset($data['customer_email']) && is_string($data['customer_email'])
            ? trim($data['customer_email'])
            : null;
        if ($candidateEmail !== null && $this->fraudShield->isEmailBlocked($candidateEmail)) {
            throw new InvalidArgumentException($this->fraudShield->appendContactHelp('This email address is blocked from placing orders.'));
        }

        if (empty(trim($data['delivery_address'] ?? ''))) {
            throw new InvalidArgumentException('Delivery address is required.');
        }

        if (empty(trim($data['district'] ?? ''))) {
            throw new InvalidArgumentException('District is required.');
        }

        $idempotencyKey = trim((string) ($data['idempotency_key'] ?? ''));
        if (empty($idempotencyKey)) {
            throw new InvalidArgumentException('Idempotency key is required.');
        }

        if (empty($data['items']) || ! is_array($data['items'])) {
            throw new InvalidArgumentException('Order must contain at least one item.');
        }

        // 2. Anti-duplicate / Idempotency check before lock
        $existingOrder = Order::with('items')->where('idempotency_key', $idempotencyKey)->first();
        if ($existingOrder) {
            return $existingOrder;
        }

        // 3. Atomic Cache Lock to serialize duplicate rapid submissions for the same client
        $lockKey = "checkout:{$normalizedPhone}:{$idempotencyKey}";
        $lock = Cache::lock($lockKey, 15);

        // Attempt to acquire lock; block up to 5 seconds (block() throws on timeout, it never returns false)
        try {
            $lock->block(5);
        } catch (LockTimeoutException) {
            $existingOrder = Order::with('items')->where('idempotency_key', $idempotencyKey)->first();
            if ($existingOrder) {
                return $existingOrder;
            }
            throw new InvalidArgumentException('A request with this idempotency key is currently being processed.');
        }

        try {
            // Re-check after lock acquired in case another thread just completed it
            $existingOrder = Order::with('items')->where('idempotency_key', $idempotencyKey)->first();
            if ($existingOrder) {
                return $existingOrder;
            }

            return DB::transaction(function () use ($data, $normalizedPhone, $idempotencyKey, $ipAddress): Order {
                // Keep funnel settings stable while pricing this order.
                $existingOrder = Order::with('items')->where('idempotency_key', $idempotencyKey)->first();
                if ($existingOrder) {
                    return $existingOrder;
                }
                $page = ! empty($data['landing_page_id'])
                    ? LandingPage::query()->whereKey((int) $data['landing_page_id'])->first()
                    : null;
                if (! empty($data['landing_page_id']) && ! $page) {
                    throw new InvalidArgumentException('Landing page is no longer available.');
                }
                $funnel = LandingPageFunnelConfig::sanitize(is_array($page?->funnel_settings) ? $page->funnel_settings : []);
                $paymentCode = ! empty($data['payment_method']) ? (string) $data['payment_method'] : 'cod';
                if (($funnel['payment_mode'] === 'cod_only' && $paymentCode !== 'cod')
                    || ($funnel['payment_mode'] === 'custom_methods' && ! in_array($paymentCode, $funnel['payment_method_codes'], true))) {
                    throw new InvalidArgumentException('Selected payment method is not available for this landing page.');
                }
                $paymentMethod = PaymentMethod::where('code', $paymentCode)->first();
                if (! $paymentMethod && $paymentCode === 'cod' && $funnel['payment_mode'] !== 'custom_methods') {
                    try {
                        $paymentMethod = PaymentMethod::create([
                            'code' => 'cod', 'name' => 'Cash on Delivery', 'description' => 'Pay cash upon delivery at your doorstep.',
                            'instructions' => 'Keep the exact cash amount ready for the delivery courier.',
                            'is_active' => true, 'is_online' => false, 'requires_transaction_id' => false, 'sort_order' => 1,
                        ]);
                    } catch (UniqueConstraintViolationException) {
                        // A simultaneous first order created it. This transaction's snapshot predates that row,
                        // so only a locking read can see it.
                        $paymentMethod = PaymentMethod::where('code', 'cod')->sharedLock()->first();
                    }
                }
                if (! $paymentMethod || ! $paymentMethod->is_active) {
                    throw new InvalidArgumentException('Selected payment method is unavailable.');
                }
                $paymentTrxId = isset($data['payment_transaction_id']) && trim((string) $data['payment_transaction_id']) !== ''
                    ? trim((string) $data['payment_transaction_id']) : null;
                if ($paymentMethod->requires_transaction_id && empty($paymentTrxId)) {
                    throw new InvalidArgumentException("Transaction ID (TrxID) is required for {$paymentMethod->name}.");
                }
                $paymentStatus = $paymentMethod->requires_transaction_id ? 'pending_verification' : 'unpaid';
                $paymentDetails = [
                    'code' => $paymentMethod->code, 'name' => $paymentMethod->name,
                    'account_number' => $paymentMethod->account_number,
                    'requires_transaction_id' => $paymentMethod->requires_transaction_id, 'is_online' => $paymentMethod->is_online,
                ];
                $bump = $funnel['order_bump'];
                $rawItems = array_map(static fn (array $item): array => [
                    'variant_id' => $item['variant_id'], 'quantity' => $item['quantity'] ?? 1,
                    'combo_summary' => $item['combo_summary'] ?? null, 'is_bump' => false,
                ], $data['items']);
                if (! empty($data['accept_order_bump'])) {
                    if (! $page || ! $bump['enabled'] || ! $bump['product_id'] || ! $bump['variant_id']) {
                        throw new InvalidArgumentException('The order bump is unavailable.');
                    }
                    $rawItems[] = ['variant_id' => $bump['variant_id'], 'quantity' => 1, 'combo_summary' => null, 'is_bump' => true];
                }
                // Sort items by variant_id to avoid deadlocks in concurrent transactions
                $items = collect($rawItems)->sortBy('variant_id')->values()->all();

                $subtotalCents = 0;
                $orderItemsData = [];
                // Free delivery applies only when every ordered product (order bump aside) ships free.
                $allProductsShipFree = true;

                foreach ($items as $item) {
                    $variantId = (int) $item['variant_id'];
                    $quantity = (int) ($item['quantity'] ?? 1);

                    if ($quantity < 1 || $quantity > 2147483647) {
                        throw new InvalidArgumentException('Item quantity is outside the supported range.');
                    }

                    // Acquire pessimistic row lock
                    $variant = ProductVariant::where('id', $variantId)
                        ->lockForUpdate()
                        ->first();

                    if (! $variant || ! $variant->product || $variant->product->status !== 'active') {
                        throw new InvalidArgumentException($item['is_bump']
                            ? 'The order bump is unavailable.'
                            : 'দুঃখিত, নির্বাচিত পণ্যটি এখন আর পাওয়া যাচ্ছে না।');
                    }

                    if ($item['is_bump'] && ((int) $variant->product_id !== $bump['product_id'])) {
                        throw new InvalidArgumentException('The order bump is unavailable.');
                    }

                    if ($variant->manage_stock && $variant->stock_quantity < $quantity) {
                        throw new InsufficientStockException(
                            message: "Stock exhausted for '{$variant->name}'. Available: {$variant->stock_quantity}, requested: {$quantity}",
                            variantId: $variant->id,
                            available: $variant->stock_quantity,
                            requested: $quantity
                        );
                    }

                    if ($variant->manage_stock) {
                        $variant->decrement('stock_quantity', $quantity);
                    }

                    if (! $item['is_bump'] && ! $variant->product->is_free_shipping) {
                        $allProductsShipFree = false;
                    }

                    // Price and multiplication are performed in integer cents, never client prices.
                    $resolvedUnit = ProductPricing::resolve($variant->product, $variant)['effective'];
                    $unitCents = self::moneyToCents((string) $resolvedUnit);
                    if ($item['is_bump'] && $bump['offer_price'] !== null) {
                        $unitCents = min($unitCents, self::moneyToCents($bump['offer_price']));
                    }
                    if ($unitCents > 0 && $quantity > intdiv(999999999999, $unitCents)) {
                        throw new InvalidArgumentException('Order amount exceeds the supported limit.');
                    }
                    $totalItemCents = $unitCents * $quantity;
                    $subtotalCents += $totalItemCents;
                    if ($subtotalCents > 999999999999) {
                        throw new InvalidArgumentException('Order amount exceeds the supported limit.');
                    }

                    $comboSummary = isset($item['combo_summary']) && trim((string) $item['combo_summary']) !== ''
                        ? trim((string) $item['combo_summary'])
                        : null;

                    $orderItemsData[] = [
                        'product_id' => $variant->product_id,
                        'variant_id' => $variant->id,
                        'product_title' => $variant->product->title,
                        'variant_name' => $comboSummary ?: $variant->name,
                        'unit_price' => self::centsToMoney($unitCents),
                        'quantity' => $quantity,
                        'total_price' => self::centsToMoney($totalItemCents),
                        'is_restocked' => false,
                    ];
                }

                $selectedShipping = isset($data['shipping_method_id']) ? (int) $data['shipping_method_id'] : null;
                if ($funnel['shipping_mode'] === 'free' || $allProductsShipFree) {
                    $shippingCents = 0;
                    $shippingMethodId = null;
                    $shippingMethodName = ($funnel['shipping_mode'] === 'free' && ! empty($funnel['free_shipping_label']))
                        ? $funnel['free_shipping_label']
                        : 'Free Delivery';
                } elseif ($funnel['shipping_mode'] === 'custom_methods') {
                    $allowed = $funnel['shipping_method_ids'];
                    if ($selectedShipping !== null && ! in_array($selectedShipping, $allowed, true)) {
                        throw new InvalidArgumentException('Selected shipping method is not available for this landing page.');
                    }
                    $query = ShippingMethod::query()->active()->whereIn('id', $allowed)->orderBy('sort_order')->orderBy('id');
                    $method = $selectedShipping !== null ? $query->whereKey($selectedShipping)->first() : $query->first();
                    if (! $method) {
                        throw new InvalidArgumentException('No allowed shipping method is available for this landing page.');
                    }
                    $this->shippingCalculator->assertMethodServesDistrict($method, $data['district'], $data['upazila'] ?? null);
                    $shippingCents = self::moneyToCents((string) $method->rate);
                    $shippingMethodId = $method->id;
                    $shippingMethodName = $method->name;
                } else {
                    $shippingResult = $this->shippingCalculator->calculate($data['district'], $data['upazila'] ?? null, $selectedShipping);
                    // Prefer the model's decimal cast; fallback zones also expose decimal rates.
                    $shippingCents = self::moneyToCents((string) ($shippingResult->shippingMethod?->rate ?? $shippingResult->zone->rate));
                    $shippingMethodId = $shippingResult->shippingMethodId;
                    $shippingMethodName = $shippingResult->shippingMethodName;
                }

                // The browser only sends a code; the discount is always worked out here.
                $couponCode = trim((string) ($data['coupon_code'] ?? ''));
                $redeemed = $couponCode !== ''
                    ? app(CouponService::class)->redeem($couponCode, $page?->id, $normalizedPhone, $subtotalCents)
                    : null;
                $discountCents = $redeemed['discount_cents'] ?? 0;
                $totalCents = $subtotalCents - $discountCents + $shippingCents;
                if ($totalCents > 999999999999) {
                    throw new InvalidArgumentException('Order amount exceeds the supported limit.');
                }
                $orderNumber = $this->generateUniqueOrderNumber();
                $rawTrackingToken = bin2hex(random_bytes(32));
                $trackingTokenHash = hash('sha256', $rawTrackingToken);

                $order = Order::create([
                    'order_number' => $orderNumber,
                    'idempotency_key' => $idempotencyKey,
                    'tracking_token_hash' => $trackingTokenHash,
                    'landing_page_id' => $data['landing_page_id'] ?? null,
                    'customer_id' => $data['customer_id'] ?? null,
                    'customer_name' => trim($data['customer_name']),
                    'customer_phone' => $normalizedPhone,
                    'delivery_address' => trim($data['delivery_address']),
                    'district' => trim($data['district']),
                    'upazila' => ! empty($data['upazila']) ? trim($data['upazila']) : null,
                    'subtotal' => self::centsToMoney($subtotalCents),
                    'shipping_fee' => self::centsToMoney($shippingCents),
                    'shipping_method_id' => $shippingMethodId,
                    'shipping_method_name' => $shippingMethodName,
                    'discount' => self::centsToMoney($discountCents),
                    'coupon_id' => $redeemed['coupon']->id ?? null,
                    'coupon_code' => $redeemed['coupon']->code ?? null,
                    'total' => self::centsToMoney($totalCents),
                    'payment_method' => $paymentMethod->code,
                    'payment_status' => $paymentStatus,
                    'payment_transaction_id' => $paymentTrxId,
                    'payment_details' => $paymentDetails,
                    'status' => OrderStatus::PENDING,
                    'notes' => $data['notes'] ?? null,
                    'checkout_field_snapshot' => $data['checkout_field_snapshot'] ?? null,
                    'ip_address' => $ipAddress,
                    'traffic_source' => $data['attribution']['source'] ?? null,
                    'attribution' => $data['attribution'] ?? null,
                    'landing_variant' => $data['landing_variant'] ?? null,
                ]);

                $order->setAttribute('tracking_token', $rawTrackingToken);

                foreach ($orderItemsData as $itemData) {
                    $itemData['order_id'] = $order->id;
                    OrderItem::create($itemData);
                }

                $historyComment = $paymentMethod->code === 'cod'
                    ? 'Order placed via Cash on Delivery.'
                    : ($paymentTrxId !== null
                        ? "Order placed via {$paymentMethod->name} (TrxID: {$paymentTrxId}). Awaiting manual verification."
                        : "Order placed via {$paymentMethod->name}.");

                OrderHistory::create([
                    'order_id' => $order->id,
                    'from_status' => null,
                    'to_status' => OrderStatus::PENDING,
                    'comment' => $historyComment,
                    'user_id' => null,
                ]);

                return $order->load('items');
            });
        } finally {
            $lock->release();
        }
    }

    private static function moneyToCents(string $value): int
    {
        if (preg_match('/\A(0|[1-9][0-9]{0,9})(?:\.([0-9]{1,2}))?\z/', $value, $parts) !== 1) {
            throw new InvalidArgumentException('Invalid server-side price.');
        }

        return (int) $parts[1] * 100 + (int) str_pad($parts[2] ?? '', 2, '0');
    }

    private static function centsToMoney(int $cents): string
    {
        return intdiv($cents, 100).'.'.str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
    }

    /**
     * Generate an alphanumeric human-readable unique order number: ORD-YYYYMMDD-XXXXXX
     */
    protected function generateUniqueOrderNumber(): string
    {
        $prefix = 'ORD-'.date('Ymd').'-';

        do {
            $candidate = $prefix.strtoupper(Str::random(6));
        } while (Order::where('order_number', $candidate)->exists());

        return $candidate;
    }
}
