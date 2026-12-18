<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Actions;

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Checkout\Rules\BdPhoneRule;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\IncompleteOrderStatus;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Support\LandingPageFunnelConfig;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;

class CaptureIncompleteOrderAction
{
    /**
     * Upsert a partial/abandoned checkout draft without touching inventory.
     *
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, ?string $ipAddress = null, ?string $userAgent = null): ?IncompleteOrder
    {
        $draftToken = trim((string) ($data['draft_token'] ?? ''));
        if ($draftToken === '') {
            return null;
        }

        $name = $this->cleanText($data['customer_name'] ?? null, 255);
        $rawPhone = $this->cleanText($data['customer_phone'] ?? null, 32);
        $normalizedPhone = $rawPhone !== null ? BdPhoneRule::normalize($rawPhone) : null;
        $address = $this->cleanText($data['delivery_address'] ?? null, 2000);
        $district = $this->cleanText($data['district'] ?? null, 100);
        $upazila = $this->cleanText($data['upazila'] ?? null, 100);

        $phoneDigits = $normalizedPhone !== null ? preg_replace('/\D+/', '', $normalizedPhone) : '';
        $hasMeaningfulPhone = strlen((string) $phoneDigits) >= 10;
        $hasMeaningfulNameAndAddress = $name !== null && mb_strlen($name) >= 2 && $address !== null && mb_strlen($address) >= 5;

        if (! $hasMeaningfulPhone && ! $hasMeaningfulNameAndAddress) {
            return null;
        }

        // Never overwrite an already-converted lead
        $existing = IncompleteOrder::where('draft_token', $draftToken)->first();
        if ($existing && $existing->isConverted()) {
            return $existing;
        }

        $landingPage = ! empty($data['landing_page_id']) ? LandingPage::find((int) $data['landing_page_id']) : null;
        $funnel = LandingPageFunnelConfig::sanitize(is_array($landingPage?->funnel_settings) ? $landingPage->funnel_settings : []);

        [$itemsSnapshot, $hasFreeShippingProduct] = $this->resolveItemsSnapshot(is_array($data['items'] ?? null) ? $data['items'] : []);
        if ($landingPage && ! empty($data['accept_order_bump']) && $funnel['order_bump']['enabled'] && $funnel['order_bump']['product_id'] && $funnel['order_bump']['variant_id']) {
            $bumpProduct = Product::query()->with('primaryImage')->find($funnel['order_bump']['product_id']);
            $bumpVariant = ProductVariant::query()->find($funnel['order_bump']['variant_id']);
            if ($bumpProduct && $bumpProduct->status === 'active' && $bumpVariant && (int) $bumpVariant->product_id === $bumpProduct->id) {
                $bumpVariant->setRelation('product', $bumpProduct);
                $resolvedBump = LandingPageFunnelConfig::resolveOrderBump($landingPage, $bumpVariant);
                if ($resolvedBump !== null) {
                    $bumpPrice = (float) $resolvedBump['offer_price'];
                    if ($bumpProduct->is_free_shipping) {
                        $hasFreeShippingProduct = true;
                    }
                    $itemsSnapshot[] = [
                        'product_id' => $bumpProduct->id,
                        'variant_id' => $bumpVariant->id,
                        'product_title' => (string) $bumpProduct->title,
                        'variant_name' => $bumpVariant->name ? (string) $bumpVariant->name : null,
                        'sku' => $bumpVariant->sku ? (string) $bumpVariant->sku : null,
                        'quantity' => 1,
                        'unit_price' => round($bumpPrice, 2),
                        'line_total' => round($bumpPrice, 2),
                        'combo_summary' => null,
                    ];
                }
            }
        }

        $subtotal = 0.0;
        foreach ($itemsSnapshot as $item) {
            $subtotal += (float) $item['line_total'];
        }

        $shippingMethod = null;
        if ($funnel['shipping_mode'] === 'free' || $hasFreeShippingProduct) {
            $shippingFee = 0.0;
        } else {
            if (! empty($data['shipping_method_id']) && is_numeric($data['shipping_method_id'])) {
                $shippingMethod = ShippingMethod::where('is_active', true)->find((int) $data['shipping_method_id']);
            }
            $shippingFee = $shippingMethod ? (float) $shippingMethod->rate : 0.0;
        }

        $paymentMethod = null;
        if (! empty($data['payment_method_id']) && is_numeric($data['payment_method_id'])) {
            $paymentMethod = PaymentMethod::find((int) $data['payment_method_id']);
        } elseif (! empty($data['payment_method']) && is_string($data['payment_method'])) {
            $paymentMethod = PaymentMethod::where('code', trim($data['payment_method']))->first();
        }

        $customFields = $this->sanitizeCustomFields(is_array($data['custom_fields'] ?? null) ? $data['custom_fields'] : null);

        $attributes = [
            'source' => in_array($data['source'] ?? null, [IncompleteOrder::SOURCE_LANDING_PAGE, IncompleteOrder::SOURCE_STOREFRONT_CHECKOUT], true)
                ? $data['source']
                : IncompleteOrder::SOURCE_LANDING_PAGE,
            'landing_page_id' => ! empty($data['landing_page_id']) ? (int) $data['landing_page_id'] : null,
            'customer_name' => $name,
            'customer_phone' => $normalizedPhone !== '' ? $normalizedPhone : null,
            'delivery_address' => $address,
            'district' => $district,
            'upazila' => $upazila,
            'shipping_method_id' => $shippingMethod?->id,
            'payment_method_id' => $paymentMethod?->id,
            'items_snapshot' => $itemsSnapshot,
            'custom_fields' => $customFields,
            'estimated_subtotal' => round($subtotal, 2),
            'estimated_shipping_fee' => round($shippingFee, 2),
            'estimated_total' => round($subtotal + $shippingFee, 2),
            'ip_address' => $ipAddress ? mb_substr($ipAddress, 0, 45) : null,
            'user_agent' => $userAgent ? mb_substr($userAgent, 0, 500) : null,
            'last_activity_at' => now(),
        ];

        if ($existing) {
            $existing->fill($attributes);
            $existing->save();

            return $existing;
        }

        return IncompleteOrder::create(array_merge([
            'draft_token' => $draftToken,
            'status' => IncompleteOrderStatus::NEW,
        ], $attributes));
    }

    /**
     * Resolve submitted variant/product IDs into server-authoritative item snapshots.
     *
     * @param  array<int, mixed>  $rawItems
     * @return array{0: list<array<string, mixed>>, 1: bool}
     */
    private function resolveItemsSnapshot(array $rawItems): array
    {
        $resolved = [];
        $hasFreeShipping = false;

        foreach (array_slice($rawItems, 0, 30) as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $quantity = max(1, min(100, (int) ($entry['quantity'] ?? 1)));
            $comboSummary = $this->cleanText($entry['combo_summary'] ?? null, 500);
            $variant = null;
            $product = null;

            if (! empty($entry['variant_id']) && is_numeric($entry['variant_id'])) {
                $variant = ProductVariant::with('product.primaryImage')->find((int) $entry['variant_id']);
                $product = $variant?->product;
            } elseif (! empty($entry['product_id']) && is_numeric($entry['product_id'])) {
                $product = Product::with(['variants', 'primaryImage'])->find((int) $entry['product_id']);
                $variant = $product?->variants?->first();
            }

            if (! $product) {
                continue;
            }

            if ($product->is_free_shipping) {
                $hasFreeShipping = true;
            }

            $unitPrice = (float) (
                $variant?->sale_price
                ?? $variant?->regular_price
                ?? $product->sale_price
                ?? $product->regular_price
                ?? 0
            );

            $resolved[] = [
                'product_id' => $product->id,
                'variant_id' => $variant?->id,
                'product_title' => (string) $product->title,
                'variant_name' => $variant?->name ? (string) $variant->name : null,
                'sku' => $variant?->sku ? (string) $variant->sku : null,
                'quantity' => $quantity,
                'unit_price' => round($unitPrice, 2),
                'line_total' => round($unitPrice * $quantity, 2),
                'combo_summary' => $comboSummary,
            ];
        }

        return [$resolved, $hasFreeShipping];
    }

    /**
     * @param  array<mixed>|null  $raw
     * @return array<string, string>|null
     */
    private function sanitizeCustomFields(?array $raw): ?array
    {
        if (! is_array($raw) || empty($raw)) {
            return null;
        }

        $clean = [];
        foreach (array_slice($raw, 0, 20, true) as $key => $val) {
            $safeKey = preg_replace('/[^a-zA-Z0-9_\-. ]/', '', (string) $key);
            if ($safeKey === null || trim($safeKey) === '') {
                continue;
            }

            if (is_bool($val)) {
                $clean[$safeKey] = $val ? 'Yes' : 'No';
            } elseif (is_scalar($val)) {
                $text = $this->cleanText((string) $val, 500);
                if ($text !== null) {
                    $clean[$safeKey] = $text;
                }
            }
        }

        return empty($clean) ? null : $clean;
    }

    private function cleanText(mixed $value, int $maxLength): ?string
    {
        if (! is_scalar($value)) {
            return null;
        }

        $stripped = trim(strip_tags((string) $value));
        if ($stripped === '') {
            return null;
        }

        return mb_substr($stripped, 0, $maxLength);
    }
}
