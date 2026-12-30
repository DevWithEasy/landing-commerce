<?php

declare(strict_types=1);

namespace App\Modules\Orders\Actions;

use App\Modules\Catalog\Models\Product;
use App\Modules\Checkout\Actions\ProcessCodOrderAction;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\Orders\Models\Order;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Shipping\Services\ShippingCalculatorService;
use Illuminate\Support\Str;
use InvalidArgumentException;

class ConvertIncompleteOrderAction
{
    public function __construct(
        protected ProcessCodOrderAction $processCodOrderAction,
        protected ShippingCalculatorService $shippingCalculator
    ) {}

    /**
     * Convert an open incomplete order into a real COD order via ProcessCodOrderAction.
     *
     * @param  array<string, mixed>  $overrides
     */
    public function execute(IncompleteOrder $incompleteOrder, array $overrides = [], ?string $ipAddress = null): Order
    {
        if ($incompleteOrder->isConverted() && $incompleteOrder->convertedOrder) {
            return $incompleteOrder->convertedOrder;
        }

        $customerName = trim((string) ($overrides['customer_name'] ?? $incompleteOrder->customer_name ?? ''));
        $customerPhone = trim((string) ($overrides['customer_phone'] ?? $incompleteOrder->customer_phone ?? ''));
        $deliveryAddress = trim((string) ($overrides['delivery_address'] ?? $incompleteOrder->delivery_address ?? ''));
        $shippingMethodId = $overrides['shipping_method_id'] ?? $incompleteOrder->shipping_method_id;

        $district = trim((string) ($overrides['district'] ?? $incompleteOrder->district ?? ''));
        $method = $shippingMethodId ? ShippingMethod::with('zone')->find((int) $shippingMethodId) : null;
        if ($method && $district !== '' && empty($overrides['district'])) {
            // The lead's district was guessed from the delivery option it was captured with, so staff
            // choosing another delivery option replaces that guess.
            try {
                $this->shippingCalculator->assertMethodServesDistrict($method, $district, $incompleteOrder->upazila);
            } catch (InvalidArgumentException) {
                $district = '';
            }
        }
        if ($district === '' && $shippingMethodId) {
            $zoneName = $method?->zone?->name ?? $method?->name ?? '';
            $district = str_contains(strtolower($zoneName), 'inside') ? 'Dhaka' : ($zoneName ?: 'Dhaka');
        }
        if ($district === '') {
            $district = 'Dhaka';
        }

        $items = $this->resolveOrderItems($incompleteOrder, is_array($overrides['items'] ?? null) ? $overrides['items'] : null);
        if (empty($items)) {
            throw new InvalidArgumentException('At least one valid product item is required to convert this lead.');
        }

        $payload = [
            'customer_name' => $customerName,
            'customer_phone' => $customerPhone,
            'delivery_address' => $deliveryAddress,
            'district' => $district,
            'upazila' => $overrides['upazila'] ?? $incompleteOrder->upazila,
            'shipping_method_id' => $shippingMethodId ? (int) $shippingMethodId : null,
            'idempotency_key' => 'inc_'.$incompleteOrder->id.'_'.Str::uuid()->toString(),
            'landing_page_id' => $incompleteOrder->landing_page_id,
            'notes' => $overrides['notes'] ?? $incompleteOrder->admin_notes,
            'custom_fields' => $incompleteOrder->custom_fields,
            'items' => $items,
        ];

        $order = $this->processCodOrderAction->execute($payload, $ipAddress);

        $incompleteOrder->update([
            'status' => IncompleteOrderStatus::CONVERTED,
            'converted_order_id' => $order->id,
            'customer_name' => $customerName ?: $incompleteOrder->customer_name,
            'customer_phone' => $order->customer_phone,
            'delivery_address' => $deliveryAddress ?: $incompleteOrder->delivery_address,
            'district' => $district,
            'shipping_method_id' => $shippingMethodId ? (int) $shippingMethodId : $incompleteOrder->shipping_method_id,
            'last_activity_at' => now(),
        ]);

        return $order;
    }

    /**
     * @param  array<int, mixed>|null  $overrideItems
     * @return list<array{variant_id: int, quantity: int, combo_summary?: string}>
     */
    private function resolveOrderItems(IncompleteOrder $incompleteOrder, ?array $overrideItems): array
    {
        $source = ! empty($overrideItems) ? $overrideItems : (is_array($incompleteOrder->items_snapshot) ? $incompleteOrder->items_snapshot : []);
        $items = [];

        foreach ($source as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $variantId = isset($entry['variant_id']) && is_numeric($entry['variant_id']) ? (int) $entry['variant_id'] : 0;
            if ($variantId <= 0 && ! empty($entry['product_id']) && is_numeric($entry['product_id'])) {
                $product = Product::with('variants')->find((int) $entry['product_id']);
                $variantId = (int) ($product?->variants?->first()?->id ?? 0);
            }

            if ($variantId <= 0) {
                continue;
            }

            $row = [
                'variant_id' => $variantId,
                'quantity' => max(1, min(100, (int) ($entry['quantity'] ?? 1))),
            ];

            if (! empty($entry['combo_summary']) && is_string($entry['combo_summary'])) {
                $row['combo_summary'] = trim($entry['combo_summary']);
            }

            $items[] = $row;
        }

        return $items;
    }
}
